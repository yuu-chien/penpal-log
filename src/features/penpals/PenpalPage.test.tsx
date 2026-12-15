import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import type { RootState } from '@/app/store';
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
  noReplyNeeded: false,
  createdAt: T1,
  updatedAt: T1,
  ...fields,
});

// A store with Ming and Hua, and the given letters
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
    const december = within(
      screen.getByRole('list', { name: '2026 年 12 月' }),
    ).getAllByRole('listitem');
    expect(december).toHaveLength(2);
    expect(december[0]).toHaveTextContent('12 月 5 日');
    expect(december[1]).toHaveTextContent('12 月 1 日');
    // Hua's letter is not here
    expect(screen.queryByText(/12 月 10 日/)).not.toBeInTheDocument();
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

  it('opens a letter in the detail dialog', async () => {
    const user = userEvent.setup();
    renderRoute('/penpals/p1', stateWith([letter({ id: 'a' })]));

    await user.click(screen.getByRole('button', { name: /信函/ }));

    expect(
      screen.getByRole('dialog', { name: '收到的信' }),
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
});
