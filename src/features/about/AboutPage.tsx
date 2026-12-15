import { useTranslation } from 'react-i18next';

import { Stack, Typography } from '@mui/material';

// Placeholder: the content comes in its own branch
export function AboutPage() {
  const { t } = useTranslation();

  return (
    <Stack spacing={2}>
      <Typography variant="h1">{t('about.title')}</Typography>
      <Typography color="text.secondary">{t('about.placeholder')}</Typography>
    </Stack>
  );
}
