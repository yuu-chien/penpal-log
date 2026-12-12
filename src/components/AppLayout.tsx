import { Outlet } from 'react-router';

import { AppBar, Box, Toolbar, Typography } from '@mui/material';

import { BottomNav } from './BottomNav';

export function AppLayout() {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100dvh' }}>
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
          // Leave room for the fixed bottom navigation
          pb: 'calc(56px + 16px + env(safe-area-inset-bottom))',
        }}
      >
        <Outlet />
      </Box>

      <BottomNav />
    </Box>
  );
}
