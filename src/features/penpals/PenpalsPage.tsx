import { useTranslation } from 'react-i18next';

import { Stack, Typography } from '@mui/material';

export function PenpalsPage() {
  const { t } = useTranslation();

  return (
    <Stack spacing={2}>
      <Typography variant="h1">{t('penpals.title')}</Typography>
      <Typography color="text.secondary">{t('penpals.placeholder')}</Typography>
    </Stack>
  );
}
