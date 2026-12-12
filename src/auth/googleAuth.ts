// Google sign-in with Google Identity Services (GIS), entirely in the browser.
//
// 1. loadGis() adds Google's script to the page
// 2. requestAccessToken() opens Google's popup; the user agrees, and we get an
//    access token: a pass to call Google's APIs for about an hour
// 3. getAccessToken() hands the token to API calls
//
// The token lives only in this module's memory: not in Redux (DevTools would
// show it), not in localStorage. A reload means signing in again.

// Only files this app created: the app can't see anything else in Drive
const SCOPE = 'https://www.googleapis.com/auth/drive.file';
const GIS_SRC = 'https://accounts.google.com/gsi/client';

// ---------------------------------------------------------------------------
// The parts of the GIS API we use
// ---------------------------------------------------------------------------

interface TokenResponse {
  access_token: string;
  expires_in: number; // Seconds until it expires, usually 3599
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

// ---------------------------------------------------------------------------
// Errors
// ---------------------------------------------------------------------------

// What went wrong, as a code the UI turns into a translated message
export type AuthErrorCode =
  | 'scriptLoadFailed' // No network, or Google's script blocked
  | 'missingClientId' // VITE_GOOGLE_CLIENT_ID not set
  | 'popupBlocked' // The browser blocked the popup
  | 'popupClosed' // The user closed the popup without signing in
  | 'accessDenied' // The user said no on Google's consent screen
  | 'scopeNotGranted' // The user unticked the Google Drive permission
  | 'notSignedIn' // No token, or it has expired
  | 'unknown';

export class AuthError extends Error {
  readonly code: AuthErrorCode;

  constructor(code: AuthErrorCode, detail?: string) {
    super(detail ? `${code}: ${detail}` : code);
    this.name = 'AuthError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 1. Load the GIS script
// ---------------------------------------------------------------------------

let scriptPromise: Promise<void> | null = null;

// Add Google's script once. Call it early (when the sign-in screen shows),
// so it's ready by the time the user clicks: the click must open the popup
// right away, without waiting for anything.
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

// ---------------------------------------------------------------------------
// 2. Get an access token
// ---------------------------------------------------------------------------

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
    // Called once the user finishes (or refuses) on Google's screen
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
    // The popup itself failed: blocked by the browser, or closed by the user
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

// Open Google's popup and get a token. Resolves with when it expires
// (milliseconds since 1970), so the app can show it or plan for it.
//
// Must be called directly in a click handler, before any `await`:
// browsers only allow popups that the user's click opened.
export function requestAccessToken(): Promise<number> {
  return new Promise((resolve, reject) => {
    // A new request replaces one still waiting, e.g. a second click
    settle({ error: new AuthError('popupClosed', 'replaced') });
    pending = { resolve, reject };
    try {
      // prompt '': ask for consent only the first time. After that the
      // popup closes by itself.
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

// ---------------------------------------------------------------------------
// 3. Use the token
// ---------------------------------------------------------------------------

// The token for an API call. Throws notSignedIn when there is none or it has
// expired, so the app can ask the user to sign in again.
export function getAccessToken(): string {
  if (!accessToken || Date.now() >= accessToken.expiresAt) {
    throw new AuthError('notSignedIn');
  }
  return accessToken.value;
}

// Forget the token, e.g. when signing out or after Google rejected it
export function clearAccessToken() {
  accessToken = null;
}
