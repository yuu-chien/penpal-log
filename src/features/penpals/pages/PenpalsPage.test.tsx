import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';

import { GoogleApiError } from '@/storage/googleApi';
import type { Letter, Penpal } from '@/storage/models';
import { fakeStorage } from '@/test/fakeStorage';
import { renderRoute } from '@/test/renderRoute';
import { setScreenWidth } from '@/test/setScreenWidth';

type User = ReturnType<typeof userEvent.setup>;

async function fillAndSave(user: User, name: string, address: string) {
  const dialog = screen.getByRole('dialog', { name: '新增筆友' });
  await user.type(
    within(dialog).getByRole('textbox', { name: /^收件姓名/ }),
    name,
  );
  await user.type(
    within(dialog).getByRole('textbox', { name: /^地址/ }),
    address,
  );
  await user.click(within(dialog).getByRole('button', { name: '儲存' }));
}

const T1 = '2026-12-13T08:30:00.000Z';
const ming: Penpal = {
  id: 'p1',
  name: '小明',
  social: '',
  postalCode: '',
  address: '台北市中正區',
  note: '',
  archived: false,
  createdAt: T1,
  updatedAt: T1,
};

describe('PenpalsPage', () => {
  it('guides to the first pen pal when there are none', () => {
    renderRoute('/penpals');

    expect(
      screen.getByText('還沒有筆友。新增第一位，開始記錄往來的信件吧。'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: '新增第一位筆友' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: '新增筆友' }),
    ).not.toBeInTheDocument();
  });

  it('lists the pen pals in the store', () => {
    renderRoute('/penpals', {
      penpals: { ids: ['p1'], entities: { p1: ming } },
    });

    expect(screen.getByText('小明')).toBeInTheDocument();
    expect(screen.getByText('台北市中正區')).toBeInTheDocument();
  });

  it("opens a pen pal's page when the row is tapped", async () => {
    const user = userEvent.setup();
    const { router } = renderRoute('/penpals', {
      penpals: { ids: ['p1'], entities: { p1: ming } },
    });

    await user.click(screen.getByRole('link', { name: /小明/ }));

    expect(router.state.location.pathname).toBe('/penpals/p1');
  });

  it('saves pen pals to the storage and lists them', async () => {
    const user = userEvent.setup();
    const { storage } = renderRoute('/penpals');

    await user.click(screen.getByRole('button', { name: '新增第一位筆友' }));
    await fillAndSave(user, '小明', '台北市中正區');

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(screen.getByText('小明')).toBeInTheDocument();
    expect(storage.stored.penpals).toEqual([
      expect.objectContaining({ name: '小明', address: '台北市中正區' }),
    ]);

    await user.click(screen.getByRole('button', { name: '新增筆友' }));
    expect(
      within(screen.getByRole('dialog')).getByRole('textbox', {
        name: /^收件姓名/,
      }),
    ).toHaveValue('');
    await fillAndSave(user, '小華', '高雄市');

    await waitFor(() => {
      expect(screen.getAllByRole('listitem')).toHaveLength(2);
    });
    const [first, second] = screen.getAllByRole('listitem');
    expect(first).toHaveTextContent('小明');
    expect(second).toHaveTextContent('小華');
  });

  it('disables saving while the storage works on it', async () => {
    const storage = fakeStorage();
    storage.addPenpal.mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup();
    renderRoute('/penpals', undefined, storage);

    await user.click(screen.getByRole('button', { name: '新增第一位筆友' }));
    await fillAndSave(user, '小明', '台北市');

    expect(
      within(screen.getByRole('dialog')).getByRole('button', { name: /儲存/ }),
    ).toBeDisabled();
  });

  it('keeps the dialog and the input when saving fails, and explains why', async () => {
    const storage = fakeStorage();
    storage.addPenpal.mockRejectedValueOnce(new GoogleApiError(0, 'offline'));
    const user = userEvent.setup();
    renderRoute('/penpals', undefined, storage);

    await user.click(screen.getByRole('button', { name: '新增第一位筆友' }));
    await fillAndSave(user, '小明', '台北市');

    const dialog = screen.getByRole('dialog', { name: '新增筆友' });
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      '無法連線到 Google',
    );
    expect(
      within(dialog).getByRole('textbox', { name: /^收件姓名/ }),
    ).toHaveValue('小明');
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: '儲存' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(screen.getByText('小明')).toBeInTheDocument();
  });

  describe('search', () => {
    // Every field shows from tablet width up
    beforeEach(() => setScreenWidth(1000));

    const hua: Penpal = {
      ...ming,
      id: 'p2',
      name: '小華',
      address: '台中市西區',
    };
    const gone: Penpal = { ...ming, id: 'p3', name: '阿明', archived: true };
    const state = {
      penpals: {
        ids: ['p1', 'p2', 'p3'],
        entities: { p1: ming, p2: hua, p3: gone },
      },
    };
    const names = () =>
      screen
        .queryAllByRole('link')
        .filter((link) => link.closest('li'))
        .map((link) => within(link).getByText(/明|華/).textContent);
    const panel = () => screen.getByRole('form', { name: '搜尋筆友' });
    const field = (name: string) =>
      within(panel()).getByRole('searchbox', { name });
    const press = (user: User, name: string) =>
      user.click(within(panel()).getByRole('button', { name }));
    async function chooseStatus(user: User, option: string) {
      await user.click(within(panel()).getByRole('combobox', { name: '狀態' }));
      await user.click(screen.getByRole('option', { name: option }));
    }

    it('shows only pen pals still being written to at first', () => {
      renderRoute('/penpals', state);

      expect(names()).toEqual(['小明', '小華']);
      expect(
        within(panel()).getByRole('combobox', { name: '狀態' }),
      ).toHaveTextContent('通信中');
    });

    it('filters by name only after Search', async () => {
      const user = userEvent.setup();
      renderRoute('/penpals', state);

      await user.type(field('姓名'), '明');
      expect(names()).toEqual(['小明', '小華']);
      await press(user, '搜尋');
      expect(names()).toEqual(['小明']);

      await user.clear(field('姓名'));
      await user.type(field('姓名'), '華{Enter}');
      expect(names()).toEqual(['小華']);
    });

    it('filters by address', async () => {
      const user = userEvent.setup();
      renderRoute('/penpals', state);

      await user.type(field('地址'), '台中{Enter}');

      expect(names()).toEqual(['小華']);
    });

    it('filters by status, marking archived pen pals', async () => {
      const user = userEvent.setup();
      renderRoute('/penpals', state);

      await chooseStatus(user, '已封存');
      await press(user, '搜尋');
      expect(names()).toEqual(['阿明']);

      await chooseStatus(user, '全部');
      await press(user, '搜尋');
      expect(names()).toEqual(['小明', '小華', '阿明']);
      const rows = screen.getAllByRole('listitem');
      expect(within(rows[2]!).getByText('已封存')).toBeInTheDocument();
      expect(within(rows[0]!).queryByText('已封存')).not.toBeInTheDocument();
    });

    it('says when nothing matches, keeping the add button', async () => {
      const user = userEvent.setup();
      renderRoute('/penpals', state);

      await user.type(field('姓名'), '阿明');
      await press(user, '搜尋');

      expect(screen.getByText('沒有符合的筆友。')).toBeInTheDocument();
      expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: '新增筆友' }),
      ).toBeInTheDocument();
      expect(
        screen.queryByText('還沒有筆友。新增第一位，開始記錄往來的信件吧。'),
      ).not.toBeInTheDocument();
    });

    it('clears the fields and shows everyone right away', async () => {
      const user = userEvent.setup();
      renderRoute('/penpals', state);

      await user.type(field('姓名'), '明');
      await chooseStatus(user, '全部');
      await press(user, '搜尋');
      expect(names()).toEqual(['小明', '阿明']);

      await press(user, '清除');

      expect(names()).toEqual(['小明', '小華']);
      expect(field('姓名')).toHaveValue('');
      expect(
        within(panel()).getByRole('combobox', { name: '狀態' }),
      ).toHaveTextContent('通信中');
    });

    it('shows only the name on phones until more filters are opened', async () => {
      setScreenWidth(375);
      const user = userEvent.setup();
      renderRoute('/penpals', state);

      expect(field('姓名')).toBeVisible();
      expect(
        within(panel()).queryByRole('combobox', { name: '狀態' }),
      ).not.toBeInTheDocument();

      const more = within(panel()).getByRole('button', { name: '更多條件' });
      expect(more).toHaveAttribute('aria-expanded', 'false');
      await user.click(more);

      expect(more).toHaveAttribute('aria-expanded', 'true');
      expect(field('地址')).toBeVisible();
      expect(
        within(panel()).getByRole('combobox', { name: '狀態' }),
      ).toBeVisible();
    });

    it('is not shown while there are no pen pals at all', () => {
      renderRoute('/penpals');

      expect(
        screen.queryByRole('form', { name: '搜尋筆友' }),
      ).not.toBeInTheDocument();
    });
  });
});

describe('PenpalsPage sort', () => {
  const hua: Penpal = { ...ming, id: 'p2', name: '小華', address: '高雄市' };
  const lin: Penpal = { ...ming, id: 'p3', name: '林美', address: '台中市' };
  const received = (id: string, penpalId: string, date: string): Letter => ({
    id,
    direction: 'received',
    penpalId,
    date,
    type: 'letter',
    summary: '',
    note: '',
    noReplyNeeded: false,
    createdAt: T1,
    updatedAt: T1,
  });
  const letters = [
    received('l1', 'p2', '2026-12-10'),
    received('l2', 'p1', '2026-11-03'),
    { ...received('l3', 'p1', '2026-12-15'), direction: 'sent' as const },
  ];
  const state = {
    penpals: {
      ids: ['p1', 'p2', 'p3'],
      entities: { p1: ming, p2: hua, p3: lin },
    },
    letters: {
      ids: letters.map((l) => l.id),
      entities: Object.fromEntries(letters.map((l) => [l.id, l])),
    },
  };
  const names = () =>
    screen
      .getAllByRole('listitem')
      .map((row) => within(row).getByText(/小明|小華|林美/).textContent);

  it('puts the latest letter received first, and shows its date', () => {
    renderRoute('/penpals', state);

    expect(
      screen.getByRole('button', { name: '排序：最近收到' }),
    ).toBeInTheDocument();
    expect(names()).toEqual(['小華', '小明', '林美']);
    const [hua, ming, lin] = screen.getAllByRole('listitem');
    expect(hua).toHaveTextContent('最近收到2026 年 12 月 10 日');
    expect(ming).toHaveTextContent('最近收到2026 年 11 月 3 日');
    expect(lin).not.toHaveTextContent('最近收到');
  });

  // While the menu is open or fading out, MUI hides the rest of the page with aria-hidden
  async function chooseSort(user: User, from: string, to: string) {
    await user.click(screen.getByRole('button', { name: `排序：${from}` }));
    await user.click(screen.getByRole('menuitemradio', { name: to }));
    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });
  }

  it('marks the current sort in the menu', async () => {
    const user = userEvent.setup();
    renderRoute('/penpals', state);

    await user.click(screen.getByRole('button', { name: '排序：最近收到' }));

    expect(
      screen.getByRole('menuitemradio', { name: '最近收到' }),
    ).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('menuitemradio', { name: '名字' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
  });

  it('sorts by name or address as soon as one is chosen', async () => {
    const user = userEvent.setup();
    renderRoute('/penpals', state);

    await chooseSort(user, '最近收到', '名字');
    expect(names()).toEqual(['小明', '小華', '林美']);

    await chooseSort(user, '名字', '地址');
    // 台中 and 台北 both start with 台 (5 strokes); 中 4 before 北 5; 高 10
    expect(names()).toEqual(['林美', '小明', '小華']);
    expect(
      screen.getByRole('button', { name: '排序：地址' }),
    ).toBeInTheDocument();
  });
});
