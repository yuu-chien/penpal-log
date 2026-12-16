import type { Letter, Penpal } from './models';

export interface LoadedData {
  penpals: Penpal[];
  letters: Letter[];
  skippedRows: number;
}

// Screens and slices only talk to this, never to Google, so another storage
// could be swapped in
export interface StorageAdapter {
  loadAll(): Promise<LoadedData>;
  addPenpal(penpal: Penpal): Promise<void>;
  // Throws NotFoundError when no pen pal has this id
  updatePenpal(penpal: Penpal): Promise<void>;
  // One request however many letters
  addLetters(letters: Letter[]): Promise<void>;
  // Throws NotFoundError when no letter has this id
  updateLetter(letter: Letter): Promise<void>;
  // Succeeds if the letter is already gone
  deleteLetter(id: string): Promise<void>;
}
