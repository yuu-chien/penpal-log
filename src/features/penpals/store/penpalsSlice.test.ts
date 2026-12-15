import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { makeStore } from '@/app/store';
import { AuthError } from '@/auth/googleAuth';
import { GoogleApiError } from '@/storage/googleApi';
import { fakeStorage } from '@/test/fakeStorage';

import { addPenpal, selectAllPenpals, selectPenpalById } from './penpalsSlice';

const values = {
  name: '小華',
  social: '@hua',
  postalCode: '',
  address: '高雄市',
  note: '',
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-13T08:30:00.000Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('addPenpal', () => {
  it('saves a new pen pal with an id and timestamps, then adds it to the store', async () => {
    const storage = fakeStorage();
    const store = makeStore(undefined, storage);

    const penpal = await store.dispatch(addPenpal(values)).unwrap();

    expect(penpal).toEqual({
      ...values,
      id: expect.stringMatching(/^[0-9a-f-]{36}$/),
      archived: false,
      createdAt: '2026-12-13T08:30:00.000Z',
      updatedAt: '2026-12-13T08:30:00.000Z',
    });
    expect(storage.addPenpal).toHaveBeenCalledWith(penpal);
    expect(selectPenpalById(store.getState(), penpal.id)).toEqual(penpal);
  });

  it('changes nothing in the store until the storage has it', () => {
    const storage = fakeStorage();
    storage.addPenpal.mockReturnValue(new Promise(() => {}));
    const store = makeStore(undefined, storage);

    void store.dispatch(addPenpal(values));

    expect(selectAllPenpals(store.getState())).toEqual([]);
  });

  it.each([
    [new AuthError('notSignedIn'), 'notSignedIn'],
    [new GoogleApiError(0, 'offline'), 'network'],
    [new GoogleApiError(403, 'Forbidden'), 'unknown'],
  ])(
    'rejects with a code and adds nothing when saving fails: %s',
    async (error, code) => {
      const storage = fakeStorage();
      storage.addPenpal.mockRejectedValue(error);
      const store = makeStore(undefined, storage);

      await expect(store.dispatch(addPenpal(values)).unwrap()).rejects.toBe(
        code,
      );
      expect(selectAllPenpals(store.getState())).toEqual([]);
    },
  );

  it('keeps pen pals in the order they were added', async () => {
    const store = makeStore(undefined, fakeStorage());

    await store.dispatch(addPenpal({ ...values, name: '一號' }));
    await store.dispatch(addPenpal({ ...values, name: '二號' }));

    expect(selectAllPenpals(store.getState()).map((p) => p.name)).toEqual([
      '一號',
      '二號',
    ]);
  });
});
