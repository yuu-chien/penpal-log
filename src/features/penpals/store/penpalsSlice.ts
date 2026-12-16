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

// Partial, so archiving can send { archived: true } alone
export type PenpalChanges = Partial<
  PenpalFormValues & Pick<Penpal, 'archived'>
>;

// Changing an existing pen pal can also fail with notFound
const createUpdateThunk = createAppAsyncThunk.withTypes<{
  rejectValue: UpdateErrorCode;
}>();

export const updatePenpal = createUpdateThunk(
  'penpals/update',
  async (
    { id, changes }: { id: string; changes: PenpalChanges },
    { getState, extra, rejectWithValue },
  ) => {
    const current = getState().penpals.entities[id];
    if (!current) return rejectWithValue('notFound');
    const penpal: Penpal = {
      ...current,
      ...changes,
      updatedAt: new Date().toISOString(),
    };
    try {
      await extra.storage.updatePenpal(penpal);
      return penpal;
    } catch (error) {
      return rejectWithValue(toUpdateErrorCode(error));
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
      })
      .addCase(updatePenpal.fulfilled, (state, action) => {
        penpalsAdapter.setOne(state, action.payload);
      });
  },
});

export const penpalsReducer = penpalsSlice.reducer;

export const { selectAll: selectAllPenpals, selectById: selectPenpalById } =
  penpalsAdapter.getSelectors((state: RootState) => state.penpals);

// For writing new letters; searching old ones still lists everyone
export const selectActivePenpals = createSelector(
  [selectAllPenpals],
  (penpals) => penpals.filter((penpal) => !penpal.archived),
);
