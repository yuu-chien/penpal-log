import { useTranslation } from 'react-i18next';
import {
  isRouteErrorResponse,
  Link as RouterLink,
  useRouteError,
} from 'react-router';

import { Button, Stack, Typography } from '@mui/material';

// Shown when a page throws while rendering, instead of a blank screen
export function RouteErrorPage() {
  const error = useRouteError();
  const { t } = useTranslation();

  const detail = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : null;

  return (
    <Stack spacing={2} sx={{ alignItems: 'flex-start', p: 2 }}>
      <Typography variant="h1">{t('error.title')}</Typography>
      <Typography color="text.secondary">{t('error.message')}</Typography>
      {import.meta.env.DEV && detail && (
        <Typography
          component="pre"
          variant="body2"
          sx={{ whiteSpace: 'pre-wrap' }}
        >
          {detail}
        </Typography>
      )}
      {/* Navigating away resets the error boundary */}
      <Button component={RouterLink} to="/" variant="outlined">
        {t('common.backHome')}
      </Button>
    </Stack>
  );
}
