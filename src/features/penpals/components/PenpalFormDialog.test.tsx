import { ThemeProvider } from '@mui/material/styles';

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { theme } from '@/app/theme';
import type { Penpal } from '@/storage/models';

import { PenpalFormDialog } from './PenpalFormDialog';

function renderDialog(penpal?: Penpal) {
  const onSave = vi.fn();
  const onClose = vi.fn();
  render(
    <ThemeProvider theme={theme}>
      <PenpalFormDialog
        open
        onClose={onClose}
        onSave={onSave}
        penpal={penpal}
      />
    </ThemeProvider>,
  );
  return { onSave, onClose, user: userEvent.setup() };
}

const T1 = '2026-12-01T00:00:00.000Z';
const ming: Penpal = {
  id: 'p1',
  name: '小明',
  social: '@ming',
  postalCode: '100',
  address: '台北市',
  note: '喜歡貓',
  archived: false,
  createdAt: T1,
  updatedAt: T1,
};

// Required fields' names end with an asterisk, so match by the start
const nameField = () => screen.getByRole('textbox', { name: /^收件姓名/ });
const addressField = () => screen.getByRole('textbox', { name: /^地址/ });

describe('PenpalFormDialog', () => {
  it('saves the trimmed values', async () => {
    const { onSave, user } = renderDialog();

    await user.type(nameField(), ' 小明 ');
    await user.type(screen.getByRole('textbox', { name: '社群帳號' }), '@ming');
    await user.type(
      screen.getByRole('textbox', { name: '郵遞區號' }),
      '100229',
    );
    await user.type(addressField(), '台北市中正區');
    await user.type(screen.getByRole('textbox', { name: '備註' }), '喜歡貓');
    await user.click(screen.getByRole('button', { name: '儲存' }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith({
        name: '小明',
        social: '@ming',
        postalCode: '100229',
        address: '台北市中正區',
        note: '喜歡貓',
        archived: false,
      });
    });
  });

  it('offers archiving only when editing', () => {
    renderDialog();

    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
  });

  it('shows errors and does not save without a name and an address', async () => {
    const { onSave, user } = renderDialog();

    await user.click(screen.getByRole('button', { name: '儲存' }));

    expect(await screen.findByText('請填寫收件姓名')).toBeInTheDocument();
    expect(screen.getByText('請填寫地址')).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
    expect(nameField()).toHaveFocus();
  });

  it.each([
    [/^收件姓名/, 50],
    [/^社群帳號/, 100],
    [/^郵遞區號/, 20],
    [/^地址/, 100],
    [/^備註/, 100],
  ])('says so and does not save when %s is over %i', async (name, max) => {
    const { onSave, user } = renderDialog(ming);
    const input = screen.getByRole('textbox', { name });
    const message = `最多 ${max} 字，目前 ${max + 1} 字`;

    fireEvent.change(input, { target: { value: 'a'.repeat(max + 1) } });

    expect(screen.getByText(message)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '儲存' }));
    await waitFor(() => expect(input).toHaveFocus());
    expect(onSave).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: 'a'.repeat(max) } });

    expect(screen.queryByText(message)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '儲存' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
  });

  it('clears the form after saving', async () => {
    const { onSave, user } = renderDialog();

    await user.type(nameField(), '小明');
    await user.type(addressField(), '台北市');
    await user.click(screen.getByRole('button', { name: '儲存' }));

    await waitFor(() => expect(onSave).toHaveBeenCalled());
    expect(nameField()).toHaveValue('');
    expect(addressField()).toHaveValue('');
  });

  it.each(['關閉', '取消'])('clears what was typed on %s', async (button) => {
    const { onClose, user } = renderDialog();

    await user.type(nameField(), '小明');
    await user.click(screen.getByRole('button', { name: button }));

    expect(onClose).toHaveBeenCalled();
    // The test keeps the dialog open, so the cleared field is still visible
    expect(nameField()).toHaveValue('');
  });

  describe('editing', () => {
    it("starts with the pen pal's details, under an edit title", () => {
      renderDialog(ming);

      expect(
        screen.getByRole('dialog', { name: '編輯筆友' }),
      ).toBeInTheDocument();
      expect(nameField()).toHaveValue('小明');
      expect(screen.getByRole('textbox', { name: '社群帳號' })).toHaveValue(
        '@ming',
      );
      expect(screen.getByRole('textbox', { name: '郵遞區號' })).toHaveValue(
        '100',
      );
      expect(addressField()).toHaveValue('台北市');
      expect(screen.getByRole('textbox', { name: '備註' })).toHaveValue(
        '喜歡貓',
      );
    });

    it('puts an older note with line breaks on one line', () => {
      renderDialog({ ...ming, note: '喜歡貓\n養了兩隻' });

      expect(screen.getByRole('textbox', { name: '備註' })).toHaveValue(
        '喜歡貓 養了兩隻',
      );
    });

    it('saves the changed values', async () => {
      const { onSave, user } = renderDialog(ming);

      await user.clear(addressField());
      await user.type(addressField(), '高雄市');
      await user.click(screen.getByRole('button', { name: '儲存' }));

      await waitFor(() => {
        expect(onSave).toHaveBeenCalledWith({
          name: '小明',
          social: '@ming',
          postalCode: '100',
          address: '高雄市',
          note: '喜歡貓',
          archived: false,
        });
      });
    });

    it('starts the archive switch from the pen pal and saves it with the rest', async () => {
      const { onSave, user } = renderDialog({ ...ming, archived: true });
      const archive = screen.getByRole('switch', { name: '封存這位筆友' });
      expect(archive).toBeChecked();
      expect(archive).toHaveAccessibleDescription(
        '封存後，記錄信件時不會出現在筆友選單；往來紀錄會保留。',
      );

      await user.click(archive);
      await user.click(screen.getByRole('button', { name: '儲存' }));

      await waitFor(() => {
        expect(onSave).toHaveBeenCalledWith(
          expect.objectContaining({ archived: false }),
        );
      });
    });

    it('keeps the input and says so when the pen pal is gone', async () => {
      const { onSave, user } = renderDialog(ming);
      onSave.mockRejectedValue('notFound');

      await user.click(screen.getByRole('button', { name: '儲存' }));

      expect(
        await screen.findByText(
          '找不到這位筆友，可能已在試算表中刪除。請重新整理頁面。',
        ),
      ).toBeInTheDocument();
      expect(nameField()).toHaveValue('小明');
    });
  });
});
