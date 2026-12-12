import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type GoogleAuth = typeof import('./googleAuth');

const NOW = 1_800_000_000_000;

// A stand-in for Google's GIS library. respond() and fail() play the part of
// Google calling back once the user is done with the popup.
function fakeGis({ grantAll = true } = {}) {
  let config:
    | {
        callback: (response: object) => void;
        error_callback?: (error: { type: string }) => void;
      }
    | undefined;
  const client = { requestAccessToken: vi.fn() };
  const oauth2 = {
    initTokenClient: vi.fn((c: typeof config) => {
      config = c;
      return client;
    }),
    hasGrantedAllScopes: vi.fn(() => grantAll),
  };
  vi.stubGlobal('google', { accounts: { oauth2 } });
  return {
    client,
    oauth2,
    respond: (response: object) => config?.callback(response),
    fail: (type: string) => config?.error_callback?.({ type }),
  };
}

const token = { access_token: 'token-1', expires_in: 3600, scope: 'x' };

// Each test gets a fresh module: the token and the script live in its memory
let auth: GoogleAuth;

beforeEach(async () => {
  vi.resetModules();
  vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'client-id');
  vi.spyOn(Date, 'now').mockReturnValue(NOW);
  auth = await import('./googleAuth');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  document.head
    .querySelectorAll('script[src*="accounts.google.com"]')
    .forEach((script) => script.remove());
});

describe('loadGis', () => {
  const gisScripts = () =>
    document.head.querySelectorAll('script[src*="accounts.google.com"]');

  it('adds the script once and resolves when it has loaded', async () => {
    const first = auth.loadGis();
    const second = auth.loadGis();
    expect(gisScripts()).toHaveLength(1);

    gisScripts()[0].dispatchEvent(new Event('load'));
    await expect(first).resolves.toBeUndefined();
    await expect(second).resolves.toBeUndefined();
  });

  it('rejects when the script fails, and lets a later call try again', async () => {
    const first = auth.loadGis();
    gisScripts()[0].dispatchEvent(new Event('error'));
    await expect(first).rejects.toMatchObject({ code: 'scriptLoadFailed' });
    expect(gisScripts()).toHaveLength(0);

    void auth.loadGis();
    expect(gisScripts()).toHaveLength(1);
  });
});

describe('requestAccessToken', () => {
  it('asks for drive.file only, without forcing the consent screen', () => {
    const gis = fakeGis();
    void auth.requestAccessToken();

    expect(gis.oauth2.initTokenClient).toHaveBeenCalledWith(
      expect.objectContaining({
        client_id: 'client-id',
        scope: 'https://www.googleapis.com/auth/drive.file',
      }),
    );
    expect(gis.client.requestAccessToken).toHaveBeenCalledWith({ prompt: '' });
  });

  it('resolves with the expiry time and keeps the token for API calls', async () => {
    const gis = fakeGis();
    const request = auth.requestAccessToken();
    gis.respond(token);

    await expect(request).resolves.toBe(NOW + 3600 * 1000);
    expect(auth.getAccessToken()).toBe('token-1');
  });

  it('sets up the token client only once', async () => {
    const gis = fakeGis();
    const first = auth.requestAccessToken();
    gis.respond(token);
    await first;
    const second = auth.requestAccessToken();
    gis.respond({ ...token, access_token: 'token-2' });
    await second;

    expect(gis.oauth2.initTokenClient).toHaveBeenCalledTimes(1);
    expect(auth.getAccessToken()).toBe('token-2');
  });

  it.each([
    ['popup_failed_to_open', 'popupBlocked'],
    ['popup_closed', 'popupClosed'],
    ['something_else', 'unknown'],
  ])('turns the popup error %s into %s', async (type, code) => {
    const gis = fakeGis();
    const request = auth.requestAccessToken();
    gis.fail(type);

    await expect(request).rejects.toMatchObject({ code });
    expect(() => auth.getAccessToken()).toThrow();
  });

  it('rejects with accessDenied when the user says no', async () => {
    const gis = fakeGis();
    const request = auth.requestAccessToken();
    gis.respond({ error: 'access_denied' });

    await expect(request).rejects.toMatchObject({ code: 'accessDenied' });
  });

  it('rejects with scopeNotGranted when the Drive permission is unticked', async () => {
    const gis = fakeGis({ grantAll: false });
    const request = auth.requestAccessToken();
    gis.respond(token);

    await expect(request).rejects.toMatchObject({ code: 'scopeNotGranted' });
    expect(() => auth.getAccessToken()).toThrow();
  });

  it('rejects the earlier request when a new one replaces it', async () => {
    const gis = fakeGis();
    const first = auth.requestAccessToken();
    const second = auth.requestAccessToken();
    gis.respond(token);

    await expect(first).rejects.toMatchObject({ code: 'popupClosed' });
    await expect(second).resolves.toBe(NOW + 3600 * 1000);
  });

  it('rejects with scriptLoadFailed when GIS has not loaded', async () => {
    await expect(auth.requestAccessToken()).rejects.toMatchObject({
      code: 'scriptLoadFailed',
    });
  });

  it('rejects with missingClientId when the client ID is not set', async () => {
    fakeGis();
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '');

    await expect(auth.requestAccessToken()).rejects.toMatchObject({
      code: 'missingClientId',
    });
  });
});

describe('getAccessToken', () => {
  async function signIn() {
    const gis = fakeGis();
    const request = auth.requestAccessToken();
    gis.respond(token);
    await request;
  }

  it('throws notSignedIn before signing in', () => {
    expect(() => auth.getAccessToken()).toThrow(
      expect.objectContaining({ code: 'notSignedIn' }),
    );
  });

  it('throws notSignedIn once the token has expired', async () => {
    await signIn();
    vi.spyOn(Date, 'now').mockReturnValue(NOW + 3600 * 1000);

    expect(() => auth.getAccessToken()).toThrow(
      expect.objectContaining({ code: 'notSignedIn' }),
    );
  });

  it('throws notSignedIn after clearAccessToken', async () => {
    await signIn();
    auth.clearAccessToken();

    expect(() => auth.getAccessToken()).toThrow(
      expect.objectContaining({ code: 'notSignedIn' }),
    );
  });
});
