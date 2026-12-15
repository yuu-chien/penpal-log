import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { renderRoute } from '@/test/renderRoute';

describe('routes', () => {
  it('shows the home page at /', () => {
    renderRoute('/');

    expect(screen.getByRole('heading', { name: '首頁' })).toBeInTheDocument();
  });

  it('shows the letters page at /letters', () => {
    renderRoute('/letters');

    expect(screen.getByRole('heading', { name: '信件' })).toBeInTheDocument();
  });

  it('shows the pen pals page at /penpals', () => {
    renderRoute('/penpals');

    expect(screen.getByRole('heading', { name: '筆友' })).toBeInTheDocument();
  });

  it('shows the penpal page for the id in the URL', () => {
    // No pen pal with this id in an empty store
    renderRoute('/penpals/abc');

    expect(
      screen.getByRole('heading', { name: '找不到這位筆友' }),
    ).toBeInTheDocument();
  });

  it('shows the not found page for unknown paths', () => {
    renderRoute('/no-such-page');

    expect(
      screen.getByRole('heading', { name: '找不到這個頁面' }),
    ).toBeInTheDocument();
  });

  it('switches pages with the bottom navigation', async () => {
    const user = userEvent.setup();
    const { router } = renderRoute('/');

    await user.click(screen.getByRole('link', { name: '設定' }));
    expect(screen.getByRole('heading', { name: '設定' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/settings');

    await user.click(screen.getByRole('link', { name: '信件' }));
    expect(screen.getByRole('heading', { name: '信件' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/letters');

    await user.click(screen.getByRole('link', { name: '筆友' }));
    expect(screen.getByRole('heading', { name: '筆友' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/penpals');

    await user.click(screen.getByRole('link', { name: '首頁' }));
    expect(screen.getByRole('heading', { name: '首頁' })).toBeInTheDocument();
  });
});
