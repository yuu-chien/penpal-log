import type { Letter, Penpal } from './models';

export interface LoadedData {
  penpals: Penpal[];
  letters: Letter[];
  // Rows that broke the rules and were left out, for a notice on screen
  skippedRows: number;
}

// Everything the app asks of its storage. Screens and slices only talk to
// this, never to Google directly, so another storage could be swapped in.
// Methods are added as features need them.
export interface StorageAdapter {
  loadAll(): Promise<LoadedData>;
  addPenpal(penpal: Penpal): Promise<void>;
  // All at once: one request however many letters
  addLetters(letters: Letter[]): Promise<void>;
  // Replaces the stored letter with the same id. Throws NotFoundError
  // when there is none.
  updateLetter(letter: Letter): Promise<void>;
  // Removes the letter with this id. Done already if there is none.
  deleteLetter(id: string): Promise<void>;
}
