import { combineReducers, configureStore } from '@reduxjs/toolkit';

import { authReducer } from '@/auth/authSlice';
import { lettersReducer } from '@/features/letters/lettersSlice';
import { penpalsReducer } from '@/features/penpals/penpalsSlice';
import { dataReducer } from '@/storage/dataSlice';
import { SheetsAdapter } from '@/storage/SheetsAdapter';
import type { StorageAdapter } from '@/storage/StorageAdapter';

const rootReducer = combineReducers({
  auth: authReducer,
  data: dataReducer,
  penpals: penpalsReducer,
  letters: lettersReducer,
});

export type RootState = ReturnType<typeof rootReducer>;

// A function rather than one shared store, so each test can start fresh,
// optionally from a given state and with a fake storage
export function makeStore(
  preloadedState?: Partial<RootState>,
  storage: StorageAdapter = new SheetsAdapter(),
) {
  return configureStore({
    reducer: rootReducer,
    preloadedState,
    // Thunks reach the storage through `extra`
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({ thunk: { extraArgument: { storage } } }),
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore['dispatch'];
