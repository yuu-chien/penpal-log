import { createEntityAdapter, createSlice } from '@reduxjs/toolkit';

import { createAppAsyncThunk } from '@/app/createAppAsyncThunk';
import type { RootState } from '@/app/store';
import { loadData } from '@/storage/dataSlice';
import { toStorageErrorCode } from '@/storage/errors';
import type { Penpal } from '@/storage/models';

import type { PenpalFormValues } from '../schemas/penpalFormSchema';

const penpalsAdapter = createEntityAdapter<Penpal>();

// The store only changes once the sheet has it, so a failed save keeps the form's input
export const addPenpal = createAppAsyncThunk(
  'penpals/add',
  async (values: PenpalFormValues, { extra, rejectWithValue }) => {
    const now = new Date().toISOString(); // UTC timestamp, not a date
    const penpal: Penpal = {
      ...values,
      id: crypto.randomUUID(),
      archived: false,
      createdAt: now,
      updatedAt: now,
    };
    try {
      await extra.storage.addPenpal(penpal);
      return penpal;
    } catch (error) {
      return rejectWithValue(toStorageErrorCode(error));
    }
  },
);

const penpalsSlice = createSlice({
  name: 'penpals',
  initialState: penpalsAdapter.getInitialState(),
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadData.fulfilled, (state, action) => {
        penpalsAdapter.setAll(state, action.payload.penpals);
      })
      .addCase(addPenpal.fulfilled, (state, action) => {
        penpalsAdapter.addOne(state, action.payload);
      });
  },
});

export const penpalsReducer = penpalsSlice.reducer;

export const { selectAll: selectAllPenpals, selectById: selectPenpalById } =
  penpalsAdapter.getSelectors((state: RootState) => state.penpals);
