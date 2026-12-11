import { useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router';

import { Link, Stack, Typography } from '@mui/material';

export function HomePage() {
  const { t } = useTranslation();

  return (
    <Stack spacing={2}>
      <Typography variant="h1">{t('home.title')}</Typography>
      <Typography color="text.secondary">{t('home.placeholder')}</Typography>
      {/* Temporary: lets us try the penpal route before real data exists */}
      <Link component={RouterLink} to="/penpals/demo">
        {t('home.demoPenpal')}
      </Link>
    </Stack>
  );
}
