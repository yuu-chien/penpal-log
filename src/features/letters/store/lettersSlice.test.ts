import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { makeStore } from '@/app/store';
import { loadData } from '@/storage/dataSlice';
import { GoogleApiError } from '@/storage/googleApi';
import type { Letter } from '@/storage/models';
import { fakeStorage } from '@/test/fakeStorage';

import {
  addLetters,
  deleteLetter,
  type LetterChanges,
  type NewLetter,
  selectAllLetters,
  selectLettersForPenpal,
  selectLettersNewestFirst,
  selectUnrepliedLetterIds,
  updateLetter,
} from './lettersSlice';

const noText = { summary: '', note: '' };
const rows: NewLetter[] = [
  {
    direction: 'received',
    penpalId: 'p1',
    date: '2026-12-12',
    type: 'letter',
    ...noText,
  },
  {
    direction: 'sent',
    penpalId: 'p2',
    date: '2026-12-13',
    type: 'postcard',
    ...noText,
  },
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

  it('fills in an id, no-reply off and timestamps', async () => {
    const store = makeStore(undefined, fakeStorage());

    const [first] = await store.dispatch(addLetters(rows)).unwrap();

    expect(first).toEqual({
      ...rows[0],
      id: expect.stringMatching(/^[0-9a-f-]{36}$/),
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

async function storeWithLetters() {
  const stored: Letter[] = [
    {
      id: 'l1',
      penpalId: 'p1',
      direction: 'received',
      type: 'letter',
      date: '2026-12-10',
      summary: '',
      note: '',
      noReplyNeeded: false,
      createdAt: '2026-12-10T01:00:00.000Z',
      updatedAt: '2026-12-10T01:00:00.000Z',
    },
    {
      id: 'l2',
      penpalId: 'p2',
      direction: 'sent',
      type: 'postcard',
      date: '2026-12-11',
      summary: '',
      note: '',
      noReplyNeeded: false,
      createdAt: '2026-12-11T01:00:00.000Z',
      updatedAt: '2026-12-11T01:00:00.000Z',
    },
  ];
  const storage = fakeStorage({ letters: stored });
  const store = makeStore(undefined, storage);
  await store.dispatch(loadData()).unwrap();
  return { storage, store };
}

const changes: LetterChanges = {
  direction: 'sent',
  penpalId: 'p2',
  date: '2026-12-12',
  type: 'postcard',
  summary: '聊到貓',
  note: '貓叫小花\n三歲',
};

describe('updateLetter', () => {
  it('saves the changes with a new updatedAt, then puts them in the store', async () => {
    const { storage, store } = await storeWithLetters();

    const letter = await store
      .dispatch(updateLetter({ id: 'l1', changes }))
      .unwrap();

    expect(letter).toEqual({
      ...changes,
      id: 'l1',
      noReplyNeeded: false,
      createdAt: '2026-12-10T01:00:00.000Z',
      updatedAt: '2026-12-13T08:30:00.000Z',
    });
    expect(storage.updateLetter).toHaveBeenCalledWith(letter);
    expect(store.getState().letters.entities.l1).toEqual(letter);
  });

  it('changes nothing in the store until the storage has it', async () => {
    const { storage, store } = await storeWithLetters();
    storage.updateLetter.mockReturnValue(new Promise(() => {}));
    const before = store.getState().letters.entities.l1;

    void store.dispatch(updateLetter({ id: 'l1', changes }));

    expect(store.getState().letters.entities.l1).toBe(before);
  });

  it('rejects with notFound when the row is gone from the sheet', async () => {
    const { storage, store } = await storeWithLetters();
    storage.stored.letters = [];

    await expect(
      store.dispatch(updateLetter({ id: 'l1', changes })).unwrap(),
    ).rejects.toBe('notFound');
    expect(store.getState().letters.entities.l1?.summary).toBe('');
  });

  it('rejects with notFound, calling nothing, for a letter not in the store', async () => {
    const { storage, store } = await storeWithLetters();

    await expect(
      store.dispatch(updateLetter({ id: 'l9', changes })).unwrap(),
    ).rejects.toBe('notFound');
    expect(storage.updateLetter).not.toHaveBeenCalled();
  });

  it('rejects with a code when saving fails', async () => {
    const { storage, store } = await storeWithLetters();
    storage.updateLetter.mockRejectedValue(new GoogleApiError(0, 'offline'));

    await expect(
      store.dispatch(updateLetter({ id: 'l1', changes })).unwrap(),
    ).rejects.toBe('network');
  });
});

describe('selectLettersForPenpal', () => {
  const newLetters: NewLetter[] = [
    {
      direction: 'received',
      penpalId: 'p1',
      date: '2026-12-01',
      type: 'letter',
      ...noText,
    },
    {
      direction: 'sent',
      penpalId: 'p2',
      date: '2026-12-05',
      type: 'letter',
      ...noText,
    },
    {
      direction: 'sent',
      penpalId: 'p1',
      date: '2026-12-08',
      type: 'postcard',
      ...noText,
    },
    {
      direction: 'received',
      penpalId: 'p1',
      date: '2026-12-08',
      type: 'letter',
      ...noText,
    },
  ];

  it("lists only that pen pal's letters, newest first", async () => {
    const store = makeStore(undefined, fakeStorage());
    const [first, , second, third] = await store
      .dispatch(addLetters(newLetters))
      .unwrap();

    // Same day: the one recorded later comes first
    expect(selectLettersForPenpal(store.getState(), 'p1')).toEqual([
      third,
      second,
      first,
    ]);
  });

  it('gives an empty list for a pen pal with no letters', async () => {
    const store = makeStore(undefined, fakeStorage());
    await store.dispatch(addLetters(newLetters)).unwrap();

    expect(selectLettersForPenpal(store.getState(), 'p9')).toEqual([]);
  });

  it('gives back the same array while nothing changes', async () => {
    const store = makeStore(undefined, fakeStorage());
    await store.dispatch(addLetters(newLetters)).unwrap();
    const state = store.getState();

    expect(selectLettersForPenpal(state, 'p1')).toBe(
      selectLettersForPenpal(state, 'p1'),
    );
  });
});

describe('deleteLetter', () => {
  it('deletes it from the storage, then from the store', async () => {
    const { storage, store } = await storeWithLetters();

    await store.dispatch(deleteLetter('l1')).unwrap();

    expect(storage.deleteLetter).toHaveBeenCalledWith('l1');
    expect(selectAllLetters(store.getState()).map((l) => l.id)).toEqual(['l2']);
  });

  it('keeps it in the store and rejects with a code when deleting fails', async () => {
    const { storage, store } = await storeWithLetters();
    storage.deleteLetter.mockRejectedValue(new GoogleApiError(0, 'offline'));

    await expect(store.dispatch(deleteLetter('l1')).unwrap()).rejects.toBe(
      'network',
    );
    expect(selectAllLetters(store.getState())).toHaveLength(2);
  });
});
