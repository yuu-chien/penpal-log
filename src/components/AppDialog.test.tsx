import type { ReactElement, SubmitEvent } from 'react';

import { ThemeProvider } from '@mui/material/styles';

import { render as rtlRender, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { theme } from '@/app/theme';

import { AppDialog } from './AppDialog';

// AppDialog reads the screen width through the theme's breakpoints
function render(ui: ReactElement) {
  return rtlRender(<ThemeProvider theme={theme}>{ui}</ThemeProvider>);
}

describe('AppDialog', () => {
  it('has no save button without onSubmit', () => {
    render(
      <AppDialog open onClose={() => {}} title="說明">
        內容
      </AppDialog>,
    );

    expect(screen.getByRole('dialog', { name: '說明' })).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: '儲存' }),
    ).not.toBeInTheDocument();
  });

  it('submits the form with the save button', async () => {
    const user = userEvent.setup();
    // preventDefault stops jsdom from trying to submit the page
    const onSubmit = vi.fn((event: SubmitEvent<HTMLElement>) =>
      event.preventDefault(),
    );
    render(
      <AppDialog open onClose={() => {}} title="新增" onSubmit={onSubmit}>
        <input aria-label="名字" />
      </AppDialog>,
    );

    // Validation is left to the form's own rules, not the browser's popups
    expect(document.querySelector('form')).toHaveAttribute('novalidate');

    await user.click(screen.getByRole('button', { name: '儲存' }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('puts extra actions in the bottom bar, before the save button', () => {
    render(
      <AppDialog
        open
        onClose={() => {}}
        title="編輯"
        onSubmit={() => {}}
        actions={<button type="button">取消</button>}
      >
        內容
      </AppDialog>,
    );

    expect(
      screen.getAllByRole('button').map((button) => button.textContent),
    ).toEqual(['', '取消', '儲存']); // The first is the close icon
  });

  it('shows actions without a form, and no save button', () => {
    render(
      <AppDialog
        open
        onClose={() => {}}
        title="說明"
        actions={<button type="button">編輯</button>}
      >
        內容
      </AppDialog>,
    );

    expect(screen.getByRole('button', { name: '編輯' })).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: '儲存' }),
    ).not.toBeInTheDocument();
  });

  it('closes a form with the close button and Esc, but not by clicking outside', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <AppDialog open onClose={onClose} title="新增" onSubmit={() => {}}>
        內容
      </AppDialog>,
    );

    // Esc first: clicking the backdrop moves the keyboard focus out of the
    // dialog, and Esc only works while the focus is inside it
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: '關閉' }));
    expect(onClose).toHaveBeenCalledTimes(2);

    // The backdrop is the dimmed area around the dialog
    const backdrop = document.querySelector('.MuiBackdrop-root');
    expect(backdrop).not.toBeNull();
    await user.click(backdrop!);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('closes a dialog without a form by clicking outside', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <AppDialog open onClose={onClose} title="說明">
        內容
      </AppDialog>,
    );

    await user.click(document.querySelector('.MuiBackdrop-root')!);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
