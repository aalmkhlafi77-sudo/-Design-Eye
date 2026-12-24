import React, { useEffect, useRef, useState } from 'react';
import { Bandage, Check, Columns2, Feather, RotateCcw, Sparkles, Sun, Undo2, X } from 'lucide-react';
import { Language, Layer, RetouchMode } from '../types/studio';
import { t } from '../utils/i18n';
import { applyRetouchDabToPatch } from '../utils/retouchAlgorithms';

interface RetouchModalProps {
  lang: Language;
  layer: Layer | null;
  isOpen: boolean;
  onClose: () => void;
  onApply: (layerId: string, dataUrl: string) => void;
  onToast: (msg: string) => void;
}

export const RetouchModal: React.FC<RetouchModalProps> = ({
  lang,
  layer,
  isOpen,
  onClose,
  onApply,
  onToast,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const originalDataRef = useRef<ImageData | null>(null);
  const workingDataRef = useRef<ImageData | null>(null);
  const undoStackRef = useRef<ImageData[]>([]);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);

  const [mode, setMode] = useState<RetouchMode>('smooth');
  const [size, setSize] = useState(32);
  const [strength, setStrength] = useState(45);
  const [feather, setFeather] = useState(65);
  const [comparing, setComparing] = useState(false);
  const [undoCount, setUndoCount] = useState(0);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number; diameter: number } | null>(null);

  useEffect(() => {
    if (!isOpen || !layer || !layer.src) return;
    undoStackRef.current = [];
    workingDataRef.current = null;
    setUndoCount(0);
    setComparing(false);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      const maxDim = 1280;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      canvas.width = w;
      canvas.height = h;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      originalDataRef.current = ctx.getImageData(0, 0, w, h);
    };
    img.onerror = () => onToast(t('toastRetouchFail', lang));
    img.src = layer.src;
  }, [isOpen, layer?.id, layer?.src]);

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

  const applyDabAt = (cx: number, cy: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const r = Math.max(3, Math.round(size));
    const x0 = Math.max(0, Math.floor(cx - r));
    const y0 = Math.max(0, Math.floor(cy - r));
    const x1 = Math.min(canvas.width, Math.ceil(cx + r));
    const y1 = Math.min(canvas.height, Math.ceil(cy + r));
    const w = x1 - x0;
    const h = y1 - y0;
    if (w <= 0 || h <= 0) return;

    const imgData = ctx.getImageData(x0, y0, w, h);
    applyRetouchDabToPatch(imgData.data, x0, y0, {
      width: w,
      height: h,
      cx,
      cy,
      radius: r,
      strength,
      feather,
      mode,
    });
    ctx.putImageData(imgData, x0, y0);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (comparing) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx) return;

    canvas.setPointerCapture(e.pointerId);
    undoStackRef.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    if (undoStackRef.current.length > 20) undoStackRef.current.shift();
    setUndoCount(undoStackRef.current.length);

    drawingRef.current = true;
    const pt = getCoords(e);
    lastPointRef.current = { x: pt.x, y: pt.y };
    applyDabAt(pt.x, pt.y);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCoords(e);
    setCursorPos({
      x: e.clientX,
      y: e.clientY,
      diameter: Math.max(8, size * pt.visualScale * 2),
    });
    if (!drawingRef.current || comparing) return;

    if (lastPointRef.current) {
      const dist = Math.hypot(pt.x - lastPointRef.current.x, pt.y - lastPointRef.current.y);
      const step = Math.max(4, size * 0.35);
      if (dist >= step) {
        const steps = Math.ceil(dist / step);
        for (let s = 1; s <= steps; s++) {
          const ix = lastPointRef.current.x + ((pt.x - lastPointRef.current.x) * s) / steps;
          const iy = lastPointRef.current.y + ((pt.y - lastPointRef.current.y) * s) / steps;
          applyDabAt(ix, iy);
        }
        lastPointRef.current = { x: pt.x, y: pt.y };
      }
    } else {
      applyDabAt(pt.x, pt.y);
      lastPointRef.current = { x: pt.x, y: pt.y };
    }
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPointRef.current = null;
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!ctx || undoStackRef.current.length === 0) return;
    const prev = undoStackRef.current.pop()!;
    ctx.putImageData(prev, 0, 0);
    setUndoCount(undoStackRef.current.length);
  };

  const handleReset = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx || !originalDataRef.current) return;
    undoStackRef.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    setUndoCount(undoStackRef.current.length);
    ctx.putImageData(originalDataRef.current, 0, 0);
    setComparing(false);
  };

  const handleToggleCompare = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx || !originalDataRef.current) return;
    if (!comparing) {
      workingDataRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);
      ctx.putImageData(originalDataRef.current, 0, 0);
      setComparing(true);
    } else if (workingDataRef.current) {
      ctx.putImageData(workingDataRef.current, 0, 0);
      workingDataRef.current = null;
      setComparing(false);
    }
  };

  const handleApply = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (comparing && workingDataRef.current) {
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx?.putImageData(workingDataRef.current, 0, 0);
    }
    onApply(layer.id, canvas.toDataURL('image/png'));
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('retouchTitle', lang)}
      className="fixed inset-0 z-[90] bg-[#1a1f1e]/60 backdrop-blur-md flex flex-col p-3 lg:p-5"
    >
      <div className="glass-panel rounded-3xl flex flex-col flex-1 overflow-hidden border border-[#d6d5cf] bg-[#f4f4f1]">
        {/* Header */}
        <div className="px-4 py-2.5 border-b border-[#d6d5cf] flex items-center justify-between gap-3 shrink-0 bg-[#ecebe6]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#9ee6cf] to-[#2f9a79] flex items-center justify-center shadow-sm shrink-0">
              <Sparkles className="w-4 h-4 text-[#163329]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-[#1f2927] truncate">
                {t('retouchTitle', lang)}
              </h2>
              <p className="text-[10px] text-[#525c59] truncate">{t('retouchSubtitle', lang)}</p>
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
              onClick={handleToggleCompare}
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

        {/* Side-by-side body */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          <div className="w-full md:w-72 shrink-0 p-3.5 border-b md:border-b-0 md:border-e border-[#d6d5cf] overflow-y-auto space-y-3 bg-[#ecebe6]">
            <h3 className="text-xs font-extrabold text-[#0f766e]">{t('retouchChooseMode', lang)}</h3>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setMode('smooth')}
                aria-pressed={mode === 'smooth'}
                className={`w-full p-2.5 rounded-2xl flex items-center gap-2.5 text-start ${
                  mode === 'smooth' ? 'glass-btn-active' : 'glass-btn'
                }`}
              >
                <div className="w-8 h-8 rounded-xl bg-purple-100 border border-purple-300 flex items-center justify-center shrink-0">
                  <Feather className="w-4 h-4 text-purple-700" />
                </div>
                <div>
                  <div className="text-xs font-bold">{t('retouchSmoothTitle', lang)}</div>
                  <div className="text-[10px] text-[#525c59]">{t('retouchSmoothDesc', lang)}</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMode('brighten')}
                aria-pressed={mode === 'brighten'}
                className={`w-full p-2.5 rounded-2xl flex items-center gap-2.5 text-start ${
                  mode === 'brighten' ? 'glass-btn-active' : 'glass-btn'
                }`}
              >
                <div className="w-8 h-8 rounded-xl bg-amber-100 border border-amber-300 flex items-center justify-center shrink-0">
                  <Sun className="w-4 h-4 text-amber-700" />
                </div>
                <div>
                  <div className="text-xs font-bold">{t('retouchBrightenTitle', lang)}</div>
                  <div className="text-[10px] text-[#525c59]">{t('retouchBrightenDesc', lang)}</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMode('heal')}
                aria-pressed={mode === 'heal'}
                className={`w-full p-2.5 rounded-2xl flex items-center gap-2.5 text-start ${
                  mode === 'heal' ? 'glass-btn-active' : 'glass-btn'
                }`}
              >
                <div className="w-8 h-8 rounded-xl bg-cyan-100 border border-cyan-300 flex items-center justify-center shrink-0">
                  <Bandage className="w-4 h-4 text-cyan-700" />
                </div>
                <div>
                  <div className="text-xs font-bold">{t('retouchHealTitle', lang)}</div>
                  <div className="text-[10px] text-[#525c59]">{t('retouchHealDesc', lang)}</div>
                </div>
              </button>
            </div>

            <div className="soft-card p-3 rounded-2xl space-y-3 bg-[#f4f4f1]">
              <div>
                <div className="flex justify-between text-xs mb-1 tabular-nums">
                  <span className="font-semibold">{t('retouchSize', lang)}</span>
                  <span className="text-[#0f766e] font-bold">{size}px</span>
                </div>
                <input
                  type="range"
                  className="studio-slider"
                  min={5}
                  max={120}
                  value={size}
                  onChange={(e) => setSize(Number(e.target.value))}
                />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1 tabular-nums">
                  <span className="font-semibold">{t('retouchStrength', lang)}</span>
                  <span className="text-[#6d28d9] font-bold">{strength}%</span>
                </div>
                <input
                  type="range"
                  className="studio-slider"
                  min={5}
                  max={100}
                  value={strength}
                  onChange={(e) => setStrength(Number(e.target.value))}
                />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1 tabular-nums">
                  <span className="font-semibold">{t('retouchFeather', lang)}</span>
                  <span className="text-[#b45309] font-bold">{feather}%</span>
                </div>
                <input
                  type="range"
                  className="studio-slider"
                  min={0}
                  max={100}
                  value={feather}
                  onChange={(e) => setFeather(Number(e.target.value))}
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
                <span>{t('retouchApply', lang)}</span>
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
                data-testid="retouch-canvas"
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

      {/* Custom circular brush cursor */}
      {cursorPos && (
        <div
          aria-hidden="true"
          className="fixed pointer-events-none border-[1.5px] border-white rounded-full -translate-x-1/2 -translate-y-1/2 z-[150]"
          style={{
            left: cursorPos.x,
            top: cursorPos.y,
            width: cursorPos.diameter,
            height: cursorPos.diameter,
            boxShadow: '0 0 0 1px rgba(0,0,0,0.55), 0 0 12px rgba(47,154,121,0.65)',
          }}
        />
      )}
    </div>
  );
};
