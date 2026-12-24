import React, { useCallback, useEffect, useRef, useState } from 'react';
import { toJpeg, toPng } from 'html-to-image';
import { BgRemoveModal } from './components/BgRemoveModal';
import { CanvasStage } from './components/CanvasStage';
import { ExportModal } from './components/ExportModal';
import { InspectorSidebar } from './components/InspectorSidebar';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ProjectsModal } from './components/ProjectsModal';
import { RetouchModal } from './components/RetouchModal';
import { StudioHeader } from './components/StudioHeader';
import {
  AlignMode,
  CustomCanvasPreset,
  GeoShapeType,
  Language,
  Layer,
  PageSnapshot,
  SavedProjectRecord,
  StudioState,
  TabId,
  TemplateId,
} from './types/studio';
import { LANG_DIR, t } from './utils/i18n';
import { buildAndSavePdfFromPages } from './utils/pdfExport';
import { generateQrDataUrl } from './utils/qr';
import {
  deleteCustomPreset,
  deleteNamedProject,
  listCustomPresets,
  listSavedProjects,
  loadProjectFromStorage,
  saveCustomPreset,
  saveNamedProject,
  saveProjectToStorage,
} from './utils/storage';
import {
  alignLayerInCanvas,
  clampZoom,
  createLayer,
  defaultState,
  expandGroupSelection,
  groupLayersByIds,
  scaleCanvasPreset,
  scaleCustomCanvasDims,
  seedDefaultState,
  snapshotFromState,
  ungroupLayersByIds,
} from './utils/studioMath';
import { buildTemplate } from './utils/templates';

declare global {
  interface Window {
    EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> };
  }
}

export default function App() {
  const [state, setState] = useState<StudioState>(() => seedDefaultState());
  const [ready, setReady] = useState(false);
  const [lang, setLang] = useState<Language>('ar');
  const [activeTab, setActiveTab] = useState<TabId>('tab-layers');
  const [canvasPreset, setCanvasPreset] = useState('1280x720');
  const [canvasZoom, setCanvasZoom] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showSafeMargin, setShowSafeMargin] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [retouchOpen, setRetouchOpen] = useState(false);
  const [bgRemoveOpen, setBgRemoveOpen] = useState(false);
  const [projectsOpen, setProjectsOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [savedProjects, setSavedProjects] = useState<SavedProjectRecord[]>([]);
  const [customPresets, setCustomPresets] = useState<CustomCanvasPreset[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState(-1);

  const artboardRef = useRef<HTMLDivElement>(null);
  const clipboardLayerRef = useRef<Layer | null>(null);
  const clipboardPageRef = useRef<PageSnapshot | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const pushHistorySnap = useCallback((next: StudioState) => {
    const pages = [...next.pages];
    pages[next.activePageIdx] = snapshotFromState(next);
    const finalized: StudioState = { ...next, pages };
    const snap = JSON.stringify(finalized);
    setHistory((prev) => {
      const sliced = prev.slice(0, historyIdx + 1);
      if (sliced[sliced.length - 1] === snap) return prev;
      const updated = [...sliced, snap];
      if (updated.length > 40) updated.shift();
      setHistoryIdx(updated.length - 1);
      return updated;
    });
    void saveProjectToStorage(snap);
  }, [historyIdx]);

  const commitState = useCallback(
    (updater: (prev: StudioState) => StudioState) => {
      setState((prev) => {
        const next = updater(prev);
        const pages = [...next.pages];
        pages[next.activePageIdx] = snapshotFromState(next);
        const finalized = { ...next, pages };
        const snap = JSON.stringify(finalized);
        setHistory((hPrev) => {
          const base = hPrev.slice(0, historyIdx + 1);
          if (base[base.length - 1] === snap) return hPrev;
          const out = [...base, snap];
          if (out.length > 40) out.shift();
          setHistoryIdx(out.length - 1);
          return out;
        });
        void saveProjectToStorage(snap);
        return finalized;
      });
    },
    [historyIdx]
  );

  // Load initial project & saved language
  useEffect(() => {
    try {
      const savedLang = localStorage.getItem('glass_studio_lang') as Language | null;
      if (savedLang && (savedLang === 'ar' || savedLang === 'en' || savedLang === 'tr')) {
        setLang(savedLang);
      }
    } catch {
      // ignore storage errors
    }

    let cancelled = false;
    (async () => {
      const [saved, libraryRows, presetRows] = await Promise.all([
        loadProjectFromStorage(),
        listSavedProjects(),
        listCustomPresets(),
      ]);
      if (cancelled) return;
      setSavedProjects(libraryRows);
      setCustomPresets(presetRows);
      let loaded = seedDefaultState(lang);
      if (saved) {
        try {
          const parsed = JSON.parse(saved) as Partial<StudioState>;
          loaded = { ...defaultState(), ...parsed };
          if (!Array.isArray(loaded.pages) || loaded.pages.length === 0) {
            loaded.pages = [snapshotFromState(loaded)];
            loaded.activePageIdx = 0;
          }
        } catch {
          loaded = seedDefaultState(lang);
        }
      }
      setState(loaded);
      const snap = JSON.stringify(loaded);
      setHistory([snap]);
      setHistoryIdx(0);
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Sync HTML dir/lang attribute and document title
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = LANG_DIR[lang];
    document.title =
      lang === 'ar'
        ? 'عين التصميم | Design Eye — استوديو زجاج للصور Pro'
        : 'Design Eye | عين التصميم — Glass Photo Studio Pro';
    try {
      localStorage.setItem('glass_studio_lang', lang);
    } catch {
      // ignore
    }
  }, [lang]);

  const fitCanvasZoom = useCallback((w: number, h: number) => {
    const sidebarW = window.innerWidth >= 1024 ? 344 : window.innerWidth >= 768 ? 320 : 0;
    const availW = Math.max(240, window.innerWidth - sidebarW - 56);
    const availH = Math.max(240, window.innerHeight - 56 - 92);
    const fit = Math.min(1, availW / w, availH / h);
    setCanvasZoom(clampZoom(Math.floor(fit * 20) / 20));
  }, []);

  // Auto-fit initial zoom for narrow viewports or tall canvases
  useEffect(() => {
    if (!ready) return;
    fitCanvasZoom(state.canvasW, state.canvasH);
    const ratio = state.canvasW / Math.max(1, state.canvasH);
    if (Math.abs(ratio - 636 / 900) < 0.03) setCanvasPreset('794x1123');
    else if (Math.abs(ratio - 900 / 636) < 0.03) setCanvasPreset('1123x794');
    else if (Math.abs(ratio - 1) < 0.03) setCanvasPreset('1080x1080');
    else if (Math.abs(ratio - 1080 / 1920) < 0.03) setCanvasPreset('1080x1920');
  }, [ready]);

  const handleChangeLanguage = (nextLang: Language) => {
    setLang(nextLang);
    showToast(t('toastLang', nextLang));
  };

  const selectedLayer = state.layers.find((l) => l.id === state.selectedId) || null;

  const handleSelectLayer = useCallback((id: string | null, multi = false) => {
    if (id === null) {
      setState((prev) => ({ ...prev, selectedId: null }));
      setSelectedIds([]);
      return;
    }
    if (multi) {
      setSelectedIds((prev) => {
        const exists = prev.includes(id);
        const nextIds = exists ? prev.filter((x) => x !== id) : [...prev, id];
        setState((sPrev) => ({
          ...sPrev,
          selectedId: exists ? nextIds[nextIds.length - 1] || null : id,
        }));
        return nextIds;
      });
      return;
    }
    const expanded = expandGroupSelection(stateRef.current.layers, [id]);
    setSelectedIds(expanded.length > 1 ? expanded : [id]);
    setState((prev) => ({ ...prev, selectedId: id }));
  }, []);

  const handleMoveLayersBatchLive = useCallback((updates: { id: string; x: number; y: number }[]) => {
    if (updates.length === 0) return;
    const map = new Map(updates.map((u) => [u.id, u]));
    setState((prev) => ({
      ...prev,
      layers: prev.layers.map((l) => {
        const u = map.get(l.id);
        return u ? { ...l, x: u.x, y: u.y } : l;
      }),
    }));
  }, []);

  const handleCommitInlineText = useCallback(
    (id: string, text: string) => {
      const target = stateRef.current.layers.find((l) => l.id === id);
      if (!target || target.text === text) return;
      commitState((prev) => ({
        ...prev,
        layers: prev.layers.map((l) => (l.id === id ? { ...l, text } : l)),
      }));
    },
    [commitState]
  );

  const handleGroupLayers = useCallback(() => {
    const seeds =
      selectedIds.length > 0
        ? selectedIds
        : stateRef.current.selectedId
        ? [stateRef.current.selectedId]
        : [];
    const expanded = expandGroupSelection(stateRef.current.layers, seeds);
    if (expanded.length < 2) {
      showToast(t('toastSelectTwoToGroup', lang));
      return;
    }
    const groupId = `grp_${Date.now()}`;
    commitState((prev) => ({
      ...prev,
      layers: groupLayersByIds(prev.layers, expanded, groupId),
    }));
    setSelectedIds(expanded);
    showToast(t('toastGrouped', lang));
  }, [selectedIds, commitState, lang, showToast]);

  const handleUngroupLayers = useCallback(() => {
    const seeds =
      selectedIds.length > 0
        ? selectedIds
        : stateRef.current.selectedId
        ? [stateRef.current.selectedId]
        : [];
    if (seeds.length === 0) return;
    commitState((prev) => ({
      ...prev,
      layers: ungroupLayersByIds(prev.layers, seeds),
    }));
    showToast(t('toastUngrouped', lang));
  }, [selectedIds, commitState, lang, showToast]);

  const handleResizeLayerLive = useCallback((id: string, patch: Partial<Layer>) => {
    setState((prev) => ({
      ...prev,
      layers: prev.layers.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    }));
  }, []);

  const handleCommitHistory = useCallback(() => {
    pushHistorySnap(stateRef.current);
  }, [pushHistorySnap]);

  const handleUndo = useCallback(() => {
    if (historyIdx <= 0) return;
    const target = historyIdx - 1;
    const parsed = JSON.parse(history[target]) as StudioState;
    setHistoryIdx(target);
    setState(parsed);
    void saveProjectToStorage(history[target]);
  }, [history, historyIdx]);

  const handleRedo = useCallback(() => {
    if (historyIdx >= history.length - 1) return;
    const target = historyIdx + 1;
    const parsed = JSON.parse(history[target]) as StudioState;
    setHistoryIdx(target);
    setState(parsed);
    void saveProjectToStorage(history[target]);
  }, [history, historyIdx]);

  const handleUpdateProp = useCallback(
    <K extends keyof Layer>(prop: K, value: Layer[K]) => {
      commitState((prev) => ({
        ...prev,
        layers: prev.layers.map((l) => (l.id === prev.selectedId ? { ...l, [prop]: value } : l)),
      }));
    },
    [commitState]
  );

  const handleUpdateIconSize = (size: number) => {
    const s = Math.max(8, Math.min(220, Number(size) || 16));
    const box = Math.max(16, Math.round(s * 1.4));
    commitState((prev) => ({
      ...prev,
      layers: prev.layers.map((l) =>
        l.id === prev.selectedId && l.type === 'icon'
          ? { ...l, fontSize: s, width: box, height: box }
          : l
      ),
    }));
  };

  const handleUpdateGeoSize = (size: number) => {
    const s = Math.max(8, Math.min(400, Number(size) || 16));
    commitState((prev) => ({
      ...prev,
      layers: prev.layers.map((l) => {
        if (l.id !== prev.selectedId || l.type !== 'geo-shape') return l;
        const ratio = l.height && l.width ? l.height / l.width : 1;
        const nh =
          l.geoType === 'arrow'
            ? Math.max(8, Math.round(s * (100 / 180)))
            : l.geoType === 'rect'
            ? Math.max(8, Math.round(s * ratio))
            : s;
        return { ...l, width: s, height: nh };
      }),
    }));
  };

  const handleToggleGeoHollow = (hollow: boolean) => {
    commitState((prev) => ({
      ...prev,
      layers: prev.layers.map((l) => {
        if (l.id !== prev.selectedId || l.type !== 'geo-shape') return l;
        if (hollow) {
          return {
            ...l,
            borderColor: l.fillColor && l.fillColor !== 'transparent' ? l.fillColor : l.borderColor,
            fillColor: 'transparent',
            borderWidth: !l.borderWidth || l.borderWidth < 2 ? 4 : l.borderWidth,
          };
        }
        return { ...l, fillColor: l.borderColor || '#a855f7' };
      }),
    }));
  };

  const handleAddText = () => {
    let createdId = '';
    commitState((prev) => {
      createdId = `layer_${prev.nextId}`;
      const l = createLayer(
        createdId,
        'text',
        {
          name: t('defaultTextName', lang),
          text: t('defaultTextContent', lang),
          x: Math.round(prev.canvasW / 2 - 140),
          y: Math.round(prev.canvasH / 2 - 40),
          width: 280,
          height: 80,
          fontSize: 32,
          floatingText: true,
        },
        lang
      );
      return { ...prev, layers: [...prev.layers, l], selectedId: createdId, nextId: prev.nextId + 1 };
    });
    setSelectedIds([createdId]);
    setActiveTab('tab-text');
  };

  const handleAddMenuItem = () => {
    commitState((prev) => {
      const id = `layer_${prev.nextId}`;
      const l = createLayer(
        id,
        'menu-item',
        {
          name: t('defaultMenuName', lang),
          x: Math.round(prev.canvasW / 2 - 210),
          y: Math.round(prev.canvasH / 2 - 48),
          width: 420,
          height: 96,
          borderRadius: 18,
          glassCard: true,
          glassBlur: 14,
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.2)',
          menuTitle: t('defaultDishTitle', lang),
          menuDesc: t('defaultDishDesc', lang),
          menuPrice: t('defaultPrice', lang),
          menuPriceColor: '#22d3ee',
          glowIntensity: 20,
          shadowBlur: 24,
        },
        lang
      );
      return { ...prev, layers: [...prev.layers, l], selectedId: id, nextId: prev.nextId + 1 };
    });
  };

  const handleAddArticle = () => {
    commitState((prev) => {
      const id = `layer_${prev.nextId}`;
      const l = createLayer(
        id,
        'text',
        {
          name: t('defaultArticleName', lang),
          x: Math.round(prev.canvasW / 2 - 220),
          y: Math.round(prev.canvasH / 2 - 70),
          width: 440,
          height: 140,
          fontSize: 16,
          fontWeight: '400',
          lineHeight: 1.8,
          textAlign: lang === 'ar' ? 'right' : 'left',
          floatingText: true,
          textShadowEnabled: false,
          text: t('defaultArticleText', lang),
        },
        lang
      );
      return { ...prev, layers: [...prev.layers, l], selectedId: id, nextId: prev.nextId + 1 };
    });
    setActiveTab('tab-text');
  };

  const handleAddDivider = (style: 'solid' | 'glow') => {
    commitState((prev) => {
      const id = `layer_${prev.nextId}`;
      const l = createLayer(
        id,
        'divider',
        {
          name: style === 'glow' ? t('defaultDividerGlow', lang) : t('defaultDividerSolid', lang),
          x: Math.round(prev.canvasW / 2 - 180),
          y: Math.round(prev.canvasH / 2 - 6),
          width: 360,
          height: 12,
          dividerStyle: style,
          borderColor: style === 'glow' ? '#22d3ee' : 'rgba(255,255,255,0.4)',
          glowColor: '#22d3ee',
          shadowEnabled: style === 'glow',
          glowIntensity: style === 'glow' ? 70 : 0,
          shadowBlur: 18,
          borderWidth: 0,
        },
        lang
      );
      return { ...prev, layers: [...prev.layers, l], selectedId: id, nextId: prev.nextId + 1 };
    });
  };

  const handleAddQr = async (url: string) => {
    try {
      const src = await generateQrDataUrl(url, 260);
      commitState((prev) => {
        const id = `layer_${prev.nextId}`;
        const l = createLayer(
          id,
          'image',
          {
            name: t('defaultQrName', lang),
            src,
            x: Math.round(prev.canvasW / 2 - 70),
            y: Math.round(prev.canvasH / 2 - 70),
            width: 140,
            height: 140,
            borderRadius: 16,
            borderWidth: 4,
            borderColor: '#ffffff',
            glassCard: false,
            glossEnabled: false,
            shadowEnabled: true,
            glowIntensity: 25,
            shadowBlur: 24,
          },
          lang
        );
        return { ...prev, layers: [...prev.layers, l], selectedId: id, nextId: prev.nextId + 1 };
      });
      showToast(t('toastQrAdded', lang));
    } catch {
      showToast(t('toastQrFail', lang));
    }
  };

  const handleAddIcon = (iconClass: string, color: string) => {
    commitState((prev) => {
      const id = `layer_${prev.nextId}`;
      const l = createLayer(
        id,
        'icon',
        {
          name: t('defaultIconName', lang),
          x: Math.round(prev.canvasW / 2 - 36),
          y: Math.round(prev.canvasH / 2 - 36),
          width: 72,
          height: 72,
          iconClass,
          textColor: color,
          fontSize: 44,
          borderWidth: 0,
          glassCard: false,
          glossEnabled: false,
          shadowEnabled: false,
        },
        lang
      );
      return { ...prev, layers: [...prev.layers, l], selectedId: id, nextId: prev.nextId + 1 };
    });
  };

  const handleAddBadge = (label: string, bgColor: string) => {
    commitState((prev) => {
      const id = `layer_${prev.nextId}`;
      const l = createLayer(
        id,
        'text',
        {
          name: `${t('defaultBadge', lang)}: ${label}`,
          text: label,
          x: Math.round(prev.canvasW / 2 - 65),
          y: Math.round(prev.canvasH / 2 - 22),
          width: 130,
          height: 44,
          fontSize: 15,
          fontWeight: '800',
          textColor: '#ffffff',
          floatingText: false,
          textBgColor: bgColor,
          textBgOpacity: 95,
          borderRadius: 999,
          textShadowEnabled: false,
          shadowEnabled: true,
          glowColor: bgColor,
          glowIntensity: 45,
          shadowBlur: 20,
        },
        lang
      );
      return { ...prev, layers: [...prev.layers, l], selectedId: id, nextId: prev.nextId + 1 };
    });
  };

  const handleAddShape = (geoType: GeoShapeType, fillColor: string, hollow: boolean) => {
    const names: Record<GeoShapeType, string> = {
      rect: t('shapeRect', lang),
      circle: t('shapeCircle', lang),
      triangle: t('shapeTriangle', lang),
      diamond: t('shapeDiamond', lang),
      hexagon: t('shapeHexagon', lang),
      star: t('shapeStar', lang),
      heart: t('shapeHeart', lang),
      arrow: t('shapeArrow', lang),
    };
    commitState((prev) => {
      const id = `layer_${prev.nextId}`;
      const l = createLayer(
        id,
        'geo-shape',
        {
          name: `${hollow ? t('hollowShapePrefix', lang) : t('shapePrefix', lang)}${names[geoType]}`,
          geoType,
          fillColor: hollow ? 'transparent' : fillColor,
          borderColor: hollow ? fillColor : '#ffffff',
          borderWidth: hollow ? 4 : 0,
          borderRadius: geoType === 'circle' ? 999 : 16,
          x: Math.round(prev.canvasW / 2 - 75),
          y: Math.round(prev.canvasH / 2 - 75),
          width: geoType === 'arrow' ? 180 : 150,
          height: geoType === 'arrow' ? 100 : 150,
          glassCard: false,
          glossEnabled: false,
          shadowEnabled: true,
          shadowIntensity: 35,
          glowIntensity: 25,
          glowColor: fillColor,
          shadowBlur: 24,
          offsetY: 8,
        },
        lang
      );
      return { ...prev, layers: [...prev.layers, l], selectedId: id, nextId: prev.nextId + 1 };
    });
  };

  const handleLoadTemplate = async (kind: TemplateId) => {
    let qrDataUrl: string | undefined;
    try {
      qrDataUrl = await generateQrDataUrl('https://example.com', 220);
    } catch {
      qrDataUrl = undefined;
    }
    const tpl = buildTemplate(kind, qrDataUrl);
    setCanvasPreset(tpl.presetValue);
    setSelectedIds([]);
    fitCanvasZoom(tpl.canvasW, tpl.canvasH);
    commitState((prev) => ({
      ...prev,
      canvasW: tpl.canvasW,
      canvasH: tpl.canvasH,
      bgMode: tpl.bgMode,
      bgTransparent: tpl.bgTransparent ?? false,
      bgSolid: tpl.bgSolid ?? prev.bgSolid,
      bgAngle: tpl.bgAngle ?? prev.bgAngle,
      bgC1: tpl.bgC1,
      bgC2: tpl.bgC2,
      bgC3: tpl.bgC3,
      bgUseC3: tpl.bgUseC3,
      layers: tpl.layers,
      nextId: tpl.nextId,
      selectedId: null,
    }));
    showToast(t(tpl.toastKey as Parameters<typeof t>[0], lang));
  };

  const handleUploadImages = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    files.forEach((file, i) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const src = String(ev.target?.result || '');
        const img = new Image();
        img.onload = () => {
          const maxSide = 360;
          const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
          const w = Math.max(80, Math.round(img.width * scale));
          const h = Math.max(80, Math.round(img.height * scale));
          commitState((prev) => {
            const id = `layer_${prev.nextId}`;
            const l = createLayer(
              id,
              'image',
              {
                name: file.name.replace(/\.[^.]+$/, ''),
                src,
                x: Math.round(prev.canvasW / 2 - w / 2 + i * 24),
                y: Math.round(prev.canvasH / 2 - h / 2 + i * 24),
                width: w,
                height: h,
              },
              lang
            );
            return { ...prev, layers: [...prev.layers, l], selectedId: id, nextId: prev.nextId + 1 };
          });
        };
        img.src = src;
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
    showToast(`${t('toastUploadSuccess', lang)} (${files.length})`);
  };

  const handleAlign = (mode: AlignMode) => {
    const ids = selectedIds.length > 0 ? selectedIds : state.selectedId ? [state.selectedId] : [];
    if (!ids.length) {
      showToast(t('toastSelectLayer', lang));
      return;
    }
    commitState((prev) => ({
      ...prev,
      layers: prev.layers.map((l) =>
        ids.includes(l.id) ? alignLayerInCanvas(l, mode, prev.canvasW, prev.canvasH) : l
      ),
    }));
  };

  const handleApplyLayerPreset = (preset: 'floating' | 'neon') => {
    if (!state.selectedId) {
      showToast(t('toastSelectOneLayer', lang));
      return;
    }
    commitState((prev) => ({
      ...prev,
      layers: prev.layers.map((l) => {
        if (l.id !== prev.selectedId) return l;
        if (preset === 'floating') {
          return {
            ...l,
            rotateZ: -6,
            rotateY: 16,
            rotateX: 4,
            borderRadius: 30,
            glassCard: true,
            glassBlur: 18,
            glossEnabled: true,
            shadowEnabled: true,
            shadowIntensity: 65,
            glowIntensity: 45,
            glowColor: '#22d3ee',
            shadowBlur: 55,
            shadowSpread: 6,
            offsetY: 24,
          };
        }
        return {
          ...l,
          rotateZ: 0,
          rotateY: 0,
          rotateX: 0,
          borderWidth: 3,
          borderColor: '#f472b6',
          shadowEnabled: true,
          shadowIntensity: 55,
          glowIntensity: 90,
          glowColor: '#a855f7',
          shadowBlur: 75,
          shadowSpread: 14,
          offsetY: 0,
        };
      }),
    }));
  };

  const handleReorder = (dir: 'front' | 'back') => {
    commitState((prev) => {
      const idx = prev.layers.findIndex((l) => l.id === prev.selectedId);
      if (idx === -1) return prev;
      const nextLayers = [...prev.layers];
      const [item] = nextLayers.splice(idx, 1);
      if (dir === 'front') nextLayers.push(item);
      else nextLayers.unshift(item);
      return { ...prev, layers: nextLayers };
    });
  };

  const handleDuplicate = () => {
    const sel = state.layers.find((l) => l.id === state.selectedId);
    if (!sel) return;
    commitState((prev) => {
      const id = `layer_${prev.nextId}`;
      const copy: Layer = {
        ...JSON.parse(JSON.stringify(sel)),
        id,
        name: `${sel.name}${t('copySuffix', lang)}`,
        x: sel.x + 28,
        y: sel.y + 28,
        locked: false,
      };
      return { ...prev, layers: [...prev.layers, copy], selectedId: id, nextId: prev.nextId + 1 };
    });
  };

  const handleDelete = useCallback(() => {
    commitState((prev) => ({
      ...prev,
      layers: prev.layers.filter((l) => l.id !== prev.selectedId),
      selectedId: null,
    }));
    setSelectedIds([]);
  }, [commitState]);

  const handleCopyLayer = useCallback(() => {
    const sel = stateRef.current.layers.find((l) => l.id === stateRef.current.selectedId);
    if (!sel) return;
    clipboardLayerRef.current = JSON.parse(JSON.stringify(sel));
    showToast(`${t('ctxCopy', lang)}: ${sel.name}`);
  }, [lang, showToast]);

  const handlePasteLayer = useCallback(() => {
    if (!clipboardLayerRef.current) return;
    const base = clipboardLayerRef.current;
    commitState((prev) => {
      const id = `layer_${prev.nextId}`;
      const copy: Layer = {
        ...JSON.parse(JSON.stringify(base)),
        id,
        name: `${base.name.replace(/\s*(\(نسخة\)|\(Copy\)|\(Kopya\))$/, '')}${t('copySuffix', lang)}`,
        x: (base.x || 0) + 28,
        y: (base.y || 0) + 28,
        locked: false,
      };
      clipboardLayerRef.current = copy;
      return { ...prev, layers: [...prev.layers, copy], selectedId: id, nextId: prev.nextId + 1 };
    });
  }, [commitState, lang]);

  const handleToggleLock = (id?: string) => {
    const targetId = id || state.selectedId;
    if (!targetId) return;
    commitState((prev) => ({
      ...prev,
      layers: prev.layers.map((l) => (l.id === targetId ? { ...l, locked: !l.locked } : l)),
    }));
  };

  const handleToggleVisible = (id: string) => {
    commitState((prev) => ({
      ...prev,
      layers: prev.layers.map((l) => (l.id === id ? { ...l, visible: !l.visible } : l)),
    }));
  };

  const handleSwitchPage = (idx: number) => {
    if (idx === state.activePageIdx || idx < 0 || idx >= state.pages.length) return;
    setSelectedIds([]);
    commitState((prev) => {
      const savedPages = [...prev.pages];
      savedPages[prev.activePageIdx] = snapshotFromState(prev);
      const target = savedPages[idx];
      return {
        ...prev,
        pages: savedPages,
        activePageIdx: idx,
        layers: JSON.parse(JSON.stringify(target.layers || [])),
        bgMode: target.bgMode || prev.bgMode,
        bgTransparent: !!target.bgTransparent,
        bgSolid: target.bgSolid || prev.bgSolid,
        bgAngle: target.bgAngle ?? prev.bgAngle,
        bgC1: target.bgC1 || prev.bgC1,
        bgC2: target.bgC2 || prev.bgC2,
        bgC3: target.bgC3 || prev.bgC3,
        bgUseC3: target.bgUseC3 ?? prev.bgUseC3,
        bgNoise: target.bgNoise ?? prev.bgNoise,
        selectedId: null,
      };
    });
  };

  const handleAddPage = () => {
    setSelectedIds([]);
    commitState((prev) => {
      const savedPages = [...prev.pages];
      savedPages[prev.activePageIdx] = snapshotFromState(prev);
      const emptySnap: PageSnapshot = {
        layers: [],
        bgMode: prev.bgMode,
        bgTransparent: prev.bgTransparent,
        bgSolid: prev.bgSolid,
        bgAngle: prev.bgAngle,
        bgC1: prev.bgC1,
        bgC2: prev.bgC2,
        bgC3: prev.bgC3,
        bgUseC3: prev.bgUseC3,
        bgNoise: prev.bgNoise,
      };
      savedPages.push(emptySnap);
      return {
        ...prev,
        pages: savedPages,
        activePageIdx: savedPages.length - 1,
        layers: [],
        selectedId: null,
      };
    });
    showToast(`${t('pagePrefix', lang)} ${state.pages.length + 1}`);
  };

  const handleDeletePage = () => {
    if (state.pages.length <= 1) {
      showToast(t('toastSinglePage', lang));
      return;
    }
    setSelectedIds([]);
    commitState((prev) => {
      const savedPages = [...prev.pages];
      savedPages.splice(prev.activePageIdx, 1);
      const nextIdx = Math.max(0, prev.activePageIdx - 1);
      const p = savedPages[nextIdx];
      return {
        ...prev,
        pages: savedPages,
        activePageIdx: nextIdx,
        layers: JSON.parse(JSON.stringify(p.layers || [])),
        selectedId: null,
      };
    });
  };

  const handleCopyPage = () => {
    clipboardPageRef.current = snapshotFromState(state);
    showToast(`${t('copyPage', lang)} (${state.layers.length})`);
  };

  const handlePastePage = () => {
    if (!clipboardPageRef.current) {
      showToast(t('toastCopyPageFirst', lang));
      return;
    }
    const snap = clipboardPageRef.current;
    commitState((prev) => {
      let nextSeq = prev.nextId;
      const cloned: Layer[] = JSON.parse(JSON.stringify(snap.layers || [])).map((l: Layer) => ({
        ...l,
        id: `layer_${nextSeq++}`,
      }));
      return {
        ...prev,
        layers: cloned,
        nextId: nextSeq,
        bgMode: snap.bgMode,
        bgTransparent: snap.bgTransparent,
        bgSolid: snap.bgSolid,
        bgAngle: snap.bgAngle,
        bgC1: snap.bgC1,
        bgC2: snap.bgC2,
        bgC3: snap.bgC3,
        bgUseC3: snap.bgUseC3,
        bgNoise: snap.bgNoise,
        selectedId: null,
      };
    });
    setSelectedIds([]);
  };

  const handleNewProject = () => {
    const fresh = defaultState();
    fresh.pages = [snapshotFromState(fresh)];
    setSelectedIds([]);
    setCanvasPreset('1280x720');
    commitState(() => fresh);
    showToast(t('newBtn', lang));
  };

  const handleSaveJSON = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.download = 'glass-studio-project.json';
    a.href = URL.createObjectURL(blob);
    a.click();
    showToast(t('saveBtn', lang));
  };

  const handleLoadJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result)) as StudioState;
        if (!Array.isArray(parsed.layers)) throw new Error('Invalid');
        const hydrated: StudioState = {
          ...defaultState(),
          ...parsed,
          pages:
            Array.isArray(parsed.pages) && parsed.pages.length > 0
              ? parsed.pages
              : [snapshotFromState({ ...defaultState(), ...parsed })],
        };
        setSelectedIds([]);
        commitState(() => hydrated);
        showToast(t('openBtn', lang));
      } catch {
        showToast(t('toastInvalidProject', lang));
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleChangeCanvasPreset = (val: string) => {
    const dims = scaleCanvasPreset(val);
    if (!dims) return;
    setCanvasPreset(val);
    fitCanvasZoom(dims.canvasW, dims.canvasH);
    commitState((prev) => ({ ...prev, ...dims }));
  };

  const handleSaveNamedProject = async (name: string) => {
    const cur = stateRef.current;
    const pages = [...cur.pages];
    pages[cur.activePageIdx] = snapshotFromState(cur);
    const finalized: StudioState = { ...cur, pages };
    const id = `proj_${Date.now()}`;

    const record: SavedProjectRecord = {
      id,
      name,
      updatedAt: Date.now(),
      canvasW: cur.canvasW,
      canvasH: cur.canvasH,
      pagesCount: pages.length,
      state: finalized,
    };
    await saveNamedProject(record);
    const updatedList = await listSavedProjects();
    setSavedProjects(updatedList.length > 0 ? updatedList : [record]);
    showToast(t('toastProjectSaved', lang));

    // Generate preview thumbnail asynchronously without blocking project save
    const node = artboardRef.current;
    if (node) {
      window.setTimeout(async () => {
        const prevTransform = node.style.transform;
        node.style.transform = 'none';
        try {
          const thumbnail = await Promise.race([
            toPng(node, { pixelRatio: 0.22, skipFonts: true }),
            new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), 1500)),
          ]);
          if (thumbnail) {
            const withThumb: SavedProjectRecord = { ...record, thumbnail };
            await saveNamedProject(withThumb);
            const refreshed = await listSavedProjects();
            if (refreshed.length > 0) setSavedProjects(refreshed);
          }
        } catch {
          // Thumbnail optional
        } finally {
          node.style.transform = prevTransform;
        }
      }, 30);
    }
  };

  const handleLoadSavedProject = (record: SavedProjectRecord) => {
    const hydrated: StudioState = {
      ...defaultState(),
      ...record.state,
      pages:
        Array.isArray(record.state.pages) && record.state.pages.length > 0
          ? record.state.pages
          : [snapshotFromState({ ...defaultState(), ...record.state })],
    };
    setSelectedIds([]);
    setCanvasPreset(`${hydrated.canvasW}x${hydrated.canvasH}`);
    fitCanvasZoom(hydrated.canvasW, hydrated.canvasH);
    commitState(() => hydrated);
    setProjectsOpen(false);
    showToast(t('toastProjectLoaded', lang));
  };

  const handleDeleteSavedProject = async (id: string) => {
    await deleteNamedProject(id);
    setSavedProjects(await listSavedProjects());
    showToast(t('toastProjectDeleted', lang));
  };

  const handleSaveCustomPreset = async (name: string, width: number, height: number) => {
    const preset: CustomCanvasPreset = {
      id: `preset_${Date.now()}`,
      name,
      width,
      height,
    };
    await saveCustomPreset(preset);
    setCustomPresets(await listCustomPresets());
    const dims = scaleCustomCanvasDims(width, height);
    setCanvasPreset(`${width}x${height}`);
    fitCanvasZoom(dims.canvasW, dims.canvasH);
    commitState((prev) => ({ ...prev, ...dims }));
    showToast(t('toastPresetSaved', lang));
  };

  const handleApplyCustomPreset = (preset: CustomCanvasPreset) => {
    const dims = scaleCustomCanvasDims(preset.width, preset.height);
    setCanvasPreset(`${preset.width}x${preset.height}`);
    fitCanvasZoom(dims.canvasW, dims.canvasH);
    commitState((prev) => ({ ...prev, ...dims }));
    setProjectsOpen(false);
  };

  const handleDeleteCustomPreset = async (id: string) => {
    await deleteCustomPreset(id);
    setCustomPresets(await listCustomPresets());
    showToast(t('toastPresetDeleted', lang));
  };

  const handleOpenRetouch = () => {
    if (!selectedLayer || selectedLayer.type !== 'image' || !selectedLayer.src) {
      showToast(t('filtersEmpty', lang));
      return;
    }
    setRetouchOpen(true);
  };

  const handleOpenBgRemove = () => {
    if (!selectedLayer || selectedLayer.type !== 'image' || !selectedLayer.src) {
      showToast(t('filtersEmpty', lang));
      return;
    }
    setBgRemoveOpen(true);
  };

  const handleApplyRetouch = (layerId: string, dataUrl: string) => {
    commitState((prev) => ({
      ...prev,
      layers: prev.layers.map((l) => (l.id === layerId ? { ...l, src: dataUrl } : l)),
    }));
    showToast(t('retouchApply', lang));
  };

  const handleApplyBgRemove = (layerId: string, dataUrl: string) => {
    commitState((prev) => ({
      ...prev,
      layers: prev.layers.map((l) => (l.id === layerId ? { ...l, src: dataUrl } : l)),
    }));
    showToast(t('bgRemoveSuccess', lang));
  };

  const handlePickEyeDropper = async (prop: 'textColor') => {
    if (!window.EyeDropper) {
      showToast(t('toastNoDropper', lang));
      return;
    }
    try {
      const ed = new window.EyeDropper();
      const res = await ed.open();
      if (res?.sRGBHex) handleUpdateProp(prop, res.sRGBHex);
    } catch {
      // cancelled
    }
  };

  const handleExport = async (opts: {
    name: string;
    format: 'png' | 'jpeg' | 'webp' | 'pdf';
    scale: number;
    transparent: boolean;
    includeBleed: boolean;
    includeCropMarks: boolean;
    allPages: boolean;
  }) => {
    const node = artboardRef.current;
    if (!node) return;
    setExporting(true);
    const prevTransform = node.style.transform;
    const prevBg = node.style.background;
    node.style.transform = 'none';
    if (opts.transparent && opts.format !== 'jpeg' && opts.format !== 'pdf') {
      node.style.background = 'transparent';
    }

    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

    const snapshotBefore = stateRef.current;
    const origPages = [...snapshotBefore.pages];
    origPages[snapshotBefore.activePageIdx] = snapshotFromState(snapshotBefore);

    try {
      if (opts.format === 'pdf') {
        const pageImages: string[] = [];
        const indices =
          opts.allPages && origPages.length > 1
            ? origPages.map((_, i) => i)
            : [snapshotBefore.activePageIdx];

        for (const idx of indices) {
          if (idx !== stateRef.current.activePageIdx) {
            const p = origPages[idx];
            setState((prev) => ({
              ...prev,
              activePageIdx: idx,
              layers: JSON.parse(JSON.stringify(p.layers || [])),
              bgMode: p.bgMode,
              bgTransparent: p.bgTransparent,
              bgSolid: p.bgSolid,
              bgAngle: p.bgAngle,
              bgC1: p.bgC1,
              bgC2: p.bgC2,
              bgC3: p.bgC3,
              bgUseC3: p.bgUseC3,
              bgNoise: p.bgNoise,
              selectedId: null,
            }));
            await new Promise((r) =>
              requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 40)))
            );
            if (artboardRef.current) {
              artboardRef.current.style.transform = 'none';
            }
          }
          const pagePng = await toPng(node, { pixelRatio: opts.scale, cacheBust: true });
          pageImages.push(pagePng);
        }

        // Restore active page if we switched pages during multi-page export
        if (stateRef.current.activePageIdx !== snapshotBefore.activePageIdx) {
          setState(snapshotBefore);
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        }

        buildAndSavePdfFromPages(
          opts.name,
          pageImages,
          snapshotBefore.canvasW,
          snapshotBefore.canvasH,
          {
            includeBleed: opts.includeBleed,
            includeCropMarks: opts.includeCropMarks,
          }
        );
        showToast(t('pdfExportSuccess', lang));
        setExportOpen(false);
        return;
      }

      let dataUrl: string;
      const exportOpts = { pixelRatio: opts.scale, cacheBust: true };
      if (opts.format === 'jpeg') {
        dataUrl = await toJpeg(node, { ...exportOpts, quality: 0.95 });
      } else if (opts.format === 'webp') {
        const pngUrl = await toPng(node, exportOpts);
        const img = new Image();
        await new Promise<void>((res, rej) => {
          img.onload = () => res();
          img.onerror = rej;
          img.src = pngUrl;
        });
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        c.getContext('2d')?.drawImage(img, 0, 0);
        dataUrl = c.toDataURL('image/webp', 0.95);
      } else {
        dataUrl = await toPng(node, exportOpts);
      }
      const a = document.createElement('a');
      a.download = `${opts.name}.${opts.format === 'jpeg' ? 'jpg' : opts.format}`;
      a.href = dataUrl;
      a.click();
      showToast(t('exportConfirm', lang));
      setExportOpen(false);
    } catch {
      setState(snapshotBefore);
      showToast(t('toastExportFail', lang));
    } finally {
      node.style.transform = prevTransform;
      node.style.background = prevBg;
      setExporting(false);
    }
  };

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase() || '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      if (retouchOpen || bgRemoveOpen || projectsOpen || exportOpen) return;

      const isCtrl = e.ctrlKey || e.metaKey;
      if (isCtrl && e.code === 'KeyZ') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if (isCtrl && e.code === 'KeyY') {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (isCtrl && e.code === 'KeyC') {
        if (!stateRef.current.selectedId) return;
        e.preventDefault();
        handleCopyLayer();
        return;
      }
      if (isCtrl && e.code === 'KeyV') {
        if (!clipboardLayerRef.current) return;
        e.preventDefault();
        handlePasteLayer();
        return;
      }

      const sel = stateRef.current.layers.find((l) => l.id === stateRef.current.selectedId);
      if (!sel || sel.locked) return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        handleDelete();
        return;
      }
      const step = e.shiftKey ? 10 : 1;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        commitState((prev) => ({
          ...prev,
          layers: prev.layers.map((l) => (l.id === sel.id ? { ...l, x: l.x - step } : l)),
        }));
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        commitState((prev) => ({
          ...prev,
          layers: prev.layers.map((l) => (l.id === sel.id ? { ...l, x: l.x + step } : l)),
        }));
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        commitState((prev) => ({
          ...prev,
          layers: prev.layers.map((l) => (l.id === sel.id ? { ...l, y: l.y - step } : l)),
        }));
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        commitState((prev) => ({
          ...prev,
          layers: prev.layers.map((l) => (l.id === sel.id ? { ...l, y: l.y + step } : l)),
        }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    retouchOpen,
    bgRemoveOpen,
    projectsOpen,
    exportOpen,
    handleUndo,
    handleRedo,
    handleCopyLayer,
    handlePasteLayer,
    handleDelete,
    commitState,
  ]);

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden relative">
      {/* Subtle Ambient Orbs */}
      <div className="ambient-orb print-hide w-[480px] h-[480px] bg-[#9ee6cf] -top-40 -right-24" />
      <div className="ambient-orb print-hide w-[420px] h-[420px] bg-[#d6d5cf] -bottom-36 -left-24" />

      <StudioHeader
        lang={lang}
        canUndo={historyIdx > 0}
        canRedo={historyIdx < history.length - 1}
        canvasPreset={canvasPreset}
        customPresets={customPresets}
        showSafeMargin={showSafeMargin}
        showGrid={showGrid}
        onNewProject={handleNewProject}
        onOpenProjects={() => setProjectsOpen(true)}
        onSaveJSON={handleSaveJSON}
        onLoadJSON={handleLoadJSON}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onChangeCanvasPreset={handleChangeCanvasPreset}
        onToggleSafeMargin={() => setShowSafeMargin((v) => !v)}
        onToggleGrid={() => setShowGrid((v) => !v)}
        onOpenRetouch={handleOpenRetouch}
        onUploadImages={handleUploadImages}
        onChangeLanguage={handleChangeLanguage}
        onPrint={() => window.print()}
        onOpenExport={() => setExportOpen(true)}
        onToggleMobileSidebar={() => setMobileSidebarOpen((v) => !v)}
      />

      <div className="flex flex-1 overflow-hidden relative z-10">
        <InspectorSidebar
          lang={lang}
          activeTab={activeTab}
          state={state}
          selectedLayer={selectedLayer}
          selectedIds={selectedIds}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          onSelectTab={setActiveTab}
          onSelectLayer={handleSelectLayer}
          onAddText={handleAddText}
          onToggleVisible={handleToggleVisible}
          onToggleLock={handleToggleLock}
          onAlign={handleAlign}
          onApplyPreset={handleApplyLayerPreset}
          onGroupLayers={handleGroupLayers}
          onUngroupLayers={handleUngroupLayers}
          onLoadTemplate={handleLoadTemplate}
          onAddMenuItem={handleAddMenuItem}
          onAddArticle={handleAddArticle}
          onAddDivider={handleAddDivider}
          onAddQr={handleAddQr}
          onAddIcon={handleAddIcon}
          onAddBadge={handleAddBadge}
          onAddShape={handleAddShape}
          onUpdateProp={handleUpdateProp}
          onUpdateIconSize={handleUpdateIconSize}
          onUpdateGeoSize={handleUpdateGeoSize}
          onToggleGeoHollow={handleToggleGeoHollow}
          onResetPerspective={() =>
            commitState((prev) => ({
              ...prev,
              layers: prev.layers.map((l) =>
                l.id === prev.selectedId
                  ? { ...l, rotateZ: 0, rotateX: 0, rotateY: 0, perspective: 1000 }
                  : l
              ),
            }))
          }
          onResetFilters={() =>
            commitState((prev) => ({
              ...prev,
              layers: prev.layers.map((l) =>
                l.id === prev.selectedId
                  ? {
                      ...l,
                      brightness: 100,
                      contrast: 100,
                      saturate: 100,
                      filterBlur: 0,
                      grayscale: 0,
                      sepia: 0,
                      hueRotate: 0,
                    }
                  : l
              ),
            }))
          }
          onOpenRetouch={handleOpenRetouch}
          onOpenBgRemove={handleOpenBgRemove}
          onUpdateBg={(patch) => commitState((prev) => ({ ...prev, ...patch }))}
          onApplyBgPreset={(angle, c1, c2, c3) => {
            commitState((prev) => ({
              ...prev,
              bgMode: 'linear',
              bgTransparent: false,
              bgAngle: angle,
              bgC1: c1,
              bgC2: c2,
              bgC3: c3,
              bgUseC3: true,
            }));
          }}
          onPickEyeDropper={handlePickEyeDropper}
        />

        <CanvasStage
          lang={lang}
          state={state}
          selectedIds={selectedIds}
          canvasZoom={canvasZoom}
          showSafeMargin={showSafeMargin}
          showGrid={showGrid}
          artboardRef={artboardRef}
          exporting={exporting}
          onSelectLayer={handleSelectLayer}
          onMoveLayersBatchLive={handleMoveLayersBatchLive}
          onResizeLayerLive={handleResizeLayerLive}
          onCommitInlineText={handleCommitInlineText}
          onCommitHistory={handleCommitHistory}
          onSetZoom={(z) => setCanvasZoom(clampZoom(z))}
          onSwitchPage={handleSwitchPage}
          onAddPage={handleAddPage}
          onDeletePage={handleDeletePage}
          onCopyPage={handleCopyPage}
          onPastePage={handlePastePage}
          onOpenRetouch={handleOpenRetouch}
          onOpenBgRemove={handleOpenBgRemove}
          onReorder={handleReorder}
          onDuplicate={handleDuplicate}
          onToggleLock={() => handleToggleLock()}
          onDelete={handleDelete}
          onCopyLayer={handleCopyLayer}
          onPasteLayer={handlePasteLayer}
        />
      </div>

      <RetouchModal
        lang={lang}
        layer={selectedLayer}
        isOpen={retouchOpen}
        onClose={() => setRetouchOpen(false)}
        onApply={handleApplyRetouch}
        onToast={showToast}
      />

      <BgRemoveModal
        lang={lang}
        layer={selectedLayer}
        isOpen={bgRemoveOpen}
        onClose={() => setBgRemoveOpen(false)}
        onApply={handleApplyBgRemove}
        onToast={showToast}
      />

      <ProjectsModal
        lang={lang}
        isOpen={projectsOpen}
        projects={savedProjects}
        customPresets={customPresets}
        currentW={state.canvasW}
        currentH={state.canvasH}
        onClose={() => setProjectsOpen(false)}
        onSaveCurrentProject={handleSaveNamedProject}
        onLoadProject={handleLoadSavedProject}
        onDeleteProject={handleDeleteSavedProject}
        onSaveCustomPreset={handleSaveCustomPreset}
        onApplyCustomPreset={handleApplyCustomPreset}
        onDeleteCustomPreset={handleDeleteCustomPreset}
      />

      <ExportModal
        lang={lang}
        isOpen={exportOpen}
        exporting={exporting}
        pagesCount={Math.max(1, state.pages.length)}
        onClose={() => setExportOpen(false)}
        onExport={handleExport}
      />

      <OfflineIndicator lang={lang} />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="print-hide fixed top-[68px] left-1/2 -translate-x-1/2 z-[120] glass-panel px-5 py-2 rounded-full text-xs font-bold text-[#163329] border border-[#2f9a79]/45 shadow-xl whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
