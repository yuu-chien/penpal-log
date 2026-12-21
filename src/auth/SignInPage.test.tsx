import { MemoryRouter } from 'react-router';

import { ThemeProvider } from '@mui/material/styles';
import { Provider } from 'react-redux';

import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeStore, type RootState } from '@/app/store';
import { theme } from '@/app/theme';
import { setLanguage } from '@/i18n';

import { AuthGate } from './AuthGate';
import { AuthError, loadGis, requestAccessToken } from './googleAuth';

// No real Google here: the sign-in functions are stand-ins
vi.mock('./googleAuth', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./googleAuth')>()),
  loadGis: vi.fn(),
  requestAccessToken: vi.fn(),
}));

const mockedLoad = vi.mocked(loadGis);
const mockedRequest = vi.mocked(requestAccessToken);

beforeEach(() => {
  mockedLoad.mockReset().mockResolvedValue(undefined);
  mockedRequest.mockReset();
});

function renderGate(state?: Partial<RootState>) {
  const store = makeStore(state);
  render(
    <Provider store={store}>
      <ThemeProvider theme={theme}>
        <MemoryRouter>
          <AuthGate>
            <p>The app</p>
          </AuthGate>
        </MemoryRouter>
      </ThemeProvider>
    </Provider>,
  );
  return store;
}

const signInButton = () =>
  screen.getByRole('button', { name: /用 Google 登入/ });

describe('sign-in', () => {
  it('shows the sign-in page and loads Google’s script before any click', () => {
    renderGate();

    expect(
      screen.getByRole('heading', { name: '與筆友們的往來紀錄' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('The app')).not.toBeInTheDocument();
    expect(mockedLoad).toHaveBeenCalledTimes(1);
  });

  it('lists what the app does', () => {
    renderGate();

    const items = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual([
      '記錄每一封收到與寄出的信',
      '快速查看自己尚未回信的對象',
      '整理每位筆友的地址與資料',
      '所有資料只儲存在你自己的 Google 雲端硬碟中',
    ]);
  });

  it('says that signing in means agreeing to the privacy policy, with a link to it', () => {
    renderGate();

    expect(
      screen.getByText(/按下登入，即表示你已閱讀並同意/),
    ).toHaveTextContent('按下登入，即表示你已閱讀並同意隱私權政策。');
    expect(screen.getByRole('link', { name: '隱私權政策' })).toHaveAttribute(
      'href',
      '/privacy',
    );
  });

  it('keeps the policy link where each language puts it', async () => {
    await act(() => setLanguage('en'));
    renderGate();

    expect(
      screen.getByRole('link', { name: 'privacy policy' }).parentElement,
    ).toHaveTextContent(
      'By signing in, you confirm that you have read and agree to the privacy policy.',
    );
  });

  it('shows the app once signed in', async () => {
    mockedRequest.mockResolvedValue(1_800_000_000_000);
    const user = userEvent.setup();
    renderGate();

    await user.click(signInButton());

    expect(mockedRequest).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('The app')).toBeInTheDocument();
  });

  it('disables the button while signing in', async () => {
    mockedRequest.mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup();
    renderGate();

    await user.click(signInButton());

    expect(signInButton()).toBeDisabled();
  });

  it('explains why signing in failed, and lets the user try again', async () => {
    mockedRequest.mockRejectedValueOnce(new AuthError('popupBlocked'));
    const user = userEvent.setup();
    renderGate();

    await user.click(signInButton());

    expect(await screen.findByRole('alert')).toHaveTextContent(
      '瀏覽器擋下了登入視窗',
    );
    expect(signInButton()).toBeEnabled();
  });

  it('skips the sign-in page when already signed in', () => {
    renderGate({
      auth: { status: 'signedIn', expiresAt: 1_800_000_000_000, error: null },
    });

    expect(screen.getByText('The app')).toBeInTheDocument();
  });
});
