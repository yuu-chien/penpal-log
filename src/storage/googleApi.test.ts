import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthError, clearAccessToken, getAccessToken } from '@/auth/googleAuth';

import { GoogleApiError, googleFetch } from './googleApi';

vi.mock('@/auth/googleAuth', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/auth/googleAuth')>()),
  getAccessToken: vi.fn(),
  clearAccessToken: vi.fn(),
}));

const mockedToken = vi.mocked(getAccessToken);
const mockedClear = vi.mocked(clearAccessToken);
const fetchMock = vi.fn<typeof fetch>();

const URL = 'https://sheets.googleapis.com/v4/spreadsheets/abc';

function jsonResponse(status: number, data: unknown) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

beforeEach(() => {
  mockedToken.mockReset().mockReturnValue('token-1');
  mockedClear.mockReset();
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

describe('googleFetch', () => {
  it('sends the token and returns the JSON answer', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { values: [['id']] }));

    await expect(googleFetch(URL)).resolves.toEqual({ values: [['id']] });
    expect(fetchMock).toHaveBeenCalledWith(URL, {
      method: 'GET',
      headers: { Authorization: 'Bearer token-1' },
      body: undefined,
    });
  });

  it('sends a body as JSON', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, {}));

    await googleFetch(URL, { method: 'POST', body: { values: [['a', true]] } });

    expect(fetchMock).toHaveBeenCalledWith(URL, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer token-1',
        'Content-Type': 'application/json',
      },
      body: '{"values":[["a",true]]}',
    });
  });

  it('does not call Google without a valid token', async () => {
    mockedToken.mockImplementation(() => {
      throw new AuthError('notSignedIn');
    });

    await expect(googleFetch(URL)).rejects.toMatchObject({
      code: 'notSignedIn',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('forgets the token and asks to sign in again when Google rejects it', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, {}));

    await expect(googleFetch(URL)).rejects.toMatchObject({
      code: 'notSignedIn',
    });
    expect(mockedClear).toHaveBeenCalledTimes(1);
  });

  it('passes on the status and Google’s message for other failures', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(404, {
        error: { message: 'Requested entity was not found.' },
      }),
    );

    const error = await googleFetch(URL).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(GoogleApiError);
    expect(error).toMatchObject({
      status: 404,
      message: 'Requested entity was not found.',
    });
    expect(mockedClear).not.toHaveBeenCalled();
  });

  it('falls back to the status text when the error has no JSON', async () => {
    fetchMock.mockResolvedValue(
      new Response('oops', { status: 500, statusText: 'Server Error' }),
    );

    await expect(googleFetch(URL)).rejects.toMatchObject({
      status: 500,
      message: 'Server Error',
    });
  });

  it('reports status 0 when Google could not be reached', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(googleFetch(URL)).rejects.toMatchObject({ status: 0 });
  });
});
