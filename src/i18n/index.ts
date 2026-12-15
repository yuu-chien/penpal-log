import { initReactI18next } from 'react-i18next';

import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import en from './locales/en.json';
import zhTW from './locales/zh-TW.json';

export const supportedLanguages = ['zh-TW', 'en'] as const;
export type Language = (typeof supportedLanguages)[number];

// Not translated on purpose: users find their own language in any UI language
export const languageNames: Record<Language, string> = {
  'zh-TW': '繁體中文',
  en: 'English',
};

export const LANGUAGE_STORAGE_KEY = 'penpal-log.language';

// TODO: save to the spreadsheet's settings sheet so it syncs across devices
export async function setLanguage(lng: Language) {
  await i18n.changeLanguage(lng);
  localStorage.setItem(LANGUAGE_STORAGE_KEY, lng);
}

// Any Chinese variant (zh-Hant, zh-HK, zh-CN...) gets zh-TW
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
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: LANGUAGE_STORAGE_KEY,
      // Only a language the user picked is saved, not a detected one
      caches: [],
      convertDetectedLanguage: toSupportedLanguage,
    },
    interpolation: {
      // React already escapes rendered text
      escapeValue: false,
    },
  });

export default i18n;
