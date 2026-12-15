import type { ReactNode } from 'react';

import { useAppSelector } from '@/hooks/storeHooks';

import { selectAuthStatus } from './authSlice';
import { SignInPage } from './SignInPage';

export function AuthGate({ children }: { children: ReactNode }) {
  const status = useAppSelector(selectAuthStatus);

  return status === 'signedIn' ? children : <SignInPage />;
}
