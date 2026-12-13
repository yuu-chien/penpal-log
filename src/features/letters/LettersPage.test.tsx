import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import type { RootState } from '@/app/store';
import type { Letter, Penpal } from '@/storage/models';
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

  it('groups letters by month, newest first', () => {
    renderRoute(
      '/letters',
      stateWith([
        letter({ id: 'nov', date: '2026-11-20' }),
        letter({ id: 'dec13', date: '2026-12-13', penpalId: 'p2' }),
        letter({ id: 'dec1', date: '2026-12-01' }),
      ]),
    );

    expect(
      screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent),
    ).toEqual(['2026 年 12 月', '2026 年 11 月']);
    const december = within(
      screen.getByRole('list', { name: '2026 年 12 月' }),
    ).getAllByRole('listitem');
    expect(december).toHaveLength(2);
    expect(december[0]).toHaveTextContent('小華');
    expect(december[0]).toHaveTextContent('12 月 13 日');
    expect(december[1]).toHaveTextContent('12 月 1 日');
    expect(
      within(screen.getByRole('list', { name: '2026 年 11 月' })).getAllByRole(
        'listitem',
      ),
    ).toHaveLength(1);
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
    expect(sent).toHaveTextContent('小明 · 明信片');
    expect(sent).toHaveTextContent('聊了冬天的計畫');
    expect(
      within(received!).getByRole('img', { name: '收到' }),
    ).toBeInTheDocument();
    expect(received).toHaveTextContent('小明 · 信函');
  });

  it('shows hand-typed kinds as they are, and missing pen pals as such', () => {
    renderRoute(
      '/letters',
      stateWith([letter({ id: 'a', penpalId: 'gone', type: '卡片' })]),
    );

    expect(screen.getByRole('listitem')).toHaveTextContent(
      '（找不到這位筆友） · 卡片',
    );
  });

  it('has no empty state once there are letters', () => {
    renderRoute('/letters', stateWith([letter({ id: 'a' })]));

    expect(
      screen.queryByRole('button', { name: '記錄第一封信' }),
    ).not.toBeInTheDocument();
  });
});
