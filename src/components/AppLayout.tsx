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

import { selectAuthStatus } from '@/auth/authSlice';
import { RecordLetterDialog } from '@/features/letters/components/RecordLetterDialog';
import { useAppSelector } from '@/hooks/storeHooks';
import { useIsTabletUp } from '@/hooks/useIsTabletUp';

import { MenuDrawer } from './MenuDrawer';
import { SideNav } from './SideNav';

// Given to pages through useOutletContext()
export interface AppLayoutContext {
  openRecord: (penpalId?: string) => void;
  showMessage: (message: string) => void;
}

export function AppLayout() {
  const isTabletUp = useIsTabletUp();
  const { t } = useTranslation();
  const isSignedIn = useAppSelector(selectAuthStatus) === 'signedIn';
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  // Lives here so that any page can open it through the outlet context
  const [isRecordOpen, setIsRecordOpen] = useState(false);
  // A new key on each opening rebuilds the dialog, instead of resetting it in an effect
  const [recordKey, setRecordKey] = useState(0);
  const [recordPenpalId, setRecordPenpalId] = useState<string>();
  const openRecord = (penpalId?: string) => {
    setRecordPenpalId(penpalId);
    setRecordKey((key) => key + 1);
    setIsRecordOpen(true);
  };
  // Separate from isMessageShown, so the text stays while the message fades out
  const [isMessageShown, setIsMessageShown] = useState(false);
  const [message, setMessage] = useState('');
  const showMessage = (text: string) => {
    setMessage(text);
    setIsMessageShown(true);
  };

  const handleSaved = (count: number) => {
    setIsRecordOpen(false);
    showMessage(t('recordLetter.saved', { count }));
  };

  return (
    <Box sx={{ display: 'flex', minHeight: '100dvh' }}>
      {isSignedIn &&
        (isTabletUp ? (
          <SideNav />
        ) : (
          <MenuDrawer open={isMenuOpen} onClose={() => setIsMenuOpen(false)} />
        ))}

      <Box sx={{ display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
        {isSignedIn && (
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
        )}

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
        penpalId={recordPenpalId}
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
