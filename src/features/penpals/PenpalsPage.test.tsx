import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { renderRoute } from '@/test/renderRoute';

describe('PenpalsPage', () => {
  it('guides to the first pen pal when there are none', () => {
    renderRoute('/penpals');

    expect(
      screen.getByText('還沒有筆友。新增第一位，開始記錄往來的信件吧。'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: '新增第一位筆友' }),
    ).toBeInTheDocument();
    // Only one add button: the one in the empty state
    expect(
      screen.queryByRole('button', { name: '新增筆友' }),
    ).not.toBeInTheDocument();
  });

  it('adds pen pals through the form and lists them', async () => {
    const user = userEvent.setup();
    renderRoute('/penpals');

    // The first one, from the empty state
    await user.click(screen.getByRole('button', { name: '新增第一位筆友' }));
    let dialog = screen.getByRole('dialog', { name: '新增筆友' });
    await user.type(
      within(dialog).getByRole('textbox', { name: /^收件姓名/ }),
      '小明',
    );
    await user.type(
      within(dialog).getByRole('textbox', { name: /^地址/ }),
      '台北市中正區',
    );
    await user.click(within(dialog).getByRole('button', { name: '儲存' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(screen.getByText('小明')).toBeInTheDocument();
    expect(screen.getByText('台北市中正區')).toBeInTheDocument();
    expect(
      screen.getByText('目前只存在這個畫面，重新整理後就會消失。'),
    ).toBeInTheDocument();

    // The next one, from the button next to the title; the form starts empty
    await user.click(screen.getByRole('button', { name: '新增筆友' }));
    dialog = screen.getByRole('dialog', { name: '新增筆友' });
    const nameField = within(dialog).getByRole('textbox', {
      name: /^收件姓名/,
    });
    expect(nameField).toHaveValue('');
    await user.type(nameField, '小華');
    await user.type(
      within(dialog).getByRole('textbox', { name: /^地址/ }),
      '高雄市',
    );
    await user.click(within(dialog).getByRole('button', { name: '儲存' }));

    await waitFor(() => {
      expect(screen.getAllByRole('listitem')).toHaveLength(2);
    });
    const [first, second] = screen.getAllByRole('listitem');
    expect(first).toHaveTextContent('小明');
    expect(second).toHaveTextContent('小華');
  });
});
