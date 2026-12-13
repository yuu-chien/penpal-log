import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { makeStore } from '@/app/store';
import { GoogleApiError } from '@/storage/googleApi';
import { fakeStorage } from '@/test/fakeStorage';

import {
  addLetters,
  type NewLetter,
  selectAllLetters,
  selectLettersNewestFirst,
  selectUnrepliedLetterIds,
} from './lettersSlice';

const rows: NewLetter[] = [
  { direction: 'received', penpalId: 'p1', date: '2026-12-12', type: 'letter' },
  { direction: 'sent', penpalId: 'p2', date: '2026-12-13', type: 'postcard' },
];

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-13T08:30:00.000Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('addLetters', () => {
  it('saves all letters in one call, then adds them to the store in order', async () => {
    const storage = fakeStorage();
    const store = makeStore(undefined, storage);

    const letters = await store.dispatch(addLetters(rows)).unwrap();

    expect(storage.addLetters).toHaveBeenCalledTimes(1);
    expect(storage.addLetters).toHaveBeenCalledWith(letters);
    expect(selectAllLetters(store.getState())).toEqual(letters);
    expect(letters.map((l) => l.penpalId)).toEqual(['p1', 'p2']);
  });

  it('fills in an id, an empty summary, no-reply off and timestamps', async () => {
    const store = makeStore(undefined, fakeStorage());

    const [first] = await store.dispatch(addLetters(rows)).unwrap();

    expect(first).toEqual({
      ...rows[0],
      id: expect.stringMatching(/^[0-9a-f-]{36}$/),
      summary: '',
      noReplyNeeded: false,
      createdAt: '2026-12-13T08:30:00.000Z',
      updatedAt: '2026-12-13T08:30:00.000Z',
    });
  });

  it('spaces createdAt one millisecond apart, following the form order', async () => {
    const store = makeStore(undefined, fakeStorage());

    const letters = await store.dispatch(addLetters(rows)).unwrap();

    expect(letters.map((l) => l.createdAt)).toEqual([
      '2026-12-13T08:30:00.000Z',
      '2026-12-13T08:30:00.001Z',
    ]);
    expect(new Set(letters.map((l) => l.id)).size).toBe(2);
  });

  it('changes nothing in the store until the storage has them', () => {
    const storage = fakeStorage();
    storage.addLetters.mockReturnValue(new Promise(() => {}));
    const store = makeStore(undefined, storage);

    void store.dispatch(addLetters(rows));

    expect(selectAllLetters(store.getState())).toEqual([]);
  });

  it('lists letters newest first and finds the unreplied ones', async () => {
    const store = makeStore(undefined, fakeStorage());
    await store.dispatch(addLetters(rows)).unwrap();
    const [received, sent] = selectAllLetters(store.getState());

    expect(selectLettersNewestFirst(store.getState())).toEqual([
      sent,
      received,
    ]);
    // p1 wrote and hasn't been written back to; p2 was only written to
    expect(selectUnrepliedLetterIds(store.getState())).toEqual(
      new Set([received.id]),
    );
  });

  it('rejects with a code and adds nothing when saving fails', async () => {
    const storage = fakeStorage();
    storage.addLetters.mockRejectedValue(new GoogleApiError(0, 'offline'));
    const store = makeStore(undefined, storage);

    await expect(store.dispatch(addLetters(rows)).unwrap()).rejects.toBe(
      'network',
    );
    expect(selectAllLetters(store.getState())).toEqual([]);
  });
});
