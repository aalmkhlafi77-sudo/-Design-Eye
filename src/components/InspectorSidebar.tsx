import React from 'react';
import { Layers, PaintBucket, Shapes, SlidersHorizontal, Type, Wand2, X } from 'lucide-react';
import {
  AlignMode,
  GeoShapeType,
  Language,
  Layer,
  StudioState,
  TabId,
  TemplateId,
} from '../types/studio';
import { I18nKey, t } from '../utils/i18n';
import { BackgroundTab } from './tabs/BackgroundTab';
import { ElementsTab } from './tabs/ElementsTab';
import { FiltersTab } from './tabs/FiltersTab';
import { FrameTab } from './tabs/FrameTab';
import { LayersTab } from './tabs/LayersTab';
import { TextTab } from './tabs/TextTab';

interface InspectorSidebarProps {
  lang: Language;
  activeTab: TabId;
  state: StudioState;
  selectedLayer: Layer | null;
  selectedIds: string[];
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectTab: (tab: TabId) => void;
  onSelectLayer: (id: string, multi?: boolean) => void;
  onAddText: () => void;
  onToggleVisible: (id: string) => void;
  onToggleLock: (id: string) => void;
  onAlign: (mode: AlignMode) => void;
  onApplyPreset: (preset: 'floating' | 'neon') => void;
  onGroupLayers: () => void;
  onUngroupLayers: () => void;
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
  onResetPerspective: () => void;
  onResetFilters: () => void;
  onOpenRetouch: () => void;
  onOpenBgRemove: () => void;
  onUpdateBg: (patch: Partial<StudioState>) => void;
  onApplyBgPreset: (angle: number, c1: string, c2: string, c3: string) => void;
  onPickEyeDropper: (prop: 'textColor') => void;
}

const TABS: { id: TabId; labelKey: I18nKey; Icon: React.FC<{ className?: string }> }[] = [
  { id: 'tab-layers', labelKey: 'tabLayers', Icon: Layers },
  { id: 'tab-elements', labelKey: 'tabA4', Icon: Shapes },
  { id: 'tab-frame', labelKey: 'tabFrame', Icon: Wand2 },
  { id: 'tab-filters', labelKey: 'tabFilters', Icon: SlidersHorizontal },
  { id: 'tab-bg', labelKey: 'tabBg', Icon: PaintBucket },
  { id: 'tab-text', labelKey: 'tabText', Icon: Type },
];

export const InspectorSidebar: React.FC<InspectorSidebarProps> = (props) => {
  const { lang, activeTab, mobileOpen, onCloseMobile, onSelectTab } = props;

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/35 md:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside
        className={`glass-panel print-hide fixed md:static top-14 bottom-0 z-40 w-[320px] max-w-[90vw] lg:w-[344px] shrink-0 flex flex-col border-e border-[#d6d5cf] overflow-hidden transition-transform duration-200 ${
          lang === 'ar'
            ? `right-0 ${mobileOpen ? 'translate-x-0' : 'translate-x-full md:translate-x-0'}`
            : `left-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`
        }`}
      >
        <div className="flex items-center justify-between px-3 py-1.5 border-b border-[#d6d5cf] md:hidden">
          <span className="text-xs font-extrabold text-[#1f2927]">{t('toggleInspector', lang)}</span>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label={t('close', lang)}
            className="glass-btn w-7 h-7 rounded-lg flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Bar */}
        <div
          role="tablist"
          aria-label="Studio inspector"
          className="grid grid-cols-6 gap-1 p-1.5 border-b border-[#d6d5cf] text-[10px] font-bold shrink-0"
        >
          {TABS.map(({ id, labelKey, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectTab(id)}
                className={`tab-btn py-1.5 px-0.5 rounded-xl flex flex-col items-center gap-0.5 whitespace-nowrap ${
                  active ? 'active' : ''
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t(labelKey, lang)}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Tab Body */}
        <div className="flex-1 overflow-y-auto p-3 flex flex-col">
          <div className="shrink-0">
            {activeTab === 'tab-layers' && (
              <LayersTab
                lang={lang}
                layers={props.state.layers}
                selectedId={props.state.selectedId}
                selectedIds={props.selectedIds}
                onSelectLayer={props.onSelectLayer}
                onAddText={props.onAddText}
                onToggleVisible={props.onToggleVisible}
                onToggleLock={props.onToggleLock}
                onAlign={props.onAlign}
                onApplyPreset={props.onApplyPreset}
                onGroupLayers={props.onGroupLayers}
                onUngroupLayers={props.onUngroupLayers}
              />
            )}
            {activeTab === 'tab-elements' && (
              <ElementsTab
                lang={lang}
                selectedLayer={props.selectedLayer}
                onLoadTemplate={props.onLoadTemplate}
                onAddMenuItem={props.onAddMenuItem}
                onAddArticle={props.onAddArticle}
                onAddDivider={props.onAddDivider}
                onAddQr={props.onAddQr}
                onAddIcon={props.onAddIcon}
                onAddBadge={props.onAddBadge}
                onAddShape={props.onAddShape}
                onUpdateProp={props.onUpdateProp}
                onUpdateIconSize={props.onUpdateIconSize}
                onUpdateGeoSize={props.onUpdateGeoSize}
                onToggleGeoHollow={props.onToggleGeoHollow}
              />
            )}
            {activeTab === 'tab-frame' && (
              <FrameTab
                lang={lang}
                layer={props.selectedLayer}
                onUpdateProp={props.onUpdateProp}
                onResetPerspective={props.onResetPerspective}
              />
            )}
            {activeTab === 'tab-filters' && (
              <FiltersTab
                lang={lang}
                layer={props.selectedLayer}
                onUpdateProp={props.onUpdateProp}
                onResetFilters={props.onResetFilters}
                onOpenRetouch={props.onOpenRetouch}
                onOpenBgRemove={props.onOpenBgRemove}
              />
            )}
            {activeTab === 'tab-bg' && (
              <BackgroundTab
                lang={lang}
                state={props.state}
                onUpdateBg={props.onUpdateBg}
                onApplyPreset={props.onApplyBgPreset}
              />
            )}
            {activeTab === 'tab-text' && (
              <TextTab
                lang={lang}
                layer={props.selectedLayer}
                onAddText={props.onAddText}
                onUpdateProp={props.onUpdateProp}
                onPickEyeDropper={props.onPickEyeDropper}
              />
            )}
          </div>

          <div className="mt-auto pt-5 pb-2 flex flex-col items-center justify-center pointer-events-none select-none">
            <img
              src="/brand/logo-wordmark.png"
              alt={lang === 'ar' ? 'عين التصميم' : 'Design Eye'}
              draggable={false}
              className="w-40 max-w-[78%] h-auto object-contain opacity-80"
            />
          </div>
        </div>

        {/* Designer Footer Credit */}
        <footer className="px-3 py-2 border-t border-[#d6d5cf] text-center text-[10px] text-[#525c59] shrink-0">
          <a
            href="https://almkhlafi.carpetbazar.org/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 hover:text-[#0f766e] transition-colors font-semibold"
          >
            <img
              src="/brand/logo-mark.png"
              alt=""
              className="w-4 h-4 object-contain shrink-0"
              draggable={false}
            />
            <span>{t('designerCredit', lang)}</span>
          </a>
        </footer>
      </aside>
    </>
  );
};
