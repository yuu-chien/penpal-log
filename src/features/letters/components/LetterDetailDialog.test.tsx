import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import type { RootState } from '@/app/store';
import i18n from '@/i18n';
import { GoogleApiError } from '@/storage/googleApi';
import type { Letter, Penpal } from '@/storage/models';
import { fakeStorage } from '@/test/fakeStorage';
import { renderRoute } from '@/test/renderRoute';

import { updateLetter } from '../store/lettersSlice';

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
  note: '',
  noReplyNeeded: false,
  createdAt: T1,
  updatedAt: T1,
  ...fields,
});

const hua: Penpal = { ...ming, id: 'p2', name: '小華' };

function stateWith(letters: Letter[]): Partial<RootState> {
  return {
    penpals: { ids: ['p1', 'p2'], entities: { p1: ming, p2: hua } },
    letters: {
      ids: letters.map((l) => l.id),
      entities: Object.fromEntries(letters.map((l) => [l.id, l])),
    },
  };
}

// The storage holds the same letters, so they can be changed
async function openLetter(letters: Letter[], index = 0) {
  const user = userEvent.setup();
  const rendered = renderRoute(
    '/letters',
    stateWith(letters),
    fakeStorage({ penpals: [ming, hua], letters }),
  );
  const items = screen.getAllByRole('listitem');
  await user.click(within(items[index]!).getByRole('button'));
  return { user, ...rendered };
}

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

  it('shows the summary on one line and the note with its line breaks', async () => {
    await openLetter([
      letter({ id: 'a', summary: '聊到貓\n還有冬天', note: '小花\n三歲' }),
    ]);

    const fields = shownFields(screen.getByRole('dialog'));
    expect(fields.slice(-2)).toEqual([
      ['摘要', '聊到貓 還有冬天'],
      ['備註', '小花\n三歲'],
    ]);
  });

  it('leaves the summary and note out when there are none', async () => {
    await openLetter([letter({ id: 'a' })]);

    expect(
      within(screen.getByRole('dialog')).queryByText('摘要'),
    ).not.toBeInTheDocument();
    expect(
      within(screen.getByRole('dialog')).queryByText('備註'),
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

  it("goes to the pen pal's page from their name", async () => {
    const { user, router } = await openLetter([letter({ id: 'a' })]);

    await user.click(screen.getByRole('link', { name: '小明' }));

    expect(router.state.location.pathname).toBe('/penpals/p1');
    expect(
      await screen.findByRole('heading', { level: 1, name: '小明' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('does not link a pen pal who is gone', async () => {
    await openLetter([letter({ id: 'a', penpalId: 'gone' })]);

    expect(
      within(screen.getByRole('dialog')).queryByRole('link'),
    ).not.toBeInTheDocument();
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
              note: '',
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

describe('editing a letter', () => {
  type User = ReturnType<typeof userEvent.setup>;

  const dialog = () => screen.getByRole('dialog');
  const button = (name: string) =>
    within(dialog()).getByRole('button', { name });
  const select = (name: RegExp) =>
    within(dialog()).getByRole('combobox', { name });
  const dateInput = () =>
    dialog().querySelector<HTMLInputElement>('input[type="date"]')!;
  const summaryInput = () =>
    within(dialog()).getByRole('textbox', { name: '摘要' });
  const noteInput = () =>
    within(dialog()).getByRole('textbox', { name: '備註' });

  async function edit(user: User) {
    await user.click(button('編輯'));
    return screen.getByRole('dialog', { name: '編輯信件' });
  }

  it('fills the form with the letter', async () => {
    const { user } = await openLetter([
      letter({ id: 'a', summary: '聊到貓', note: '小花\n三歲' }),
    ]);

    await edit(user);

    expect(within(dialog()).getByRole('radio', { name: '收到' })).toBeChecked();
    expect(select(/寄件人/)).toHaveTextContent('小明');
    expect(dateInput()).toHaveValue('2026-12-13');
    expect(select(/種類/)).toHaveTextContent('明信片');
    expect(summaryInput()).toHaveValue('聊到貓');
    expect(noteInput()).toHaveValue('小花\n三歲');
    expect(button('取消')).toBeInTheDocument();
    expect(button('儲存')).toBeInTheDocument();
  });

  it('saves the changes and goes back to showing the letter', async () => {
    const { user, storage } = await openLetter([letter({ id: 'a' })]);
    await edit(user);

    await user.click(within(dialog()).getByRole('radio', { name: '寄出' }));
    await user.click(select(/收件人/));
    await user.click(screen.getByRole('option', { name: '小華' }));
    fireEvent.change(dateInput(), { target: { value: '2026-12-10' } });
    await user.type(summaryInput(), '  聊到貓  ');
    await user.type(noteInput(), '  小花\n三歲  ');
    await user.click(button('儲存'));

    const view = await screen.findByRole('dialog', { name: '寄出的信' });
    expect(shownFields(view)).toEqual([
      ['收件人', '小華'],
      ['日期', '2026 年 12 月 10 日'],
      ['種類', '明信片'],
      // Spaces around the text are dropped
      ['摘要', '聊到貓'],
      ['備註', '小花\n三歲'],
    ]);
    expect(storage.updateLetter).toHaveBeenCalledTimes(1);
    expect(storage.updateLetter).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'a',
        direction: 'sent',
        penpalId: 'p2',
        date: '2026-12-10',
        summary: '聊到貓',
        note: '小花\n三歲',
      }),
    );
  });

  it('drops what was typed when cancelled', async () => {
    const { user, storage } = await openLetter([letter({ id: 'a' })]);
    await edit(user);

    await user.type(summaryInput(), '不要了');
    await user.click(button('取消'));

    expect(
      screen.getByRole('dialog', { name: '收到的信' }),
    ).toBeInTheDocument();
    expect(shownFields(dialog())).toHaveLength(3);
    expect(storage.updateLetter).not.toHaveBeenCalled();

    // Editing again starts from the letter, not from what was typed
    await edit(user);
    expect(summaryInput()).toHaveValue('');
  });

  it('checks the fields like the record form does', async () => {
    const { user, storage } = await openLetter([letter({ id: 'a' })]);
    await edit(user);

    fireEvent.change(dateInput(), { target: { value: '' } });
    await user.click(button('儲存'));

    expect(within(dialog()).getByText('請選擇日期')).toBeInTheDocument();
    expect(storage.updateLetter).not.toHaveBeenCalled();
  });

  it('counts the note and does not save one over the limit', async () => {
    const { user, storage } = await openLetter([
      letter({ id: 'a', note: '聊到貓' }),
    ]);
    await edit(user);
    expect(within(dialog()).getByText('3 / 500')).toBeInTheDocument();

    fireEvent.change(noteInput(), { target: { value: '貓'.repeat(501) } });

    expect(
      within(dialog()).getByText('最多 500 字，目前 501 字'),
    ).toBeInTheDocument();
    await user.click(button('儲存'));
    await waitFor(() => expect(noteInput()).toHaveFocus());
    expect(storage.updateLetter).not.toHaveBeenCalled();

    fireEvent.change(noteInput(), { target: { value: '貓'.repeat(500) } });
    await user.click(button('儲存'));
    await screen.findByRole('dialog', { name: '收到的信' });
    expect(storage.updateLetter).toHaveBeenCalledTimes(1);
  });

  it('says so when the summary is over its limit', async () => {
    const { user, storage } = await openLetter([letter({ id: 'a' })]);
    await edit(user);

    fireEvent.change(summaryInput(), { target: { value: '貓'.repeat(101) } });

    expect(
      within(dialog()).getByText('最多 100 字，目前 101 字'),
    ).toBeInTheDocument();
    await user.click(button('儲存'));
    await waitFor(() => expect(summaryInput()).toHaveFocus());
    expect(storage.updateLetter).not.toHaveBeenCalled();
  });

  it('stays in the form, keeping the input, when saving fails', async () => {
    const { user, storage } = await openLetter([letter({ id: 'a' })]);
    storage.updateLetter.mockRejectedValueOnce(
      new GoogleApiError(0, 'offline'),
    );
    await edit(user);

    await user.type(summaryInput(), '聊到貓');
    await user.click(button('儲存'));

    expect(
      await within(dialog()).findByText(
        '無法連線到 Google，還沒有存下來。請確認網路後再按一次儲存。',
      ),
    ).toBeInTheDocument();
    expect(dialog()).toHaveAccessibleName('編輯信件');
    expect(summaryInput()).toHaveValue('聊到貓');
  });

  it('says so when the letter was deleted from the sheet', async () => {
    const { user, storage } = await openLetter([letter({ id: 'a' })]);
    storage.stored.letters = [];
    await edit(user);

    await user.click(button('儲存'));

    expect(
      await within(dialog()).findByText(
        '找不到這封信，可能已在試算表中刪除。請重新整理頁面。',
      ),
    ).toBeInTheDocument();
  });

  it('keeps a kind typed into the sheet by hand', async () => {
    const { user, storage } = await openLetter([
      letter({ id: 'a', type: '卡片' }),
    ]);
    await edit(user);

    expect(select(/種類/)).toHaveTextContent('卡片');
    await user.click(button('儲存'));

    await screen.findByRole('dialog', { name: '收到的信' });
    expect(storage.updateLetter).toHaveBeenCalledWith(
      expect.objectContaining({ type: '卡片' }),
    );
  });

  it("offers archived pen pals only when they are the letter's own", async () => {
    const user = userEvent.setup();
    const archivedHua = { ...hua, archived: true };
    const letters = [
      letter({ id: 'from-hua', penpalId: 'p2', date: '2026-12-13' }),
      letter({ id: 'from-ming', date: '2026-12-12' }),
    ];
    renderRoute('/letters', {
      ...stateWith(letters),
      penpals: { ids: ['p1', 'p2'], entities: { p1: ming, p2: archivedHua } },
    });
    const options = async () => {
      await user.click(select(/寄件人/));
      const names = screen.getAllByRole('option').map((o) => o.textContent);
      await user.keyboard('{Escape}');
      return names;
    };

    await user.click(
      within(screen.getAllByRole('listitem')[0]!).getByRole('button'),
    );
    await edit(user);
    expect(select(/寄件人/)).toHaveTextContent('小華');
    expect(await options()).toEqual(['小明', '小華']);

    await user.click(button('取消'));
    await user.click(button('關閉'));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    await user.click(
      within(screen.getAllByRole('listitem')[1]!).getByRole('button'),
    );
    await edit(user);
    expect(await options()).toEqual(['小明']);
  });

  it('asks for a pen pal when the letter points at one that is gone', async () => {
    const { user, storage } = await openLetter([
      letter({ id: 'a', penpalId: 'gone' }),
    ]);
    await edit(user);

    await user.click(button('儲存'));

    expect(within(dialog()).getByText('請選擇筆友')).toBeInTheDocument();
    expect(storage.updateLetter).not.toHaveBeenCalled();
  });

  it('opens showing the letter again after closing while editing', async () => {
    const { user } = await openLetter([letter({ id: 'a' })]);
    await edit(user);

    await user.click(button('關閉'));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    await user.click(within(screen.getByRole('listitem')).getByRole('button'));

    expect(
      screen.getByRole('dialog', { name: '收到的信' }),
    ).toBeInTheDocument();
  });
});

describe('deleting a letter', () => {
  const dialog = () => screen.getByRole('dialog');
  const button = (name: string) =>
    within(dialog()).getByRole('button', { name });

  it('asks once more before deleting', async () => {
    const { user, storage } = await openLetter([letter({ id: 'a' })]);

    await user.click(button('刪除'));

    expect(button('確定刪除？')).toBeInTheDocument();
    expect(storage.deleteLetter).not.toHaveBeenCalled();
    expect(
      screen.getByRole('dialog', { name: '收到的信' }),
    ).toBeInTheDocument();
  });

  it('deletes on the second press, closes and says so', async () => {
    const { user, storage } = await openLetter([
      letter({ id: 'a', date: '2026-12-13' }),
      letter({ id: 'b', date: '2026-12-01' }),
    ]);

    await user.click(button('刪除'));
    await user.click(button('確定刪除？'));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(storage.deleteLetter).toHaveBeenCalledExactlyOnceWith('a');
    expect(screen.getByText('已刪除這封信')).toBeInTheDocument();
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(1);
    expect(items[0]!.closest('ul')).toHaveAccessibleName('12 月 1 日');
  });

  it('keeps the letter, still asking, when deleting fails', async () => {
    const { user, storage } = await openLetter([letter({ id: 'a' })]);
    storage.deleteLetter.mockRejectedValueOnce(
      new GoogleApiError(0, 'offline'),
    );

    await user.click(button('刪除'));
    await user.click(button('確定刪除？'));

    expect(
      await within(dialog()).findByText(
        '無法連線到 Google，還沒有刪除。請確認網路後再按一次。',
      ),
    ).toBeInTheDocument();
    expect(shownFields(dialog())).toHaveLength(3);

    await user.click(button('確定刪除？'));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(storage.deleteLetter).toHaveBeenCalledTimes(2);
  });

  it('asks from the start again after editing', async () => {
    const { user } = await openLetter([letter({ id: 'a' })]);

    await user.click(button('刪除'));
    await user.click(button('編輯'));
    await user.click(button('取消'));

    expect(button('刪除')).toBeInTheDocument();
  });

  it('asks from the start again when opened again', async () => {
    const { user } = await openLetter([letter({ id: 'a' })]);

    await user.click(button('刪除'));
    await user.click(button('關閉'));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    await user.click(within(screen.getByRole('listitem')).getByRole('button'));

    expect(button('刪除')).toBeInTheDocument();
  });

  it('is not offered while editing', async () => {
    const { user } = await openLetter([letter({ id: 'a' })]);

    await user.click(button('編輯'));

    expect(
      within(dialog()).queryByRole('button', { name: '刪除' }),
    ).not.toBeInTheDocument();
  });
});
