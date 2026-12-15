import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { GoogleApiError } from '@/storage/googleApi';
import type { Penpal } from '@/storage/models';
import { fakeStorage } from '@/test/fakeStorage';
import { renderRoute } from '@/test/renderRoute';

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
    // Only one add button: the one in the empty state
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

    // The first one, from the empty state
    await user.click(screen.getByRole('button', { name: '新增第一位筆友' }));
    await fillAndSave(user, '小明', '台北市中正區');

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(screen.getByText('小明')).toBeInTheDocument();
    expect(storage.stored.penpals).toEqual([
      expect.objectContaining({ name: '小明', address: '台北市中正區' }),
    ]);

    // The next one, from the button next to the title; the form starts empty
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

    // Saving again works, and the error goes away
    await user.click(within(dialog).getByRole('button', { name: '儲存' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(screen.getByText('小明')).toBeInTheDocument();
  });
});
