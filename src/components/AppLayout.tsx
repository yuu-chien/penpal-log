import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet } from 'react-router';

import AddRounded from '@mui/icons-material/AddRounded';
import { AppBar, Box, Button, Toolbar, Typography } from '@mui/material';

import { useIsTabletUp } from '@/hooks/useIsTabletUp';

import { AppDialog } from './AppDialog';
import { BottomNav } from './BottomNav';
import { SideNav } from './SideNav';

export function AppLayout() {
  const isTabletUp = useIsTabletUp();
  const { t } = useTranslation();
  // Lives here because the header button (tablets and up) and the bottom
  // navigation (phones) open the same dialog
  const [isRecordOpen, setIsRecordOpen] = useState(false);
  const openRecord = () => setIsRecordOpen(true);

  return (
    // Side nav on the left, everything else in a column on the right.
    // On phones there is no side nav, so the column takes the full width.
    <Box sx={{ display: 'flex', minHeight: '100dvh' }}>
      {isTabletUp && <SideNav />}

      <Box sx={{ display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
        <AppBar position="sticky">
          <Toolbar sx={{ justifyContent: 'space-between' }}>
            {/* TODO: replace with the app's display name once decided */}
            <Typography variant="h6" component="div">
              penpal-log
            </Typography>
            {/* Phones use the + in the bottom navigation instead */}
            {isTabletUp && (
              <Button
                variant="contained"
                startIcon={<AddRounded />}
                onClick={openRecord}
                aria-label={t('recordLetter.title')}
              >
                {t('nav.add')}
              </Button>
            )}
          </Toolbar>
        </AppBar>

        <Box
          component="main"
          sx={{
            flexGrow: 1,
            width: '100%',
            maxWidth: 720,
            mx: 'auto',
            px: 2,
            pt: 2,
            // On phones, leave room for the fixed bottom navigation
            pb: isTabletUp
              ? 2
              : 'calc(56px + 16px + env(safe-area-inset-bottom))',
          }}
        >
          <Outlet />
        </Box>
      </Box>

      {!isTabletUp && <BottomNav onAdd={openRecord} />}

      {/* TODO: replace the placeholder with the record-letter form */}
      <AppDialog
        open={isRecordOpen}
        onClose={() => setIsRecordOpen(false)}
        title={t('recordLetter.title')}
      >
        <Typography color="text.secondary">
          {t('recordLetter.placeholder')}
        </Typography>
      </AppDialog>
    </Box>
  );
}
