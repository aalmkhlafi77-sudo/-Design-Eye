import React from 'react';
import {
  CloudUpload,
  Download,
  FilePlus2,
  FolderKanban,
  FolderOpen,
  Globe,
  Grid3x3,
  PanelRight,
  Printer,
  Redo2,
  Save,
  Scan,
  Sparkles,
  Undo2,
} from 'lucide-react';
import { CustomCanvasPreset, Language } from '../types/studio';
import { t } from '../utils/i18n';
import { PWAInstallButton } from './PWAInstallButton';

interface StudioHeaderProps {
  lang: Language;
  canUndo: boolean;
  canRedo: boolean;
  canvasPreset: string;
  customPresets: CustomCanvasPreset[];
  showSafeMargin: boolean;
  showGrid: boolean;
  onNewProject: () => void;
  onOpenProjects: () => void;
  onSaveJSON: () => void;
  onLoadJSON: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onUndo: () => void;
  onRedo: () => void;
  onChangeCanvasPreset: (val: string) => void;
  onToggleSafeMargin: () => void;
  onToggleGrid: () => void;
  onOpenRetouch: () => void;
  onUploadImages: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onChangeLanguage: (lang: Language) => void;
  onPrint: () => void;
  onOpenExport: () => void;
  onToggleMobileSidebar: () => void;
}

export const StudioHeader: React.FC<StudioHeaderProps> = ({
  lang,
  canUndo,
  canRedo,
  canvasPreset,
  customPresets,
  showSafeMargin,
  showGrid,
  onNewProject,
  onOpenProjects,
  onSaveJSON,
  onLoadJSON,
  onUndo,
  onRedo,
  onChangeCanvasPreset,
  onToggleSafeMargin,
  onToggleGrid,
  onOpenRetouch,
  onUploadImages,
  onChangeLanguage,
  onPrint,
  onOpenExport,
  onToggleMobileSidebar,
}) => {
  return (
    <header className="glass-panel print-hide relative z-30 h-14 px-2.5 lg:px-4 flex items-center justify-between gap-2 border-b border-[#d6d5cf] shrink-0 overflow-x-auto">
      {/* Start Zone: Brand & Project Actions */}
      <div className="flex items-center gap-1.5 lg:gap-2 shrink-0">
        <button
          type="button"
          onClick={onToggleMobileSidebar}
          aria-label={t('toggleInspector', lang)}
          className="glass-btn md:hidden w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
        >
          <PanelRight className="w-4 h-4 text-[#0f766e]" />
        </button>

        <h1 className="flex items-center shrink-0 me-1">
          <img
            src="/brand/icon-light.png"
            alt={`${t('brandTitle', lang)} Pro`}
            draggable={false}
            className="xl:hidden w-9 h-9 object-contain select-none drop-shadow-xs"
          />
          <img
            src="/brand/logo-wordmark.png"
            alt={`${t('brandTitle', lang)} Pro`}
            draggable={false}
            className="hidden xl:block h-10 w-auto object-contain select-none"
          />
        </h1>

        <div className="h-5 w-px bg-[#d6d5cf] mx-0.5 hidden sm:block shrink-0" />

        <button
          type="button"
          onClick={onOpenProjects}
          title={t('projectsBtn', lang)}
          aria-label={t('projectsBtn', lang)}
          className="glass-btn px-2 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <FolderKanban className="w-3.5 h-3.5 text-[#0f766e]" />
          <span className="hidden lg:inline">{t('projectsBtn', lang)}</span>
        </button>

        <button
          type="button"
          onClick={onNewProject}
          title={t('newBtn', lang)}
          aria-label={t('newBtn', lang)}
          className="glass-btn px-2 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <FilePlus2 className="w-3.5 h-3.5 text-[#0f766e]" />
          <span className="hidden 2xl:inline">{t('newBtn', lang)}</span>
        </button>

        <button
          type="button"
          onClick={onSaveJSON}
          title={t('saveBtn', lang)}
          aria-label={t('saveBtn', lang)}
          className="glass-btn px-2 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Save className="w-3.5 h-3.5 text-[#047857]" />
          <span className="hidden 2xl:inline">{t('saveBtn', lang)}</span>
        </button>

        <label
          title={t('openBtn', lang)}
          aria-label={t('openBtn', lang)}
          className="glass-btn px-2 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          <FolderOpen className="w-3.5 h-3.5 text-[#b45309]" />
          <span className="hidden 2xl:inline">{t('openBtn', lang)}</span>
          <input type="file" accept=".json" className="hidden" onChange={onLoadJSON} />
        </label>

        <div className="h-5 w-px bg-[#d6d5cf] mx-0.5 hidden sm:block shrink-0" />

        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          title={t('undoTitle', lang)}
          aria-label={t('undoTitle', lang)}
          className="glass-btn w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
        >
          {lang === 'ar' ? <Redo2 className="w-3.5 h-3.5" /> : <Undo2 className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          title={t('redoTitle', lang)}
          aria-label={t('redoTitle', lang)}
          className="glass-btn w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
        >
          {lang === 'ar' ? <Undo2 className="w-3.5 h-3.5" /> : <Redo2 className="w-3.5 h-3.5" />}
        </button>

        <select
          id="canvas-preset"
          aria-label={t('canvasPresetTitle', lang)}
          value={canvasPreset}
          onChange={(e) => onChangeCanvasPreset(e.target.value)}
          className="glass-btn text-xs font-semibold rounded-xl px-2 py-1.5 outline-none cursor-pointer shrink-0 max-w-[175px]"
        >
          <option value="1280x720">{t('presetWide', lang)}</option>
          <option value="1080x1080">{t('presetSquare', lang)}</option>
          <option value="1080x1920">{t('presetStory', lang)}</option>
          <option value="1920x1080">{t('presetPresentation', lang)}</option>
          <option value="794x1123">{t('presetA4Portrait', lang)}</option>
          <option value="1123x794">{t('presetA4Landscape', lang)}</option>
          {customPresets.map((cp) => (
            <option key={cp.id} value={`${cp.width}x${cp.height}`}>
              {cp.name} ({cp.width}×{cp.height})
            </option>
          ))}
        </select>
      </div>

      {/* End Zone: Quick View Controls, Retouch, Upload, Language, Print, Export */}
      <div className="flex items-center gap-1.5 lg:gap-2 shrink-0">
        <button
          type="button"
          onClick={onToggleSafeMargin}
          aria-pressed={showSafeMargin}
          aria-label={t('margins', lang)}
          title={t('margins', lang)}
          className={`px-2 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
            showSafeMargin ? 'glass-btn-active' : 'glass-btn'
          }`}
        >
          <Scan className="w-3.5 h-3.5" />
          <span className="hidden 2xl:inline">{t('margins', lang)}</span>
        </button>

        <button
          type="button"
          onClick={onToggleGrid}
          aria-pressed={showGrid}
          aria-label={t('grid', lang)}
          title={t('grid', lang)}
          className={`px-2 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
            showGrid ? 'glass-btn-active' : 'glass-btn'
          }`}
        >
          <Grid3x3 className="w-3.5 h-3.5" />
          <span className="hidden 2xl:inline">{t('grid', lang)}</span>
        </button>

        <button
          type="button"
          onClick={onOpenRetouch}
          aria-label={t('retouch', lang)}
          title={t('retouch', lang)}
          className="glass-btn px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#2f9a79]" />
          <span className="hidden lg:inline">{t('retouch', lang)}</span>
        </button>

        <label
          aria-label={t('upload', lang)}
          title={t('upload', lang)}
          className="glass-btn px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          <CloudUpload className="w-3.5 h-3.5 text-[#2f9a79]" />
          <span className="hidden sm:inline">{t('upload', lang)}</span>
          <input type="file" accept="image/*" multiple className="hidden" onChange={onUploadImages} />
        </label>

        <div
          title="AR / EN / TR"
          className="glass-btn px-2 py-1 rounded-xl text-xs font-bold flex items-center gap-1 border border-[#2f9a79]/35 bg-[#d7f7ec]/55 shrink-0"
        >
          <Globe className="w-3.5 h-3.5 text-[#0f766e] shrink-0" />
          <select
            aria-label="Language"
            value={lang}
            onChange={(e) => onChangeLanguage(e.target.value as Language)}
            className="bg-transparent outline-none cursor-pointer text-xs font-extrabold text-[#163329]"
          >
            <option value="ar">AR</option>
            <option value="en">EN</option>
            <option value="tr">TR</option>
          </select>
        </div>

        <PWAInstallButton lang={lang} />

        <button
          type="button"
          onClick={onPrint}
          aria-label={t('printPdf', lang)}
          title={t('printPdf', lang)}
          className="glass-btn px-2 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Printer className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">PDF</span>
        </button>

        <button
          type="button"
          onClick={onOpenExport}
          className="glass-btn-primary px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{t('export', lang)}</span>
        </button>
      </div>
    </header>
  );
};
