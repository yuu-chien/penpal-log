import { vi } from 'vitest';

import type { LoadedData, StorageAdapter } from '@/storage/StorageAdapter';

// Storage that keeps everything in memory, for tests. Its methods are
// vi.fn(), so a test can check the calls or make one fail:
//   storage.addPenpal.mockRejectedValueOnce(new GoogleApiError(0, 'offline'))
export function fakeStorage(data: Partial<LoadedData> = {}) {
  const stored: LoadedData = {
    penpals: [],
    letters: [],
    skippedRows: 0,
    ...data,
  };

  return {
    stored,
    loadAll: vi.fn<StorageAdapter['loadAll']>(() =>
      Promise.resolve(structuredClone(stored)),
    ),
    addPenpal: vi.fn<StorageAdapter['addPenpal']>((penpal) => {
      stored.penpals.push(penpal);
      return Promise.resolve();
    }),
    addLetters: vi.fn<StorageAdapter['addLetters']>((letters) => {
      stored.letters.push(...letters);
      return Promise.resolve();
    }),
  } satisfies StorageAdapter & { stored: LoadedData };
}
