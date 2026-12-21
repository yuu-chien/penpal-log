import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { makeStore } from '@/app/store';
import { AuthError } from '@/auth/googleAuth';
import { NotFoundError } from '@/storage/errors';
import { GoogleApiError } from '@/storage/googleApi';
import type { Penpal } from '@/storage/models';
import { fakeStorage } from '@/test/fakeStorage';

import {
  addPenpal,
  selectActivePenpals,
  selectAllPenpals,
  selectPenpalById,
  updatePenpal,
} from './penpalsSlice';

const values = {
  name: '小華',
  social: '@hua',
  postalCode: '',
  address: '高雄市',
  note: '',
  archived: false,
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

describe('selectActivePenpals', () => {
  it('leaves out archived pen pals, keeping the order', () => {
    const make = (id: string, archived: boolean): Penpal => ({
      ...values,
      id,
      archived,
      createdAt: 'T',
      updatedAt: 'T',
    });
    const store = makeStore(
      {
        penpals: {
          ids: ['a', 'b', 'c'],
          entities: {
            a: make('a', false),
            b: make('b', true),
            c: make('c', false),
          },
        },
      },
      fakeStorage(),
    );

    expect(selectActivePenpals(store.getState()).map((p) => p.id)).toEqual([
      'a',
      'c',
    ]);
  });
});

describe('updatePenpal', () => {
  const T0 = '2026-12-01T00:00:00.000Z';
  const existing: Penpal = {
    ...values,
    id: 'p1',
    archived: false,
    createdAt: T0,
    updatedAt: T0,
  };

  function setup() {
    const storage = fakeStorage({ penpals: [existing] });
    const store = makeStore(
      { penpals: { ids: ['p1'], entities: { p1: existing } } },
      storage,
    );
    return { storage, store };
  }

  it('saves the changes with a new updatedAt, then updates the store', async () => {
    const { storage, store } = setup();

    const penpal = await store
      .dispatch(
        updatePenpal({ id: 'p1', changes: { ...values, note: '喜歡貓' } }),
      )
      .unwrap();

    expect(penpal).toEqual({
      ...existing,
      note: '喜歡貓',
      updatedAt: '2026-12-13T08:30:00.000Z',
    });
    expect(storage.updatePenpal).toHaveBeenCalledWith(penpal);
    expect(selectPenpalById(store.getState(), 'p1')).toEqual(penpal);
  });

  it('archives with just the archived flag, keeping everything else', async () => {
    const { store } = setup();

    await store.dispatch(
      updatePenpal({ id: 'p1', changes: { archived: true } }),
    );

    expect(selectPenpalById(store.getState(), 'p1')).toEqual({
      ...existing,
      archived: true,
      updatedAt: '2026-12-13T08:30:00.000Z',
    });
  });

  it('changes nothing in the store until the storage has it', () => {
    const { storage, store } = setup();
    storage.updatePenpal.mockReturnValue(new Promise(() => {}));

    void store.dispatch(
      updatePenpal({ id: 'p1', changes: { archived: true } }),
    );

    expect(selectPenpalById(store.getState(), 'p1')).toEqual(existing);
  });

  it.each([
    [new NotFoundError('gone'), 'notFound'],
    [new AuthError('notSignedIn'), 'notSignedIn'],
    [new GoogleApiError(0, 'offline'), 'network'],
  ])(
    'rejects with a code and keeps the store when saving fails: %s',
    async (error, code) => {
      const { storage, store } = setup();
      storage.updatePenpal.mockRejectedValue(error);

      await expect(
        store
          .dispatch(updatePenpal({ id: 'p1', changes: { archived: true } }))
          .unwrap(),
      ).rejects.toBe(code);
      expect(selectPenpalById(store.getState(), 'p1')).toEqual(existing);
    },
  );

  it('rejects with notFound when the store has no such pen pal', async () => {
    const { storage, store } = setup();

    await expect(
      store
        .dispatch(updatePenpal({ id: 'nope', changes: { archived: true } }))
        .unwrap(),
    ).rejects.toBe('notFound');
    expect(storage.updatePenpal).not.toHaveBeenCalled();
  });
});
