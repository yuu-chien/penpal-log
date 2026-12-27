import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';

import type { RootState } from '@/app/store';
import type { Letter, Penpal } from '@/storage/models';
import { renderRoute } from '@/test/renderRoute';
import { setScreenWidth } from '@/test/setScreenWidth';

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

describe('LettersPage', () => {
  it('guides to the first letter, and the button opens the record dialog', async () => {
    const user = userEvent.setup();
    renderRoute('/letters');

    expect(
      screen.getByText('還沒有記錄任何信件。收到或寄出信的時候，記下來吧。'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '記錄第一封信' }));

    expect(
      screen.getByRole('dialog', { name: '記錄信件' }),
    ).toBeInTheDocument();
  });

  it('groups letters by month, then by day, newest first', () => {
    renderRoute(
      '/letters',
      stateWith([
        letter({ id: 'nov', date: '2026-11-20' }),
        letter({ id: 'dec13', date: '2026-12-13', penpalId: 'p2' }),
        letter({ id: 'dec13b', date: '2026-12-13', direction: 'sent' }),
        letter({ id: 'dec1', date: '2026-12-01' }),
      ]),
    );

    expect(
      screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent),
    ).toEqual(['2026 年 12 月', '2026 年 11 月']);
    expect(
      screen
        .getAllByRole('list')
        .map((list) => list.getAttribute('aria-label')),
    ).toEqual(['12 月 13 日', '12 月 1 日', '11 月 20 日']);

    const december13 = screen.getByRole('list', { name: '12 月 13 日' });
    expect(december13.parentElement).toHaveTextContent(/^13/);
    expect(
      screen.getByRole('list', { name: '12 月 1 日' }).parentElement,
    ).toHaveTextContent(/^01/);
    const items = within(december13).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('小華');
  });

  it('marks letters received after the last one sent to that pen pal', () => {
    renderRoute(
      '/letters',
      stateWith([
        letter({ id: 'new', date: '2026-12-10' }),
        letter({ id: 'reply', date: '2026-12-05', direction: 'sent' }),
        letter({ id: 'old', date: '2026-12-01' }),
        letter({ id: 'hua', date: '2026-11-20', penpalId: 'p2' }),
      ]),
    );

    expect(
      screen
        .getAllByRole('listitem')
        .map(
          (item) =>
            within(item).queryByRole('img', { name: '尚未回覆' }) !== null,
        ),
    ).toEqual([true, false, false, true]);
  });

  it('shows the direction, pen pal, kind and summary of each letter', () => {
    renderRoute(
      '/letters',
      stateWith([
        letter({
          id: 'a',
          date: '2026-12-02',
          direction: 'sent',
          type: 'postcard',
          summary: '聊了冬天的計畫',
        }),
        letter({ id: 'b', date: '2026-12-01' }),
      ]),
    );

    const [sent, received] = screen.getAllByRole('listitem');
    expect(
      within(sent!).getByRole('img', { name: '寄出' }),
    ).toBeInTheDocument();
    expect(within(sent!).getByText('小明')).toBeInTheDocument();
    expect(within(sent!).getByText('明信片')).toBeInTheDocument();
    expect(within(sent!).getByText('聊了冬天的計畫')).toBeInTheDocument();
    expect(
      within(received!).getByRole('img', { name: '收到' }),
    ).toBeInTheDocument();
    expect(within(received!).getByText('信函')).toBeInTheDocument();
  });

  it('shows hand-typed kinds as they are, and missing pen pals as such', () => {
    renderRoute(
      '/letters',
      stateWith([letter({ id: 'a', penpalId: 'gone', type: '卡片' })]),
    );

    const row = within(screen.getByRole('listitem'));
    expect(row.getByText('（找不到這位筆友）')).toBeInTheDocument();
    expect(row.getByText('卡片')).toBeInTheDocument();
  });

  describe('filters', () => {
    // Ming wrote on 12/5 after our 11/20 letter: not replied to yet.
    // Hua wrote on 12/1 and we wrote back on 12/3.
    const letters = [
      letter({ id: 'ming-in', date: '2026-12-05', penpalId: 'p1' }),
      letter({
        id: 'hua-out',
        date: '2026-12-03',
        penpalId: 'p2',
        direction: 'sent',
      }),
      letter({ id: 'hua-in', date: '2026-12-01', penpalId: 'p2' }),
      letter({
        id: 'ming-out',
        date: '2026-11-20',
        penpalId: 'p1',
        direction: 'sent',
      }),
    ];

    // The panel starts open from tablet width up
    beforeEach(() => setScreenWidth(1000));

    const count = () => screen.queryAllByRole('listitem').length;
    const panel = () => within(screen.getByRole('form', { name: '搜尋信件' }));

    async function choose(
      user: ReturnType<typeof userEvent.setup>,
      field: string,
      option: string,
    ) {
      await user.click(panel().getByRole('combobox', { name: field }));
      await user.click(screen.getByRole('option', { name: option }));
    }

    const search = (user: ReturnType<typeof userEvent.setup>) =>
      user.click(panel().getByRole('button', { name: '搜尋' }));

    it('start cleared, showing every letter', () => {
      renderRoute('/letters', stateWith(letters));

      expect(count()).toBe(4);
      expect(panel().getByRole('combobox', { name: '狀態' })).toHaveTextContent(
        '全部',
      );
      expect(panel().getByRole('combobox', { name: '筆友' })).toHaveTextContent(
        '所有筆友',
      );
    });

    it('apply only after pressing Search', async () => {
      const user = userEvent.setup();
      renderRoute('/letters', stateWith(letters));

      await choose(user, '狀態', '寄出');
      expect(count()).toBe(4);

      await search(user);
      expect(count()).toBe(2);
      for (const item of screen.getAllByRole('listitem')) {
        expect(within(item).getByRole('img', { name: '寄出' })).toBeTruthy();
      }
    });

    it('filter by status and pen pal together', async () => {
      const user = userEvent.setup();
      renderRoute('/letters', stateWith(letters));

      await choose(user, '狀態', '收到');
      await choose(user, '筆友', '小華');
      await search(user);

      const items = screen.getAllByRole('listitem');
      expect(items).toHaveLength(1);
      expect(items[0]).toHaveTextContent('小華');
      expect(items[0]!.closest('ul')).toHaveAccessibleName('12 月 1 日');
    });

    it('show only the letters not replied to yet', async () => {
      const user = userEvent.setup();
      renderRoute('/letters', stateWith(letters));

      await choose(user, '狀態', '尚未回覆');
      await search(user);

      const items = screen.getAllByRole('listitem');
      expect(items).toHaveLength(1);
      expect(items[0]).toHaveTextContent('小明');
      expect(items[0]!.closest('ul')).toHaveAccessibleName('12 月 5 日');
    });

    it('clear the fields and show every letter right away', async () => {
      const user = userEvent.setup();
      renderRoute('/letters', stateWith(letters));

      await choose(user, '筆友', '小華');
      await search(user);
      expect(count()).toBe(2);

      await user.click(panel().getByRole('button', { name: '清除' }));

      expect(count()).toBe(4);
      expect(panel().getByRole('combobox', { name: '筆友' })).toHaveTextContent(
        '所有筆友',
      );
    });

    it('filter by year, offering only years that have letters', async () => {
      const user = userEvent.setup();
      renderRoute(
        '/letters',
        stateWith([
          ...letters,
          letter({ id: 'old', date: '2024-05-01', penpalId: 'p1' }),
        ]),
      );

      await user.click(panel().getByRole('combobox', { name: '年份' }));
      expect(
        screen.getAllByRole('option').map((option) => option.textContent),
      ).toEqual(['全部年份', '2026', '2024']);

      await user.click(screen.getByRole('option', { name: '2024' }));
      await search(user);

      const items = screen.getAllByRole('listitem');
      expect(items).toHaveLength(1);
      expect(items[0]!.closest('ul')).toHaveAccessibleName('5 月 1 日');
    });

    it('say when nothing matches', async () => {
      const user = userEvent.setup();
      renderRoute('/letters', stateWith(letters));

      // Hua's letter was already answered
      await choose(user, '狀態', '尚未回覆');
      await choose(user, '筆友', '小華');
      await search(user);

      expect(screen.getByText('沒有符合的信件。')).toBeInTheDocument();
      expect(count()).toBe(0);

      await user.click(panel().getByRole('button', { name: '清除' }));

      expect(count()).toBe(4);
      expect(screen.queryByText('沒有符合的信件。')).not.toBeInTheDocument();
    });

    it('show only the year on phones until more filters are opened', async () => {
      setScreenWidth(375);
      const user = userEvent.setup();
      renderRoute('/letters', stateWith(letters));

      expect(
        panel().getByRole('combobox', { name: '年份' }),
      ).toBeInTheDocument();
      expect(
        panel().queryByRole('combobox', { name: '狀態' }),
      ).not.toBeInTheDocument();
      expect(
        panel().queryByRole('combobox', { name: '筆友' }),
      ).not.toBeInTheDocument();

      const more = panel().getByRole('button', { name: '更多條件' });
      expect(more).toHaveAttribute('aria-expanded', 'false');

      await user.click(more);

      expect(more).toHaveAttribute('aria-expanded', 'true');
      expect(
        await panel().findByRole('combobox', { name: '狀態' }),
      ).toBeInTheDocument();
      expect(
        panel().getByRole('combobox', { name: '筆友' }),
      ).toBeInTheDocument();
    });

    it('show every field on tablets, without the more button', () => {
      renderRoute('/letters', stateWith(letters));

      for (const name of ['年份', '狀態', '筆友']) {
        expect(panel().getByRole('combobox', { name })).toBeInTheDocument();
      }
      expect(
        panel().queryByRole('button', { name: '更多條件' }),
      ).not.toBeInTheDocument();
    });

    it('are hidden while there are no letters at all', () => {
      renderRoute('/letters');

      expect(
        screen.queryByRole('form', { name: '搜尋信件' }),
      ).not.toBeInTheDocument();
    });
  });

  it('has no empty state once there are letters', () => {
    renderRoute('/letters', stateWith([letter({ id: 'a' })]));

    expect(
      screen.queryByRole('button', { name: '記錄第一封信' }),
    ).not.toBeInTheDocument();
  });
});
