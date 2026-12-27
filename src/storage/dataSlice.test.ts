import { describe, expect, it } from 'vitest';

import { makeStore } from '@/app/store';
import { AuthError } from '@/auth/googleAuth';
import { selectAllLetters } from '@/features/letters/store/lettersSlice';
import { selectAllPenpals } from '@/features/penpals/store/penpalsSlice';
import { fakeStorage } from '@/test/fakeStorage';

import {
  loadData,
  selectDataError,
  selectDataStatus,
  selectSkippedRows,
} from './dataSlice';
import { GoogleApiError } from './googleApi';
import type { Letter, Penpal } from './models';

const T1 = '2026-12-13T08:30:00.000Z';
const penpal: Penpal = {
  id: 'p1',
  name: '小明',
  social: '',
  postalCode: '',
  address: '台北市',
  note: '',
  archived: false,
  createdAt: T1,
  updatedAt: T1,
};
const letter: Letter = {
  id: 'l1',
  penpalId: 'p1',
  direction: 'received',
  type: 'letter',
  date: '2026-12-10',
  summary: '',
  note: '',
  noReplyNeeded: false,
  createdAt: T1,
  updatedAt: T1,
};

describe('loadData', () => {
  it('starts idle with nothing loaded', () => {
    const store = makeStore(undefined, fakeStorage());

    expect(selectDataStatus(store.getState())).toBe('idle');
    expect(selectAllPenpals(store.getState())).toEqual([]);
  });

  it('is loading while waiting for the storage', () => {
    const storage = fakeStorage();
    storage.loadAll.mockReturnValue(new Promise(() => {}));
    const store = makeStore(undefined, storage);

    void store.dispatch(loadData());

    expect(selectDataStatus(store.getState())).toBe('loading');
  });

  it('puts the pen pals and letters in the store', async () => {
    const store = makeStore(
      undefined,
      fakeStorage({ penpals: [penpal], letters: [letter], skippedRows: 2 }),
    );

    await store.dispatch(loadData());

    expect(selectDataStatus(store.getState())).toBe('loaded');
    expect(selectAllPenpals(store.getState())).toEqual([penpal]);
    expect(selectAllLetters(store.getState())).toEqual([letter]);
    expect(selectSkippedRows(store.getState())).toBe(2);
  });

  it.each([
    [new AuthError('notSignedIn'), 'notSignedIn'],
    [new GoogleApiError(0, 'offline'), 'network'],
    [new GoogleApiError(500, 'Server Error'), 'unknown'],
    [new Error('boom'), 'unknown'],
  ])('records why loading failed: %s', async (error, code) => {
    const storage = fakeStorage();
    storage.loadAll.mockRejectedValue(error);
    const store = makeStore(undefined, storage);

    await store.dispatch(loadData());

    expect(selectDataStatus(store.getState())).toBe('error');
    expect(selectDataError(store.getState())).toBe(code);
  });

  it('clears the error when trying again', async () => {
    const storage = fakeStorage({ penpals: [penpal] });
    storage.loadAll.mockRejectedValueOnce(new GoogleApiError(0, 'offline'));
    const store = makeStore(undefined, storage);
    await store.dispatch(loadData());

    await store.dispatch(loadData());

    expect(selectDataStatus(store.getState())).toBe('loaded');
    expect(selectDataError(store.getState())).toBeNull();
    expect(selectAllPenpals(store.getState())).toEqual([penpal]);
  });

  it('does not load again while loading or once loaded', async () => {
    const storage = fakeStorage();
    const store = makeStore(undefined, storage);

    const first = store.dispatch(loadData());
    void store.dispatch(loadData());
    await first;
    await store.dispatch(loadData());

    expect(storage.loadAll).toHaveBeenCalledTimes(1);
  });
});
