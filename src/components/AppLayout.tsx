import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet } from 'react-router';

import {
  AppBar,
  Box,
  IconButton,
  Snackbar,
  Toolbar,
  Typography,
} from '@mui/material';

import { Menu } from 'lucide-react';

import { RecordLetterDialog } from '@/features/letters/RecordLetterDialog';
import { useIsTabletUp } from '@/hooks/useIsTabletUp';

import { MenuDrawer } from './MenuDrawer';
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
  // Phones only: the menu that slides in from the left
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  // Lives here because the header button and pages (e.g. an empty state)
  // open the same dialog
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
    // On phones the side nav is a menu instead, so the column takes the
    // full width.
    <Box sx={{ display: 'flex', minHeight: '100dvh' }}>
      {isTabletUp ? (
        <SideNav />
      ) : (
        <MenuDrawer open={isMenuOpen} onClose={() => setIsMenuOpen(false)} />
      )}

      <Box sx={{ display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
        <AppBar position="sticky">
          <Toolbar>
            {!isTabletUp && (
              <IconButton
                edge="start"
                color="inherit"
                onClick={() => setIsMenuOpen(true)}
                aria-label={t('nav.openMenu')}
                aria-expanded={isMenuOpen}
                sx={{ mr: 1 }}
              >
                <Menu />
              </IconButton>
            )}
            <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
              PenpalLog
            </Typography>
          </Toolbar>
        </AppBar>

        <Box
          component="main"
          sx={{
            flexGrow: 1,
            width: '100%',
            py: 3,
            px: isTabletUp ? 4 : 3,
          }}
        >
          <Outlet
            context={{ openRecord, showMessage } satisfies AppLayoutContext}
          />
        </Box>
      </Box>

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
      />
    </Box>
  );
}
