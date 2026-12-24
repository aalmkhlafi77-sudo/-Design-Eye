import { AlignMode, BgMode, Language, Layer, LayerType, PageSnapshot, ShapeMask, StudioState } from '../types/studio';
import { t } from './i18n';

export const STORAGE_KEY = 'glass_photo_studio_pro_v1';

export function hexToRgba(hex: string | undefined, alpha = 1): string {
  if (!hex || typeof hex !== 'string') return `rgba(0, 0, 0, ${alpha})`;
  const trimmed = hex.trim();
  if (trimmed.startsWith('rgba(') || trimmed.startsWith('rgb(')) {
    return trimmed;
  }
  let c = trimmed.replace('#', '');
  if (c.length === 3) {
    c = c
      .split('')
      .map((x) => x + x)
      .join('');
  }
  if (c.length !== 6) return `rgba(0, 0, 0, ${alpha})`;
  const num = parseInt(c, 16);
  if (Number.isNaN(num)) return `rgba(0, 0, 0, ${alpha})`;
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
}

export function normalizeHexForInput(color: string | undefined, fallback = '#ffffff'): string {
  if (!color || typeof color !== 'string') return fallback;
  if (/^#[0-9a-fA-F]{6}$/.test(color.trim())) return color.trim();
  if (/^#[0-9a-fA-F]{3}$/.test(color.trim())) {
    const c = color.trim().slice(1);
    return `#${c[0]}${c[0]}${c[1]}${c[1]}${c[2]}${c[2]}`;
  }
  return fallback;
}

export function computeWrapperShadow(l: Layer): string {
  if (!l.shadowEnabled) return 'none';
  const sOp = (l.shadowIntensity / 100).toFixed(2);
  const gOp = (l.glowIntensity / 100).toFixed(2);
  const gCloseOp = Math.min(1, (l.glowIntensity / 100) * 0.85).toFixed(2);
  const parts: string[] = [];
  if (l.shadowIntensity > 0) {
    parts.push(
      `${l.offsetX}px ${l.offsetY}px ${l.shadowBlur}px ${(l.shadowSpread * 0.4).toFixed(1)}px rgba(0, 0, 0, ${sOp})`
    );
  }
  if (l.glowIntensity > 0) {
    parts.push(
      `0px 0px ${l.shadowBlur * 1.25}px ${l.shadowSpread}px ${hexToRgba(l.glowColor, Number(gOp))}`
    );
    parts.push(
      `0px 0px ${Math.max(12, l.shadowBlur * 0.4)}px ${Math.max(0, l.shadowSpread * 0.25)}px ${hexToRgba(
        l.glowColor,
        Number(gCloseOp)
      )}`
    );
  }
  return parts.length ? parts.join(', ') : 'none';
}

export function getShapeStyles(shape: ShapeMask, radius: number): { br: string; clip: string } {
  if (shape === 'circle') return { br: '50%', clip: 'circle(50% at 50% 50%)' };
  if (shape === 'oval') return { br: '50%', clip: 'ellipse(50% 42% at 50% 50%)' };
  if (shape === 'hexagon') {
    return { br: '0px', clip: 'polygon(25% 5%, 75% 5%, 100% 50%, 75% 95%, 25% 95%, 0% 50%)' };
  }
  if (shape === 'diamond') {
    return { br: '0px', clip: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)' };
  }
  return { br: `${radius}px`, clip: 'none' };
}

export function buildBackgroundCss(cfg: {
  bgMode: BgMode;
  bgTransparent: boolean;
  bgSolid: string;
  bgAngle: number;
  bgC1: string;
  bgC2: string;
  bgC3: string;
  bgUseC3: boolean;
}): string {
  if (cfg.bgTransparent) return 'transparent';
  if (cfg.bgMode === 'solid') return cfg.bgSolid;
  const colors = cfg.bgUseC3 ? `${cfg.bgC1}, ${cfg.bgC2}, ${cfg.bgC3}` : `${cfg.bgC1}, ${cfg.bgC2}`;
  if (cfg.bgMode === 'radial') {
    return `radial-gradient(circle at center, ${colors})`;
  }
  return `linear-gradient(${cfg.bgAngle}deg, ${colors})`;
}

export function clampZoom(val: number): number {
  return Math.max(0.25, Math.min(2.5, Number(val.toFixed(2))));
}

export function computeSnapPosition(
  rawX: number,
  rawY: number,
  width: number,
  height: number,
  canvasW: number,
  canvasH: number,
  threshold = 8
): { x: number; y: number; guideV: number | null; guideH: number | null } {
  const centerX = canvasW / 2;
  const centerY = canvasH / 2;
  let x = Math.round(rawX);
  let y = Math.round(rawY);
  let guideV: number | null = null;
  let guideH: number | null = null;

  if (Math.abs(x + width / 2 - centerX) < threshold) {
    x = Math.round(centerX - width / 2);
    guideV = centerX;
  }
  if (Math.abs(y + height / 2 - centerY) < threshold) {
    y = Math.round(centerY - height / 2);
    guideH = centerY;
  }
  return { x, y, guideV, guideH };
}

export function alignLayerInCanvas(
  l: Layer,
  mode: AlignMode,
  canvasW: number,
  canvasH: number
): Layer {
  if (l.locked) return l;
  const next = { ...l };
  if (mode === 'left') next.x = 0;
  if (mode === 'centerX') next.x = Math.round((canvasW - l.width) / 2);
  if (mode === 'right') next.x = Math.round(canvasW - l.width);
  if (mode === 'top') next.y = 0;
  if (mode === 'centerY') next.y = Math.round((canvasH - l.height) / 2);
  if (mode === 'bottom') next.y = Math.round(canvasH - l.height);
  return next;
}

export function resizeLayerDims(
  l: Layer,
  origX: number,
  origW: number,
  origH: number,
  dx: number,
  dy: number
): { x: number; width: number; height: number; fontSize?: number } {
  const minW = l.type === 'icon' || l.type === 'geo-shape' ? 8 : 40;
  const minH = l.type === 'icon' || l.type === 'geo-shape' ? 8 : 24;
  let nw = Math.max(minW, Math.round(origW - dx));
  let nh = Math.max(minH, Math.round(origH + dy));
  let fontSize: number | undefined;

  if (l.type === 'icon') {
    const side = Math.max(12, Math.round((nw + nh) / 2));
    nw = side;
    nh = side;
    fontSize = Math.max(8, Math.round(side * 0.72));
  } else if (l.type === 'geo-shape' && l.geoType !== 'rect') {
    const ratio = origH && origW ? origH / origW : 1;
    nh = Math.max(8, Math.round(nw * ratio));
  }

  return {
    x: origX + (origW - nw),
    width: nw,
    height: nh,
    ...(fontSize !== undefined ? { fontSize } : {}),
  };
}

export function createLayer(
  id: string,
  type: LayerType,
  overrides: Partial<Layer> = {},
  lang: Language = 'ar'
): Layer {
  return {
    id,
    type,
    name:
      type === 'image'
        ? t('defaultImgName', lang)
        : type === 'text'
        ? t('defaultTextName', lang)
        : t('defaultCardName', lang),
    x: 120,
    y: 120,
    width: 260,
    height: 300,
    rotateZ: 0,
    rotateX: 0,
    rotateY: 0,
    perspective: 1000,
    opacity: 100,
    blendMode: 'normal',
    shape: 'rect',
    borderRadius: 24,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.35)',
    glassCard: true,
    glassBlur: 16,
    glossEnabled: true,
    glossOpacity: 40,
    shadowEnabled: true,
    shadowIntensity: 55,
    glowIntensity: 35,
    glowColor: '#22d3ee',
    shadowBlur: 38,
    shadowSpread: 4,
    offsetX: 0,
    offsetY: 18,
    brightness: 100,
    contrast: 100,
    saturate: 100,
    filterBlur: 0,
    grayscale: 0,
    sepia: 0,
    hueRotate: 0,
    fontFamily: 'Cairo',
    fontWeight: '700',
    fontSize: 32,
    textColor: '#ffffff',
    letterSpacing: 0,
    lineHeight: 1.3,
    textAlign: 'center',
    floatingText: true,
    textBgColor: '#0f172a',
    textBgOpacity: 50,
    textShadowEnabled: true,
    textShadowStrength: 16,
    visible: true,
    locked: false,
    ...overrides,
  };
}

export function snapshotFromState(state: StudioState): PageSnapshot {
  return {
    layers: JSON.parse(JSON.stringify(state.layers)),
    bgMode: state.bgMode,
    bgTransparent: state.bgTransparent,
    bgSolid: state.bgSolid,
    bgAngle: state.bgAngle,
    bgC1: state.bgC1,
    bgC2: state.bgC2,
    bgC3: state.bgC3,
    bgUseC3: state.bgUseC3,
    bgNoise: state.bgNoise,
  };
}

export function defaultState(): StudioState {
  return {
    layers: [],
    selectedId: null,
    nextId: 1,
    canvasW: 1020,
    canvasH: 574,
    bgMode: 'linear',
    bgTransparent: false,
    bgSolid: '#140f2c',
    bgAngle: 135,
    bgC1: '#0f0c29',
    bgC2: '#302b63',
    bgC3: '#0e7490',
    bgUseC3: true,
    bgNoise: 12,
    pages: [],
    activePageIdx: 0,
  };
}

export function seedDefaultState(lang: Language = 'ar'): StudioState {
  const s = defaultState();
  const layers = [
    createLayer(
      'layer_1',
      'card',
      {
        name: t('defaultCyanCardName', lang),
        x: 90,
        y: 110,
        width: 250,
        height: 320,
        rotateZ: -6,
        rotateY: 14,
        glowColor: '#22d3ee',
        glowIntensity: 48,
        shadowBlur: 48,
      },
      lang
    ),
    createLayer(
      'layer_2',
      'card',
      {
        name: t('defaultPurpleCardName', lang),
        x: 300,
        y: 140,
        width: 250,
        height: 320,
        rotateZ: 4,
        rotateY: -10,
        glowColor: '#a855f7',
        glowIntensity: 48,
        shadowBlur: 48,
      },
      lang
    ),
    createLayer(
      'layer_3',
      'text',
      {
        name: t('defaultMainTitleName', lang),
        text: t('defaultMainTitleText', lang),
        x: 570,
        y: 210,
        width: 390,
        height: 150,
        fontSize: 34,
        fontWeight: '800',
        floatingText: true,
        textShadowEnabled: true,
      },
      lang
    ),
  ];
  s.layers = layers;
  s.nextId = 4;
  s.pages = [snapshotFromState(s)];
  return s;
}

export function computeCurvedTextPath(
  width: number,
  height: number,
  angleDeg: number,
  radius: number
): { pathD: string; viewW: number; viewH: number } {
  const r = Math.max(35, radius);
  const viewW = Math.max(r * 2 + 60, width || 280);
  const viewH = Math.max(r * 2 + 60, height || 280);
  const cx = viewW / 2;
  const cy = viewH / 2;

  let pathD = '';
  if (Math.abs(angleDeg) >= 355) {
    const sweep = angleDeg >= 0 ? 1 : 0;
    pathD = `M ${cx} ${cy - r} A ${r} ${r} 0 1 ${sweep} ${cx} ${cy + r} A ${r} ${r} 0 1 ${sweep} ${cx} ${cy - r}`;
  } else if (Math.abs(angleDeg) < 2) {
    pathD = `M ${cx - r} ${cy} L ${cx + r} ${cy}`;
  } else {
    const rad = (Math.abs(angleDeg) * Math.PI) / 180;
    const half = rad / 2;
    const isTop = angleDeg > 0;
    const x1 = cx + r * Math.sin(-half);
    const y1 = isTop ? cy - r * Math.cos(half) : cy + r * Math.cos(half);
    const x2 = cx + r * Math.sin(half);
    const y2 = y1;
    const largeArc = Math.abs(angleDeg) > 180 ? 1 : 0;
    const sweep = isTop ? 1 : 0;
    pathD = `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} ${sweep} ${x2.toFixed(2)} ${y2.toFixed(2)}`;
  }
  return { pathD, viewW, viewH };
}

export function scaleCanvasPreset(preset: string): { canvasW: number; canvasH: number } | null {
  const parts = preset.split('x').map(Number);
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  const [w, h] = parts;
  const scale = Math.min(1, 1020 / w, 900 / h);
  return {
    canvasW: Math.round(w * scale),
    canvasH: Math.round(h * scale),
  };
}

export function scaleCustomCanvasDims(w: number, h: number): { canvasW: number; canvasH: number } {
  const safeW = Math.max(120, Math.min(8000, Math.round(w)));
  const safeH = Math.max(120, Math.min(8000, Math.round(h)));
  const scale = Math.min(1, 1020 / safeW, 900 / safeH);
  return {
    canvasW: Math.round(safeW * scale),
    canvasH: Math.round(safeH * scale),
  };
}

/**
 * Given seed layer IDs, returns all layer IDs belonging to any shared groupId plus the seeds.
 */
export function expandGroupSelection(layers: Layer[], seedIds: string[]): string[] {
  const seedSet = new Set(seedIds);
  const groupIds = new Set<string>();
  for (const l of layers) {
    if (seedSet.has(l.id) && l.groupId) {
      groupIds.add(l.groupId);
    }
  }
  if (groupIds.size === 0) return Array.from(seedSet);
  const result = new Set(seedSet);
  for (const l of layers) {
    if (l.groupId && groupIds.has(l.groupId)) {
      result.add(l.id);
    }
  }
  return Array.from(result);
}

export function groupLayersByIds(layers: Layer[], ids: string[], groupId: string): Layer[] {
  if (ids.length < 2) return layers;
  const target = new Set(expandGroupSelection(layers, ids));
  return layers.map((l) => (target.has(l.id) ? { ...l, groupId } : l));
}

export function ungroupLayersByIds(layers: Layer[], ids: string[]): Layer[] {
  const target = new Set(expandGroupSelection(layers, ids));
  return layers.map((l) => {
    if (!target.has(l.id)) return l;
    const copy = { ...l };
    delete copy.groupId;
    return copy;
  });
}

export function moveLayersByDelta(
  layers: Layer[],
  ids: string[],
  dx: number,
  dy: number
): Layer[] {
  const target = new Set(ids);
  return layers.map((l) =>
    target.has(l.id) && !l.locked ? { ...l, x: Math.round(l.x + dx), y: Math.round(l.y + dy) } : l
  );
}

/**
 * Allows only safe image URLs/data URIs (blocking javascript:, vbscript:, data:text/html, etc.).
 */
export function sanitizeMediaSrc(src: unknown): string | undefined {
  if (typeof src !== 'string') return undefined;
  const trimmed = src.trim();
  if (!trimmed) return undefined;
  if (/^data:image\/(png|jpeg|jpg|webp|gif|bmp|avif|svg\+xml)(;|,)/i.test(trimmed)) {
    return trimmed;
  }
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function sanitizeLayerArray(rawLayers: unknown, lang: Language = 'ar'): Layer[] {
  if (!Array.isArray(rawLayers)) return [];
  const clean: Layer[] = [];
  for (let i = 0; i < rawLayers.length; i++) {
    const item = rawLayers[i];
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const rec = item as Record<string, unknown>;
    const safeType = typeof rec.type === 'string' ? (rec.type as LayerType) : 'card';
    const safeId = typeof rec.id === 'string' && rec.id.trim() ? rec.id.trim() : `layer_${i + 1}`;
    const base = createLayer(safeId, safeType, {}, lang);
    const merged: Layer = {
      ...base,
      ...(Object.fromEntries(
        Object.entries(rec).filter(([k]) => k !== '__proto__' && k !== 'constructor' && k !== 'prototype')
      ) as Partial<Layer>),
      id: safeId,
      type: safeType,
    };
    if (safeType === 'image' || rec.src !== undefined) {
      merged.src = sanitizeMediaSrc(rec.src);
    }
    clean.push(merged);
  }
  return clean;
}

/**
 * Validates and sanitizes an untrusted JSON project object before loading it into studio state.
 */
export function sanitizeImportedProjectState(raw: unknown, lang: Language = 'ar'): StudioState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Invalid project file');
  }
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.layers)) {
    throw new Error('Invalid project layers');
  }
  const base = defaultState();
  const safeCanvasW =
    typeof obj.canvasW === 'number' && Number.isFinite(obj.canvasW)
      ? Math.max(120, Math.min(8000, Math.round(obj.canvasW)))
      : base.canvasW;
  const safeCanvasH =
    typeof obj.canvasH === 'number' && Number.isFinite(obj.canvasH)
      ? Math.max(120, Math.min(8000, Math.round(obj.canvasH)))
      : base.canvasH;

  const cleanLayers = sanitizeLayerArray(obj.layers, lang);
  const rawPages = Array.isArray(obj.pages) ? obj.pages : [];
  const cleanPages: PageSnapshot[] = rawPages
    .filter((p): p is Record<string, unknown> => !!p && typeof p === 'object' && !Array.isArray(p))
    .map((p) => ({
      layers: sanitizeLayerArray(p.layers, lang),
      bgMode: p.bgMode === 'solid' || p.bgMode === 'linear' || p.bgMode === 'radial' ? p.bgMode : base.bgMode,
      bgTransparent: Boolean(p.bgTransparent),
      bgSolid: typeof p.bgSolid === 'string' ? p.bgSolid : base.bgSolid,
      bgAngle: typeof p.bgAngle === 'number' && Number.isFinite(p.bgAngle) ? p.bgAngle : base.bgAngle,
      bgC1: typeof p.bgC1 === 'string' ? p.bgC1 : base.bgC1,
      bgC2: typeof p.bgC2 === 'string' ? p.bgC2 : base.bgC2,
      bgC3: typeof p.bgC3 === 'string' ? p.bgC3 : base.bgC3,
      bgUseC3: typeof p.bgUseC3 === 'boolean' ? p.bgUseC3 : base.bgUseC3,
      bgNoise: typeof p.bgNoise === 'number' && Number.isFinite(p.bgNoise) ? p.bgNoise : base.bgNoise,
    }));

  const hydrated: StudioState = {
    ...base,
    layers: cleanLayers,
    selectedId: typeof obj.selectedId === 'string' ? obj.selectedId : null,
    nextId:
      typeof obj.nextId === 'number' && Number.isFinite(obj.nextId) && obj.nextId > 0
        ? Math.round(obj.nextId)
        : cleanLayers.length + 1,
    canvasW: safeCanvasW,
    canvasH: safeCanvasH,
    bgMode: obj.bgMode === 'solid' || obj.bgMode === 'linear' || obj.bgMode === 'radial' ? obj.bgMode : base.bgMode,
    bgTransparent: Boolean(obj.bgTransparent),
    bgSolid: typeof obj.bgSolid === 'string' ? obj.bgSolid : base.bgSolid,
    bgAngle: typeof obj.bgAngle === 'number' && Number.isFinite(obj.bgAngle) ? obj.bgAngle : base.bgAngle,
    bgC1: typeof obj.bgC1 === 'string' ? obj.bgC1 : base.bgC1,
    bgC2: typeof obj.bgC2 === 'string' ? obj.bgC2 : base.bgC2,
    bgC3: typeof obj.bgC3 === 'string' ? obj.bgC3 : base.bgC3,
    bgUseC3: typeof obj.bgUseC3 === 'boolean' ? obj.bgUseC3 : base.bgUseC3,
    bgNoise: typeof obj.bgNoise === 'number' && Number.isFinite(obj.bgNoise) ? obj.bgNoise : base.bgNoise,
    pages: cleanPages,
    activePageIdx: 0,
  };

  if (hydrated.pages.length === 0) {
    hydrated.pages = [snapshotFromState(hydrated)];
  }
  const rawIdx = typeof obj.activePageIdx === 'number' && Number.isFinite(obj.activePageIdx) ? Math.round(obj.activePageIdx) : 0;
  hydrated.activePageIdx = Math.max(0, Math.min(hydrated.pages.length - 1, rawIdx));

  return hydrated;
}

