import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it } from 'vitest';

import { setLanguage } from '@/i18n';
import { renderRoute } from '@/test/renderRoute';

// The first on-demand load compiles the Markdown renderer, slower than findBy waits
beforeAll(() =>
  Promise.all([import('./AboutPage'), import('../privacy/PrivacyPage')]),
);

describe('AboutPage', () => {
  it.each([
    ['zh-TW', '關於 PenpalLog', '資料存在哪裡'],
    ['en', 'About PenpalLog', 'Where your data is kept'],
  ] as const)('is written in %s', async (language, title, section) => {
    await act(() => setLanguage(language));
    renderRoute('/about');

    expect(
      await screen.findByRole('heading', { level: 1, name: title }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: section }),
    ).toBeInTheDocument();
  });

  it('opens the privacy policy in the app, and other sites in a new tab', async () => {
    const user = userEvent.setup();
    const { router } = renderRoute('/about');

    expect(
      await screen.findByRole('link', { name: 'GitHub Issues' }),
    ).toHaveAttribute('target', '_blank');
    const policy = screen.getByRole('link', { name: '隱私權政策' });
    expect(policy).not.toHaveAttribute('target');

    await user.click(policy);

    expect(router.state.location.pathname).toBe('/privacy');
    expect(
      await screen.findByRole('heading', { name: 'PenpalLog 隱私權政策' }),
    ).toBeInTheDocument();
  });
});
