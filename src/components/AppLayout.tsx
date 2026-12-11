import { useTranslation } from 'react-i18next';
import { Link, Outlet, useLocation } from 'react-router';

import HomeOutlined from '@mui/icons-material/HomeOutlined';
import SettingsOutlined from '@mui/icons-material/SettingsOutlined';
import {
  AppBar,
  BottomNavigation,
  BottomNavigationAction,
  Box,
  Paper,
  Toolbar,
  Typography,
} from '@mui/material';

// Which bottom tab is active. Penpal pages are opened from home,
// so they keep the home tab highlighted.
function getActiveTab(pathname: string): 'home' | 'settings' {
  return pathname.startsWith('/settings') ? 'settings' : 'home';
}

export function AppLayout() {
  const { pathname } = useLocation();
  const { t } = useTranslation();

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

      <Paper
        component="nav"
        sx={{
          position: 'fixed',
          left: 0,
          right: 0,
          bottom: 0,
          borderTop: 1,
          borderColor: 'divider',
          pb: 'env(safe-area-inset-bottom)',
        }}
      >
        <BottomNavigation showLabels value={getActiveTab(pathname)}>
          <BottomNavigationAction
            label={t('nav.home')}
            value="home"
            icon={<HomeOutlined />}
            component={Link}
            to="/"
          />
          <BottomNavigationAction
            label={t('nav.settings')}
            value="settings"
            icon={<SettingsOutlined />}
            component={Link}
            to="/settings"
          />
        </BottomNavigation>
      </Paper>
    </Box>
  );
}
