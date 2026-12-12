import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import type { RootState } from '@/app/store';

import {
  AuthError,
  type AuthErrorCode,
  requestAccessToken,
} from './googleAuth';

// What the app knows about signing in. The token itself is not here: Redux
// DevTools shows the whole store, so the token stays in googleAuth.ts.
export interface AuthState {
  status: 'signedOut' | 'signingIn' | 'signedIn' | 'error';
  expiresAt: number | null; // When the token expires, in ms since 1970
  error: AuthErrorCode | null;
}

const initialState: AuthState = {
  status: 'signedOut',
  expiresAt: null,
  error: null,
};

// Open Google's popup and sign in. Dispatch it directly in a click handler:
// createAsyncThunk runs the function below right away, inside the click, so
// the browser lets the popup open.
export const signIn = createAsyncThunk<
  number,
  void,
  { rejectValue: AuthErrorCode }
>('auth/signIn', async (_arg, { rejectWithValue }) => {
  try {
    return await requestAccessToken();
  } catch (error) {
    return rejectWithValue(error instanceof AuthError ? error.code : 'unknown');
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(signIn.pending, (state) => {
        state.status = 'signingIn';
        state.error = null;
      })
      .addCase(signIn.fulfilled, (state, action) => {
        state.status = 'signedIn';
        state.expiresAt = action.payload;
      })
      .addCase(signIn.rejected, (state, action) => {
        state.status = 'error';
        state.expiresAt = null;
        state.error = action.payload ?? 'unknown';
      });
  },
});

export const authReducer = authSlice.reducer;

export const selectAuthStatus = (state: RootState) => state.auth.status;
export const selectAuthError = (state: RootState) => state.auth.error;
