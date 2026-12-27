import { useTranslation } from 'react-i18next';
import { Link as RouterLink, Outlet } from 'react-router';

import { Button } from '@mui/material';

import { ArrowLeft } from 'lucide-react';

import { useAppSelector } from '@/hooks/storeHooks';

import { selectAuthStatus } from './authSlice';

// Signed out there is no menu, so these pages need their own way back
export function PublicPages() {
  const { t } = useTranslation();
  const isSignedIn = useAppSelector(selectAuthStatus) === 'signedIn';

  return (
    <>
      {!isSignedIn && (
        <Button
          component={RouterLink}
          to="/"
          startIcon={<ArrowLeft />}
          sx={{ mb: 2 }}
        >
          {t('signIn.back')}
        </Button>
      )}
      <Outlet />
    </>
  );
}
