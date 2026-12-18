import { MemoryRouter } from 'react-router';

import { ThemeProvider } from '@mui/material/styles';
import { Provider } from 'react-redux';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeStore, type RootState } from '@/app/store';
import { theme } from '@/app/theme';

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
      screen.getByRole('heading', { name: '記錄和筆友往來的信件' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('The app')).not.toBeInTheDocument();
    expect(mockedLoad).toHaveBeenCalledTimes(1);
  });

  it('links to About and the privacy policy', () => {
    renderGate();

    expect(screen.getByRole('link', { name: '關於' })).toHaveAttribute(
      'href',
      '/about',
    );
    expect(screen.getByRole('link', { name: '隱私權政策' })).toHaveAttribute(
      'href',
      '/privacy',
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
