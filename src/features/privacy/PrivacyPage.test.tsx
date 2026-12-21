import { act, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';

import { setLanguage } from '@/i18n';
import { renderRoute } from '@/test/renderRoute';

// The first on-demand load compiles the Markdown renderer, slower than findBy waits
beforeAll(() => import('./PrivacyPage'));

describe('PrivacyPage', () => {
  it('shows the policy with its sections', async () => {
    renderRoute('/privacy');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'PenpalLog 隱私權政策',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: '12. 聯絡方式' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 3, name: '9-1. 刪除試算表' }),
    ).toBeInTheDocument();
  });

  it('opens links in a new tab', async () => {
    renderRoute('/privacy');

    const link = await screen.findByRole('link', { name: 'GitHub Issues' });
    expect(link).toHaveAttribute(
      'href',
      'https://github.com/yuu-chien/penpal-log/issues',
    );
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('shows the Chinese policy in English until one is written', async () => {
    await act(() => setLanguage('en'));
    renderRoute('/privacy');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'PenpalLog 隱私權政策',
      }),
    ).toBeInTheDocument();
  });
});
