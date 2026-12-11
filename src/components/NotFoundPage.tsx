import { useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router';

import { Button, Stack, Typography } from '@mui/material';

export function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
      <Typography variant="h1">{t('notFound.title')}</Typography>
      <Button component={RouterLink} to="/" variant="outlined">
        {t('common.backHome')}
      </Button>
    </Stack>
  );
}
