import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { renderRoute } from '@/test/renderRoute';
import { setScreenWidth } from '@/test/setScreenWidth';

// Both navigations have the same links, so tell them apart by the MUI
// component they are built from
function getNavigation() {
  const nav = screen.getByRole('navigation');
  return {
    nav,
    isBottomNav: nav.querySelector('.MuiBottomNavigation-root') !== null,
    isSideNav: nav.closest('.MuiDrawer-root') !== null,
  };
}

describe('AppLayout', () => {
  it('shows the bottom navigation on phones', () => {
    setScreenWidth(375);
    renderRoute('/');

    const { isBottomNav, isSideNav } = getNavigation();
    expect(isBottomNav).toBe(true);
    expect(isSideNav).toBe(false);
  });

  it('shows the side navigation from 600px', () => {
    setScreenWidth(600);
    renderRoute('/');

    const { isBottomNav, isSideNav } = getNavigation();
    expect(isSideNav).toBe(true);
    expect(isBottomNav).toBe(false);
  });

  it.each([375, 1000])(
    'highlights pen pals on a pen pal page at %ipx',
    (width) => {
      setScreenWidth(width);
      renderRoute('/penpals/abc');

      const { nav } = getNavigation();
      expect(within(nav).getByRole('link', { name: '筆友' })).toHaveClass(
        'Mui-selected',
      );
      expect(within(nav).getByRole('link', { name: '首頁' })).not.toHaveClass(
        'Mui-selected',
      );
    },
  );

  it('switches pages with the side navigation', async () => {
    setScreenWidth(1000);
    const user = userEvent.setup();
    const { router } = renderRoute('/');

    const { nav } = getNavigation();
    await user.click(within(nav).getByRole('link', { name: '信件' }));

    expect(screen.getByRole('heading', { name: '信件' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/letters');
  });

  it('opens the record dialog full screen from the bottom navigation', async () => {
    setScreenWidth(375);
    const user = userEvent.setup();
    renderRoute('/');

    // Phones have only the + in the bottom navigation, not one in the header
    const header = screen.getByRole('banner');
    expect(
      within(header).queryByRole('button', { name: '記錄信件' }),
    ).not.toBeInTheDocument();

    const { nav } = getNavigation();
    await user.click(within(nav).getByRole('button', { name: '記錄信件' }));

    const dialog = screen.getByRole('dialog', { name: '記錄信件' });
    expect(dialog).toHaveClass('MuiDialog-paperFullScreen');

    await user.click(within(dialog).getByRole('button', { name: '關閉' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('opens the record dialog centered from the header', async () => {
    setScreenWidth(1000);
    const user = userEvent.setup();
    renderRoute('/');

    const header = screen.getByRole('banner');
    await user.click(within(header).getByRole('button', { name: '記錄信件' }));

    const dialog = screen.getByRole('dialog', { name: '記錄信件' });
    expect(dialog).not.toHaveClass('MuiDialog-paperFullScreen');

    // Esc closes it too
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });
});
