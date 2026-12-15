import { screen, waitFor } from '@testing-library/react';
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

  it.each([
    ['/about', '關於'],
    ['/privacy', '隱私權政策'],
  ])('shows the page at %s', (path, heading) => {
    renderRoute(path);

    expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument();
  });

  it('shows the not found page for unknown paths', () => {
    renderRoute('/no-such-page');

    expect(
      screen.getByRole('heading', { name: '找不到這個頁面' }),
    ).toBeInTheDocument();
  });

  it('switches pages with the menu', async () => {
    const user = userEvent.setup();
    const { router } = renderRoute('/');

    // Phone width in tests: each page is picked from the menu. While the
    // menu is open, the rest of the page is hidden from screen readers, so
    // wait for it to close before looking at the page.
    const goTo = async (name: string) => {
      await user.click(screen.getByRole('button', { name: '開啟選單' }));
      await user.click(screen.getByRole('link', { name }));
      await waitFor(() => {
        expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
      });
    };

    await goTo('設定');
    expect(screen.getByRole('heading', { name: '設定' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/settings');

    await goTo('信件');
    expect(screen.getByRole('heading', { name: '信件' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/letters');

    await goTo('筆友');
    expect(screen.getByRole('heading', { name: '筆友' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/penpals');

    await goTo('首頁');
    expect(screen.getByRole('heading', { name: '首頁' })).toBeInTheDocument();
  });
});
