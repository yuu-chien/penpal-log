// Adds DOM matchers such as toBeInTheDocument() to Vitest's expect
import '@testing-library/jest-dom/vitest';

import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

import i18n from '@/i18n';

import { setScreenWidth } from './setScreenWidth';

beforeEach(async () => {
  localStorage.clear();
  // jsdom reports the browser language as English; tests use zh-TW unless
  // they switch language themselves
  await i18n.changeLanguage('zh-TW');
  // The app is mobile first, so tests use a phone-sized screen unless they
  // set another width themselves
  setScreenWidth(375);
});

afterEach(() => {
  // Unmount rendered components so tests don't affect each other
  cleanup();
  // Undo setScreenWidth
  vi.unstubAllGlobals();
});
