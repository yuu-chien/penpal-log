import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { LANGUAGE_STORAGE_KEY } from '@/i18n';
import { renderRoute } from '@/test/renderRoute';

describe('SettingsPage language switcher', () => {
  it('shows the current language as selected', () => {
    renderRoute('/settings');

    expect(screen.getByRole('radio', { name: '繁體中文' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'English' })).not.toBeChecked();
  });

  it('switches the whole app and remembers the choice', async () => {
    const user = userEvent.setup();
    renderRoute('/settings');

    await user.click(screen.getByRole('radio', { name: 'English' }));

    // Page and header are translated
    expect(
      screen.getByRole('heading', { name: 'Settings' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Open menu' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'English' })).toBeChecked();

    expect(document.documentElement.lang).toBe('en');
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en');
  });
});
