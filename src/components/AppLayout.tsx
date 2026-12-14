import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet } from 'react-router';

import AddRounded from '@mui/icons-material/AddRounded';
import {
  AppBar,
  Box,
  Button,
  Snackbar,
  Toolbar,
  Typography,
} from '@mui/material';

import { RecordLetterDialog } from '@/features/letters/RecordLetterDialog';
import { useIsTabletUp } from '@/hooks/useIsTabletUp';

import { BottomNav } from './BottomNav';
import { SideNav } from './SideNav';

// What pages can use from the layout, through useOutletContext()
export interface AppLayoutContext {
  // Open the record letters dialog, e.g. from an empty state
  openRecord: () => void;
  // A short message at the bottom that goes away by itself, e.g. after
  // saving or deleting
  showMessage: (message: string) => void;
}

export function AppLayout() {
  const isTabletUp = useIsTabletUp();
  const { t } = useTranslation();
  // Lives here because the header button (tablets and up) and the bottom
  // navigation (phones) open the same dialog
  const [isRecordOpen, setIsRecordOpen] = useState(false);
  // A new key on each opening builds the dialog afresh (see RecordLetterDialog)
  const [recordKey, setRecordKey] = useState(0);
  const openRecord = () => {
    setRecordKey((key) => key + 1);
    setIsRecordOpen(true);
  };
  // The message at the bottom. Its text stays while it fades out, so the
  // text doesn't change as it closes.
  const [isMessageShown, setIsMessageShown] = useState(false);
  const [message, setMessage] = useState('');
  const showMessage = (text: string) => {
    setMessage(text);
    setIsMessageShown(true);
  };

  // "Recorded 2 letters" after saving
  const handleSaved = (count: number) => {
    setIsRecordOpen(false);
    showMessage(t('recordLetter.saved', { count }));
  };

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
          <Outlet
            context={{ openRecord, showMessage } satisfies AppLayoutContext}
          />
        </Box>
      </Box>

      {!isTabletUp && <BottomNav onAdd={openRecord} />}

      <RecordLetterDialog
        key={recordKey}
        open={isRecordOpen}
        onClose={() => setIsRecordOpen(false)}
        onSaved={handleSaved}
      />

      <Snackbar
        open={isMessageShown}
        autoHideDuration={4000}
        onClose={() => setIsMessageShown(false)}
        message={message}
        // On phones, sit above the bottom navigation
        sx={{
          bottom: {
            xs: 'calc(56px + 16px + env(safe-area-inset-bottom))',
            sm: 24,
          },
        }}
      />
    </Box>
  );
}
