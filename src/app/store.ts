import { combineReducers, configureStore } from '@reduxjs/toolkit';

import { authReducer } from '@/auth/authSlice';
import { lettersReducer } from '@/features/letters/store/lettersSlice';
import { penpalsReducer } from '@/features/penpals/store/penpalsSlice';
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

// A function, so each test can start fresh with its own state and storage
export function makeStore(
  preloadedState?: Partial<RootState>,
  storage: StorageAdapter = new SheetsAdapter(),
) {
  return configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({ thunk: { extraArgument: { storage } } }),
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore['dispatch'];
