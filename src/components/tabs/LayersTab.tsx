import React from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  CheckSquare,
  Eye,
  EyeOff,
  Group,
  Image as ImageIcon,
  Lock,
  LockOpen,
  Plus,
  Shapes,
  Square,
  Type,
  Ungroup,
  UtensilsCrossed,
} from 'lucide-react';
import { AlignMode, Language, Layer } from '../../types/studio';
import { t } from '../../utils/i18n';

interface LayersTabProps {
  lang: Language;
  layers: Layer[];
  selectedId: string | null;
  selectedIds: string[];
  onSelectLayer: (id: string, multi?: boolean) => void;
  onAddText: () => void;
  onToggleVisible: (id: string) => void;
  onToggleLock: (id: string) => void;
  onAlign: (mode: AlignMode) => void;
  onApplyPreset: (preset: 'floating' | 'neon') => void;
  onGroupLayers: () => void;
  onUngroupLayers: () => void;
}

function LayerTypeIcon({ type }: { type: Layer['type'] }) {
  if (type === 'image') return <ImageIcon className="w-3.5 h-3.5 text-[#0f766e] shrink-0" />;
  if (type === 'text') return <Type className="w-3.5 h-3.5 text-[#6d28d9] shrink-0" />;
  if (type === 'menu-item') return <UtensilsCrossed className="w-3.5 h-3.5 text-[#b45309] shrink-0" />;
  if (type === 'icon') return <Shapes className="w-3.5 h-3.5 text-[#be185d] shrink-0" />;
  if (type === 'geo-shape') return <Shapes className="w-3.5 h-3.5 text-[#047857] shrink-0" />;
  return <Square className="w-3.5 h-3.5 text-[#525c59] shrink-0" />;
}

export const LayersTab: React.FC<LayersTabProps> = ({
  lang,
  layers,
  selectedId,
  selectedIds,
  onSelectLayer,
  onAddText,
  onToggleVisible,
  onToggleLock,
  onAlign,
  onApplyPreset,
  onGroupLayers,
  onUngroupLayers,
}) => {
  const hasAnyGroupSelected = layers.some(
    (l) => (l.id === selectedId || selectedIds.includes(l.id)) && !!l.groupId
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-extrabold text-[#1f2927] tabular-nums">
          {t('manageLayers', lang)} ({layers.length})
        </h3>
        <button
          type="button"
          onClick={onAddText}
          className="glass-btn px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5 text-[#2f9a79]" />
          <span>{t('addTextShort', lang)}</span>
        </button>
      </div>

      <div className="space-y-1.5" data-testid="layers-list">
        {layers.length === 0 ? (
          <div className="soft-card rounded-xl p-4 text-center text-[11px] text-[#525c59] leading-relaxed">
            {t('noLayers', lang)}
          </div>
        ) : (
          [...layers].reverse().map((l) => {
            const isSelected = l.id === selectedId || selectedIds.includes(l.id);
            return (
              <div
                key={l.id}
                className={`flex items-center justify-between gap-1 px-2 py-1.5 rounded-xl border text-xs transition-colors ${
                  isSelected
                    ? 'bg-[#d7f7ec] border-[#2f9a79] text-[#163329] font-bold'
                    : 'bg-white/80 border-[#d6d5cf] text-[#1f2927] hover:bg-white'
                }`}
              >
                <button
                  type="button"
                  aria-label={`${t('multiSelectHint', lang)}: ${l.name}`}
                  aria-pressed={selectedIds.includes(l.id)}
                  onClick={() => onSelectLayer(l.id, true)}
                  className="w-5 h-5 rounded-md hover:bg-black/5 flex items-center justify-center shrink-0"
                >
                  {selectedIds.includes(l.id) ? (
                    <CheckSquare className="w-3.5 h-3.5 text-[#0f766e]" />
                  ) : (
                    <Square className="w-3.5 h-3.5 text-[#9ca3af]" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={(e) => onSelectLayer(l.id, e.shiftKey)}
                  className="flex items-center gap-1.5 min-w-0 flex-1 text-start"
                >
                  <LayerTypeIcon type={l.type} />
                  <span className="truncate">{l.name}</span>
                  {l.groupId && (
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#0f766e]/15 text-[#0f766e] shrink-0">
                      {t('groupedTag', lang)}
                    </span>
                  )}
                </button>
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    aria-label={`${t('showHide', lang)}: ${l.name}`}
                    title={t('showHide', lang)}
                    onClick={() => onToggleVisible(l.id)}
                    className="w-6 h-6 rounded-lg hover:bg-black/5 flex items-center justify-center"
                  >
                    {l.visible ? (
                      <Eye className="w-3.5 h-3.5 text-[#525c59]" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5 text-[#9ca3af]" />
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label={`${t('lockUnlock', lang)}: ${l.name}`}
                    title={t('lockUnlock', lang)}
                    onClick={() => onToggleLock(l.id)}
                    className="w-6 h-6 rounded-lg hover:bg-black/5 flex items-center justify-center"
                  >
                    {l.locked ? (
                      <Lock className="w-3.5 h-3.5 text-[#b45309]" />
                    ) : (
                      <LockOpen className="w-3.5 h-3.5 text-[#525c59]" />
                    )}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Group & Ungroup Actions */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onGroupLayers}
          className="glass-btn py-2 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
        >
          <Group className="w-3.5 h-3.5 text-[#0f766e]" />
          <span className="truncate">{t('groupLayers', lang)}</span>
        </button>
        <button
          type="button"
          disabled={!hasAnyGroupSelected}
          onClick={onUngroupLayers}
          className="glass-btn py-2 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
        >
          <Ungroup className="w-3.5 h-3.5 text-[#b45309]" />
          <span className="truncate">{t('ungroupLayers', lang)}</span>
        </button>
      </div>

      <div className="soft-card p-3 rounded-2xl space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-[11px] font-bold text-[#1f2927]">{t('quickAlign', lang)}</h4>
          <span className="text-[10px] text-[#0f766e] font-semibold">
            {t('multiSelectHint', lang)}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => onAlign('right')}
            aria-label={t('alignRight', lang)}
            title={t('alignRight', lang)}
            className="glass-btn py-1.5 rounded-lg flex items-center justify-center"
          >
            <AlignEndVertical className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onAlign('centerX')}
            aria-label={t('alignCenterX', lang)}
            title={t('alignCenterX', lang)}
            className="glass-btn py-1.5 rounded-lg flex items-center justify-center"
          >
            <AlignCenterVertical className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onAlign('left')}
            aria-label={t('alignLeft', lang)}
            title={t('alignLeft', lang)}
            className="glass-btn py-1.5 rounded-lg flex items-center justify-center"
          >
            <AlignStartVertical className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onAlign('top')}
            aria-label={t('alignTop', lang)}
            title={t('alignTop', lang)}
            className="glass-btn py-1.5 rounded-lg flex items-center justify-center"
          >
            <AlignStartHorizontal className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onAlign('centerY')}
            aria-label={t('alignCenterY', lang)}
            title={t('alignCenterY', lang)}
            className="glass-btn py-1.5 rounded-lg flex items-center justify-center"
          >
            <AlignCenterHorizontal className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onAlign('bottom')}
            aria-label={t('alignBottom', lang)}
            title={t('alignBottom', lang)}
            className="glass-btn py-1.5 rounded-lg flex items-center justify-center"
          >
            <AlignEndHorizontal className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="soft-card p-3 rounded-2xl space-y-2">
        <h4 className="text-[11px] font-bold text-[#1f2927]">{t('layerPresets', lang)}</h4>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onApplyPreset('floating')}
            className="glass-btn py-2 px-2 rounded-xl text-[11px] font-bold whitespace-nowrap truncate"
          >
            {t('presetFloating', lang)}
          </button>
          <button
            type="button"
            onClick={() => onApplyPreset('neon')}
            className="glass-btn py-2 px-2 rounded-xl text-[11px] font-bold whitespace-nowrap truncate"
          >
            {t('presetNeon', lang)}
          </button>
        </div>
      </div>
    </div>
  );
};
