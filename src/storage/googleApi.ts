import { AuthError, clearAccessToken, getAccessToken } from '@/auth/googleAuth';

// status 0: never reached Google (no network)
export class GoogleApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'GoogleApiError';
    this.status = status;
  }
}

// A 401 forgets the token and throws notSignedIn, so the app asks to sign in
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
