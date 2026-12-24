import React, { useState } from 'react';
import {
  AlignRight,
  ArrowLeft,
  Award,
  Book,
  BookOpen,
  Circle,
  Coffee,
  Diamond,
  FileText,
  Heart,
  Hexagon,
  IdCard,
  MailOpen,
  Minus,
  Moon,
  PlusCircle,
  QrCode,
  ShoppingBag,
  Sparkles,
  Square,
  Star,
  Triangle,
  UtensilsCrossed,
} from 'lucide-react';
import { GeoShapeType, Language, Layer, TemplateCategory, TemplateId } from '../../types/studio';
import { I18nKey, t } from '../../utils/i18n';
import { normalizeHexForInput } from '../../utils/studioMath';
import { ICON_LIBRARY, IconGlyph } from '../IconGlyph';

interface ElementsTabProps {
  lang: Language;
  selectedLayer: Layer | null;
  onLoadTemplate: (id: TemplateId) => void;
  onAddMenuItem: () => void;
  onAddArticle: () => void;
  onAddDivider: (style: 'solid' | 'glow') => void;
  onAddQr: (url: string) => void;
  onAddIcon: (iconClass: string, color: string) => void;
  onAddBadge: (label: string, color: string) => void;
  onAddShape: (geoType: GeoShapeType, fillColor: string, hollow: boolean) => void;
  onUpdateProp: <K extends keyof Layer>(prop: K, value: Layer[K], commit?: boolean) => void;
  onUpdateIconSize: (size: number) => void;
  onUpdateGeoSize: (size: number) => void;
  onToggleGeoHollow: (hollow: boolean) => void;
}

const TEMPLATES: {
  id: TemplateId;
  cat: Exclude<TemplateCategory, 'all'>;
  labelKey: I18nKey;
  color: string;
  Icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'business-card', cat: 'business', labelKey: 'tplBusinessCard', color: 'text-[#0f766e]', Icon: IdCard },
  { id: 'cv', cat: 'business', labelKey: 'tplCv', color: 'text-[#6d28d9]', Icon: FileText },
  { id: 'certificate', cat: 'business', labelKey: 'tplCertificate', color: 'text-[#b45309]', Icon: Award },
  { id: 'cover', cat: 'business', labelKey: 'tplCover', color: 'text-[#0369a1]', Icon: Book },
  { id: 'invitation', cat: 'events', labelKey: 'tplInvitation', color: 'text-[#be185d]', Icon: MailOpen },
  { id: 'greeting', cat: 'events', labelKey: 'tplGreeting', color: 'text-[#a16207]', Icon: Moon },
  { id: 'menu', cat: 'marketing', labelKey: 'tplMenu', color: 'text-[#b45309]', Icon: UtensilsCrossed },
  { id: 'cafe-menu', cat: 'marketing', labelKey: 'tplCafeMenu', color: 'text-[#c2410c]', Icon: Coffee },
  { id: 'product-card', cat: 'marketing', labelKey: 'tplProductCard', color: 'text-[#047857]', Icon: ShoppingBag },
  { id: 'brochure', cat: 'marketing', labelKey: 'tplBrochure', color: 'text-[#0f766e]', Icon: BookOpen },
];

const GEO_SHAPES: {
  type: GeoShapeType;
  labelKey: I18nKey;
  color: string;
  Icon: React.FC<{ className?: string; style?: React.CSSProperties }>;
}[] = [
  { type: 'rect', labelKey: 'shapeRect', color: '#a855f7', Icon: Square },
  { type: 'circle', labelKey: 'shapeCircle', color: '#22d3ee', Icon: Circle },
  { type: 'triangle', labelKey: 'shapeTriangle', color: '#f59e0b', Icon: Triangle },
  { type: 'diamond', labelKey: 'shapeDiamond', color: '#ec4899', Icon: Diamond },
  { type: 'hexagon', labelKey: 'shapeHexagon', color: '#10b981', Icon: Hexagon },
  { type: 'star', labelKey: 'shapeStar', color: '#eab308', Icon: Star },
  { type: 'heart', labelKey: 'shapeHeart', color: '#f43f5e', Icon: Heart },
  { type: 'arrow', labelKey: 'shapeArrow', color: '#38bdf8', Icon: ArrowLeft },
];

export const ElementsTab: React.FC<ElementsTabProps> = ({
  lang,
  selectedLayer,
  onLoadTemplate,
  onAddMenuItem,
  onAddArticle,
  onAddDivider,
  onAddQr,
  onAddIcon,
  onAddBadge,
  onAddShape,
  onUpdateProp,
  onUpdateIconSize,
  onUpdateGeoSize,
  onToggleGeoHollow,
}) => {
  const [catFilter, setCatFilter] = useState<TemplateCategory>('all');
  const [qrUrl, setQrUrl] = useState('https://example.com');

  const visibleTemplates = TEMPLATES.filter(
    (tpl) => catFilter === 'all' || tpl.cat === catFilter
  );

  return (
    <div className="space-y-3.5">
      {/* Quick Ready Templates */}
      <div className="soft-card p-3 rounded-2xl space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-extrabold text-[#b45309] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{t('quickTemplates', lang)}</span>
          </h3>
          <span className="text-[10px] text-[#525c59]">{t('tenTemplates', lang)}</span>
        </div>

        <div className="flex flex-wrap gap-1 text-[10px] font-bold">
          {(['all', 'business', 'events', 'marketing'] as TemplateCategory[]).map((cat) => {
            const labelKey: I18nKey =
              cat === 'all'
                ? 'filterAll'
                : cat === 'business'
                ? 'filterBusiness'
                : cat === 'events'
                ? 'filterEvents'
                : 'filterMarketing';
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={catFilter === cat}
                onClick={() => setCatFilter(cat)}
                className={`px-2.5 py-1 rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  catFilter === cat
                    ? 'bg-[#9ee6cf] text-[#163329] shadow-xs'
                    : 'bg-white/75 text-[#525c59] hover:bg-white'
                }`}
              >
                {t(labelKey, lang)}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {visibleTemplates.map(({ id, labelKey, color, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => onLoadTemplate(id)}
              className="glass-btn p-2 rounded-xl text-[11px] font-bold text-center flex flex-col items-center gap-1"
            >
              <Icon className={`w-4 h-4 ${color}`} />
              <span className="leading-tight">{t(labelKey, lang)}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Smart Menu & Article Blocks */}
      <div className="soft-card p-3 rounded-2xl space-y-2">
        <h3 className="text-xs font-extrabold text-[#0f766e] flex items-center gap-1.5">
          <PlusCircle className="w-3.5 h-3.5" />
          <span>{t('smartElements', lang)}</span>
        </h3>
        <button
          type="button"
          onClick={onAddMenuItem}
          className="w-full glass-btn p-2 rounded-xl text-xs font-semibold flex items-center gap-2 text-start"
        >
          <UtensilsCrossed className="w-4 h-4 text-[#b45309] shrink-0" />
          <span className="truncate">{t('addMenuItem', lang)}</span>
        </button>
        <button
          type="button"
          onClick={onAddArticle}
          className="w-full glass-btn p-2 rounded-xl text-xs font-semibold flex items-center gap-2 text-start"
        >
          <AlignRight className="w-4 h-4 text-[#0f766e] shrink-0" />
          <span className="truncate">{t('addArticle', lang)}</span>
        </button>
        <div className="grid grid-cols-2 gap-2 pt-0.5">
          <button
            type="button"
            onClick={() => onAddDivider('solid')}
            className="glass-btn p-2 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1"
          >
            <Minus className="w-3.5 h-3.5 text-[#6d28d9]" />
            <span>{t('addSolidDivider', lang)}</span>
          </button>
          <button
            type="button"
            onClick={() => onAddDivider('glow')}
            className="glass-btn p-2 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1"
          >
            <GripLinesFallback />
            <span>{t('addGlowDivider', lang)}</span>
          </button>
        </div>
      </div>

      {/* Selected Menu Item Editor */}
      {selectedLayer?.type === 'menu-item' && (
        <div className="p-3 rounded-2xl bg-amber-50 border border-amber-300 space-y-2">
          <h3 className="text-xs font-extrabold text-amber-900">{t('editMenuItem', lang)}</h3>
          <div>
            <label className="text-[11px] text-amber-900/80 block mb-0.5">{t('dishName', lang)}</label>
            <input
              type="text"
              value={selectedLayer.menuTitle ?? ''}
              onChange={(e) => onUpdateProp('menuTitle', e.target.value)}
              className="soft-input w-full rounded-lg px-2 py-1 text-xs"
            />
          </div>
          <div>
            <label className="text-[11px] text-amber-900/80 block mb-0.5">{t('dishDesc', lang)}</label>
            <textarea
              rows={2}
              value={selectedLayer.menuDesc ?? ''}
              onChange={(e) => onUpdateProp('menuDesc', e.target.value)}
              className="soft-input w-full rounded-lg px-2 py-1 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[11px] text-amber-900/80 block mb-0.5">{t('price', lang)}</label>
              <input
                type="text"
                value={selectedLayer.menuPrice ?? ''}
                onChange={(e) => onUpdateProp('menuPrice', e.target.value)}
                className="soft-input w-full rounded-lg px-2 py-1 text-xs"
              />
            </div>
            <div>
              <label className="text-[11px] text-amber-900/80 block mb-0.5">{t('priceColor', lang)}</label>
              <input
                type="color"
                value={normalizeHexForInput(selectedLayer.menuPriceColor, '#22d3ee')}
                onChange={(e) => onUpdateProp('menuPriceColor', e.target.value)}
                className="w-full h-7 rounded-lg cursor-pointer border border-[#cfcec7]"
              />
            </div>
          </div>
        </div>
      )}

      {/* QR Code Generator */}
      <div className="soft-card p-3 rounded-2xl space-y-2">
        <h3 className="text-xs font-extrabold text-[#047857] flex items-center gap-1.5">
          <QrCode className="w-3.5 h-3.5" />
          <span>{t('qrGenerator', lang)}</span>
        </h3>
        <input
          type="text"
          value={qrUrl}
          onChange={(e) => setQrUrl(e.target.value)}
          placeholder={t('qrPlaceholder', lang)}
          aria-label={t('qrGenerator', lang)}
          className="soft-input w-full rounded-lg px-2.5 py-1.5 text-xs"
        />
        <button
          type="button"
          onClick={() => onAddQr(qrUrl)}
          className="w-full glass-btn py-1.5 rounded-xl text-xs font-bold text-[#047857]"
        >
          {t('addQr', lang)}
        </button>
      </div>

      {/* Icons & Badges */}
      <div className="soft-card p-3 rounded-2xl space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-extrabold text-[#6d28d9]">{t('iconsLib', lang)}</h3>
          <span className="text-[10px] text-[#525c59]">{t('clickToAdd', lang)}</span>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {ICON_LIBRARY.map((entry) => (
            <button
              key={entry.key}
              type="button"
              title={entry.label[lang]}
              aria-label={entry.label[lang]}
              onClick={() => onAddIcon(entry.key, entry.color)}
              className="glass-btn py-2 rounded-xl flex items-center justify-center"
            >
              <IconGlyph iconClass={entry.key} color={entry.color} size={16} />
            </button>
          ))}
        </div>

        {selectedLayer?.type === 'icon' && (
          <div className="pt-2 border-t border-[#d6d5cf] space-y-2">
            <h4 className="text-[11px] font-bold text-[#0f766e]">{t('customizeIcon', lang)}</h4>
            <div className="grid grid-cols-2 gap-2 items-end">
              <div>
                <label className="text-[10px] text-[#525c59] block mb-1">{t('iconColor', lang)}</label>
                <input
                  type="color"
                  value={normalizeHexForInput(selectedLayer.textColor, '#ffffff')}
                  onChange={(e) => onUpdateProp('textColor', e.target.value)}
                  className="w-full h-8 rounded-lg cursor-pointer border border-[#cfcec7]"
                />
              </div>
              <div>
                <div className="flex justify-between text-[10px] mb-1 tabular-nums">
                  <span>{t('size', lang)}</span>
                  <span>{selectedLayer.fontSize}px</span>
                </div>
                <input
                  type="range"
                  className="studio-slider"
                  min={8}
                  max={220}
                  value={selectedLayer.fontSize}
                  onChange={(e) => onUpdateIconSize(Number(e.target.value))}
                />
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-3 gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => onAddBadge(t('badgeNew', lang), '#06b6d4')}
            className="glass-btn py-1.5 rounded-lg text-[10px] font-bold text-[#0f766e]"
          >
            {t('badgeNew', lang)}
          </button>
          <button
            type="button"
            onClick={() => onAddBadge(t('badgeDiscount', lang), '#ec4899')}
            className="glass-btn py-1.5 rounded-lg text-[10px] font-bold text-[#be185d]"
          >
            {t('badgeDiscount', lang)}
          </button>
          <button
            type="button"
            onClick={() => onAddBadge(t('badgeOffer', lang), '#f59e0b')}
            className="glass-btn py-1.5 rounded-lg text-[10px] font-bold text-[#b45309]"
          >
            {t('badgeOffer', lang)}
          </button>
        </div>
      </div>

      {/* Geometric Shapes */}
      <div className="soft-card p-3 rounded-2xl space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-extrabold text-[#0f766e]">{t('geoShapes', lang)}</h3>
          <span className="text-[10px] text-[#525c59]">{t('filledAndOutline', lang)}</span>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {GEO_SHAPES.map(({ type, labelKey, color, Icon }) => (
            <button
              key={`solid-${type}`}
              type="button"
              onClick={() => onAddShape(type, color, false)}
              className="glass-btn py-2 rounded-xl flex flex-col items-center gap-1 text-[10px] font-semibold"
            >
              <Icon className="w-4 h-4" style={{ color }} />
              <span>{t(labelKey, lang)}</span>
            </button>
          ))}
        </div>

        <div className="pt-2 border-t border-[#d6d5cf] space-y-1.5">
          <span className="text-[10px] font-bold text-[#525c59] block">{t('hollowShapes', lang)}</span>
          <div className="grid grid-cols-4 gap-1.5">
            {GEO_SHAPES.map(({ type, labelKey, color, Icon }) => (
              <button
                key={`hollow-${type}`}
                type="button"
                onClick={() => onAddShape(type, color, true)}
                className="glass-btn py-2 rounded-xl flex flex-col items-center gap-1 text-[10px] font-semibold"
              >
                <Icon className="w-4 h-4 opacity-80" style={{ color }} />
                <span>{t(labelKey, lang)}</span>
              </button>
            ))}
          </div>
        </div>

        {selectedLayer?.type === 'geo-shape' && (
          <div className="pt-2 border-t border-[#d6d5cf] space-y-2">
            <h4 className="text-[11px] font-bold text-[#b45309]">{t('customizeShape', lang)}</h4>
            <label className="flex items-center gap-2 text-[11px] text-[#1f2927] cursor-pointer">
              <input
                type="checkbox"
                checked={selectedLayer.fillColor === 'transparent'}
                onChange={(e) => onToggleGeoHollow(e.target.checked)}
                className="accent-[#2f9a79] w-3.5 h-3.5"
              />
              {t('hollowToggle', lang)}
            </label>
            <div>
              <div className="flex justify-between text-[10px] mb-1 tabular-nums">
                <span>{t('shapeSize', lang)}</span>
                <span>{Math.round(selectedLayer.width)}px</span>
              </div>
              <input
                type="range"
                className="studio-slider"
                min={8}
                max={400}
                value={Math.round(selectedLayer.width)}
                onChange={(e) => onUpdateGeoSize(Number(e.target.value))}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-[#525c59] block mb-1">{t('fillColor', lang)}</label>
                <input
                  type="color"
                  value={
                    selectedLayer.fillColor === 'transparent'
                      ? normalizeHexForInput(selectedLayer.borderColor, '#a855f7')
                      : normalizeHexForInput(selectedLayer.fillColor, '#a855f7')
                  }
                  onChange={(e) => onUpdateProp('fillColor', e.target.value)}
                  className="w-full h-8 rounded-lg cursor-pointer border border-[#cfcec7]"
                />
              </div>
              <div>
                <label className="text-[10px] text-[#525c59] block mb-1">{t('strokeColor', lang)}</label>
                <input
                  type="color"
                  value={normalizeHexForInput(selectedLayer.borderColor, '#ffffff')}
                  onChange={(e) => onUpdateProp('borderColor', e.target.value)}
                  className="w-full h-8 rounded-lg cursor-pointer border border-[#cfcec7]"
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[10px] mb-1 tabular-nums">
                <span>{t('strokeWidth', lang)}</span>
                <span>{selectedLayer.borderWidth}px</span>
              </div>
              <input
                type="range"
                className="studio-slider"
                min={0}
                max={20}
                value={selectedLayer.borderWidth}
                onChange={(e) => onUpdateProp('borderWidth', Number(e.target.value))}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Simple crisp SVG icon for glowing divider button
const GripLinesFallback: React.FC = () => (
  <svg className="w-3.5 h-3.5 text-[#0f766e]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round">
    <line x1="3" y1="9" x2="21" y2="9" />
    <line x1="3" y1="15" x2="21" y2="15" />
  </svg>
);
