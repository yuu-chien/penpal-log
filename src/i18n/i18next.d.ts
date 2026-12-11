import 'i18next';

import type zhTW from './locales/zh-TW.json';

// Type-check translation keys: t('home.title') is OK, t('home.typo') is an error
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: {
      translation: typeof zhTW;
    };
  }
}
