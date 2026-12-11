// Adds DOM matchers such as toBeInTheDocument() to Vitest's expect
import '@testing-library/jest-dom/vitest';

import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';

import i18n from '@/i18n';

// jsdom reports the browser language as English; tests use zh-TW unless they
// switch language themselves
beforeEach(async () => {
  localStorage.clear();
  await i18n.changeLanguage('zh-TW');
});

// Unmount rendered components after each test so tests don't affect each other
afterEach(() => {
  cleanup();
});
