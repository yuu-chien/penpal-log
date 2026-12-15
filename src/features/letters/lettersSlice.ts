import {
  createEntityAdapter,
  createSelector,
  createSlice,
} from '@reduxjs/toolkit';

import { createAppAsyncThunk } from '@/app/createAppAsyncThunk';
import type { RootState } from '@/app/store';
import { loadData } from '@/storage/dataSlice';
import {
  toStorageErrorCode,
  toUpdateErrorCode,
  type UpdateErrorCode,
} from '@/storage/errors';
import type { Letter } from '@/storage/models';

import { sortNewestFirst, unrepliedLetterIds } from './letterQueries';

// Letters by id, kept in the order they were added
const lettersAdapter = createEntityAdapter<Letter>();

// What the record form fills in for each letter; the rest is set here
export type NewLetter = Pick<
  Letter,
  'direction' | 'penpalId' | 'date' | 'type'
>;

// Save several letters in one request. The store only changes once the
// spreadsheet has them: await dispatch(addLetters(rows)).unwrap() in the
// form, so it can stay open and keep the input if saving fails.
export const addLetters = createAppAsyncThunk(
  'letters/add',
  async (newLetters: NewLetter[], { extra, rejectWithValue }) => {
    const now = Date.now();
    const letters: Letter[] = newLetters.map((fields, i) => {
      // One millisecond apart, so sorting by createdAt keeps the form's order
      const createdAt = new Date(now + i).toISOString();
      return {
        ...fields,
        id: crypto.randomUUID(),
        summary: '',
        noReplyNeeded: false,
        createdAt,
        updatedAt: createdAt,
      };
    });
    try {
      await extra.storage.addLetters(letters);
      return letters;
    } catch (error) {
      return rejectWithValue(toStorageErrorCode(error));
    }
  },
);

// What the detail dialog's edit form can change
export type LetterChanges = Pick<
  Letter,
  'direction' | 'penpalId' | 'date' | 'type' | 'summary'
>;

// Thunks that change an existing letter, which can also fail with notFound
const createUpdateThunk = createAppAsyncThunk.withTypes<{
  rejectValue: UpdateErrorCode;
}>();

// Save changes to one letter. Like addLetters, the store only changes once
// the spreadsheet has them; the dialog awaits it with .unwrap().
export const updateLetter = createUpdateThunk(
  'letters/update',
  async (
    { id, changes }: { id: string; changes: LetterChanges },
    { getState, extra, rejectWithValue },
  ) => {
    const current = getState().letters.entities[id];
    if (!current) return rejectWithValue('notFound');
    const letter: Letter = {
      ...current,
      ...changes,
      updatedAt: new Date().toISOString(),
    };
    try {
      await extra.storage.updateLetter(letter);
      return letter;
    } catch (error) {
      return rejectWithValue(toUpdateErrorCode(error));
    }
  },
);

// Delete one letter for good: there is no undo
export const deleteLetter = createAppAsyncThunk(
  'letters/delete',
  async (id: string, { extra, rejectWithValue }) => {
    try {
      await extra.storage.deleteLetter(id);
      return id;
    } catch (error) {
      return rejectWithValue(toStorageErrorCode(error));
    }
  },
);

const lettersSlice = createSlice({
  name: 'letters',
  initialState: lettersAdapter.getInitialState(),
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadData.fulfilled, (state, action) => {
        lettersAdapter.setAll(state, action.payload.letters);
      })
      .addCase(addLetters.fulfilled, (state, action) => {
        lettersAdapter.addMany(state, action.payload);
      })
      .addCase(updateLetter.fulfilled, (state, action) => {
        lettersAdapter.setOne(state, action.payload);
      })
      .addCase(deleteLetter.fulfilled, (state, action) => {
        lettersAdapter.removeOne(state, action.payload);
      });
  },
});

export const lettersReducer = lettersSlice.reducer;

export const { selectAll: selectAllLetters } = lettersAdapter.getSelectors(
  (state: RootState) => state.letters,
);

// Every letter, newest first. Recomputed only when the letters change.
export const selectLettersNewestFirst = createSelector(
  [selectAllLetters],
  sortNewestFirst,
);

// One pen pal's letters, newest first:
// useAppSelector((state) => selectLettersForPenpal(state, penpalId))
export const selectLettersForPenpal = createSelector(
  [selectLettersNewestFirst, (_state: RootState, penpalId: string) => penpalId],
  (letters, penpalId) =>
    letters.filter((letter) => letter.penpalId === penpalId),
);

// Ids of the letters not replied to yet
export const selectUnrepliedLetterIds = createSelector(
  [selectAllLetters],
  unrepliedLetterIds,
);
