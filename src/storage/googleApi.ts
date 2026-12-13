import { AuthError, clearAccessToken, getAccessToken } from '@/auth/googleAuth';

// One way to call Google's REST APIs (Sheets, Drive) with plain fetch:
// it adds the access token, and turns failures into errors the app can act on.

// A Google API call failed. status 0 means it never reached Google
// (no network); otherwise it's the HTTP status Google answered with.
export class GoogleApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'GoogleApiError';
    this.status = status;
  }
}

// Call a Google API and return its JSON answer.
//
// Throws AuthError('notSignedIn') when there is no valid token, or when
// Google rejects the token (401): the token is then forgotten, so the app
// asks the user to sign in again. Other failures throw GoogleApiError.
export async function googleFetch<T>(
  url: string,
  { method = 'GET', body }: { method?: string; body?: unknown } = {},
): Promise<T> {
  const token = getAccessToken();

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    throw new GoogleApiError(0, `Network error: ${String(error)}`);
  }

  if (response.status === 401) {
    clearAccessToken();
    throw new AuthError('notSignedIn', 'Google rejected the token');
  }
  if (!response.ok) {
    throw new GoogleApiError(response.status, await errorMessage(response));
  }
  return (await response.json()) as T;
}

// Google sends errors as { error: { message } }; fall back to the status text
async function errorMessage(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { error?: { message?: string } };
    return data.error?.message ?? response.statusText;
  } catch {
    return response.statusText;
  }
}
