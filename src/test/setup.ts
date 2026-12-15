import '@testing-library/jest-dom/vitest';

import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

import i18n from '@/i18n';

import { setScreenWidth } from './setScreenWidth';

beforeEach(async () => {
  localStorage.clear();
  // jsdom's browser language is English
  await i18n.changeLanguage('zh-TW');
  setScreenWidth(375);
});

afterEach(() => {
  cleanup();
  // Undo setScreenWidth
  vi.unstubAllGlobals();
});
