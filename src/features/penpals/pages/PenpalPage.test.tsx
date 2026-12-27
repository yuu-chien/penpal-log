import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import type { RootState } from '@/app/store';
import { GoogleApiError } from '@/storage/googleApi';
import type { Letter, Penpal } from '@/storage/models';
import { fakeStorage } from '@/test/fakeStorage';
import { renderRoute } from '@/test/renderRoute';

const T1 = '2026-12-01T08:30:00.000Z';
const penpal = (id: string, name: string): Penpal => ({
  id,
  name,
  social: '',
  postalCode: '',
  address: '台北市',
  note: '',
  archived: false,
  createdAt: T1,
  updatedAt: T1,
});

const letter = (fields: Partial<Letter> & Pick<Letter, 'id'>): Letter => ({
  direction: 'received',
  penpalId: 'p1',
  date: '2026-12-01',
  type: 'letter',
  summary: '',
  note: '',
  noReplyNeeded: false,
  createdAt: T1,
  updatedAt: T1,
  ...fields,
});

function stateWith(letters: Letter[]): Partial<RootState> {
  return {
    penpals: {
      ids: ['p1', 'p2'],
      entities: { p1: penpal('p1', '小明'), p2: penpal('p2', '小華') },
    },
    letters: {
      ids: letters.map((l) => l.id),
      entities: Object.fromEntries(letters.map((l) => [l.id, l])),
    },
  };
}

async function chooseYear(
  user: ReturnType<typeof userEvent.setup>,
  year: string,
) {
  await user.click(screen.getByRole('button', { name: /^年份：/ }));
  await user.click(screen.getByRole('menuitemradio', { name: year }));
  // While the menu fades out, MUI hides the rest of the page from queries
  await waitFor(() => {
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });
}

describe('PenpalPage', () => {
  it("shows only this pen pal's letters, by month, newest first", () => {
    renderRoute(
      '/penpals/p1',
      stateWith([
        letter({ id: 'nov', date: '2026-11-20', direction: 'sent' }),
        letter({ id: 'hua', date: '2026-12-10', penpalId: 'p2' }),
        letter({ id: 'dec5', date: '2026-12-05', type: 'postcard' }),
        letter({ id: 'dec1', date: '2026-12-01' }),
      ]),
    );

    expect(
      screen.getByRole('heading', { level: 1, name: '小明' }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent),
    ).toEqual(['2026 年 12 月', '2026 年 11 月']);
    expect(
      screen
        .getAllByRole('list')
        .map((list) => list.getAttribute('aria-label')),
    ).toEqual(['12 月 5 日', '12 月 1 日', '11 月 20 日']);
  });

  it("leaves the pen pal's name out of each row", () => {
    renderRoute(
      '/penpals/p1',
      stateWith([letter({ id: 'a', type: 'postcard', summary: '聊到貓' })]),
    );

    const row = screen.getByRole('listitem');
    expect(row).toHaveTextContent('明信片');
    expect(row).toHaveTextContent('聊到貓');
    expect(row).not.toHaveTextContent('小明');
  });

  it('marks the letters not replied to yet', () => {
    renderRoute(
      '/penpals/p1',
      stateWith([
        letter({ id: 'new', date: '2026-12-10' }),
        letter({ id: 'reply', date: '2026-12-05', direction: 'sent' }),
        letter({ id: 'old', date: '2026-12-01' }),
      ]),
    );

    const [unreplied, ...rest] = screen.getAllByRole('listitem');
    expect(
      within(unreplied!).getByRole('img', { name: '尚未回覆' }),
    ).toBeInTheDocument();
    for (const item of rest) {
      expect(
        within(item).queryByRole('img', { name: '尚未回覆' }),
      ).not.toBeInTheDocument();
    }
  });

  it('opens a letter in the detail dialog', async () => {
    const user = userEvent.setup();
    renderRoute('/penpals/p1', stateWith([letter({ id: 'a' })]));

    await user.click(screen.getByRole('button', { name: /信函/ }));

    expect(
      screen.getByRole('dialog', { name: '收到的信' }),
    ).toBeInTheDocument();
    // Already on this pen pal's page
    expect(
      within(screen.getByRole('dialog')).queryByRole('link'),
    ).not.toBeInTheDocument();
  });

  it("closes the letter when following it to another pen pal's page", async () => {
    const user = userEvent.setup();
    const stored = [letter({ id: 'a' })];
    renderRoute(
      '/penpals/p1',
      stateWith(stored),
      fakeStorage({ letters: stored }),
    );
    await user.click(screen.getByRole('button', { name: /信函/ }));
    // Queried each time: the dialog's element changes when editing starts or ends
    const dialog = () => within(screen.getByRole('dialog'));
    await user.click(dialog().getByRole('button', { name: '編輯' }));
    await user.click(dialog().getByRole('combobox', { name: /寄件人/ }));
    await user.click(screen.getByRole('option', { name: '小華' }));
    await user.click(dialog().getByRole('button', { name: '儲存' }));

    await user.click(await screen.findByRole('link', { name: '小華' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(
      screen.getByRole('heading', { level: 1, name: '小華' }),
    ).toBeInTheDocument();
  });

  it('says so after a letter is deleted, and shows the empty state', async () => {
    const user = userEvent.setup();
    const stored = [letter({ id: 'a' })];
    renderRoute(
      '/penpals/p1',
      stateWith(stored),
      fakeStorage({ letters: stored }),
    );

    await user.click(screen.getByRole('button', { name: /信函/ }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: '刪除' }));
    await user.click(
      within(dialog).getByRole('button', { name: '確定刪除？' }),
    );

    expect(await screen.findByText('已刪除這封信')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(
      screen.getByText('還沒有和小明往來的信。收到或寄出信的時候，記下來吧。'),
    ).toBeInTheDocument();
  });

  it('guides to recording a letter when there are none yet', async () => {
    const user = userEvent.setup();
    renderRoute(
      '/penpals/p1',
      stateWith([letter({ id: 'a', penpalId: 'p2' })]),
    );

    expect(
      screen.getByText('還沒有和小明往來的信。收到或寄出信的時候，記下來吧。'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '記錄第一封信' }));

    expect(
      screen.getByRole('dialog', { name: '記錄信件' }),
    ).toBeInTheDocument();
  });

  it('goes back to the pen pals list', async () => {
    const user = userEvent.setup();
    const { router } = renderRoute('/penpals/p1', stateWith([]));

    await user.click(screen.getByRole('link', { name: '所有筆友' }));

    expect(router.state.location.pathname).toBe('/penpals');
  });

  it('says so for a pen pal that is not there', () => {
    renderRoute('/penpals/gone', stateWith([]));

    expect(
      screen.getByRole('heading', { level: 1, name: '找不到這位筆友' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '所有筆友' })).toBeInTheDocument();
  });

  describe('archiving', () => {
    async function saveArchived(user: ReturnType<typeof userEvent.setup>) {
      await user.click(screen.getByRole('button', { name: '編輯' }));
      const dialog = within(screen.getByRole('dialog', { name: '編輯筆友' }));
      await user.click(dialog.getByRole('switch', { name: '封存這位筆友' }));
      await user.click(dialog.getByRole('button', { name: '儲存' }));
    }

    it('archives from the edit dialog and marks the pen pal', async () => {
      const user = userEvent.setup();
      const storage = fakeStorage({ penpals: [penpal('p1', '小明')] });
      renderRoute('/penpals/p1', stateWith([]), storage);
      expect(screen.queryByText('已封存')).not.toBeInTheDocument();

      await saveArchived(user);

      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
      expect(screen.getByText('已封存')).toBeInTheDocument();
      expect(storage.stored.penpals[0]).toMatchObject({ archived: true });
    });

    it('keeps the dialog open and the pen pal as it was when saving fails', async () => {
      const user = userEvent.setup();
      const storage = fakeStorage({ penpals: [penpal('p1', '小明')] });
      storage.updatePenpal.mockRejectedValueOnce(
        new GoogleApiError(0, 'offline'),
      );
      renderRoute('/penpals/p1', stateWith([]), storage);

      await saveArchived(user);

      expect(
        await screen.findByText(
          '無法連線到 Google，還沒有存下來。請確認網路後再按一次儲存。',
        ),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('switch', { name: '封存這位筆友' }),
      ).toBeChecked();
      expect(storage.stored.penpals[0]).toMatchObject({ archived: false });
    });
  });

  describe('details', () => {
    const detailsOf = () =>
      screen
        .queryAllByRole('term')
        .map((term) => [
          term.textContent,
          term.nextElementSibling?.textContent,
        ]);

    it('lists the filled-in details, the note on one line, leaving out empty ones', () => {
      const state = stateWith([]);
      state.penpals!.entities.p1 = {
        ...penpal('p1', '小明'),
        social: '@ming',
        note: '喜歡貓\n養了兩隻',
      };
      renderRoute('/penpals/p1', state);

      expect(detailsOf()).toEqual([
        ['社群帳號', '@ming'],
        ['地址', '台北市'],
        ['備註', '喜歡貓 養了兩隻'],
      ]);
    });

    it('edits the details, then shows them and says so', async () => {
      const user = userEvent.setup();
      const storage = fakeStorage({ penpals: [penpal('p1', '小明')] });
      renderRoute('/penpals/p1', stateWith([]), storage);

      await user.click(screen.getByRole('button', { name: '編輯' }));
      const dialog = within(screen.getByRole('dialog', { name: '編輯筆友' }));
      const address = dialog.getByRole('textbox', { name: /^地址/ });
      expect(address).toHaveValue('台北市');

      await user.clear(address);
      await user.type(address, '高雄市');
      await user.click(dialog.getByRole('button', { name: '儲存' }));

      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
      expect(screen.getByText('已更新筆友資料')).toBeInTheDocument();
      expect(detailsOf()).toEqual([['地址', '高雄市']]);
      expect(storage.stored.penpals[0]).toMatchObject({ address: '高雄市' });
    });

    it('starts the form from the saved details each time it opens', async () => {
      const user = userEvent.setup();
      renderRoute('/penpals/p1', stateWith([]));

      await user.click(screen.getByRole('button', { name: '編輯' }));
      const name = () =>
        within(screen.getByRole('dialog')).getByRole('textbox', {
          name: /^收件姓名/,
        });
      await user.type(name(), '同學');
      await user.click(screen.getByRole('button', { name: '取消' }));
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });

      await user.click(screen.getByRole('button', { name: '編輯' }));

      expect(name()).toHaveValue('小明');
    });
  });
});

describe('PenpalPage year filter', () => {
  const state = stateWith([
    letter({ id: 'a', date: '2026-12-01' }),
    letter({ id: 'b', date: '2025-06-10', direction: 'sent' }),
    letter({ id: 'c', date: '2025-03-02' }),
    letter({ id: 'hua', date: '2024-01-05', penpalId: 'p2' }),
  ]);
  const months = () =>
    screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);

  it("lists only the years of this pen pal's letters, marking the chosen one", async () => {
    const user = userEvent.setup();
    renderRoute('/penpals/p1', state);

    await user.click(screen.getByRole('button', { name: '年份：全部年份' }));

    const years = screen.getAllByRole('menuitemradio');
    expect(years.map((year) => year.textContent)).toEqual([
      '全部年份',
      '2026',
      '2025',
    ]);
    expect(years[0]).toHaveAttribute('aria-checked', 'true');
  });

  it('shows only that year as soon as it is chosen, then every year again', async () => {
    const user = userEvent.setup();
    renderRoute('/penpals/p1', state);

    await chooseYear(user, '2025');

    expect(months()).toEqual(['2025 年 6 月', '2025 年 3 月']);
    expect(
      screen.getByRole('button', { name: '年份：2025' }),
    ).toBeInTheDocument();

    await chooseYear(user, '全部年份');

    expect(months()).toEqual(['2026 年 12 月', '2025 年 6 月', '2025 年 3 月']);
  });

  it('leaves a letter unmarked when the reply is in a year not shown', async () => {
    const user = userEvent.setup();
    renderRoute(
      '/penpals/p1',
      stateWith([
        letter({ id: 'reply', date: '2026-01-10', direction: 'sent' }),
        letter({ id: 'old', date: '2025-12-20' }),
      ]),
    );

    await chooseYear(user, '2025');

    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(
      screen.queryByRole('img', { name: '尚未回覆' }),
    ).not.toBeInTheDocument();
  });

  it('is not shown before there are any letters', () => {
    renderRoute('/penpals/p1', stateWith([]));

    expect(
      screen.queryByRole('button', { name: /^年份/ }),
    ).not.toBeInTheDocument();
  });
});

describe('PenpalPage letter counts', () => {
  const count = (label: string) =>
    screen.getByText(label, { selector: 'p' }).nextElementSibling?.textContent;

  it('counts letters received and sent, for the chosen year', async () => {
    const user = userEvent.setup();
    renderRoute(
      '/penpals/p1',
      stateWith([
        letter({ id: 'a', date: '2026-12-01' }),
        letter({ id: 'b', date: '2026-11-01', direction: 'sent' }),
        letter({ id: 'c', date: '2025-03-02' }),
        letter({ id: 'hua', date: '2026-12-05', penpalId: 'p2' }),
      ]),
    );

    expect(count('收到')).toBe('2');
    expect(count('寄出')).toBe('1');

    await chooseYear(user, '2025');

    expect(count('收到')).toBe('1');
    expect(count('寄出')).toBe('0');
  });

  it('shows zero before there are any letters', () => {
    renderRoute('/penpals/p1', stateWith([]));

    expect(count('收到')).toBe('0');
    expect(count('寄出')).toBe('0');
  });
});
