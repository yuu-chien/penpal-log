import { useParams } from 'react-router';

import { Stack, Typography } from '@mui/material';

export function PenpalPage() {
  const { penpalId } = useParams();

  return (
    <Stack spacing={2}>
      <Typography variant="h1">筆友頁</Typography>
      <Typography color="text.secondary">
        之後會放往來時間軸與統計。筆友 id：{penpalId}
      </Typography>
    </Stack>
  );
}
