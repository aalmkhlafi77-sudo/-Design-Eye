import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Language } from '../types/studio';
import { t } from '../utils/i18n';

interface PWAInstallButtonProps {
  lang: Language;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ lang }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        aria-label={t('installApp', lang)}
        className="glass-btn px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
      >
        <img
          src="/brand/icon-dark.png"
          alt=""
          className="w-4 h-4 rounded-[4px] object-contain shrink-0"
          draggable={false}
        />
        <span className="hidden lg:inline">{t('installApp', lang)}</span>
        <Download className="w-3.5 h-3.5 text-[#2f9a79] hidden sm:inline shrink-0" />
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label={t('installIOS', lang)}
          className="glass-btn px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <img
            src="/brand/icon-dark.png"
            alt=""
            className="w-4 h-4 rounded-[4px] object-contain shrink-0"
            draggable={false}
          />
          <span className="hidden lg:inline">{t('installIOS', lang)}</span>
          <Share className="w-3.5 h-3.5 text-[#2f9a79] hidden sm:inline shrink-0" />
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t('iosTitle', lang)}
            className="fixed inset-0 z-[130] flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="glass-panel w-full max-w-sm rounded-2xl p-5 space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src="/brand/icon-dark.png"
                    alt={lang === 'ar' ? 'عين التصميم' : 'Design Eye'}
                    className="w-10 h-10 object-contain shrink-0 rounded-xl shadow-xs"
                    draggable={false}
                  />
                  <h3 className="text-sm font-extrabold text-[#1f2927] truncate">{t('iosTitle', lang)}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label={t('close', lang)}
                  className="glass-btn w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs leading-relaxed text-[#525c59]">
                1. {t('iosStep1', lang)}
                <br />
                2. {t('iosStep2', lang)}
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full glass-btn-primary py-2 rounded-xl text-xs font-bold"
              >
                {t('close', lang)}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
