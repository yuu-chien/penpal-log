import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeStore } from '@/app/store';

import { selectAuthError, selectAuthStatus, signIn } from './authSlice';
import { AuthError, requestAccessToken } from './googleAuth';

vi.mock('./googleAuth', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./googleAuth')>()),
  requestAccessToken: vi.fn(),
}));

const mockedRequest = vi.mocked(requestAccessToken);

beforeEach(() => {
  mockedRequest.mockReset();
});

describe('auth slice', () => {
  it('starts signed out', () => {
    const store = makeStore();

    expect(selectAuthStatus(store.getState())).toBe('signedOut');
    expect(store.getState().auth.expiresAt).toBeNull();
  });

  it('asks Google right away when dispatched, so a click can open the popup', () => {
    mockedRequest.mockReturnValue(new Promise(() => {}));
    const store = makeStore();

    void store.dispatch(signIn());

    // No await in between: still inside the (pretend) click
    expect(mockedRequest).toHaveBeenCalledTimes(1);
    expect(selectAuthStatus(store.getState())).toBe('signingIn');
  });

  it('is signed in with the expiry time once Google answers', async () => {
    mockedRequest.mockResolvedValue(1_800_000_000_000);
    const store = makeStore();

    await store.dispatch(signIn());

    expect(selectAuthStatus(store.getState())).toBe('signedIn');
    expect(store.getState().auth.expiresAt).toBe(1_800_000_000_000);
    expect(selectAuthError(store.getState())).toBeNull();
  });

  it('keeps the token out of the store', async () => {
    mockedRequest.mockResolvedValue(1_800_000_000_000);
    const store = makeStore();

    await store.dispatch(signIn());

    expect(JSON.stringify(store.getState())).not.toMatch(/token/i);
  });

  it('records the error code when signing in fails', async () => {
    mockedRequest.mockRejectedValue(new AuthError('popupClosed'));
    const store = makeStore();

    await store.dispatch(signIn());

    expect(selectAuthStatus(store.getState())).toBe('error');
    expect(selectAuthError(store.getState())).toBe('popupClosed');
  });

  it('records unknown for errors that are not AuthError', async () => {
    mockedRequest.mockRejectedValue(new Error('boom'));
    const store = makeStore();

    await store.dispatch(signIn());

    expect(selectAuthError(store.getState())).toBe('unknown');
  });

  it('clears the previous error when trying again', async () => {
    mockedRequest.mockRejectedValueOnce(new AuthError('popupBlocked'));
    const store = makeStore();
    await store.dispatch(signIn());

    mockedRequest.mockReturnValue(new Promise(() => {}));
    void store.dispatch(signIn());

    expect(selectAuthStatus(store.getState())).toBe('signingIn');
    expect(selectAuthError(store.getState())).toBeNull();
  });
});
