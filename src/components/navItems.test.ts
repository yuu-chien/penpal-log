import { describe, expect, it } from 'vitest';

import { getActiveNavKey } from './navItems';

describe('getActiveNavKey', () => {
  it.each([
    ['/', 'home'],
    ['/letters', 'letters'],
    ['/penpals', 'penpals'],
    ['/penpals/abc', 'penpals'],
    ['/settings', 'settings'],
    ['/about', 'about'],
    ['/privacy', 'privacy'],
  ])('highlights the right item for %s', (pathname, expected) => {
    expect(getActiveNavKey(pathname)).toBe(expected);
  });

  it('highlights nothing for unknown paths', () => {
    expect(getActiveNavKey('/no-such-page')).toBeNull();
    // Only whole path segments count
    expect(getActiveNavKey('/settingsx')).toBeNull();
  });
});
