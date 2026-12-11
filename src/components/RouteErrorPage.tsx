import {
  isRouteErrorResponse,
  Link as RouterLink,
  useRouteError,
} from 'react-router';

import { Button, Stack, Typography } from '@mui/material';

// Shown when a page throws while rendering, instead of a blank screen
export function RouteErrorPage() {
  const error = useRouteError();

  const detail = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : null;

  return (
    <Stack spacing={2} sx={{ alignItems: 'flex-start', p: 2 }}>
      <Typography variant="h1">發生錯誤</Typography>
      <Typography color="text.secondary">
        請重新整理頁面，或回到首頁再試一次。
      </Typography>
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
        回首頁
      </Button>
    </Stack>
  );
}
