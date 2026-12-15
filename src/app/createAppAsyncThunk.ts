import { createAsyncThunk } from '@reduxjs/toolkit';

import type { StorageErrorCode } from '@/storage/errors';
import type { StorageAdapter } from '@/storage/StorageAdapter';

import type { AppDispatch, RootState } from './store';

// Storage comes from `extra`, so tests can hand the store a fake one
export const createAppAsyncThunk = createAsyncThunk.withTypes<{
  state: RootState;
  dispatch: AppDispatch;
  extra: { storage: StorageAdapter };
  rejectValue: StorageErrorCode;
}>();
