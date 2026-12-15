import { useTranslation } from 'react-i18next';

import { Stack, Typography } from '@mui/material';

// Placeholder: the content comes in its own branch
export function PrivacyPage() {
  const { t } = useTranslation();

  return (
    <Stack spacing={2}>
      <Typography variant="h1">{t('privacy.title')}</Typography>
      <Typography color="text.secondary">{t('privacy.placeholder')}</Typography>
    </Stack>
  );
}
