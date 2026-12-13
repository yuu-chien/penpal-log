import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  type RecordLetterRow,
  recordLettersSchema,
} from './recordLettersSchema';

const row: RecordLetterRow = {
  direction: 'received',
  penpalId: 'p1',
  date: '2026-12-13',
  type: 'letter',
};

// The error messages (translation keys) for a form with these rows
function errorsFor(...rows: object[]) {
  const result = recordLettersSchema.safeParse({ letters: rows });
  return result.success ? [] : result.error.issues.map((i) => i.message);
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  // Local time: 13 December 2026, 7:30 in the morning
  vi.setSystemTime(new Date(2026, 11, 13, 7, 30));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('recordLettersSchema', () => {
  it('accepts filled-in rows dated today or earlier', () => {
    expect(
      recordLettersSchema.safeParse({
        letters: [row, { ...row, direction: 'sent', date: '2026-11-30' }],
      }).success,
    ).toBe(true);
  });

  it('needs at least one row', () => {
    expect(recordLettersSchema.safeParse({ letters: [] }).success).toBe(false);
  });

  it('rejects a date after today', () => {
    expect(errorsFor({ ...row, date: '2026-12-14' })).toEqual(['dateInFuture']);
  });

  it('treats an empty or malformed date as missing', () => {
    expect(errorsFor({ ...row, date: '' })).toEqual(['dateRequired']);
    expect(errorsFor({ ...row, date: '2026/12/13' })).toEqual(['dateRequired']);
  });

  it('needs a pen pal and a kind', () => {
    expect(errorsFor({ ...row, penpalId: '', type: '' })).toEqual([
      'penpalRequired',
      'typeRequired',
    ]);
  });

  it('only takes received or sent as the direction', () => {
    expect(
      recordLettersSchema.safeParse({
        letters: [{ ...row, direction: 'lost' }],
      }).success,
    ).toBe(false);
  });

  it('accepts kinds beyond the built-in ones', () => {
    expect(
      recordLettersSchema.safeParse({ letters: [{ ...row, type: '卡片' }] })
        .success,
    ).toBe(true);
  });

  it('points each error at its row and field', () => {
    const result = recordLettersSchema.safeParse({
      letters: [row, { ...row, penpalId: '' }],
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(['letters', 1, 'penpalId']);
  });
});
