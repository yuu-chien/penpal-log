import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it } from 'vitest';

import { signIn } from '@/auth/authSlice';
import { fakeStorage } from '@/test/fakeStorage';
import { renderRoute } from '@/test/renderRoute';
import { setScreenWidth } from '@/test/setScreenWidth';

// The first on-demand load compiles the Markdown renderer, slower than findBy waits
beforeAll(() =>
  Promise.all([
    import('@/features/about/AboutPage'),
    import('@/features/privacy/PrivacyPage'),
  ]),
);

describe('routes', () => {
  it('goes from / to the letters page', () => {
    const { router } = renderRoute('/');

    expect(screen.getByRole('heading', { name: '信件' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/letters');
    // Replaced, or Back would only lead here again
    expect(router.state.historyAction).toBe('REPLACE');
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
    ['/about', '關於 PenpalLog'],
    ['/privacy', 'PenpalLog 隱私權政策'],
  ])('shows the page at %s', async (path, heading) => {
    renderRoute(path);

    // These pages load on demand
    expect(
      await screen.findByRole('heading', { name: heading }),
    ).toBeInTheDocument();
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

    // The open menu hides the page from screen readers, so wait for it to close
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
  });
});

describe('routes before signing in', () => {
  const signedOut = {
    auth: { status: 'signedOut' as const, expiresAt: null, error: null },
    data: { status: 'idle' as const, error: null, skippedRows: 0 },
  };

  it.each(['/', '/letters', '/penpals/abc', '/settings'])(
    'shows the sign-in page at %s',
    (path) => {
      renderRoute(path, signedOut);

      expect(
        screen.getByRole('heading', { name: '信件往來紀錄小工具' }),
      ).toBeInTheDocument();
    },
  );

  it.each([
    ['/about', '關於 PenpalLog'],
    ['/privacy', 'PenpalLog 隱私權政策'],
  ])('shows the page at %s without signing in', async (path, heading) => {
    renderRoute(path, signedOut);

    expect(
      await screen.findByRole('heading', { name: heading }),
    ).toBeInTheDocument();
  });

  it.each([375, 1000])(
    'shows no header or navigation at %ipx until signed in',
    async (width) => {
      setScreenWidth(width);
      const { store } = renderRoute('/letters', signedOut);

      expect(screen.queryByRole('banner')).not.toBeInTheDocument();
      expect(screen.queryByRole('navigation')).not.toBeInTheDocument();

      act(() => {
        store.dispatch(signIn.fulfilled(1_800_000_000_000, 'request'));
      });

      expect(screen.getByRole('banner')).toBeInTheDocument();
      expect(
        await screen.findByRole('heading', { name: '信件' }),
      ).toBeInTheDocument();
    },
  );

  it.each([
    ['/', '/letters'],
    // Reloading signs out, so stay where the user was
    ['/penpals', '/penpals'],
  ])('after signing in at %s, shows %s', async (path, expected) => {
    const { store, router } = renderRoute(path, signedOut);

    act(() => {
      store.dispatch(signIn.fulfilled(1_800_000_000_000, 'request'));
    });

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { level: 1, name: /^(信件|筆友)$/ }),
      ).toBeInTheDocument();
    });
    expect(router.state.location.pathname).toBe(expected);
  });

  it('goes to About from the sign-in page and back', async () => {
    const user = userEvent.setup();
    renderRoute('/', signedOut);

    await user.click(screen.getByRole('link', { name: '關於' }));
    expect(
      await screen.findByRole('heading', { name: '關於 PenpalLog' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: '回登入畫面' }));
    expect(
      screen.getByRole('heading', { name: '信件往來紀錄小工具' }),
    ).toBeInTheDocument();
  });

  it('offers the way back from the privacy policy only when signed out', async () => {
    const { store } = renderRoute('/privacy', signedOut);
    await screen.findByRole('heading', { name: 'PenpalLog 隱私權政策' });
    expect(
      screen.getByRole('link', { name: '回登入畫面' }),
    ).toBeInTheDocument();

    act(() => {
      store.dispatch(signIn.fulfilled(1_800_000_000_000, 'request'));
    });

    expect(
      screen.queryByRole('link', { name: '回登入畫面' }),
    ).not.toBeInTheDocument();
  });

  it('loads the spreadsheet only once, however often a signed-in page comes back', async () => {
    const user = userEvent.setup();
    const storage = fakeStorage();
    renderRoute(
      '/letters',
      {
        auth: { status: 'signedIn', expiresAt: null, error: null },
        data: { status: 'idle', error: null, skippedRows: 0 },
      },
      storage,
    );
    expect(
      await screen.findByRole('heading', { name: '信件' }),
    ).toBeInTheDocument();

    const goTo = async (name: string) => {
      await user.click(screen.getByRole('button', { name: '開啟選單' }));
      await user.click(screen.getByRole('link', { name }));
      await waitFor(() => {
        expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
      });
    };
    await goTo('隱私權');
    await goTo('信件');

    expect(screen.getByRole('heading', { name: '信件' })).toBeInTheDocument();
    expect(storage.loadAll).toHaveBeenCalledTimes(1);
  });
});
