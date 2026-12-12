import { useTranslation } from 'react-i18next';

import { Stack, Typography } from '@mui/material';

export function LettersPage() {
  const { t } = useTranslation();

  return (
    <Stack spacing={2}>
      <Typography variant="h1">{t('letters.title')}</Typography>
      <Typography color="text.secondary">{t('letters.placeholder')}</Typography>
    </Stack>
  );
}
