import React from 'react';
import { Box, Minimize2, Sparkles, Sun, Wand2 } from 'lucide-react';
import { Language, Layer, ShapeMask } from '../../types/studio';
import { t } from '../../utils/i18n';
import { normalizeHexForInput } from '../../utils/studioMath';

interface FrameTabProps {
  lang: Language;
  layer: Layer | null;
  onUpdateProp: <K extends keyof Layer>(prop: K, value: Layer[K], commit?: boolean) => void;
  onResetPerspective: () => void;
}

export const FrameTab: React.FC<FrameTabProps> = ({
  lang,
  layer,
  onUpdateProp,
  onResetPerspective,
}) => {
  if (!layer) {
    return (
      <div className="text-center py-10 px-4 text-[#525c59] text-xs space-y-2">
        <Wand2 className="w-7 h-7 text-[#2f9a79] mx-auto" />
        <p className="leading-relaxed">{t('frameEmpty', lang)}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      {/* Dimensions */}
      <div className="soft-card p-3 rounded-2xl space-y-2.5">
        <h3 className="text-xs font-extrabold text-[#0f766e]">{t('dimensions', lang)}</h3>
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <div className="flex justify-between text-[10px] mb-1 tabular-nums">
              <span>{t('width', lang)}</span>
              <span>{Math.round(layer.width)}px</span>
            </div>
            <input
              type="number"
              min={8}
              max={2500}
              aria-label={t('width', lang)}
              value={Math.round(layer.width)}
              onChange={(e) => onUpdateProp('width', Math.max(8, Number(e.target.value) || 8))}
              className="soft-input w-full mb-1.5 rounded-lg px-2 py-1 text-xs tabular-nums"
            />
            <input
              type="range"
              className="studio-slider"
              min={8}
              max={1400}
              value={Math.min(1400, Math.round(layer.width))}
              onChange={(e) => onUpdateProp('width', Number(e.target.value))}
            />
          </div>
          <div>
            <div className="flex justify-between text-[10px] mb-1 tabular-nums">
              <span>{t('height', lang)}</span>
              <span>{Math.round(layer.height)}px</span>
            </div>
            <input
              type="number"
              min={8}
              max={2500}
              aria-label={t('height', lang)}
              value={Math.round(layer.height)}
              onChange={(e) => onUpdateProp('height', Math.max(8, Number(e.target.value) || 8))}
              className="soft-input w-full mb-1.5 rounded-lg px-2 py-1 text-xs tabular-nums"
            />
            <input
              type="range"
              className="studio-slider"
              min={8}
              max={1400}
              value={Math.min(1400, Math.round(layer.height))}
              onChange={(e) => onUpdateProp('height', Number(e.target.value))}
            />
          </div>
        </div>
      </div>

      {/* 3D Perspective & Tilt */}
      <div className="soft-card p-3 rounded-2xl space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-extrabold text-[#6d28d9] flex items-center gap-1.5">
            <Box className="w-3.5 h-3.5" />
            <span>{t('perspectiveTitle', lang)}</span>
          </h3>
          <button
            type="button"
            onClick={onResetPerspective}
            className="glass-btn px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <Minimize2 className="w-3 h-3 text-[#2f9a79]" />
            <span>{t('flatten', lang)}</span>
          </button>
        </div>
        <div>
          <div className="flex justify-between text-[10px] mb-1 tabular-nums">
            <span>{t('rotateZ', lang)}</span>
            <span>{layer.rotateZ}°</span>
          </div>
          <input
            type="range"
            className="studio-slider"
            min={-180}
            max={180}
            value={layer.rotateZ}
            onChange={(e) => onUpdateProp('rotateZ', Number(e.target.value))}
          />
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <div className="flex justify-between text-[10px] mb-1 tabular-nums">
              <span>{t('rotateX', lang)}</span>
              <span>{layer.rotateX}°</span>
            </div>
            <input
              type="range"
              className="studio-slider"
              min={-60}
              max={60}
              value={layer.rotateX}
              onChange={(e) => onUpdateProp('rotateX', Number(e.target.value))}
            />
          </div>
          <div>
            <div className="flex justify-between text-[10px] mb-1 tabular-nums">
              <span>{t('rotateY', lang)}</span>
              <span>{layer.rotateY}°</span>
            </div>
            <input
              type="range"
              className="studio-slider"
              min={-60}
              max={60}
              value={layer.rotateY}
              onChange={(e) => onUpdateProp('rotateY', Number(e.target.value))}
            />
          </div>
        </div>
        <div>
          <div className="flex justify-between text-[10px] mb-1 tabular-nums">
            <span>{t('perspectiveDepth', lang)}</span>
            <span>{layer.perspective}px</span>
          </div>
          <input
            type="range"
            className="studio-slider"
            min={250}
            max={2000}
            step={10}
            value={layer.perspective}
            onChange={(e) => onUpdateProp('perspective', Number(e.target.value))}
          />
        </div>
      </div>

      {/* Shape & Border */}
      <div className="soft-card p-3 rounded-2xl space-y-2.5">
        <h3 className="text-xs font-extrabold text-[#0f766e]">{t('shapeAndBorder', lang)}</h3>
        <div>
          <label className="text-[10px] text-[#525c59] block mb-1">{t('shapeMask', lang)}</label>
          <select
            value={layer.shape}
            onChange={(e) => onUpdateProp('shape', e.target.value as ShapeMask)}
            className="soft-input w-full rounded-lg px-2 py-1.5 text-xs"
          >
            <option value="rect">{t('maskRect', lang)}</option>
            <option value="circle">{t('maskCircle', lang)}</option>
            <option value="oval">{t('maskOval', lang)}</option>
            <option value="hexagon">{t('maskHexagon', lang)}</option>
            <option value="diamond">{t('maskDiamond', lang)}</option>
          </select>
        </div>
        <div>
          <div className="flex justify-between text-[10px] mb-1 tabular-nums">
            <span>{t('borderRadius', lang)}</span>
            <span>{layer.borderRadius}px</span>
          </div>
          <input
            type="range"
            className="studio-slider"
            min={0}
            max={150}
            value={Math.min(150, layer.borderRadius)}
            onChange={(e) => onUpdateProp('borderRadius', Number(e.target.value))}
          />
        </div>
        <div className="grid grid-cols-2 gap-2.5 items-end">
          <div>
            <div className="flex justify-between text-[10px] mb-1 tabular-nums">
              <span>{t('borderWidth', lang)}</span>
              <span>{layer.borderWidth}px</span>
            </div>
            <input
              type="range"
              className="studio-slider"
              min={0}
              max={20}
              value={layer.borderWidth}
              onChange={(e) => onUpdateProp('borderWidth', Number(e.target.value))}
            />
          </div>
          <div>
            <label className="text-[10px] text-[#525c59] block mb-1">{t('borderColor', lang)}</label>
            <input
              type="color"
              value={normalizeHexForInput(layer.borderColor, '#ffffff')}
              onChange={(e) => onUpdateProp('borderColor', e.target.value)}
              className="w-full h-7 rounded-lg cursor-pointer border border-[#cfcec7]"
            />
          </div>
        </div>
      </div>

      {/* Liquid Glass & Specular Gloss */}
      <div className="soft-card p-3 rounded-2xl space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-extrabold text-[#0f766e] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{t('liquidGlass', lang)}</span>
          </h3>
          <input
            type="checkbox"
            aria-label={t('liquidGlass', lang)}
            checked={layer.glassCard}
            onChange={(e) => onUpdateProp('glassCard', e.target.checked)}
            className="accent-[#2f9a79] w-4 h-4 cursor-pointer"
          />
        </div>
        <div>
          <div className="flex justify-between text-[10px] mb-1 tabular-nums">
            <span>{t('glassBlur', lang)}</span>
            <span>{layer.glassBlur}px</span>
          </div>
          <input
            type="range"
            className="studio-slider"
            min={0}
            max={40}
            value={layer.glassBlur}
            onChange={(e) => onUpdateProp('glassBlur', Number(e.target.value))}
          />
        </div>
        <div className="flex items-center justify-between pt-1">
          <span className="text-[11px] text-[#1f2927]">{t('specularGloss', lang)}</span>
          <input
            type="checkbox"
            aria-label={t('specularGloss', lang)}
            checked={layer.glossEnabled}
            onChange={(e) => onUpdateProp('glossEnabled', e.target.checked)}
            className="accent-[#2f9a79] w-4 h-4 cursor-pointer"
          />
        </div>
        <div>
          <div className="flex justify-between text-[10px] mb-1 tabular-nums">
            <span>{t('glossOpacity', lang)}</span>
            <span>{layer.glossOpacity}%</span>
          </div>
          <input
            type="range"
            className="studio-slider"
            min={0}
            max={100}
            value={layer.glossOpacity}
            onChange={(e) => onUpdateProp('glossOpacity', Number(e.target.value))}
          />
        </div>
      </div>

      {/* Shadow & Glow */}
      <div className="soft-card p-3 rounded-2xl space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-extrabold text-[#6d28d9] flex items-center gap-1.5">
            <Sun className="w-3.5 h-3.5" />
            <span>{t('shadowAndGlow', lang)}</span>
          </h3>
          <input
            type="checkbox"
            aria-label={t('shadowAndGlow', lang)}
            checked={layer.shadowEnabled}
            onChange={(e) => onUpdateProp('shadowEnabled', e.target.checked)}
            className="accent-[#6d28d9] w-4 h-4 cursor-pointer"
          />
        </div>
        <div className="space-y-2">
          <div>
            <div className="flex justify-between text-[10px] mb-1 tabular-nums">
              <span>{t('shadowIntensity', lang)}</span>
              <span>{layer.shadowIntensity}%</span>
            </div>
            <input
              type="range"
              className="studio-slider"
              min={0}
              max={100}
              value={layer.shadowIntensity}
              onChange={(e) => onUpdateProp('shadowIntensity', Number(e.target.value))}
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5 items-end">
            <div>
              <div className="flex justify-between text-[10px] mb-1 tabular-nums">
                <span>{t('glowIntensity', lang)}</span>
                <span>{layer.glowIntensity}%</span>
              </div>
              <input
                type="range"
                className="studio-slider"
                min={0}
                max={100}
                value={layer.glowIntensity}
                onChange={(e) => onUpdateProp('glowIntensity', Number(e.target.value))}
              />
            </div>
            <div>
              <label className="text-[10px] text-[#525c59] block mb-1">{t('glowColor', lang)}</label>
              <input
                type="color"
                value={normalizeHexForInput(layer.glowColor, '#22d3ee')}
                onChange={(e) => onUpdateProp('glowColor', e.target.value)}
                className="w-full h-7 rounded-lg cursor-pointer border border-[#cfcec7]"
              />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-[10px] mb-1 tabular-nums">
              <span>{t('shadowBlur', lang)}</span>
              <span>{layer.shadowBlur}px</span>
            </div>
            <input
              type="range"
              className="studio-slider"
              min={0}
              max={150}
              value={layer.shadowBlur}
              onChange={(e) => onUpdateProp('shadowBlur', Number(e.target.value))}
            />
          </div>
          <div>
            <div className="flex justify-between text-[10px] mb-1 tabular-nums">
              <span>{t('shadowSpread', lang)}</span>
              <span>{layer.shadowSpread}px</span>
            </div>
            <input
              type="range"
              className="studio-slider"
              min={-20}
              max={100}
              value={layer.shadowSpread}
              onChange={(e) => onUpdateProp('shadowSpread', Number(e.target.value))}
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <div className="flex justify-between text-[10px] mb-1 tabular-nums">
                <span>{t('offsetX', lang)}</span>
                <span>{layer.offsetX}px</span>
              </div>
              <input
                type="range"
                className="studio-slider"
                min={-100}
                max={100}
                value={layer.offsetX}
                onChange={(e) => onUpdateProp('offsetX', Number(e.target.value))}
              />
            </div>
            <div>
              <div className="flex justify-between text-[10px] mb-1 tabular-nums">
                <span>{t('offsetY', lang)}</span>
                <span>{layer.offsetY}px</span>
              </div>
              <input
                type="range"
                className="studio-slider"
                min={-100}
                max={100}
                value={layer.offsetY}
                onChange={(e) => onUpdateProp('offsetY', Number(e.target.value))}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
