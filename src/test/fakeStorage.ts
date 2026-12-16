import { vi } from 'vitest';

import { NotFoundError } from '@/storage/errors';
import type { LoadedData, StorageAdapter } from '@/storage/StorageAdapter';

// Methods are vi.fn(), e.g. storage.addPenpal.mockRejectedValueOnce(...)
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
    updatePenpal: vi.fn<StorageAdapter['updatePenpal']>((penpal) => {
      const index = stored.penpals.findIndex((p) => p.id === penpal.id);
      if (index === -1) {
        return Promise.reject(new NotFoundError(`No pen pal ${penpal.id}`));
      }
      stored.penpals[index] = penpal;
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
