import { type ReactNode, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Stack,
  Typography,
} from '@mui/material';

import { useAppDispatch, useAppSelector } from '@/hooks/storeHooks';

import { loadData, selectDataError, selectDataStatus } from './dataSlice';

export function DataGate({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const status = useAppSelector(selectDataStatus);
  const error = useAppSelector(selectDataError);

  useEffect(() => {
    void dispatch(loadData());
  }, [dispatch]);

  if (status === 'loaded') return children;

  return (
    <Box
      sx={{ display: 'flex', justifyContent: 'center', pt: { xs: 4, sm: 8 } }}
    >
      {status === 'error' ? (
        <Stack spacing={2} sx={{ maxWidth: 400 }}>
          <Alert severity="error">
            {t(`data.errors.${error ?? 'unknown'}`)}
          </Alert>
          <Button variant="contained" onClick={() => void dispatch(loadData())}>
            {t('data.retry')}
          </Button>
        </Stack>
      ) : (
        <Stack spacing={2} sx={{ alignItems: 'center' }}>
          <CircularProgress />
          <Typography color="text.secondary">{t('data.loading')}</Typography>
        </Stack>
      )}
    </Box>
  );
}
