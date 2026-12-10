import { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES } from '../i18n';
import { useAuthStore } from '../store/authStore';
import { authApi } from '../services/apiClient';

export function LanguageSwitcher() {
  const { i18n, t } = useTranslation();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const current =
    SUPPORTED_LANGUAGES.find((l) => l.code === i18n.language) ?? SUPPORTED_LANGUAGES[0];

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  async function selectLanguage(code: string) {
    void i18n.changeLanguage(code);
    setOpen(false);

    // Persist to backend if the user is logged in.
    // Failure here should never block language change on the UI.
    if (isAuthenticated) {
      try {
        await authApi.updateLocale(code);
      } catch {
        // silent — the next refresh will reconcile
      }
    }
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm text-gray-700 hover:bg-gray-100"
        aria-label={t('nav.language')}
        aria-expanded={open}
      >
        <span aria-hidden="true">🌐</span>
        <span className="hidden sm:inline">{current.nativeLabel}</span>
        <span className="text-xs text-gray-400">▾</span>
      </button>

      {open && (
        <div className="absolute end-0 mt-1 w-44 rounded-lg border border-gray-200 bg-white shadow-lg py-1 z-50">
          {SUPPORTED_LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              onClick={() => void selectLanguage(lang.code)}
              className={`w-full text-start px-3 py-2 text-sm hover:bg-gray-50 ${
                lang.code === current.code ? 'bg-blue-50 text-blue-700 font-medium' : 'text-gray-700'
              }`}
            >
              <span className="block">{lang.nativeLabel}</span>
              <span className="block text-xs text-gray-400">{lang.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}