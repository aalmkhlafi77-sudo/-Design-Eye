import React from 'react';
import { BgMode, Language, StudioState } from '../../types/studio';
import { t } from '../../utils/i18n';
import { GRADIENT_PRESETS } from '../../utils/templates';

interface BackgroundTabProps {
  lang: Language;
  state: StudioState;
  onUpdateBg: (patch: Partial<StudioState>) => void;
  onApplyPreset: (angle: number, c1: string, c2: string, c3: string) => void;
}

export const BackgroundTab: React.FC<BackgroundTabProps> = ({
  lang,
  state,
  onUpdateBg,
  onApplyPreset,
}) => {
  return (
    <div className="soft-card p-3 rounded-2xl space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-extrabold text-[#6d28d9]">{t('canvasBg', lang)}</h3>
        <label className="flex items-center gap-1.5 text-[11px] text-[#1f2927] cursor-pointer">
          <input
            type="checkbox"
            checked={state.bgTransparent}
            onChange={(e) => onUpdateBg({ bgTransparent: e.target.checked })}
            className="accent-[#2f9a79] w-3.5 h-3.5"
          />
          {t('transparent', lang)}
        </label>
      </div>

      <div className="grid grid-cols-3 gap-1.5 text-[10px] font-bold">
        {(['solid', 'linear', 'radial'] as BgMode[]).map((mode) => (
          <button
            key={mode}
            type="button"
            aria-pressed={state.bgMode === mode}
            onClick={() => onUpdateBg({ bgMode: mode })}
            className={`py-1.5 px-1 rounded-xl whitespace-nowrap ${
              state.bgMode === mode ? 'glass-btn-active' : 'glass-btn'
            }`}
          >
            {mode === 'solid'
              ? t('bgSolid', lang)
              : mode === 'linear'
              ? t('bgLinear', lang)
              : t('bgRadial', lang)}
          </button>
        ))}
      </div>

      {state.bgMode === 'solid' ? (
        <div className="space-y-1.5">
          <label className="text-[10px] text-[#525c59] block">{t('bgColor', lang)}</label>
          <input
            type="color"
            value={state.bgSolid}
            onChange={(e) => onUpdateBg({ bgSolid: e.target.value })}
            className="w-full h-9 rounded-lg cursor-pointer border border-[#cfcec7]"
          />
        </div>
      ) : (
        <div className="space-y-2.5">
          {state.bgMode === 'linear' && (
            <div>
              <div className="flex justify-between text-[10px] mb-1 tabular-nums">
                <span>{t('bgAngle', lang)}</span>
                <span>{state.bgAngle}°</span>
              </div>
              <input
                type="range"
                className="studio-slider"
                min={0}
                max={360}
                value={state.bgAngle}
                onChange={(e) => onUpdateBg({ bgAngle: Number(e.target.value) })}
              />
            </div>
          )}

          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <label className="text-[10px] text-[#525c59] block mb-1">{t('color1', lang)}</label>
              <input
                type="color"
                value={state.bgC1}
                onChange={(e) => onUpdateBg({ bgC1: e.target.value })}
                className="w-full h-8 rounded-lg cursor-pointer border border-[#cfcec7]"
              />
            </div>
            <div>
              <label className="text-[10px] text-[#525c59] block mb-1">{t('color2', lang)}</label>
              <input
                type="color"
                value={state.bgC2}
                onChange={(e) => onUpdateBg({ bgC2: e.target.value })}
                className="w-full h-8 rounded-lg cursor-pointer border border-[#cfcec7]"
              />
            </div>
            <div>
              <label className="text-[10px] text-[#525c59] flex items-center justify-center gap-1 mb-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.bgUseC3}
                  onChange={(e) => onUpdateBg({ bgUseC3: e.target.checked })}
                  className="accent-[#2f9a79]"
                />
                {t('color3', lang)}
              </label>
              <input
                type="color"
                value={state.bgC3}
                onChange={(e) => onUpdateBg({ bgC3: e.target.value })}
                className="w-full h-8 rounded-lg cursor-pointer border border-[#cfcec7]"
              />
            </div>
          </div>
        </div>
      )}

      <div className="pt-2 border-t border-[#d6d5cf]">
        <div className="flex justify-between text-[10px] mb-1 tabular-nums">
          <span>{t('noise', lang)}</span>
          <span>{state.bgNoise}%</span>
        </div>
        <input
          type="range"
          className="studio-slider"
          min={0}
          max={50}
          value={state.bgNoise}
          onChange={(e) => onUpdateBg({ bgNoise: Number(e.target.value) })}
        />
      </div>

      <div className="pt-2 border-t border-[#d6d5cf] space-y-2">
        <h4 className="text-[11px] font-bold text-[#1f2927]">{t('gradPresets', lang)}</h4>
        <div className="grid grid-cols-5 gap-1.5">
          {GRADIENT_PRESETS.map((p) => {
            const title = t(p.titleKey as any, lang);
            return (
              <button
                key={p.titleKey}
                type="button"
                title={title}
                aria-label={title}
                onClick={() => onApplyPreset(p.angle, p.c1, p.c2, p.c3)}
                className="h-7 rounded-lg border border-black/15 cursor-pointer hover:scale-105 transition-transform"
                style={{ background: `linear-gradient(${p.angle}deg, ${p.c1}, ${p.c2}, ${p.c3})` }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};
