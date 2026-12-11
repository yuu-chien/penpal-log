import { describe, expect, it } from 'vitest';

import { toSupportedLanguage } from '@/i18n';

import en from './locales/en.json';
import zhTW from './locales/zh-TW.json';

// Flatten nested keys: { home: { title } } -> ['home.title']
function keysOf(obj: object, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([key, value]) =>
    typeof value === 'object' && value !== null
      ? keysOf(value, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  );
}

describe('locales', () => {
  it('en has exactly the same keys as zh-TW', () => {
    expect(keysOf(en).sort()).toEqual(keysOf(zhTW).sort());
  });
});

describe('toSupportedLanguage', () => {
  it.each(['zh-TW', 'zh-Hant-TW', 'zh-HK', 'zh-CN', 'zh'])(
    'maps %s to zh-TW',
    (lng) => {
      expect(toSupportedLanguage(lng)).toBe('zh-TW');
    },
  );

  it.each(['en', 'en-US', 'ja-JP', 'fr'])('maps %s to en', (lng) => {
    expect(toSupportedLanguage(lng)).toBe('en');
  });
});
