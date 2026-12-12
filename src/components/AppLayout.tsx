import { Outlet } from 'react-router';

import { AppBar, Box, Toolbar, Typography, useMediaQuery } from '@mui/material';
import type { Theme } from '@mui/material/styles';

import { BottomNav } from './BottomNav';
import { SideNav } from './SideNav';

export function AppLayout() {
  const isTabletUp = useMediaQuery(
    (theme: Theme) => theme.breakpoints.up('sm'),
    { noSsr: true },
  );

  return (
    // Side nav on the left, everything else in a column on the right.
    // On phones there is no side nav, so the column takes the full width.
    <Box sx={{ display: 'flex', minHeight: '100dvh' }}>
      {isTabletUp && <SideNav />}

      <Box sx={{ display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
        <AppBar position="sticky">
          <Toolbar>
            {/* TODO: replace with the app's display name once decided */}
            <Typography variant="h6" component="div">
              penpal-log
            </Typography>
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

      {!isTabletUp && <BottomNav />}
    </Box>
  );
}
