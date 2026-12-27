import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { RootState } from '@/app/store';
import { GoogleApiError } from '@/storage/googleApi';
import type { Penpal } from '@/storage/models';
import { fakeStorage } from '@/test/fakeStorage';
import { renderRoute } from '@/test/renderRoute';

type User = ReturnType<typeof userEvent.setup>;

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

const withPenpals: Partial<RootState> = {
  penpals: {
    ids: ['p1', 'p2'],
    entities: { p1: penpal('p1', '小明'), p2: penpal('p2', '小華') },
  },
};

async function openDialog(user: User) {
  await user.click(screen.getByRole('button', { name: '記錄信件' }));
  return screen.getByRole('dialog', { name: '記錄信件' });
}

async function pick(user: User, label: RegExp, option: string, row = 0) {
  const dialog = screen.getByRole('dialog');
  await user.click(
    within(dialog).getAllByRole('combobox', { name: label })[row]!,
  );
  await user.click(screen.getByRole('option', { name: option }));
}

const dateInputs = () =>
  screen
    .getByRole('dialog')
    .querySelectorAll<HTMLInputElement>('input[type="date"]');

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  // Before 8:00 in Taiwan, UTC is still the day before
  vi.setSystemTime(new Date(2026, 11, 13, 7, 30));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('RecordLetterDialog', () => {
  it('points to the pen pals page when there are no pen pals', async () => {
    const user = userEvent.setup();
    const { router } = renderRoute('/letters');

    const dialog = await openDialog(user);
    expect(
      within(dialog).getByText(
        '還沒有筆友。請先新增筆友，再來記錄往來的信件。',
      ),
    ).toBeInTheDocument();
    expect(
      within(dialog).queryByRole('button', { name: '儲存' }),
    ).not.toBeInTheDocument();

    await user.click(
      within(dialog).getByRole('button', { name: '前往筆友頁' }),
    );

    expect(router.state.location.pathname).toBe('/penpals');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('starts with one row: received, dated today, nothing picked', async () => {
    const user = userEvent.setup();
    renderRoute('/letters', withPenpals);

    const dialog = await openDialog(user);

    expect(within(dialog).getByRole('radio', { name: '收到' })).toBeChecked();
    expect(dateInputs()).toHaveLength(1);
    expect(dateInputs()[0]).toHaveValue('2026-12-13');
    expect(dateInputs()[0]).toHaveAttribute('max', '2026-12-13');
    expect(
      within(dialog).queryByRole('button', { name: '刪除這一封' }),
    ).not.toBeInTheDocument();
  });

  it('leaves archived pen pals out of the choices', async () => {
    const user = userEvent.setup();
    renderRoute('/letters', {
      penpals: {
        ids: ['p1', 'p2'],
        entities: {
          p1: penpal('p1', '小明'),
          p2: { ...penpal('p2', '小華'), archived: true },
        },
      },
    });

    const dialog = await openDialog(user);
    await user.click(within(dialog).getByRole('combobox', { name: /寄件人/ }));

    expect(
      screen.getAllByRole('option').map((option) => option.textContent),
    ).toEqual(['小明']);
  });

  it('treats having only archived pen pals like having none', async () => {
    const user = userEvent.setup();
    renderRoute('/letters', {
      penpals: {
        ids: ['p1'],
        entities: { p1: { ...penpal('p1', '小明'), archived: true } },
      },
    });

    const dialog = await openDialog(user);

    expect(
      within(dialog).getByText(
        '還沒有筆友。請先新增筆友，再來記錄往來的信件。',
      ),
    ).toBeInTheDocument();
  });

  it('calls the pen pal the sender for received letters and the recipient for sent ones', async () => {
    const user = userEvent.setup();
    renderRoute('/letters', withPenpals);
    const dialog = await openDialog(user);

    expect(
      within(dialog).getByRole('combobox', { name: /寄件人/ }),
    ).toBeInTheDocument();

    await user.click(within(dialog).getByRole('radio', { name: '寄出' }));

    expect(
      within(dialog).getByRole('combobox', { name: /收件人/ }),
    ).toBeInTheDocument();
  });

  it('asks for a pen pal and a kind, and saves nothing until given', async () => {
    const user = userEvent.setup();
    const { storage } = renderRoute('/letters', withPenpals);
    const dialog = await openDialog(user);

    await user.click(within(dialog).getByRole('button', { name: '儲存' }));

    expect(await within(dialog).findByText('請選擇筆友')).toBeInTheDocument();
    expect(within(dialog).getByText('請選擇種類')).toBeInTheDocument();
    expect(storage.addLetters).not.toHaveBeenCalled();
  });

  it('refuses a date in the future', async () => {
    const user = userEvent.setup();
    renderRoute('/letters', withPenpals);
    const dialog = await openDialog(user);
    await pick(user, /寄件人/, '小明');
    await pick(user, /種類/, '明信片');

    fireEvent.change(dateInputs()[0]!, { target: { value: '2026-12-14' } });
    await user.click(within(dialog).getByRole('button', { name: '儲存' }));

    expect(
      await within(dialog).findByText('不能選未來的日期'),
    ).toBeInTheDocument();
  });

  it('adds rows that keep the previous direction, date and kind, and removes them', async () => {
    const user = userEvent.setup();
    renderRoute('/letters', withPenpals);
    const dialog = await openDialog(user);
    await user.click(within(dialog).getByRole('radio', { name: '寄出' }));
    fireEvent.change(dateInputs()[0]!, { target: { value: '2026-12-10' } });
    await pick(user, /收件人/, '小明');
    await pick(user, /種類/, '明信片');

    await user.click(within(dialog).getByRole('button', { name: '再加一封' }));

    expect(dateInputs()).toHaveLength(2);
    expect(dateInputs()[1]).toHaveValue('2026-12-10');
    expect(
      within(dialog).getAllByRole('radio', { name: '寄出' })[1],
    ).toBeChecked();
    const kinds = within(dialog).getAllByRole('combobox', { name: /種類/ });
    expect(kinds[1]).toHaveTextContent('明信片');
    const penpals = within(dialog).getAllByRole('combobox', { name: /收件人/ });
    expect(penpals[1]).not.toHaveTextContent('小明');

    const removeButtons = within(dialog).getAllByRole('button', {
      name: '刪除這一封',
    });
    expect(removeButtons).toHaveLength(2);
    await user.click(removeButtons[1]!);

    expect(dateInputs()).toHaveLength(1);
    expect(
      within(dialog).queryByRole('button', { name: '刪除這一封' }),
    ).not.toBeInTheDocument();
  });

  it('saves every row in one call, closes and says how many', async () => {
    const user = userEvent.setup();
    const { storage, store } = renderRoute('/letters', withPenpals);
    const dialog = await openDialog(user);
    await pick(user, /寄件人/, '小明');
    await pick(user, /種類/, '信函');
    await user.type(
      within(dialog).getByRole('textbox', { name: '摘要' }),
      '聊到貓',
    );
    await user.type(
      within(dialog).getByRole('textbox', { name: '備註' }),
      '小花\n三歲',
    );
    await user.click(within(dialog).getByRole('button', { name: '再加一封' }));
    await user.click(
      within(dialog).getAllByRole('radio', { name: '寄出' })[1]!,
    );
    await pick(user, /收件人/, '小華', 0);

    await user.click(within(dialog).getByRole('button', { name: '儲存' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(storage.addLetters).toHaveBeenCalledTimes(1);
    expect(storage.stored.letters).toEqual([
      expect.objectContaining({
        direction: 'received',
        penpalId: 'p1',
        date: '2026-12-13',
        type: 'letter',
        summary: '聊到貓',
        note: '小花\n三歲',
      }),
      expect.objectContaining({
        direction: 'sent',
        penpalId: 'p2',
        date: '2026-12-13',
        type: 'letter',
        // Each letter's own, so not carried over from the row above
        summary: '',
        note: '',
      }),
    ]);
    expect(store.getState().letters.ids).toHaveLength(2);
    expect(screen.getByText('已記錄 2 封信')).toBeInTheDocument();
  });

  it('keeps the rows and explains when saving fails', async () => {
    const storage = fakeStorage();
    storage.addLetters.mockRejectedValueOnce(new GoogleApiError(0, 'offline'));
    const user = userEvent.setup();
    renderRoute('/letters', withPenpals, storage);
    const dialog = await openDialog(user);
    await pick(user, /寄件人/, '小明');
    await pick(user, /種類/, '小包');

    await user.click(within(dialog).getByRole('button', { name: '儲存' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      '無法連線到 Google',
    );
    expect(
      within(dialog).getByRole('combobox', { name: /寄件人/ }),
    ).toHaveTextContent('小明');

    await user.click(within(dialog).getByRole('button', { name: '儲存' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(storage.stored.letters).toHaveLength(1);
  });

  it.each(['關閉', '取消'])('starts fresh after %s', async (button) => {
    const user = userEvent.setup();
    renderRoute('/letters', withPenpals);
    let dialog = await openDialog(user);
    await user.click(within(dialog).getByRole('button', { name: '再加一封' }));
    await user.click(within(dialog).getByRole('button', { name: button }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    dialog = await openDialog(user);

    expect(dateInputs()).toHaveLength(1);
    expect(within(dialog).getByRole('radio', { name: '收到' })).toBeChecked();
  });

  describe("opened from a pen pal's page", () => {
    it('picks that pen pal on every row and saves them', async () => {
      const user = userEvent.setup();
      const { storage } = renderRoute('/penpals/p2', withPenpals);
      const dialog = await openDialog(user);
      expect(
        within(dialog).getByRole('combobox', { name: /寄件人/ }),
      ).toHaveTextContent('小華');
      await pick(user, /種類/, '信函');

      await user.click(
        within(dialog).getByRole('button', { name: '再加一封' }),
      );

      expect(
        within(dialog).getAllByRole('combobox', { name: /寄件人/ })[1],
      ).toHaveTextContent('小華');

      await user.click(within(dialog).getByRole('button', { name: '儲存' }));
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
      expect(storage.stored.letters.map((l) => l.penpalId)).toEqual([
        'p2',
        'p2',
      ]);
    });

    it('offers that pen pal even when archived, but no other archived one', async () => {
      const user = userEvent.setup();
      renderRoute('/penpals/p2', {
        penpals: {
          ids: ['p1', 'p2', 'p3'],
          entities: {
            p1: penpal('p1', '小明'),
            p2: { ...penpal('p2', '小華'), archived: true },
            p3: { ...penpal('p3', '阿美'), archived: true },
          },
        },
      });

      const dialog = await openDialog(user);
      const sender = within(dialog).getByRole('combobox', { name: /寄件人/ });
      expect(sender).toHaveTextContent('小華');
      await user.click(sender);

      expect(
        screen.getAllByRole('option').map((option) => option.textContent),
      ).toEqual(['小明', '小華']);
    });

    it('picks nobody when opened again from elsewhere', async () => {
      const user = userEvent.setup();
      const { router } = renderRoute('/penpals/p2', withPenpals);
      let dialog = await openDialog(user);
      await user.click(within(dialog).getByRole('button', { name: '取消' }));
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });

      await act(() => router.navigate('/letters'));
      dialog = await openDialog(user);

      expect(
        within(dialog).getByRole('combobox', { name: /寄件人/ }),
      ).not.toHaveTextContent('小華');
    });
  });
});
