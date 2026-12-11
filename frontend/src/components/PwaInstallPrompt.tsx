import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PwaInstallPrompt() {
  const { t } = useTranslation();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    // Don't show if user already dismissed
    if (localStorage.getItem('djl_install_dismissed') === '1') return;

    function handler(e: Event) {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      // Only show prompt after user has visited twice
      const visits = parseInt(localStorage.getItem('djl_visits') || '0', 10);
      if (visits >= 2) {
        setShow(true);
      }
    }

    // Increment visit count
    const visits = parseInt(localStorage.getItem('djl_visits') || '0', 10);
    localStorage.setItem('djl_visits', String(visits + 1));

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  async function handleInstall() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setShow(false);
    setDeferredPrompt(null);
    localStorage.setItem('djl_install_dismissed', '1');
  }

  function handleDismiss() {
    setShow(false);
    localStorage.setItem('djl_install_dismissed', '1');
  }

  if (!show) return null;

  return (
    <div className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:end-4 sm:w-96 z-50 rounded-2xl border border-gray-200 bg-white shadow-xl p-4">
      <div className="flex items-start gap-3">
        <div className="shrink-0 h-10 w-10 rounded-lg bg-blue-600 text-white flex items-center justify-center text-lg font-bold">
          D
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-900">
            {t('pwa.installTitle', { defaultValue: 'Install Djibouti Skills Center' })}
          </p>
          <p className="mt-1 text-xs text-gray-600">
            {t('pwa.installDesc', {
              defaultValue: 'Add to your home screen for quick access and offline learning.',
            })}
          </p>
        </div>
        <button
          onClick={handleDismiss}
          className="shrink-0 text-gray-400 hover:text-gray-600 text-lg leading-none"
          aria-label="Dismiss"
        >
          Ã—
        </button>
      </div>
      <div className="mt-3 flex gap-2">
        <button
          onClick={handleDismiss}
          className="flex-1 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
        >
          {t('pwa.notNow', { defaultValue: 'Not now' })}
        </button>
        <button
          onClick={() => void handleInstall()}
          className="flex-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
        >
          {t('pwa.install', { defaultValue: 'Install' })}
        </button>
      </div>
    </div>
  );
}