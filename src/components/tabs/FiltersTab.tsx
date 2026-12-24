import React from 'react';
import { Layers, Scissors, SlidersHorizontal, Sparkles } from 'lucide-react';
import { Language, Layer } from '../../types/studio';
import { t } from '../../utils/i18n';

interface FiltersTabProps {
  lang: Language;
  layer: Layer | null;
  onUpdateProp: <K extends keyof Layer>(prop: K, value: Layer[K], commit?: boolean) => void;
  onResetFilters: () => void;
  onOpenRetouch: () => void;
  onOpenBgRemove: () => void;
}

export const FiltersTab: React.FC<FiltersTabProps> = ({
  lang,
  layer,
  onUpdateProp,
  onResetFilters,
  onOpenRetouch,
  onOpenBgRemove,
}) => {
  if (!layer || layer.type !== 'image') {
    return (
      <div className="text-center py-10 px-4 text-[#525c59] text-xs space-y-2">
        <SlidersHorizontal className="w-7 h-7 text-[#b45309] mx-auto" />
        <p className="leading-relaxed">{t('filtersEmpty', lang)}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <button
          type="button"
          onClick={onOpenBgRemove}
          className="w-full glass-btn-primary py-2.5 px-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2"
        >
          <Scissors className="w-4 h-4" />
          <span>{t('removeBg', lang)}</span>
        </button>

        <button
          type="button"
          onClick={onOpenRetouch}
          className="w-full glass-btn py-2.5 px-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2"
        >
          <Sparkles className="w-4 h-4 text-[#b45309]" />
          <span>{t('openRetouch', lang)}</span>
        </button>
      </div>

      <div className="soft-card p-3 rounded-2xl space-y-2.5">
        <div className="flex justify-between items-center">
          <h3 className="text-xs font-extrabold text-[#b45309]">{t('lightAndFilters', lang)}</h3>
          <button
            type="button"
            onClick={onResetFilters}
            className="glass-btn text-[10px] font-bold px-2.5 py-1 rounded-lg"
          >
            {t('reset', lang)}
          </button>
        </div>

        {(
          [
            ['brightness', t('brightness', lang), 0, 200, '%'],
            ['contrast', t('contrast', lang), 0, 200, '%'],
            ['saturate', t('saturate', lang), 0, 200, '%'],
            ['filterBlur', t('blur', lang), 0, 20, 'px'],
            ['grayscale', t('grayscale', lang), 0, 100, '%'],
            ['sepia', t('sepia', lang), 0, 100, '%'],
            ['hueRotate', t('hueRotate', lang), 0, 360, '°'],
          ] as const
        ).map(([key, label, min, max, unit]) => (
          <div key={key}>
            <div className="flex justify-between text-[10px] mb-1 tabular-nums">
              <span>{label}</span>
              <span>
                {layer[key]}
                {unit}
              </span>
            </div>
            <input
              type="range"
              className="studio-slider"
              min={min}
              max={max}
              value={layer[key]}
              onChange={(e) => onUpdateProp(key, Number(e.target.value))}
            />
          </div>
        ))}
      </div>

      <div className="soft-card p-3 rounded-2xl space-y-2.5">
        <h3 className="text-xs font-extrabold text-[#0f766e] flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5" />
          <span>{t('blendAndFit', lang)}</span>
        </h3>
        <div>
          <label className="text-[10px] text-[#525c59] block mb-1">{t('blendMode', lang)}</label>
          <select
            value={layer.blendMode || 'normal'}
            onChange={(e) => onUpdateProp('blendMode', e.target.value)}
            className="soft-input w-full rounded-lg px-2 py-1.5 text-xs"
          >
            <option value="normal">Normal</option>
            <option value="multiply">Multiply</option>
            <option value="screen">Screen</option>
            <option value="overlay">Overlay</option>
            <option value="soft-light">Soft Light</option>
            <option value="darken">Darken</option>
            <option value="lighten">Lighten</option>
          </select>
        </div>
        <div>
          <label className="text-[10px] text-[#525c59] block mb-1">{t('objectFit', lang)}</label>
          <select
            value={layer.objectFit || 'cover'}
            onChange={(e) => onUpdateProp('objectFit', e.target.value as 'cover' | 'contain')}
            className="soft-input w-full rounded-lg px-2 py-1.5 text-xs"
          >
            <option value="cover">{t('fitCover', lang)}</option>
            <option value="contain">{t('fitContain', lang)}</option>
          </select>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <div className="flex justify-between text-[10px] mb-1 tabular-nums">
              <span>{t('posX', lang)}</span>
              <span>{layer.objPosX ?? 50}%</span>
            </div>
            <input
              type="range"
              className="studio-slider"
              min={0}
              max={100}
              value={layer.objPosX ?? 50}
              onChange={(e) => onUpdateProp('objPosX', Number(e.target.value))}
            />
          </div>
          <div>
            <div className="flex justify-between text-[10px] mb-1 tabular-nums">
              <span>{t('posY', lang)}</span>
              <span>{layer.objPosY ?? 50}%</span>
            </div>
            <input
              type="range"
              className="studio-slider"
              min={0}
              max={100}
              value={layer.objPosY ?? 50}
              onChange={(e) => onUpdateProp('objPosY', Number(e.target.value))}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
