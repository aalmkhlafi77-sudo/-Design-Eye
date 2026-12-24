import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Columns2,
  Eraser,
  Paintbrush,
  Pipette,
  RotateCcw,
  Scissors,
  ShieldCheck,
  Undo2,
  X,
} from 'lucide-react';
import { BgRemoveBrushMode, Language, Layer } from '../types/studio';
import { paintMaskBrush, removeBackgroundEdgeSafe, RgbColor } from '../utils/bgRemoval';
import { t } from '../utils/i18n';

interface BgRemoveModalProps {
  lang: Language;
  layer: Layer | null;
  isOpen: boolean;
  onClose: () => void;
  onApply: (layerId: string, dataUrl: string) => void;
  onToast: (msg: string) => void;
}

export const BgRemoveModal: React.FC<BgRemoveModalProps> = ({
  lang,
  layer,
  isOpen,
  onClose,
  onApply,
  onToast,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const originalDataRef = useRef<ImageData | null>(null);
  const userMaskRef = useRef<Int8Array | null>(null);
  const maskUndoRef = useRef<Int8Array[]>([]);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);

  const [brushMode, setBrushMode] = useState<BgRemoveBrushMode>('keep');
  const [brushSize, setBrushSize] = useState(24);
  const [tolerance, setTolerance] = useState(34);
  const [edgeSoftness, setEdgeSoftness] = useState(45);
  const [defringe, setDefringe] = useState(72);
  const [edgeProtection, setEdgeProtection] = useState(65);
  const [pickedBg, setPickedBg] = useState<RgbColor | null>(null);
  const [comparing, setComparing] = useState(false);
  const [undoCount, setUndoCount] = useState(0);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number; diameter: number } | null>(null);

  const renderPreview = useCallback(
    (forceOriginal = comparing) => {
      const canvas = canvasRef.current;
      const orig = originalDataRef.current;
      if (!canvas || !orig) return;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      if (forceOriginal) {
        ctx.putImageData(orig, 0, 0);
        return;
      }

      const result = removeBackgroundEdgeSafe(
        orig.data,
        orig.width,
        orig.height,
        {
          tolerance,
          edgeSoftness,
          defringe,
          edgeProtection,
          pickedBg,
        },
        userMaskRef.current || undefined
      );
      const nextImg = new ImageData(new Uint8ClampedArray(result.rgba), orig.width, orig.height);
      ctx.putImageData(nextImg, 0, 0);
    },
    [tolerance, edgeSoftness, defringe, edgeProtection, pickedBg, comparing]
  );

  useEffect(() => {
    if (!isOpen || !layer || !layer.src) return;
    originalDataRef.current = null;
    userMaskRef.current = null;
    maskUndoRef.current = [];
    setUndoCount(0);
    setComparing(false);
    setPickedBg(null);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      // Cap processing dimension at 960px for instant responsive edge-safe matting
      const maxDim = 960;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      canvas.width = w;
      canvas.height = h;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h);
      originalDataRef.current = data;
      userMaskRef.current = new Int8Array(w * h);

      const res = removeBackgroundEdgeSafe(data.data, w, h, {
        tolerance,
        edgeSoftness,
        defringe,
        edgeProtection,
        pickedBg: null,
      });
      ctx.putImageData(new ImageData(new Uint8ClampedArray(res.rgba), w, h), 0, 0);
    };
    img.onerror = () => onToast(t('bgRemoveFail', lang));
    img.src = layer.src;
  }, [isOpen, layer?.id, layer?.src]);

  useEffect(() => {
    if (!isOpen || !originalDataRef.current) return;
    renderPreview(comparing);
  }, [isOpen, tolerance, edgeSoftness, defringe, edgeProtection, pickedBg, comparing, renderPreview]);

  if (!isOpen || !layer) return null;

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
      visualScale: rect.width ? rect.width / canvas.width : 1,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (comparing) return;
    const orig = originalDataRef.current;
    const canvas = canvasRef.current;
    if (!orig || !canvas) return;
    const pt = getCoords(e);

    if (brushMode === 'pick') {
      const px = Math.max(0, Math.min(orig.width - 1, Math.round(pt.x)));
      const py = Math.max(0, Math.min(orig.height - 1, Math.round(pt.y)));
      const idx = (py * orig.width + px) * 4;
      setPickedBg({
        r: orig.data[idx],
        g: orig.data[idx + 1],
        b: orig.data[idx + 2],
      });
      setBrushMode('keep');
      return;
    }

    if (!userMaskRef.current) return;
    canvas.setPointerCapture(e.pointerId);
    maskUndoRef.current.push(new Int8Array(userMaskRef.current));
    if (maskUndoRef.current.length > 20) maskUndoRef.current.shift();
    setUndoCount(maskUndoRef.current.length);

    drawingRef.current = true;
    lastPtRef.current = { x: pt.x, y: pt.y };
    paintMaskBrush(
      userMaskRef.current,
      orig.width,
      orig.height,
      pt.x,
      pt.y,
      brushSize,
      brushMode === 'keep' ? 1 : -1
    );
    renderPreview(false);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCoords(e);
    setCursorPos({
      x: e.clientX,
      y: e.clientY,
      diameter: brushMode === 'pick' ? 16 : Math.max(8, brushSize * pt.visualScale * 2),
    });
    if (!drawingRef.current || comparing || !userMaskRef.current || !originalDataRef.current) return;
    const orig = originalDataRef.current;
    const val = brushMode === 'keep' ? 1 : -1;

    if (lastPtRef.current) {
      const dist = Math.hypot(pt.x - lastPtRef.current.x, pt.y - lastPtRef.current.y);
      const step = Math.max(3, brushSize * 0.35);
      if (dist >= step) {
        const steps = Math.ceil(dist / step);
        for (let s = 1; s <= steps; s++) {
          const ix = lastPtRef.current.x + ((pt.x - lastPtRef.current.x) * s) / steps;
          const iy = lastPtRef.current.y + ((pt.y - lastPtRef.current.y) * s) / steps;
          paintMaskBrush(userMaskRef.current, orig.width, orig.height, ix, iy, brushSize, val);
        }
        lastPtRef.current = { x: pt.x, y: pt.y };
        renderPreview(false);
      }
    }
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPtRef.current = null;
  };

  const handleUndo = () => {
    if (maskUndoRef.current.length === 0) return;
    userMaskRef.current = maskUndoRef.current.pop()!;
    setUndoCount(maskUndoRef.current.length);
    renderPreview(false);
  };

  const handleReset = () => {
    if (!originalDataRef.current) return;
    userMaskRef.current = new Int8Array(originalDataRef.current.width * originalDataRef.current.height);
    maskUndoRef.current = [];
    setUndoCount(0);
    setPickedBg(null);
    setTolerance(34);
    setEdgeSoftness(45);
    setDefringe(72);
    setEdgeProtection(65);
    setComparing(false);
  };

  const handleApply = () => {
    const orig = originalDataRef.current;
    if (!orig) return;
    const res = removeBackgroundEdgeSafe(
      orig.data,
      orig.width,
      orig.height,
      { tolerance, edgeSoftness, defringe, edgeProtection, pickedBg },
      userMaskRef.current || undefined
    );
    const outCanvas = document.createElement('canvas');
    outCanvas.width = orig.width;
    outCanvas.height = orig.height;
    const ctx = outCanvas.getContext('2d');
    if (!ctx) return;
    ctx.putImageData(new ImageData(new Uint8ClampedArray(res.rgba), orig.width, orig.height), 0, 0);
    onApply(layer.id, outCanvas.toDataURL('image/png'));
    onToast(t('bgRemoveSuccess', lang));
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('bgRemoveTitle', lang)}
      className="fixed inset-0 z-[95] bg-[#1a1f1e]/60 backdrop-blur-md flex flex-col p-3 lg:p-5"
    >
      <div className="glass-panel rounded-3xl flex flex-col flex-1 overflow-hidden border border-[#d6d5cf] bg-[#f4f4f1]">
        {/* Header */}
        <div className="px-4 py-2.5 border-b border-[#d6d5cf] flex items-center justify-between gap-3 shrink-0 bg-[#ecebe6]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#9ee6cf] to-[#2f9a79] flex items-center justify-center shadow-sm shrink-0">
              <Scissors className="w-4 h-4 text-[#163329]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-[#1f2927] truncate">{t('bgRemoveTitle', lang)}</h2>
              <p className="text-[10px] text-[#525c59] truncate">{t('bgRemoveSubtitle', lang)}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={undoCount === 0}
              onClick={handleUndo}
              className="glass-btn px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5"
            >
              <Undo2 className="w-3.5 h-3.5 text-[#0f766e]" />
              <span className="hidden sm:inline">{t('retouchUndo', lang)}</span>
            </button>
            <button
              type="button"
              onClick={() => setComparing((v) => !v)}
              aria-pressed={comparing}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 ${
                comparing ? 'glass-btn-active' : 'glass-btn'
              }`}
            >
              <Columns2 className="w-3.5 h-3.5 text-[#b45309]" />
              <span className="hidden sm:inline">{t('retouchCompare', lang)}</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="glass-btn px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 text-red-600"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t('reset', lang)}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('close', lang)}
              className="glass-btn w-8 h-8 rounded-xl flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          <div className="w-full md:w-80 shrink-0 p-3.5 border-b md:border-b-0 md:border-e border-[#d6d5cf] overflow-y-auto space-y-3 bg-[#ecebe6]">
            {/* Edge-Safe Sliders */}
            <div className="soft-card p-3 rounded-2xl space-y-3 bg-[#f4f4f1]">
              <div>
                <div className="flex justify-between text-xs mb-1 tabular-nums">
                  <span className="font-semibold">{t('bgTolerance', lang)}</span>
                  <span className="text-[#0f766e] font-bold">{tolerance}</span>
                </div>
                <input
                  type="range"
                  className="studio-slider"
                  min={10}
                  max={110}
                  value={tolerance}
                  onChange={(e) => setTolerance(Number(e.target.value))}
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1 tabular-nums">
                  <span className="font-semibold">{t('bgEdgeProtection', lang)}</span>
                  <span className="text-[#0f766e] font-bold">{edgeProtection}%</span>
                </div>
                <input
                  type="range"
                  className="studio-slider"
                  min={0}
                  max={100}
                  value={edgeProtection}
                  onChange={(e) => setEdgeProtection(Number(e.target.value))}
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1 tabular-nums">
                  <span className="font-semibold">{t('bgEdgeSoftness', lang)}</span>
                  <span className="text-[#6d28d9] font-bold">{edgeSoftness}%</span>
                </div>
                <input
                  type="range"
                  className="studio-slider"
                  min={0}
                  max={100}
                  value={edgeSoftness}
                  onChange={(e) => setEdgeSoftness(Number(e.target.value))}
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1 tabular-nums">
                  <span className="font-semibold">{t('bgDefringe', lang)}</span>
                  <span className="text-[#b45309] font-bold">{defringe}%</span>
                </div>
                <input
                  type="range"
                  className="studio-slider"
                  min={0}
                  max={100}
                  value={defringe}
                  onChange={(e) => setDefringe(Number(e.target.value))}
                />
              </div>
            </div>

            {/* Refinement Brushes */}
            <div className="soft-card p-3 rounded-2xl space-y-2.5 bg-[#f4f4f1]">
              <h3 className="text-xs font-extrabold text-[#0f766e] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{t('bgModeAuto', lang)}</span>
              </h3>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => setBrushMode('keep')}
                  aria-pressed={brushMode === 'keep'}
                  className={`py-2 px-1 rounded-xl text-[10px] font-bold flex flex-col items-center gap-1 ${
                    brushMode === 'keep' ? 'glass-btn-active' : 'glass-btn'
                  }`}
                >
                  <Paintbrush className="w-3.5 h-3.5 text-[#047857]" />
                  <span>{t('bgModeKeep', lang)}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBrushMode('erase')}
                  aria-pressed={brushMode === 'erase'}
                  className={`py-2 px-1 rounded-xl text-[10px] font-bold flex flex-col items-center gap-1 ${
                    brushMode === 'erase' ? 'glass-btn-active' : 'glass-btn'
                  }`}
                >
                  <Eraser className="w-3.5 h-3.5 text-[#be185d]" />
                  <span>{t('bgModeErase', lang)}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBrushMode('pick')}
                  aria-pressed={brushMode === 'pick'}
                  className={`py-2 px-1 rounded-xl text-[10px] font-bold flex flex-col items-center gap-1 ${
                    brushMode === 'pick' ? 'glass-btn-active' : 'glass-btn'
                  }`}
                >
                  <Pipette className="w-3.5 h-3.5 text-[#0369a1]" />
                  <span>{t('bgModePick', lang)}</span>
                </button>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1 tabular-nums">
                  <span className="font-semibold">{t('bgBrushSize', lang)}</span>
                  <span className="text-[#0f766e] font-bold">{brushSize}px</span>
                </div>
                <input
                  type="range"
                  className="studio-slider"
                  min={4}
                  max={80}
                  value={brushSize}
                  onChange={(e) => setBrushSize(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="pt-1 space-y-2">
              <button
                type="button"
                onClick={handleApply}
                className="w-full glass-btn-primary py-2.5 rounded-2xl text-sm font-bold flex items-center justify-center gap-2"
              >
                <Check className="w-4 h-4" />
                <span>{t('bgRemoveApply', lang)}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-full glass-btn py-2 rounded-2xl text-xs font-semibold"
              >
                {t('cancel', lang)}
              </button>
            </div>
          </div>

          <div className="flex-1 flex items-center justify-center p-4 overflow-auto relative checkerboard bg-[#e8e7e2]">
            <div className="relative inline-flex items-center justify-center">
              <canvas
                ref={canvasRef}
                data-testid="bg-remove-canvas"
                className="max-w-full max-h-[76vh] rounded-2xl shadow-xl border border-[#d6d5cf] cursor-none touch-none"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={() => {
                  setCursorPos(null);
                  handlePointerUp();
                }}
              />
              {comparing && (
                <div className="absolute top-3 right-3 px-3 py-1 rounded-full bg-amber-300 text-[#1f2927] text-xs font-extrabold shadow-lg">
                  {t('retouchOriginalBadge', lang)}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {cursorPos && (
        <div
          aria-hidden="true"
          className="fixed pointer-events-none border-[1.5px] border-white rounded-full -translate-x-1/2 -translate-y-1/2 z-[150]"
          style={{
            left: cursorPos.x,
            top: cursorPos.y,
            width: cursorPos.diameter,
            height: cursorPos.diameter,
            boxShadow:
              brushMode === 'keep'
                ? '0 0 0 1px rgba(0,0,0,0.6), 0 0 10px rgba(16,185,129,0.85)'
                : brushMode === 'erase'
                ? '0 0 0 1px rgba(0,0,0,0.6), 0 0 10px rgba(236,72,153,0.85)'
                : '0 0 0 1px rgba(0,0,0,0.6), 0 0 10px rgba(14,165,233,0.85)',
          }}
        />
      )}
    </div>
  );
};
