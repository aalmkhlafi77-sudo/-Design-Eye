import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ChevronsDown,
  ChevronsUp,
  ClipboardPaste,
  Copy,
  Lock,
  LockOpen,
  Minus,
  Plus,
  Scissors,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Language, Layer, StudioState } from '../types/studio';
import { t } from '../utils/i18n';
import {
  buildBackgroundCss,
  computeCurvedTextPath,
  computeSnapPosition,
  computeWrapperShadow,
  expandGroupSelection,
  getShapeStyles,
  hexToRgba,
  resizeLayerDims,
} from '../utils/studioMath';
import { GeoShapeSvg } from './GeoShapeSvg';
import { IconGlyph } from './IconGlyph';

interface CanvasStageProps {
  lang: Language;
  state: StudioState;
  selectedIds: string[];
  canvasZoom: number;
  showSafeMargin: boolean;
  showGrid: boolean;
  artboardRef: React.RefObject<HTMLDivElement | null>;
  exporting: boolean;
  onSelectLayer: (id: string | null, multi?: boolean) => void;
  onMoveLayersBatchLive: (updates: { id: string; x: number; y: number }[]) => void;
  onResizeLayerLive: (id: string, patch: Partial<Layer>) => void;
  onCommitInlineText: (id: string, text: string) => void;
  onCommitHistory: () => void;
  onSetZoom: (z: number) => void;
  onSwitchPage: (idx: number) => void;
  onAddPage: () => void;
  onDeletePage: () => void;
  onCopyPage: () => void;
  onPastePage: () => void;
  onOpenRetouch: () => void;
  onOpenBgRemove: () => void;
  onReorder: (dir: 'front' | 'back') => void;
  onDuplicate: () => void;
  onToggleLock: () => void;
  onDelete: () => void;
  onCopyLayer: () => void;
  onPasteLayer: () => void;
}

export const CanvasStage: React.FC<CanvasStageProps> = ({
  lang,
  state,
  selectedIds,
  canvasZoom,
  showSafeMargin,
  showGrid,
  artboardRef,
  exporting,
  onSelectLayer,
  onMoveLayersBatchLive,
  onResizeLayerLive,
  onCommitInlineText,
  onCommitHistory,
  onSetZoom,
  onSwitchPage,
  onAddPage,
  onDeletePage,
  onCopyPage,
  onPastePage,
  onOpenRetouch,
  onOpenBgRemove,
  onReorder,
  onDuplicate,
  onToggleLock,
  onDelete,
  onCopyLayer,
  onPasteLayer,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const [guideV, setGuideV] = useState<number | null>(null);
  const [guideH, setGuideH] = useState<number | null>(null);
  const [toolbarPos, setToolbarPos] = useState<{ top: number; left: number } | null>(null);
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number } | null>(null);
  const [editingLayerId, setEditingLayerId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState('');

  const selectedLayer = state.layers.find((l) => l.id === state.selectedId) || null;

  // Compute floating toolbar position above selected layer
  const updateToolbar = () => {
    if (!selectedLayer || exporting) {
      setToolbarPos(null);
      return;
    }
    const el = document.getElementById(selectedLayer.id);
    if (!el) {
      setToolbarPos(null);
      return;
    }
    const rect = el.getBoundingClientRect();
    const tbWidth = toolbarRef.current?.offsetWidth || 228;
    const top = Math.max(62, rect.top - 46);
    const left = Math.max(12, Math.min(window.innerWidth - tbWidth - 12, rect.left + rect.width / 2 - tbWidth / 2));
    setToolbarPos({ top, left });
  };

  useLayoutEffect(() => {
    updateToolbar();
  }, [
    selectedLayer?.id,
    selectedLayer?.x,
    selectedLayer?.y,
    selectedLayer?.width,
    selectedLayer?.height,
    selectedLayer?.rotateZ,
    canvasZoom,
    exporting,
    state.canvasW,
    state.canvasH,
  ]);

  useEffect(() => {
    const onResize = () => updateToolbar();
    const onScroll = () => updateToolbar();
    const stageEl = stageRef.current;
    window.addEventListener('resize', onResize);
    stageEl?.addEventListener('scroll', onScroll);
    return () => {
      window.removeEventListener('resize', onResize);
      stageEl?.removeEventListener('scroll', onScroll);
    };
  }, [selectedLayer?.id, canvasZoom]);

  // Ctrl + wheel zoom
  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        onSetZoom(canvasZoom + (e.deltaY < 0 ? 0.1 : -0.1));
      }
    };
    stageEl.addEventListener('wheel', onWheel, { passive: false });
    return () => stageEl.removeEventListener('wheel', onWheel);
  }, [canvasZoom, onSetZoom]);

  // Close context menu on outside click
  useEffect(() => {
    if (!ctxMenu) return;
    const close = () => setCtxMenu(null);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [ctxMenu]);

  const startDrag = (ev: React.PointerEvent, l: Layer) => {
    const startX = ev.clientX;
    const startY = ev.clientY;
    const origX = l.x;
    const origY = l.y;
    const zoom = canvasZoom || 1;
    let moved = false;

    const baseSeeds = selectedIds.includes(l.id) ? selectedIds : [l.id];
    const expandedIds = expandGroupSelection(state.layers, baseSeeds);
    const dragTargets = state.layers
      .filter((item) => expandedIds.includes(item.id) && !item.locked)
      .map((item) => ({ id: item.id, origX: item.x, origY: item.y }));

    const onMove = (e: PointerEvent) => {
      const dx = (e.clientX - startX) / zoom;
      const dy = (e.clientY - startY) / zoom;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) moved = true;
      const snapped = computeSnapPosition(
        origX + dx,
        origY + dy,
        l.width,
        l.height,
        state.canvasW,
        state.canvasH,
        8
      );
      const effectiveDx = snapped.x - origX;
      const effectiveDy = snapped.y - origY;
      setGuideV(snapped.guideV);
      setGuideH(snapped.guideH);
      onMoveLayersBatchLive(
        dragTargets.map((tItem) => ({
          id: tItem.id,
          x: Math.round(tItem.origX + effectiveDx),
          y: Math.round(tItem.origY + effectiveDy),
        }))
      );
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      setGuideV(null);
      setGuideH(null);
      if (moved) onCommitHistory();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startResize = (ev: React.PointerEvent, l: Layer) => {
    ev.stopPropagation();
    const startX = ev.clientX;
    const startY = ev.clientY;
    const origW = l.width;
    const origH = l.height;
    const origX = l.x;
    const zoom = canvasZoom || 1;

    const onMove = (e: PointerEvent) => {
      const dx = (e.clientX - startX) / zoom;
      const dy = (e.clientY - startY) / zoom;
      const next = resizeLayerDims(l, origX, origW, origH, dx, dy);
      onResizeLayerLive(l.id, next);
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      onCommitHistory();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleStageClick = (e: React.MouseEvent) => {
    if (
      e.target === stageRef.current ||
      (e.target as HTMLElement).id === 'artboard' ||
      (e.target as HTMLElement).id === 'layers-root'
    ) {
      onSelectLayer(null);
      setCtxMenu(null);
    }
  };

  const bgCss = buildBackgroundCss(state);
  const pagesCount = Math.max(1, state.pages.length);

  return (
    <div className="flex-1 relative overflow-hidden flex flex-col min-w-0">
      <main
        ref={stageRef}
        id="stage"
        onClick={handleStageClick}
        className="flex-1 relative overflow-auto flex p-6 pb-20"
      >
        {/* Scaled artboard wrapper uses margin:auto so tall A4 pages never clip at the top */}
        <div
          style={{
            width: Math.round(state.canvasW * canvasZoom),
            height: Math.round(state.canvasH * canvasZoom),
            flexShrink: 0,
            margin: 'auto',
          }}
          className="relative flex items-center justify-center"
        >
        <div
          ref={artboardRef}
          id="artboard"
          data-testid="artboard"
          data-layer-count={state.layers.length}
          data-zoom={canvasZoom}
          className={`relative rounded-2xl border border-black/10 shadow-2xl ${
            state.bgTransparent ? 'checkerboard' : ''
          }`}
          style={{
            width: state.canvasW,
            height: state.canvasH,
            flexShrink: 0,
            background: bgCss,
            transform: `scale(${canvasZoom})`,
            transformOrigin: 'center center',
          }}
        >
          {/* Noise Texture */}
          <div
            className="artboard-noise rounded-2xl"
            style={{ opacity: Number((state.bgNoise / 100).toFixed(2)) }}
          />

          {/* Grid Overlay */}
          {showGrid && !exporting && <div className="artboard-grid print-hide rounded-2xl" />}

          {/* Safe Margins Overlay */}
          {showSafeMargin && !exporting && (
            <div
              className="print-hide absolute inset-7 border-[1.5px] border-dashed border-cyan-400/70 rounded-lg pointer-events-none z-[9990]"
            />
          )}

          {/* Smart Center Guides */}
          {guideV !== null && !exporting && (
            <div
              className="smart-guide print-hide"
              style={{ width: '1.5px', top: 0, bottom: 0, left: guideV }}
            />
          )}
          {guideH !== null && !exporting && (
            <div
              className="smart-guide print-hide"
              style={{ height: '1.5px', left: 0, right: 0, top: guideH }}
            />
          )}

          {/* Layers Root */}
          <div id="layers-root" className="relative w-full h-full">
            {state.layers.map((l, idx) => {
              if (!l.visible) return null;
              const sh = getShapeStyles(l.shape, l.borderRadius);
              const isSelected = !exporting && l.id === state.selectedId;
              const isGroupPeer =
                !exporting &&
                !isSelected &&
                !!selectedLayer?.groupId &&
                l.groupId === selectedLayer.groupId;
              const isMulti =
                !exporting &&
                ((selectedIds.includes(l.id) && selectedIds.length > 1) || isGroupPeer);
              const isFloatingText = l.type === 'text' && l.floatingText;
              const isGeo = l.type === 'geo-shape';
              const isEditingThis = !exporting && editingLayerId === l.id && l.type === 'text';

              let geoFilter: string | undefined;
              if (isGeo && l.shadowEnabled) {
                const filters: string[] = [];
                if (l.shadowIntensity > 0) {
                  filters.push(
                    `drop-shadow(${l.offsetX || 0}px ${l.offsetY || 0}px ${Math.round(
                      (l.shadowBlur || 24) * 0.5
                    )}px rgba(0,0,0,${(l.shadowIntensity / 100).toFixed(2)}))`
                  );
                }
                if (l.glowIntensity > 0) {
                  filters.push(
                    `drop-shadow(0px 0px ${Math.round((l.shadowBlur || 24) * 0.5)}px ${hexToRgba(
                      l.glowColor || l.borderColor || '#22d3ee',
                      Number((l.glowIntensity / 100).toFixed(2))
                    )})`
                  );
                }
                geoFilter = filters.join(' ');
              }

              return (
                <div
                  key={l.id}
                  id={l.id}
                  data-testid={`layer-${l.type}`}
                  title={l.type === 'text' && !l.locked && !isEditingThis ? t('inlineEditHint', lang) : undefined}
                  className={`layer-wrapper ${isSelected ? 'selected' : ''} ${
                    isMulti ? 'multi-selected' : ''
                  } ${l.locked ? 'locked' : ''}`}
                  style={{
                    left: l.x,
                    top: l.y,
                    width: l.width,
                    height: l.height,
                    zIndex: idx + 1,
                    opacity: l.opacity / 100,
                    mixBlendMode: (l.blendMode || 'normal') as React.CSSProperties['mixBlendMode'],
                    borderRadius: isFloatingText ? '0px' : sh.br,
                    transform: `perspective(${l.perspective}px) rotateZ(${l.rotateZ}deg) rotateX(${l.rotateX}deg) rotateY(${l.rotateY}deg)`,
                    boxShadow: isFloatingText || isGeo ? 'none' : computeWrapperShadow(l),
                  }}
                  onPointerDown={(ev) => {
                    if (ev.button === 2) return;
                    if (isEditingThis) {
                      ev.stopPropagation();
                      return;
                    }
                    if ((ev.target as HTMLElement).classList.contains('resize-handle')) return;
                    ev.stopPropagation();
                    if (ev.shiftKey) {
                      onSelectLayer(l.id, true);
                      return;
                    }
                    if (!selectedIds.includes(l.id)) {
                      onSelectLayer(l.id, false);
                    }
                    if (!l.locked) {
                      startDrag(ev, l);
                    }
                  }}
                  onDoubleClick={(ev) => {
                    if (l.type === 'text' && !l.locked && !exporting) {
                      ev.stopPropagation();
                      onSelectLayer(l.id, false);
                      setEditingLayerId(l.id);
                      setDraftText(l.text || '');
                    }
                  }}
                  onContextMenu={(ev) => {
                    ev.preventDefault();
                    ev.stopPropagation();
                    onSelectLayer(l.id, false);
                    setCtxMenu({
                      x: Math.min(ev.clientX, window.innerWidth - 190),
                      y: Math.min(ev.clientY, window.innerHeight - 260),
                    });
                  }}
                >
                  <div
                    className="layer-inner"
                    style={{
                      overflow: isGeo || l.type === 'icon' || l.textCurved ? 'visible' : 'hidden',
                      clipPath: !isGeo && !isFloatingText && sh.clip !== 'none' ? sh.clip : undefined,
                      background:
                        !isGeo && !isFloatingText && l.glassCard && l.type !== 'text'
                          ? 'rgba(255, 255, 255, 0.09)'
                          : undefined,
                      backdropFilter:
                        !isGeo && !isFloatingText && l.glassCard && l.type !== 'text'
                          ? `blur(${l.glassBlur}px) saturate(140%)`
                          : undefined,
                      WebkitBackdropFilter:
                        !isGeo && !isFloatingText && l.glassCard && l.type !== 'text'
                          ? `blur(${l.glassBlur}px) saturate(140%)`
                          : undefined,
                      border:
                        !isGeo && !isFloatingText && l.borderWidth > 0 && l.type !== 'text'
                          ? `${l.borderWidth}px solid ${l.borderColor}`
                          : undefined,
                      filter: geoFilter,
                    }}
                  >
                    {l.type === 'image' && (
                      <img
                        src={l.src}
                        alt={l.name}
                        draggable={false}
                        referrerPolicy="no-referrer"
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: l.objectFit || 'cover',
                          objectPosition: `${l.objPosX ?? 50}% ${l.objPosY ?? 50}%`,
                          filter: `brightness(${l.brightness}%) contrast(${l.contrast}%) saturate(${l.saturate}%) blur(${l.filterBlur}px) grayscale(${l.grayscale}%) sepia(${l.sepia}%) hue-rotate(${l.hueRotate}deg)`,
                        }}
                      />
                    )}

                    {l.type === 'card' && (
                      <div className="w-full h-full flex flex-col items-center justify-center text-white/80 text-xs font-bold gap-2 p-4 text-center">
                        <Sparkles className="w-6 h-6 opacity-70" />
                        <span>{l.name}</span>
                      </div>
                    )}

                    {l.type === 'menu-item' && (
                      <div dir="rtl" className="w-full h-full flex items-center justify-between gap-3 px-5 py-3 text-right">
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-extrabold text-white truncate">
                            {l.menuTitle || 'اسم الطبق'}
                          </div>
                          <div className="text-[11px] text-slate-300 leading-relaxed line-clamp-2 mt-0.5">
                            {l.menuDesc || ''}
                          </div>
                        </div>
                        <div
                          className="shrink-0 px-3 py-1.5 rounded-xl font-extrabold text-sm bg-black/35 border border-white/15 tabular-nums"
                          style={{ color: l.menuPriceColor || '#22d3ee' }}
                        >
                          {l.menuPrice || '0 ر.س'}
                        </div>
                      </div>
                    )}

                    {l.type === 'divider' && (
                      <div className="w-full h-full flex items-center justify-center">
                        <div
                          style={{
                            width: '100%',
                            height: l.dividerStyle === 'glow' ? '3px' : '2px',
                            borderRadius: '999px',
                            background:
                              l.dividerStyle === 'glow'
                                ? `linear-gradient(90deg, transparent, ${l.glowColor || '#22d3ee'}, transparent)`
                                : l.borderColor || 'rgba(255,255,255,0.35)',
                          }}
                        />
                      </div>
                    )}

                    {l.type === 'icon' && (
                      <div className="w-full h-full flex items-center justify-center">
                        <IconGlyph
                          iconClass={l.iconClass}
                          color={l.textColor || '#ffffff'}
                          size={l.fontSize || 44}
                          shadow={
                            l.textShadowEnabled
                              ? `0 4px ${l.textShadowStrength || 16}px rgba(0,0,0,0.65)`
                              : undefined
                          }
                        />
                      </div>
                    )}

                    {l.type === 'geo-shape' && (
                      <GeoShapeSvg
                        geoType={l.geoType || 'rect'}
                        fill={l.fillColor || '#a855f7'}
                        stroke={l.borderColor || '#ffffff'}
                        strokeWidth={l.borderWidth || 0}
                      />
                    )}

                    {l.type === 'text' && isEditingThis ? (
                      <textarea
                        autoFocus
                        data-testid="inline-text-editor"
                        dir="auto"
                        value={draftText}
                        onChange={(e) => setDraftText(e.target.value)}
                        onBlur={() => {
                          onCommitInlineText(l.id, draftText);
                          setEditingLayerId(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            e.stopPropagation();
                            setEditingLayerId(null);
                          } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                            e.preventDefault();
                            onCommitInlineText(l.id, draftText);
                            setEditingLayerId(null);
                          }
                        }}
                        className="w-full h-full p-3 bg-transparent outline-none resize-none"
                        style={{
                          fontFamily: `'${l.fontFamily || 'Cairo'}', sans-serif`,
                          fontWeight: l.fontWeight || '700',
                          fontSize: `${l.fontSize || 32}px`,
                          letterSpacing: `${l.letterSpacing || 0}px`,
                          lineHeight: l.lineHeight || 1.3,
                          textAlign: l.textAlign || 'center',
                          color: l.textColor || '#ffffff',
                          backgroundColor: !l.floatingText
                            ? hexToRgba(l.textBgColor || '#0f172a', (l.textBgOpacity ?? 50) / 100)
                            : 'rgba(15, 23, 42, 0.25)',
                          borderRadius: !l.floatingText ? `${l.borderRadius || 0}px` : '8px',
                        }}
                      />
                    ) : (
                      l.type === 'text' && <TextLayerContent layer={l} />
                    )}

                    {l.glossEnabled && !isGeo && l.type !== 'icon' && !isFloatingText && (
                      <div
                        className="specular-gloss"
                        style={{ opacity: Number(((l.glossOpacity ?? 45) / 100).toFixed(2)) }}
                      />
                    )}
                  </div>

                  {isSelected && !l.locked && (
                    <div
                      className="resize-handle print-hide"
                      onPointerDown={(ev) => startResize(ev, l)}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Floating Mini Toolbar */}
      {toolbarPos && selectedLayer && !exporting && (
        <div
          ref={toolbarRef}
          className="print-hide fixed z-50 rounded-full px-3 py-1.5 flex items-center gap-1 bg-[#f4f4f1]/95 backdrop-blur-md border border-[#d6d5cf] shadow-xl"
          style={{ top: toolbarPos.top, left: toolbarPos.left }}
        >
          {selectedLayer.type === 'image' && (
            <button
              type="button"
              title={t('removeBg', lang)}
              aria-label={t('removeBgShort', lang)}
              onClick={onOpenBgRemove}
              className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[#9ee6cf] text-[#0f766e] transition-colors"
            >
              <Scissors className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            title={t('retouch', lang)}
            aria-label={t('retouch', lang)}
            onClick={onOpenRetouch}
            className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[#9ee6cf] text-[#b45309] transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title={t('ctxFront', lang)}
            aria-label={t('ctxFront', lang)}
            onClick={() => onReorder('front')}
            className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[#9ee6cf] text-[#1f2927] transition-colors"
          >
            <ChevronsUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title={t('ctxBack', lang)}
            aria-label={t('ctxBack', lang)}
            onClick={() => onReorder('back')}
            className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[#9ee6cf] text-[#1f2927] transition-colors"
          >
            <ChevronsDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title={t('ctxDuplicate', lang)}
            aria-label={t('ctxDuplicate', lang)}
            onClick={onDuplicate}
            className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[#9ee6cf] text-[#1f2927] transition-colors"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title={t('ctxLock', lang)}
            aria-label={t('ctxLock', lang)}
            onClick={onToggleLock}
            className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[#9ee6cf] text-[#1f2927] transition-colors"
          >
            {selectedLayer.locked ? (
              <Lock className="w-3.5 h-3.5 text-[#b45309]" />
            ) : (
              <LockOpen className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            title={t('ctxDelete', lang)}
            aria-label={t('ctxDelete', lang)}
            onClick={onDelete}
            className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-red-100 text-red-600 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Right-Click Context Menu */}
      {ctxMenu && (
        <div
          role="menu"
          className="print-hide fixed z-[140] min-w-[175px] rounded-2xl p-1.5 bg-[#f4f4f1]/98 backdrop-blur-md border border-[#d6d5cf] shadow-2xl space-y-0.5"
          style={{ left: ctxMenu.x, top: ctxMenu.y }}
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onCopyLayer();
              setCtxMenu(null);
            }}
            className="w-full text-start px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-[#1f2927] hover:bg-[#9ee6cf] flex items-center gap-2"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{t('ctxCopy', lang)}</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onPasteLayer();
              setCtxMenu(null);
            }}
            className="w-full text-start px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-[#1f2927] hover:bg-[#9ee6cf] flex items-center gap-2"
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
            <span>{t('ctxPaste', lang)}</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onDuplicate();
              setCtxMenu(null);
            }}
            className="w-full text-start px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-[#1f2927] hover:bg-[#9ee6cf] flex items-center gap-2"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{t('ctxDuplicate', lang)}</span>
          </button>
          <div className="h-px bg-[#d6d5cf] my-1" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onReorder('front');
              setCtxMenu(null);
            }}
            className="w-full text-start px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-[#1f2927] hover:bg-[#9ee6cf] flex items-center gap-2"
          >
            <ChevronsUp className="w-3.5 h-3.5" />
            <span>{t('ctxFront', lang)}</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onReorder('back');
              setCtxMenu(null);
            }}
            className="w-full text-start px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-[#1f2927] hover:bg-[#9ee6cf] flex items-center gap-2"
          >
            <ChevronsDown className="w-3.5 h-3.5" />
            <span>{t('ctxBack', lang)}</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onToggleLock();
              setCtxMenu(null);
            }}
            className="w-full text-start px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-[#1f2927] hover:bg-[#9ee6cf] flex items-center gap-2"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>{t('ctxLock', lang)}</span>
          </button>
          <div className="h-px bg-[#d6d5cf] my-1" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onDelete();
              setCtxMenu(null);
            }}
            className="w-full text-start px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-red-600 hover:bg-red-100 flex items-center gap-2"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{t('ctxDelete', lang)}</span>
          </button>
        </div>
      )}

      </main>

      {/* Bottom Zoom & Multi-Page Bar centered cleanly inside the canvas area */}
      <div className="print-hide absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#f4f4f1]/95 backdrop-blur-md border border-[#d6d5cf] shadow-lg max-w-[95%] overflow-x-auto">
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onSetZoom(canvasZoom - 0.1)}
            aria-label={t('zoomOut', lang)}
            title={t('zoomOut', lang)}
            className="glass-btn w-7 h-7 rounded-full flex items-center justify-center"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onSetZoom(1)}
            title={t('zoomReset', lang)}
            className="px-2 py-0.5 rounded-full text-[11px] font-bold text-[#1f2927] hover:bg-black/5 tabular-nums whitespace-nowrap"
          >
            {Math.round(canvasZoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => onSetZoom(canvasZoom + 0.1)}
            aria-label={t('zoomIn', lang)}
            title={t('zoomIn', lang)}
            className="glass-btn w-7 h-7 rounded-full flex items-center justify-center"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="h-4 w-px bg-[#d6d5cf] shrink-0" />

        <div className="flex items-center gap-1 shrink-0" data-testid="pages-bar">
          {Array.from({ length: pagesCount }).map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onSwitchPage(i)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors whitespace-nowrap tabular-nums ${
                i === state.activePageIdx
                  ? 'bg-[#9ee6cf] text-[#163329] border-[#2f9a79]'
                  : 'bg-[#e8e7e2] text-[#2d3130] border-[#d6d5cf] hover:bg-white'
              }`}
            >
              {t('pagePrefix', lang)} {i + 1}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onCopyPage}
            aria-label={t('copyPage', lang)}
            title={t('copyPage', lang)}
            className="glass-btn w-7 h-7 rounded-full flex items-center justify-center text-[#0369a1]"
          >
            <Copy className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={onPastePage}
            aria-label={t('pastePage', lang)}
            title={t('pastePage', lang)}
            className="glass-btn w-7 h-7 rounded-full flex items-center justify-center text-[#6d28d9]"
          >
            <ClipboardPaste className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={onAddPage}
            aria-label={t('addPage', lang)}
            title={t('addPage', lang)}
            className="glass-btn w-7 h-7 rounded-full flex items-center justify-center text-[#0f766e]"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onDeletePage}
            aria-label={t('deletePage', lang)}
            title={t('deletePage', lang)}
            className="glass-btn w-7 h-7 rounded-full flex items-center justify-center text-red-600"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
};

const TextLayerContent: React.FC<{ layer: Layer }> = ({ layer: l }) => {
  if (l.textCurved) {
    const { pathD, viewW, viewH } = computeCurvedTextPath(
      l.width,
      l.height,
      Number(l.textCurve ?? 120),
      Number(l.textCurveRadius ?? 110)
    );
    const pathId = `curve_${l.id}`;
    const gradId = `tg_${l.id}`;
    return (
      <div className="w-full h-full flex items-center justify-center p-3 overflow-visible">
        <svg viewBox={`0 0 ${viewW} ${viewH}`} className="w-full h-full overflow-visible">
          {l.textGradient && (
            <defs>
              <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={l.textGradC1 || '#fbbf24'} />
                <stop offset="100%" stopColor={l.textGradC2 || '#f43f5e'} />
              </linearGradient>
            </defs>
          )}
          <path id={pathId} d={pathD} fill="none" />
          <text
            fontFamily={`'${l.fontFamily || 'Cairo'}', sans-serif`}
            fontWeight={l.fontWeight || '700'}
            fontSize={l.fontSize || 28}
            fill={l.textGradient ? `url(#${gradId})` : l.textColor || '#ffffff'}
            textAnchor="middle"
            direction="rtl"
          >
            <textPath href={`#${pathId}`} startOffset="50%">
              {(l.text || '').replace(/\n/g, ' ')}
            </textPath>
          </text>
        </svg>
      </div>
    );
  }

  return (
    <div
      className="w-full h-full flex items-center justify-center p-3 overflow-hidden"
      style={{
        fontFamily: `'${l.fontFamily || 'Cairo'}', sans-serif`,
        fontWeight: l.fontWeight || '700',
        fontSize: `${l.fontSize || 32}px`,
        letterSpacing: `${l.letterSpacing || 0}px`,
        lineHeight: l.lineHeight || 1.3,
        textAlign: l.textAlign || 'center',
        whiteSpace: 'pre-wrap',
        backgroundImage: l.textGradient
          ? `linear-gradient(135deg, ${l.textGradC1 || '#fbbf24'}, ${l.textGradC2 || '#f43f5e'})`
          : undefined,
        WebkitBackgroundClip: l.textGradient ? 'text' : undefined,
        backgroundClip: l.textGradient ? 'text' : undefined,
        color: l.textGradient ? 'transparent' : l.textColor || '#ffffff',
        backgroundColor: !l.floatingText
          ? hexToRgba(l.textBgColor || '#0f172a', (l.textBgOpacity ?? 50) / 100)
          : undefined,
        borderRadius: !l.floatingText ? `${l.borderRadius || 0}px` : undefined,
        textShadow:
          l.textShadowEnabled && !l.textGradient
            ? `0 4px ${l.textShadowStrength || 16}px rgba(0,0,0,0.75)`
            : undefined,
      }}
    >
      {l.text || ''}
    </div>
  );
};
