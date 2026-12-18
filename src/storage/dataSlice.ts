import { createSlice } from '@reduxjs/toolkit';

import { createAppAsyncThunk } from '@/app/createAppAsyncThunk';
import type { RootState } from '@/app/store';

import { type StorageErrorCode, toStorageErrorCode } from './errors';

// The pen pals and letters slices take the data from loadData.fulfilled
export interface DataState {
  status: 'idle' | 'loading' | 'loaded' | 'error';
  error: StorageErrorCode | null;
  skippedRows: number;
}

const initialState: DataState = {
  status: 'idle',
  error: null,
  skippedRows: 0,
};

export const loadData = createAppAsyncThunk(
  'data/load',
  async (_arg: void, { extra, rejectWithValue }) => {
    try {
      return await extra.storage.loadAll();
    } catch (error) {
      return rejectWithValue(toStorageErrorCode(error));
    }
  },
  {
    // DataGate mounts again each time a signed-in page follows a public one
    condition: (_arg, { getState }) => {
      const { status } = getState().data;
      return status !== 'loading' && status !== 'loaded';
    },
  },
);

const dataSlice = createSlice({
  name: 'data',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadData.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(loadData.fulfilled, (state, action) => {
        state.status = 'loaded';
        state.skippedRows = action.payload.skippedRows;
      })
      .addCase(loadData.rejected, (state, action) => {
        state.status = 'error';
        state.error = action.payload ?? 'unknown';
      });
  },
});

export const dataReducer = dataSlice.reducer;

export const selectDataStatus = (state: RootState) => state.data.status;
export const selectDataError = (state: RootState) => state.data.error;
export const selectSkippedRows = (state: RootState) => state.data.skippedRows;
