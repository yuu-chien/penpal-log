import { combineReducers, configureStore } from '@reduxjs/toolkit';

import { authReducer } from '@/auth/authSlice';

const rootReducer = combineReducers({
  auth: authReducer,
});

export type RootState = ReturnType<typeof rootReducer>;

// A function rather than one shared store, so each test can start fresh,
// optionally from a given state
export function makeStore(preloadedState?: Partial<RootState>) {
  return configureStore({ reducer: rootReducer, preloadedState });
}

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore['dispatch'];
