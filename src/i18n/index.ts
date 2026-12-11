import { initReactI18next } from 'react-i18next';

import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import en from './locales/en.json';
import zhTW from './locales/zh-TW.json';

export const supportedLanguages = ['zh-TW', 'en'] as const;
export type Language = (typeof supportedLanguages)[number];

export const LANGUAGE_STORAGE_KEY = 'penpal-log.language';

// Any Chinese browser language (zh-TW, zh-Hant, zh-HK, zh-CN...) gets zh-TW;
// everything else gets English.
export function toSupportedLanguage(lng: string): Language {
  return lng.toLowerCase().startsWith('zh') ? 'zh-TW' : 'en';
}

// Keep <html lang> in sync so screen readers and fonts use the right language
i18n.on('languageChanged', (lng) => {
  document.documentElement.lang = lng;
});

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      'zh-TW': { translation: zhTW },
      en: { translation: en },
    },
    supportedLngs: supportedLanguages,
    fallbackLng: 'en',
    // Translations are bundled, so finish initializing before the first render
    initAsync: false,
    detection: {
      // A language the user picked (saved in localStorage) wins over the browser's
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: LANGUAGE_STORAGE_KEY,
      // Don't save the detected language; only save when the user picks one
      caches: [],
      convertDetectedLanguage: toSupportedLanguage,
    },
    interpolation: {
      // React already escapes rendered text
      escapeValue: false,
    },
  });

export default i18n;
