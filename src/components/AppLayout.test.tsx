import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { renderRoute } from '@/test/renderRoute';
import { setScreenWidth } from '@/test/setScreenWidth';

describe('AppLayout', () => {
  describe('on phones', () => {
    it('keeps the navigation in a menu, opened from the header', async () => {
      setScreenWidth(375);
      const user = userEvent.setup();
      renderRoute('/');

      expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
      const menuButton = within(screen.getByRole('banner')).getByRole(
        'button',
        { name: '開啟選單' },
      );
      expect(menuButton).toHaveAttribute('aria-expanded', 'false');

      await user.click(menuButton);

      const nav = screen.getByRole('navigation');
      expect(within(nav).getAllByRole('link')).toHaveLength(6);
      expect(menuButton).toHaveAttribute('aria-expanded', 'true');
    });

    it('closes the menu once a page is picked', async () => {
      setScreenWidth(375);
      const user = userEvent.setup();
      const { router } = renderRoute('/');

      await user.click(screen.getByRole('button', { name: '開啟選單' }));
      await user.click(
        within(screen.getByRole('navigation')).getByRole('link', {
          name: '信件',
        }),
      );

      expect(router.state.location.pathname).toBe('/letters');
      await waitFor(() => {
        expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
      });
      expect(screen.getByRole('heading', { name: '信件' })).toBeInTheDocument();
    });

    it('closes the menu with Esc', async () => {
      setScreenWidth(375);
      const user = userEvent.setup();
      renderRoute('/');

      await user.click(screen.getByRole('button', { name: '開啟選單' }));
      await user.keyboard('{Escape}');

      await waitFor(() => {
        expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
      });
    });

    it('opens the record dialog full screen', async () => {
      setScreenWidth(375);
      const user = userEvent.setup();
      // The record button is on the letters page
      renderRoute('/letters');

      await user.click(screen.getByRole('button', { name: '記錄信件' }));

      const dialog = screen.getByRole('dialog', { name: '記錄信件' });
      expect(dialog).toHaveClass('MuiDialog-paperFullScreen');

      await user.click(within(dialog).getByRole('button', { name: '關閉' }));
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
    });
  });

  describe('from 600px', () => {
    it('shows the navigation on the left, with no menu button', () => {
      setScreenWidth(600);
      renderRoute('/');

      expect(screen.getByRole('navigation')).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: '開啟選單' }),
      ).not.toBeInTheDocument();
    });

    it('switches pages with the side navigation', async () => {
      setScreenWidth(1000);
      const user = userEvent.setup();
      const { router } = renderRoute('/');

      await user.click(
        within(screen.getByRole('navigation')).getByRole('link', {
          name: '信件',
        }),
      );

      expect(screen.getByRole('heading', { name: '信件' })).toBeInTheDocument();
      expect(router.state.location.pathname).toBe('/letters');
    });

    it('opens the record dialog centered', async () => {
      setScreenWidth(1000);
      const user = userEvent.setup();
      renderRoute('/letters');

      await user.click(screen.getByRole('button', { name: '記錄信件' }));

      const dialog = screen.getByRole('dialog', { name: '記錄信件' });
      expect(dialog).not.toHaveClass('MuiDialog-paperFullScreen');

      // Esc closes it too
      await user.keyboard('{Escape}');
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
    });
  });

  it.each([375, 1000])(
    'highlights pen pals on a pen pal page at %ipx',
    async (width) => {
      setScreenWidth(width);
      const user = userEvent.setup();
      renderRoute('/penpals/abc');

      // Phones: the navigation is in the menu
      if (width < 600) {
        await user.click(screen.getByRole('button', { name: '開啟選單' }));
      }

      const nav = screen.getByRole('navigation');
      expect(within(nav).getByRole('link', { name: '筆友' })).toHaveClass(
        'Mui-selected',
      );
      expect(within(nav).getByRole('link', { name: '首頁' })).not.toHaveClass(
        'Mui-selected',
      );
    },
  );
});
