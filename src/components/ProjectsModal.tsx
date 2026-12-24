import React, { useState } from 'react';
import { FolderKanban, FolderOpen, Plus, Ruler, Save, Trash2, X } from 'lucide-react';
import { CustomCanvasPreset, Language, SavedProjectRecord } from '../types/studio';
import { t } from '../utils/i18n';

interface ProjectsModalProps {
  lang: Language;
  isOpen: boolean;
  projects: SavedProjectRecord[];
  customPresets: CustomCanvasPreset[];
  currentW: number;
  currentH: number;
  onClose: () => void;
  onSaveCurrentProject: (name: string) => void;
  onLoadProject: (record: SavedProjectRecord) => void;
  onDeleteProject: (id: string) => void;
  onSaveCustomPreset: (name: string, width: number, height: number) => void;
  onApplyCustomPreset: (preset: CustomCanvasPreset) => void;
  onDeleteCustomPreset: (id: string) => void;
}

export const ProjectsModal: React.FC<ProjectsModalProps> = ({
  lang,
  isOpen,
  projects,
  customPresets,
  currentW,
  currentH,
  onClose,
  onSaveCurrentProject,
  onLoadProject,
  onDeleteProject,
  onSaveCustomPreset,
  onApplyCustomPreset,
  onDeleteCustomPreset,
}) => {
  const [projectName, setProjectName] = useState('');
  const [presetName, setPresetName] = useState('');
  const [customW, setCustomW] = useState(currentW);
  const [customH, setCustomH] = useState(currentH);

  if (!isOpen) return null;

  const handleSaveProj = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = projectName.trim();
    if (!clean) return;
    onSaveCurrentProject(clean);
    setProjectName('');
  };

  const handleSavePreset = (e: React.FormEvent) => {
    e.preventDefault();
    const w = Math.max(120, Math.min(8000, Math.round(customW || 1080)));
    const h = Math.max(120, Math.min(8000, Math.round(customH || 1080)));
    const clean = presetName.trim() || `${w}×${h}`;
    onSaveCustomPreset(clean, w, h);
    setPresetName('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('projectsTitle', lang)}
      className="fixed inset-0 z-[98] bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="glass-panel w-full max-w-2xl max-h-[88vh] rounded-3xl flex flex-col overflow-hidden bg-[#f4f4f1] border border-[#d6d5cf]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-[#d6d5cf] flex items-center justify-between gap-3 bg-[#ecebe6] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/brand/icon-dark.png"
              alt={lang === 'ar' ? 'عين التصميم' : 'Design Eye'}
              className="w-9 h-9 object-contain shrink-0"
              draggable={false}
            />
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-[#1f2927] truncate">{t('projectsTitle', lang)}</h2>
              <p className="text-[10px] text-[#525c59] truncate">{t('projectsSubtitle', lang)}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close', lang)}
            className="glass-btn w-8 h-8 rounded-xl flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Save Current Design */}
          <form onSubmit={handleSaveProj} className="soft-card p-3.5 rounded-2xl space-y-2.5">
            <h3 className="text-xs font-extrabold text-[#0f766e] flex items-center gap-1.5">
              <Save className="w-3.5 h-3.5" />
              <span>{t('saveCurrentProject', lang)}</span>
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder={t('projectNamePlaceholder', lang)}
                className="soft-input flex-1 rounded-xl px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={!projectName.trim()}
                className="glass-btn-primary px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t('saveBtn', lang)}</span>
              </button>
            </div>
          </form>

          {/* Saved Projects Grid */}
          <div className="space-y-2" data-testid="saved-projects-list">
            {projects.length === 0 ? (
              <div className="soft-card p-5 rounded-2xl text-center text-xs text-[#525c59]">
                {t('savedProjectsEmpty', lang)}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {projects.map((p) => (
                  <div
                    key={p.id}
                    className="soft-card rounded-2xl p-2.5 flex items-center gap-3 border border-[#d6d5cf]"
                  >
                    <div className="w-16 h-12 rounded-xl overflow-hidden bg-[#140f2c] shrink-0 border border-black/10 flex items-center justify-center">
                      {p.thumbnail ? (
                        <img src={p.thumbnail} alt={p.name} className="w-full h-full object-cover" />
                      ) : (
                        <FolderKanban className="w-4 h-4 text-[#9ee6cf]" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-extrabold text-[#1f2927] truncate">{p.name}</div>
                      <div className="text-[10px] text-[#525c59] tabular-nums mt-0.5">
                        <span dir="ltr">
                          {p.canvasW}×{p.canvasH}
                        </span>{' '}
                        • {p.pagesCount} {t('pagesWord', lang)}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onLoadProject(p)}
                        title={t('openProject', lang)}
                        aria-label={`${t('openProject', lang)}: ${p.name}`}
                        className="glass-btn px-2.5 py-1.5 rounded-lg text-[10px] font-bold text-[#0f766e] flex items-center gap-1"
                      >
                        <FolderOpen className="w-3 h-3" />
                        <span>{t('openProject', lang)}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteProject(p.id)}
                        title={t('deleteProject', lang)}
                        aria-label={`${t('deleteProject', lang)}: ${p.name}`}
                        className="glass-btn w-7 h-7 rounded-lg flex items-center justify-center text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Custom Canvas Sizes */}
          <div className="soft-card p-3.5 rounded-2xl space-y-3 border-t border-[#d6d5cf]">
            <h3 className="text-xs font-extrabold text-[#6d28d9] flex items-center gap-1.5">
              <Ruler className="w-3.5 h-3.5" />
              <span>{t('customCanvasTitle', lang)}</span>
            </h3>
            <form onSubmit={handleSavePreset} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="text"
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                placeholder={t('presetNamePlaceholder', lang)}
                className="soft-input sm:col-span-5 rounded-xl px-3 py-2 text-xs"
              />
              <input
                type="number"
                min={120}
                max={8000}
                value={customW}
                onChange={(e) => setCustomW(Number(e.target.value))}
                aria-label={t('width', lang)}
                className="soft-input sm:col-span-2 rounded-xl px-2.5 py-2 text-xs tabular-nums"
              />
              <input
                type="number"
                min={120}
                max={8000}
                value={customH}
                onChange={(e) => setCustomH(Number(e.target.value))}
                aria-label={t('height', lang)}
                className="soft-input sm:col-span-2 rounded-xl px-2.5 py-2 text-xs tabular-nums"
              />
              <button
                type="submit"
                className="glass-btn-primary sm:col-span-3 py-2 px-3 rounded-xl text-xs font-bold whitespace-nowrap"
              >
                {t('saveCustomPreset', lang)}
              </button>
            </form>

            {customPresets.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <div className="text-[10px] font-bold text-[#525c59]">{t('customPresetsTitle', lang)}</div>
                <div className="flex flex-wrap gap-1.5">
                  {customPresets.map((cp) => (
                    <div
                      key={cp.id}
                      className="flex items-center gap-1 bg-white/80 border border-[#d6d5cf] rounded-xl px-2 py-1 text-[11px]"
                    >
                      <button
                        type="button"
                        onClick={() => onApplyCustomPreset(cp)}
                        className="font-bold text-[#1f2927] hover:text-[#0f766e]"
                      >
                        {cp.name}{' '}
                        <span dir="ltr" className="text-[10px] text-[#525c59]">
                          ({cp.width}×{cp.height})
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCustomPreset(cp.id)}
                        aria-label={`${t('deleteProject', lang)}: ${cp.name}`}
                        className="text-red-500 hover:text-red-700 p-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
