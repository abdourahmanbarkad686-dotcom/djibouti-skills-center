import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import en from './locales/en.json';
import fr from './locales/fr.json';
import ar from './locales/ar.json';
import so from './locales/so.json';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English', nativeLabel: 'English', dir: 'ltr' },
  { code: 'fr', label: 'French', nativeLabel: 'Français', dir: 'ltr' },
  { code: 'ar', label: 'Arabic', nativeLabel: 'العربية', dir: 'rtl' },
  { code: 'so', label: 'Somali', nativeLabel: 'Soomaali', dir: 'ltr' },
] as const;

export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number]['code'];

const resources = {
  en: { translation: en },
  fr: { translation: fr },
  ar: { translation: ar },
  so: { translation: so },
};

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    supportedLngs: SUPPORTED_LANGUAGES.map((l) => l.code),
    interpolation: { escapeValue: false }, // React escapes by default
    detection: {
      order: ['localStorage', 'navigator', 'htmlTag'],
      caches: ['localStorage'],
      lookupLocalStorage: 'djl_language',
    },
  });

/**
 * Applies lang + dir to <html> so Tailwind RTL variants and
 * browser-native RTL behaviour (forms, scrollbars) kick in.
 */
export function applyDocumentDirection(lang: string): void {
  const entry = SUPPORTED_LANGUAGES.find((l) => l.code === lang);
  const dir = entry?.dir ?? 'ltr';
  document.documentElement.lang = lang;
  document.documentElement.dir = dir;
}

export function getCurrentDirection(): 'ltr' | 'rtl' {
  return (document.documentElement.dir as 'ltr' | 'rtl') || 'ltr';
}

// React to language changes: update <html> and store preference
i18n.on('languageChanged', (lang) => {
  applyDocumentDirection(lang);
  try {
    localStorage.setItem('djl_language', lang);
  } catch {
    // ignore storage errors
  }
});

// Apply once on module load
applyDocumentDirection(i18n.language || 'en');

export default i18n;