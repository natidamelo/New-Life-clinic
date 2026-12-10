import React, { useEffect, useState } from 'react';
import { Download, Share, PlusSquare, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const DISMISS_STORAGE_KEY = 'pwa_install_dismissed_at';
const DISMISS_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export const InstallAppPrompt: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIosBrowser, setIsIosBrowser] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true;

    if (isStandalone) return;

    try {
      const dismissedRaw = localStorage.getItem(DISMISS_STORAGE_KEY);
      if (dismissedRaw) {
        const elapsed = Date.now() - Number(dismissedRaw);
        if (!Number.isNaN(elapsed) && elapsed < DISMISS_DAYS_MS) {
          return;
        }
      }
    } catch {
      // ignore storage errors
    }

    const ua = window.navigator.userAgent || '';
    const isIos = /iPad|iPhone|iPod/.test(ua) && !(window as any).MSStream;
    const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);

    if (isIos && isSafari) {
      setIsIosBrowser(true);
      setIsVisible(true);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIsVisible(true);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsVisible(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleDismiss = () => {
    setIsVisible(false);
    try {
      localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
    } catch {
      // ignore storage errors
    }
  };

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setIsVisible(false);
    }
    setDeferredPrompt(null);
  };

  if (!isVisible || (!deferredPrompt && !isIosBrowser)) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-label="Install New Life Clinic App"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-sm z-[120] rounded-2xl bg-[#FCFBF7]/95 backdrop-blur-xl border border-[#DFD9CB] shadow-[0_20px_50px_-12px_rgba(15,76,69,0.28)] p-3.5 text-[#142A27]"
    >
      <div className="flex items-start gap-3">
        <img
          src="/icons/icon-192x192.png"
          alt="New Life Clinic App Icon"
          className="h-12 w-12 rounded-xl shrink-0 shadow-sm border border-[#0F4C45]/15"
        />

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-black text-[#142A27] leading-tight">
                Install New Life Clinic
              </p>
              <p className="text-[11px] text-[#566661] mt-0.5 leading-snug">
                {deferredPrompt
                  ? 'Add to your phone home screen for fast app access.'
                  : 'Install as a phone app with quick home screen launch.'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss install prompt"
              className="p-1 rounded-lg text-[#566661] hover:text-[#142A27] hover:bg-[#EDE8DC] transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {deferredPrompt ? (
            <div className="mt-2.5 flex items-center gap-2">
              <button
                type="button"
                onClick={handleInstallClick}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0F4C45] hover:bg-[#0B3B35] text-white text-[11px] font-bold shadow-sm transition-colors cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Install App
              </button>
              <button
                type="button"
                onClick={handleDismiss}
                className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-[#566661] hover:text-[#142A27] cursor-pointer"
              >
                Later
              </button>
            </div>
          ) : (
            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[#0F4C45] bg-[#E8F3EE] border border-[#C6E2D6] rounded-xl px-2.5 py-1.5">
              <span>Tap</span>
              <Share className="h-3.5 w-3.5 inline shrink-0" />
              <span>Share, then</span>
              <PlusSquare className="h-3.5 w-3.5 inline shrink-0" />
              <span className="font-bold">Add to Home Screen</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default InstallAppPrompt;
