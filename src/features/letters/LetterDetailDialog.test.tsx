import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import type { RootState } from '@/app/store';
import i18n from '@/i18n';
import type { Letter, Penpal } from '@/storage/models';
import { fakeStorage } from '@/test/fakeStorage';
import { renderRoute } from '@/test/renderRoute';

import { updateLetter } from './lettersSlice';

const T1 = '2026-12-01T08:30:00.000Z';
const ming: Penpal = {
  id: 'p1',
  name: '小明',
  social: '',
  postalCode: '',
  address: '台北市',
  note: '',
  archived: false,
  createdAt: T1,
  updatedAt: T1,
};

const letter = (fields: Partial<Letter> & Pick<Letter, 'id'>): Letter => ({
  direction: 'received',
  penpalId: 'p1',
  date: '2026-12-13',
  type: 'postcard',
  summary: '',
  noReplyNeeded: false,
  createdAt: T1,
  updatedAt: T1,
  ...fields,
});

function stateWith(letters: Letter[]): Partial<RootState> {
  return {
    penpals: { ids: ['p1'], entities: { p1: ming } },
    letters: {
      ids: letters.map((l) => l.id),
      entities: Object.fromEntries(letters.map((l) => [l.id, l])),
    },
  };
}

// Open the letters page and tap the letter at this position. The storage
// holds the same letters, so they can be changed.
async function openLetter(letters: Letter[], index = 0) {
  const user = userEvent.setup();
  const rendered = renderRoute(
    '/letters',
    stateWith(letters),
    fakeStorage({ penpals: [ming], letters }),
  );
  const items = screen.getAllByRole('listitem');
  await user.click(within(items[index]!).getByRole('button'));
  return { user, ...rendered };
}

// Each label (dt) with the value after it (dd), as pairs
function shownFields(dialog: HTMLElement) {
  return within(dialog)
    .getAllByRole('term')
    .map((term) => [term.textContent, term.nextElementSibling?.textContent]);
}

describe('LetterDetailDialog', () => {
  it('opens when a letter in the list is tapped', async () => {
    await openLetter([letter({ id: 'a' })]);

    expect(
      screen.getByRole('dialog', { name: '收到的信' }),
    ).toBeInTheDocument();
  });

  it('shows the sender, full date and kind of a letter received', async () => {
    await openLetter([letter({ id: 'a' })]);

    expect(shownFields(screen.getByRole('dialog'))).toEqual([
      ['寄件人', '小明'],
      ['日期', '2026 年 12 月 13 日'],
      ['種類', '明信片'],
    ]);
  });

  it('names the recipient of a letter sent', async () => {
    await openLetter([letter({ id: 'a', direction: 'sent' })]);

    const dialog = screen.getByRole('dialog', { name: '寄出的信' });
    expect(shownFields(dialog)[0]).toEqual(['收件人', '小明']);
  });

  it('shows the summary with its line breaks', async () => {
    await openLetter([letter({ id: 'a', summary: '聊到貓\n還有冬天' })]);

    const fields = shownFields(screen.getByRole('dialog'));
    expect(fields.at(-1)).toEqual(['摘要', '聊到貓\n還有冬天']);
  });

  it('leaves the summary out when there is none', async () => {
    await openLetter([letter({ id: 'a' })]);

    expect(
      within(screen.getByRole('dialog')).queryByText('摘要'),
    ).not.toBeInTheDocument();
  });

  it('shows hand-typed kinds and missing pen pals as the list does', async () => {
    await openLetter([letter({ id: 'a', penpalId: 'gone', type: '卡片' })]);

    expect(shownFields(screen.getByRole('dialog'))).toEqual([
      ['寄件人', '（找不到這位筆友）'],
      ['日期', '2026 年 12 月 13 日'],
      ['種類', '卡片'],
    ]);
  });

  it('opens the letter that was tapped', async () => {
    await openLetter(
      [
        letter({ id: 'new', date: '2026-12-13' }),
        letter({ id: 'old', date: '2026-12-02', type: 'letter' }),
      ],
      1,
    );

    expect(shownFields(screen.getByRole('dialog'))).toContainEqual([
      '日期',
      '2026 年 12 月 2 日',
    ]);
  });

  it('closes with the close button', async () => {
    const { user } = await openLetter([letter({ id: 'a' })]);

    await user.click(screen.getByRole('button', { name: '關閉' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('shows changes as soon as the store has them', async () => {
    const { store } = await openLetter([letter({ id: 'a' })]);

    await act(() =>
      store
        .dispatch(
          updateLetter({
            id: 'a',
            changes: {
              direction: 'received',
              penpalId: 'p1',
              date: '2026-12-10',
              type: 'postcard',
              summary: '新的摘要',
            },
          }),
        )
        .unwrap(),
    );

    const fields = shownFields(screen.getByRole('dialog'));
    expect(fields).toContainEqual(['日期', '2026 年 12 月 10 日']);
    expect(fields.at(-1)).toEqual(['摘要', '新的摘要']);
  });

  it('writes the date in English when the app is in English', async () => {
    await act(() => i18n.changeLanguage('en'));
    await openLetter([letter({ id: 'a' })]);

    expect(
      shownFields(screen.getByRole('dialog', { name: 'Letter received' })),
    ).toContainEqual(['Date', 'Dec 13, 2026']);
  });
});
