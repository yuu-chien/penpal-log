import { useTranslation } from 'react-i18next';

import { Stack, Typography } from '@mui/material';

export function SettingsPage() {
  const { t } = useTranslation();

  return (
    <Stack spacing={2}>
      <Typography variant="h1">{t('settings.title')}</Typography>
      <Typography color="text.secondary">
        {t('settings.placeholder')}
      </Typography>
    </Stack>
  );
}
