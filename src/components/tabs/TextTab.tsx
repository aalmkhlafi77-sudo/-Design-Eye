import React from 'react';
import { Feather, Pipette, Plus } from 'lucide-react';
import { Language, Layer } from '../../types/studio';
import { ARABIC_FONTS, t } from '../../utils/i18n';
import { normalizeHexForInput } from '../../utils/studioMath';

interface TextTabProps {
  lang: Language;
  layer: Layer | null;
  onAddText: () => void;
  onUpdateProp: <K extends keyof Layer>(prop: K, value: Layer[K], commit?: boolean) => void;
  onPickEyeDropper: (prop: 'textColor') => void;
}

export const TextTab: React.FC<TextTabProps> = ({
  lang,
  layer,
  onAddText,
  onUpdateProp,
  onPickEyeDropper,
}) => {
  return (
    <div className="space-y-3.5">
      <button
        type="button"
        onClick={onAddText}
        className="w-full glass-btn-primary py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2"
      >
        <Plus className="w-4 h-4" />
        <span>{t('addTextLayer', lang)}</span>
      </button>

      {layer?.type === 'text' && (
        <div className="soft-card p-3 rounded-2xl space-y-2.5">
          <div>
            <label className="text-[10px] text-[#525c59] block mb-1">{t('textContent', lang)}</label>
            <textarea
              rows={2}
              value={layer.text ?? ''}
              onChange={(e) => onUpdateProp('text', e.target.value)}
              className="soft-input w-full rounded-lg p-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-[#525c59] block mb-1">{t('fontFamily', lang)}</label>
              <select
                value={layer.fontFamily || 'Cairo'}
                onChange={(e) => onUpdateProp('fontFamily', e.target.value)}
                className="soft-input w-full rounded-lg px-2 py-1.5 text-xs"
              >
                {ARABIC_FONTS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] text-[#525c59] block mb-1">{t('fontWeight', lang)}</label>
              <select
                value={layer.fontWeight || '700'}
                onChange={(e) => onUpdateProp('fontWeight', e.target.value)}
                className="soft-input w-full rounded-lg px-2 py-1.5 text-xs"
              >
                <option value="400">{t('weightRegular', lang)}</option>
                <option value="700">{t('weightBold', lang)}</option>
                <option value="800">{t('weightExtraBold', lang)}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-[#525c59] block mb-1">{t('textColor', lang)}</label>
              <div className="flex items-center gap-1">
                <input
                  type="color"
                  value={normalizeHexForInput(layer.textColor, '#ffffff')}
                  onChange={(e) => onUpdateProp('textColor', e.target.value)}
                  className="w-full h-8 rounded-lg cursor-pointer border border-[#cfcec7]"
                />
                <button
                  type="button"
                  onClick={() => onPickEyeDropper('textColor')}
                  title={t('eyeDropper', lang)}
                  aria-label={t('eyeDropper', lang)}
                  className="glass-btn w-8 h-8 rounded-lg shrink-0 flex items-center justify-center"
                >
                  <Pipette className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div>
              <label className="text-[10px] text-[#525c59] block mb-1">{t('fontSize', lang)}</label>
              <input
                type="number"
                min={8}
                max={200}
                value={layer.fontSize || 32}
                onChange={(e) => onUpdateProp('fontSize', Math.max(8, Number(e.target.value) || 12))}
                className="soft-input w-full h-8 rounded-lg px-2 text-xs tabular-nums"
              />
            </div>
          </div>

          {/* Gradient & Curved Text */}
          <div className="pt-2 border-t border-[#d6d5cf] space-y-2">
            <label className="flex items-center gap-2 text-[11px] font-bold text-[#0f766e] cursor-pointer">
              <input
                type="checkbox"
                checked={!!layer.textGradient}
                onChange={(e) => onUpdateProp('textGradient', e.target.checked)}
                className="accent-[#2f9a79] w-3.5 h-3.5"
              />
              {t('gradientText', lang)}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-[#525c59] block mb-0.5">{t('gradStart', lang)}</label>
                <input
                  type="color"
                  value={normalizeHexForInput(layer.textGradC1, '#fbbf24')}
                  onChange={(e) => onUpdateProp('textGradC1', e.target.value)}
                  className="w-full h-7 rounded-lg cursor-pointer border border-[#cfcec7]"
                />
              </div>
              <div>
                <label className="text-[10px] text-[#525c59] block mb-0.5">{t('gradEnd', lang)}</label>
                <input
                  type="color"
                  value={normalizeHexForInput(layer.textGradC2, '#f43f5e')}
                  onChange={(e) => onUpdateProp('textGradC2', e.target.value)}
                  className="w-full h-7 rounded-lg cursor-pointer border border-[#cfcec7]"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-[11px] font-bold text-[#6d28d9] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={!!layer.textCurved}
                onChange={(e) => onUpdateProp('textCurved', e.target.checked)}
                className="accent-[#6d28d9] w-3.5 h-3.5"
              />
              {t('curvedText', lang)}
            </label>
            <div>
              <div className="flex justify-between text-[10px] mb-1 tabular-nums">
                <span>{t('curveAngle', lang)}</span>
                <span>{layer.textCurve ?? 120}°</span>
              </div>
              <input
                type="range"
                className="studio-slider"
                min={-360}
                max={360}
                value={layer.textCurve ?? 120}
                onChange={(e) => onUpdateProp('textCurve', Number(e.target.value))}
              />
            </div>
            <div>
              <div className="flex justify-between text-[10px] mb-1 tabular-nums">
                <span>{t('curveRadius', lang)}</span>
                <span>{layer.textCurveRadius ?? 110}px</span>
              </div>
              <input
                type="range"
                className="studio-slider"
                min={35}
                max={320}
                value={layer.textCurveRadius ?? 110}
                onChange={(e) => onUpdateProp('textCurveRadius', Number(e.target.value))}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <div className="flex justify-between text-[10px] mb-1 tabular-nums">
                <span>{t('letterSpacing', lang)}</span>
                <span>{layer.letterSpacing || 0}px</span>
              </div>
              <input
                type="range"
                className="studio-slider"
                min={-2}
                max={15}
                step={0.5}
                value={layer.letterSpacing || 0}
                onChange={(e) => onUpdateProp('letterSpacing', Number(e.target.value))}
              />
            </div>
            <div>
              <div className="flex justify-between text-[10px] mb-1 tabular-nums">
                <span>{t('lineHeight', lang)}</span>
                <span>{layer.lineHeight || 1.3}</span>
              </div>
              <input
                type="range"
                className="studio-slider"
                min={0.8}
                max={2.5}
                step={0.1}
                value={layer.lineHeight || 1.3}
                onChange={(e) => onUpdateProp('lineHeight', Number(e.target.value))}
              />
            </div>
          </div>

          <div className="pt-2 border-t border-[#d6d5cf] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-[#0f766e] flex items-center gap-1.5">
                <Feather className="w-3.5 h-3.5" />
                <span>{t('floatingText', lang)}</span>
              </span>
              <input
                type="checkbox"
                aria-label={t('floatingText', lang)}
                checked={layer.floatingText}
                onChange={(e) => onUpdateProp('floatingText', e.target.checked)}
                className="accent-[#2f9a79] w-4 h-4 cursor-pointer"
              />
            </div>

            {!layer.floatingText && (
              <div className="grid grid-cols-2 gap-2 items-end">
                <div>
                  <label className="text-[10px] text-[#525c59] block mb-0.5">{t('bgColor', lang)}</label>
                  <input
                    type="color"
                    value={normalizeHexForInput(layer.textBgColor, '#0f172a')}
                    onChange={(e) => onUpdateProp('textBgColor', e.target.value)}
                    className="w-full h-7 rounded-lg cursor-pointer border border-[#cfcec7]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10px] mb-1 tabular-nums">
                    <span>{t('opacity', lang)}</span>
                    <span>{layer.textBgOpacity ?? 50}%</span>
                  </div>
                  <input
                    type="range"
                    className="studio-slider"
                    min={0}
                    max={100}
                    value={layer.textBgOpacity ?? 50}
                    onChange={(e) => onUpdateProp('textBgOpacity', Number(e.target.value))}
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-[#1f2927]">{t('textShadow', lang)}</span>
              <input
                type="checkbox"
                aria-label={t('textShadow', lang)}
                checked={layer.textShadowEnabled}
                onChange={(e) => onUpdateProp('textShadowEnabled', e.target.checked)}
                className="accent-[#6d28d9] w-4 h-4 cursor-pointer"
              />
            </div>
            <div>
              <div className="flex justify-between text-[10px] mb-1 tabular-nums">
                <span>{t('textShadowStrength', lang)}</span>
                <span>{layer.textShadowStrength ?? 16}px</span>
              </div>
              <input
                type="range"
                className="studio-slider"
                min={0}
                max={40}
                value={layer.textShadowStrength ?? 16}
                onChange={(e) => onUpdateProp('textShadowStrength', Number(e.target.value))}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
