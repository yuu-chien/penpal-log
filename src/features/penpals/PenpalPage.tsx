import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';

import { Stack, Typography } from '@mui/material';

export function PenpalPage() {
  const { penpalId } = useParams();
  const { t } = useTranslation();

  return (
    <Stack spacing={2}>
      <Typography variant="h1">{t('penpal.title')}</Typography>
      <Typography color="text.secondary">
        {t('penpal.placeholder', { id: penpalId })}
      </Typography>
    </Stack>
  );
}
