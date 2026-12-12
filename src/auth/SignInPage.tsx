import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { Alert, Box, Button, Stack, Typography } from '@mui/material';

import { useAppDispatch, useAppSelector } from '@/hooks/storeHooks';

import { selectAuthError, selectAuthStatus, signIn } from './authSlice';
import { loadGis } from './googleAuth';

// Shown until the user signs in: what the app does, where the data is kept,
// and the sign-in button
export function SignInPage() {
  const { t } = useTranslation();
  const status = useAppSelector(selectAuthStatus);
  const error = useAppSelector(selectAuthError);
  const dispatch = useAppDispatch();

  // Load Google's script now, so it's ready when the button is clicked.
  // If it fails, clicking the button shows the error.
  useEffect(() => {
    loadGis().catch(() => {});
  }, []);

  return (
    <Box
      sx={{
        minHeight: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: 3,
      }}
    >
      <Stack spacing={3} sx={{ maxWidth: 400, textAlign: 'center' }}>
        <Typography variant="h5" component="h1">
          {t('signIn.title')}
        </Typography>
        <Typography color="text.secondary">
          {t('signIn.description')}
        </Typography>
        {error && (
          <Alert severity="error" sx={{ textAlign: 'left' }}>
            {t(`signIn.errors.${error}`)}
          </Alert>
        )}
        <Button
          variant="contained"
          size="large"
          loading={status === 'signingIn'}
          // Dispatch straight away: the popup may only open inside the click
          onClick={() => dispatch(signIn())}
        >
          {t('signIn.button')}
        </Button>
      </Stack>
    </Box>
  );
}
