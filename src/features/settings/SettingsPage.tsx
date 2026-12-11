import { Stack, Typography } from '@mui/material';

export function SettingsPage() {
  return (
    <Stack spacing={2}>
      <Typography variant="h1">設定</Typography>
      <Typography color="text.secondary">
        之後會放語言切換、登入狀態與匯出。
      </Typography>
    </Stack>
  );
}
