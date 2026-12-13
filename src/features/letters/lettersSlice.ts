import {
  createEntityAdapter,
  createSelector,
  createSlice,
} from '@reduxjs/toolkit';

import { createAppAsyncThunk } from '@/app/createAppAsyncThunk';
import type { RootState } from '@/app/store';
import { loadData } from '@/storage/dataSlice';
import { toStorageErrorCode } from '@/storage/errors';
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

// Ids of the letters not replied to yet
export const selectUnrepliedLetterIds = createSelector(
  [selectAllLetters],
  unrepliedLetterIds,
);
