import { vi } from 'vitest';

import { NotFoundError } from '@/storage/errors';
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
    updateLetter: vi.fn<StorageAdapter['updateLetter']>((letter) => {
      const index = stored.letters.findIndex((l) => l.id === letter.id);
      if (index === -1) {
        return Promise.reject(new NotFoundError(`No letter ${letter.id}`));
      }
      stored.letters[index] = letter;
      return Promise.resolve();
    }),
    deleteLetter: vi.fn<StorageAdapter['deleteLetter']>((id) => {
      stored.letters = stored.letters.filter((l) => l.id !== id);
      return Promise.resolve();
    }),
  } satisfies StorageAdapter & { stored: LoadedData };
}
