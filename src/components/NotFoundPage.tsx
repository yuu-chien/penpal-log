import { Link as RouterLink } from 'react-router';

import { Button, Stack, Typography } from '@mui/material';

export function NotFoundPage() {
  return (
    <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
      <Typography variant="h1">找不到這個頁面</Typography>
      <Button component={RouterLink} to="/" variant="outlined">
        回首頁
      </Button>
    </Stack>
  );
}
