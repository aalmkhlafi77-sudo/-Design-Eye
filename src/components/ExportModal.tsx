import React, { useState } from 'react';
import { Download, FileText, X } from 'lucide-react';
import { Language } from '../types/studio';
import { t } from '../utils/i18n';

interface ExportModalProps {
  lang: Language;
  isOpen: boolean;
  exporting: boolean;
  pagesCount: number;
  onClose: () => void;
  onExport: (opts: {
    name: string;
    format: 'png' | 'jpeg' | 'webp' | 'pdf';
    scale: number;
    transparent: boolean;
    includeBleed: boolean;
    includeCropMarks: boolean;
    allPages: boolean;
  }) => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  lang,
  isOpen,
  exporting,
  pagesCount,
  onClose,
  onExport,
}) => {
  const [name, setName] = useState('glass-studio-pro');
  const [format, setFormat] = useState<'png' | 'jpeg' | 'webp' | 'pdf'>('png');
  const [scale, setScale] = useState(2);
  const [transparent, setTransparent] = useState(false);
  const [includeBleed, setIncludeBleed] = useState(true);
  const [includeCropMarks, setIncludeCropMarks] = useState(true);
  const [allPages, setAllPages] = useState(true);

  if (!isOpen) return null;

  const isPdf = format === 'pdf';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('exportTitle', lang)}
      className="fixed inset-0 z-[100] bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="glass-panel w-full max-w-md rounded-3xl p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-[#1f2927] flex items-center gap-2">
            {isPdf ? (
              <FileText className="w-4 h-4 text-[#0f766e]" />
            ) : (
              <Download className="w-4 h-4 text-[#0f766e]" />
            )}
            <span>{t('exportTitle', lang)}</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close', lang)}
            className="glass-btn w-8 h-8 rounded-xl flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <label className="text-xs font-semibold text-[#525c59] block mb-1">
            {t('exportName', lang)}
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="soft-input w-full rounded-xl px-3 py-2 text-xs"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-[#525c59] block mb-1">
              {t('exportFormat', lang)}
            </label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as 'png' | 'jpeg' | 'webp' | 'pdf')}
              className="soft-input w-full rounded-xl px-3 py-2 text-xs"
            >
              <option value="png">PNG</option>
              <option value="jpeg">JPG</option>
              <option value="webp">WEBP</option>
              <option value="pdf">{t('pdfFormatLabel', lang)}</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-[#525c59] block mb-1">
              {t('exportScale', lang)}
            </label>
            <select
              value={scale}
              onChange={(e) => setScale(Number(e.target.value))}
              className="soft-input w-full rounded-xl px-3 py-2 text-xs"
            >
              <option value={1}>{t('scale1x', lang)}</option>
              <option value={2}>{t('scale2x', lang)}</option>
              <option value={3}>{t('scale3x', lang)}</option>
            </select>
          </div>
        </div>

        {!isPdf ? (
          <label className="flex items-center gap-2 text-xs text-[#1f2927] cursor-pointer">
            <input
              type="checkbox"
              checked={transparent}
              onChange={(e) => setTransparent(e.target.checked)}
              className="accent-[#2f9a79] w-4 h-4"
            />
            {t('exportTransparent', lang)}
          </label>
        ) : (
          <div className="soft-card p-3 rounded-2xl space-y-2.5">
            <label className="flex items-center gap-2 text-xs text-[#1f2927] cursor-pointer">
              <input
                type="checkbox"
                checked={includeBleed}
                onChange={(e) => setIncludeBleed(e.target.checked)}
                className="accent-[#2f9a79] w-4 h-4"
              />
              {t('pdfBleed', lang)}
            </label>
            <label className="flex items-center gap-2 text-xs text-[#1f2927] cursor-pointer">
              <input
                type="checkbox"
                checked={includeCropMarks}
                onChange={(e) => setIncludeCropMarks(e.target.checked)}
                className="accent-[#2f9a79] w-4 h-4"
              />
              {t('pdfCropMarks', lang)}
            </label>
            {pagesCount > 1 && (
              <label className="flex items-center gap-2 text-xs text-[#1f2927] cursor-pointer">
                <input
                  type="checkbox"
                  checked={allPages}
                  onChange={(e) => setAllPages(e.target.checked)}
                  className="accent-[#2f9a79] w-4 h-4"
                />
                {t('pdfAllPages', lang)} ({pagesCount})
              </label>
            )}
          </div>
        )}

        <button
          type="button"
          disabled={exporting}
          onClick={() =>
            onExport({
              name: name.trim() || 'glass-studio-pro',
              format,
              scale,
              transparent,
              includeBleed,
              includeCropMarks,
              allPages,
            })
          }
          className="w-full glass-btn-primary py-3 rounded-xl text-sm font-bold"
        >
          {exporting ? t('exporting', lang) : t('exportConfirm', lang)}
        </button>
      </div>
    </div>
  );
};
