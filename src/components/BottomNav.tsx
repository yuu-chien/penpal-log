import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';

import { BottomNavigation, BottomNavigationAction, Paper } from '@mui/material';

import { getActiveNavKey, navItems } from './navItems';

// Phones: navigation fixed to the bottom of the screen, within thumb reach
export function BottomNav() {
  const { pathname } = useLocation();
  const { t } = useTranslation();

  return (
    <Paper
      component="nav"
      sx={{
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: 0,
        borderTop: 1,
        borderColor: 'divider',
        // Keep clear of the iPhone home indicator
        pb: 'env(safe-area-inset-bottom)',
      }}
    >
      <BottomNavigation showLabels value={getActiveNavKey(pathname)}>
        {navItems.map(({ key, path, labelKey, icon: Icon }) => (
          <BottomNavigationAction
            key={key}
            value={key}
            label={t(labelKey)}
            icon={<Icon />}
            component={Link}
            to={path}
          />
        ))}
      </BottomNavigation>
    </Paper>
  );
}
