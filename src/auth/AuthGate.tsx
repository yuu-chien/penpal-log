import type { ReactNode } from 'react';

import { useAppSelector } from '@/hooks/storeHooks';

import { selectAuthStatus } from './authSlice';
import { SignInPage } from './SignInPage';

// The app behind it needs Google, so show the sign-in page until signed in
export function AuthGate({ children }: { children: ReactNode }) {
  const status = useAppSelector(selectAuthStatus);

  return status === 'signedIn' ? children : <SignInPage />;
}
