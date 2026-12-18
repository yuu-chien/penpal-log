import { useTranslation } from 'react-i18next';

import { Box, CircularProgress } from '@mui/material';

export function PageLoading() {
  const { t } = useTranslation();

  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', pt: 4 }}>
      <CircularProgress aria-label={t('common.loading')} />
    </Box>
  );
}
