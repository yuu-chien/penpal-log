import { Link as RouterLink } from 'react-router';

import { Link, Stack, Typography } from '@mui/material';

export function HomePage() {
  return (
    <Stack spacing={2}>
      <Typography variant="h1">首頁</Typography>
      <Typography color="text.secondary">
        之後會放「待回」與「等待中」清單。
      </Typography>
      {/* Temporary: lets us try the penpal route before real data exists */}
      <Link component={RouterLink} to="/penpals/demo">
        範例筆友頁
      </Link>
    </Stack>
  );
}
