import { createEntityAdapter, createSlice } from '@reduxjs/toolkit';

import type { RootState } from '@/app/store';
import { loadData } from '@/storage/dataSlice';
import type { Letter } from '@/storage/models';

// Letters by id. Only loaded for now: recording letters comes later.
const lettersAdapter = createEntityAdapter<Letter>();

const lettersSlice = createSlice({
  name: 'letters',
  initialState: lettersAdapter.getInitialState(),
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(loadData.fulfilled, (state, action) => {
      lettersAdapter.setAll(state, action.payload.letters);
    });
  },
});

export const lettersReducer = lettersSlice.reducer;

export const { selectAll: selectAllLetters } = lettersAdapter.getSelectors(
  (state: RootState) => state.letters,
);
