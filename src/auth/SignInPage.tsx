import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router';

import { Alert, Box, Button, Link, Stack, Typography } from '@mui/material';

import { useAppDispatch, useAppSelector } from '@/hooks/storeHooks';

import { selectAuthError, selectAuthStatus, signIn } from './authSlice';
import { loadGis } from './googleAuth';

export function SignInPage() {
  const { t } = useTranslation();
  const status = useAppSelector(selectAuthStatus);
  const error = useAppSelector(selectAuthError);
  const dispatch = useAppDispatch();

  // Ready before the click; if it fails, clicking the button shows the error
  useEffect(() => {
    loadGis().catch(() => {});
  }, []);

  return (
    <Box
      sx={{ display: 'flex', justifyContent: 'center', pt: { xs: 4, sm: 8 } }}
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
        <Stack direction="row" spacing={3} sx={{ justifyContent: 'center' }}>
          <Link component={RouterLink} to="/about">
            {t('nav.about')}
          </Link>
          <Link component={RouterLink} to="/privacy">
            {t('privacy.title')}
          </Link>
        </Stack>
      </Stack>
    </Box>
  );
}
