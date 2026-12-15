import { ThemeProvider } from '@mui/material/styles';

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { theme } from '@/app/theme';

import { PenpalFormDialog } from './PenpalFormDialog';

function renderDialog() {
  const onSave = vi.fn();
  const onClose = vi.fn();
  render(
    <ThemeProvider theme={theme}>
      <PenpalFormDialog open onClose={onClose} onSave={onSave} />
    </ThemeProvider>,
  );
  return { onSave, onClose, user: userEvent.setup() };
}

// Required fields carry an asterisk in their accessible name, so match
// labels by their start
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
      });
    });
  });

  it('shows errors and does not save without a name and an address', async () => {
    const { onSave, user } = renderDialog();

    await user.click(screen.getByRole('button', { name: '儲存' }));

    expect(await screen.findByText('請填寫收件姓名')).toBeInTheDocument();
    expect(screen.getByText('請填寫地址')).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
    // The first invalid field gets the focus, so the user can type right away
    expect(nameField()).toHaveFocus();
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

  // The cancel button at the bottom does what the close button does
  it.each(['關閉', '取消'])('clears what was typed on %s', async (button) => {
    const { onClose, user } = renderDialog();

    await user.type(nameField(), '小明');
    await user.click(screen.getByRole('button', { name: button }));

    expect(onClose).toHaveBeenCalled();
    // The test keeps the dialog open, so the cleared field is still visible
    expect(nameField()).toHaveValue('');
  });
});
