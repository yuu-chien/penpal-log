import { useTranslation } from 'react-i18next';

import { Stack, Typography } from '@mui/material';

export function HomePage() {
  const { t } = useTranslation();

  return (
    <Stack spacing={2}>
      <Typography variant="h1">{t('home.title')}</Typography>
      <Typography color="text.secondary">{t('home.placeholder')}</Typography>
    </Stack>
  );
}
