// The token lives only in this module's memory: not in Redux (DevTools would
// show it), not in localStorage.

const SCOPE = 'https://www.googleapis.com/auth/drive.file';
const GIS_SRC = 'https://accounts.google.com/gsi/client';

interface TokenResponse {
  access_token: string;
  expires_in: number; // Seconds
  scope: string;
  error?: string;
  error_description?: string;
}

interface TokenClient {
  requestAccessToken(overrides?: { prompt?: string }): void;
}

interface GoogleOAuth2 {
  initTokenClient(config: {
    client_id: string;
    scope: string;
    callback: (response: TokenResponse) => void;
    error_callback?: (error: { type: string; message?: string }) => void;
  }): TokenClient;
  hasGrantedAllScopes(response: TokenResponse, ...scopes: string[]): boolean;
}

declare global {
  interface Window {
    google?: { accounts: { oauth2: GoogleOAuth2 } };
  }
}

export type AuthErrorCode =
  | 'scriptLoadFailed'
  | 'missingClientId'
  | 'popupBlocked'
  | 'popupClosed'
  | 'accessDenied'
  | 'scopeNotGranted'
  | 'notSignedIn'
  | 'unknown';

export class AuthError extends Error {
  readonly code: AuthErrorCode;

  constructor(code: AuthErrorCode, detail?: string) {
    super(detail ? `${code}: ${detail}` : code);
    this.name = 'AuthError';
    this.code = code;
  }
}

let scriptPromise: Promise<void> | null = null;

// Call early: the sign-in click must open the popup without awaiting anything
export function loadGis(): Promise<void> {
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = GIS_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null; // Let a later call try again
      script.remove();
      reject(new AuthError('scriptLoadFailed'));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

let accessToken: { value: string; expiresAt: number } | null = null;
let tokenClient: TokenClient | null = null;

// GIS reports back through callbacks; this is the promise waiting for them
let pending: {
  resolve: (expiresAt: number) => void;
  reject: (error: AuthError) => void;
} | null = null;

function settle(result: { expiresAt: number } | { error: AuthError }) {
  const current = pending;
  pending = null;
  if (!current) return;
  if ('error' in result) current.reject(result.error);
  else current.resolve(result.expiresAt);
}

function getTokenClient(): TokenClient {
  if (tokenClient) return tokenClient;

  const oauth2 = window.google?.accounts.oauth2;
  if (!oauth2) throw new AuthError('scriptLoadFailed', 'GIS not loaded');
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  if (!clientId) throw new AuthError('missingClientId');

  tokenClient = oauth2.initTokenClient({
    client_id: clientId,
    scope: SCOPE,
    callback: (response) => {
      if (response.error) {
        const code =
          response.error === 'access_denied' ? 'accessDenied' : 'unknown';
        settle({ error: new AuthError(code, response.error_description) });
        return;
      }
      // Google's consent screen lets the user untick single permissions
      if (!oauth2.hasGrantedAllScopes(response, SCOPE)) {
        settle({ error: new AuthError('scopeNotGranted') });
        return;
      }
      const expiresAt = Date.now() + response.expires_in * 1000;
      accessToken = { value: response.access_token, expiresAt };
      settle({ expiresAt });
    },
    error_callback: (error) => {
      const code =
        error.type === 'popup_failed_to_open'
          ? 'popupBlocked'
          : error.type === 'popup_closed'
            ? 'popupClosed'
            : 'unknown';
      settle({ error: new AuthError(code, error.message) });
    },
  });
  return tokenClient;
}

// Resolves with the expiry time in ms. Call it in a click handler before any
// `await`: browsers only allow popups opened by the user's click.
export function requestAccessToken(): Promise<number> {
  return new Promise((resolve, reject) => {
    // A second click replaces the request still waiting
    settle({ error: new AuthError('popupClosed', 'replaced') });
    pending = { resolve, reject };
    try {
      // prompt '': ask for consent only the first time
      getTokenClient().requestAccessToken({ prompt: '' });
    } catch (error) {
      pending = null;
      reject(
        error instanceof AuthError
          ? error
          : new AuthError('unknown', String(error)),
      );
    }
  });
}

export function getAccessToken(): string {
  if (!accessToken || Date.now() >= accessToken.expiresAt) {
    throw new AuthError('notSignedIn');
  }
  return accessToken.value;
}

export function clearAccessToken() {
  accessToken = null;
}
