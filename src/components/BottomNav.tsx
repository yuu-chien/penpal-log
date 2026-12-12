import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';

import AddRounded from '@mui/icons-material/AddRounded';
import {
  BottomNavigation,
  BottomNavigationAction,
  Box,
  Paper,
} from '@mui/material';

import { getActiveNavKey, navItems } from './navItems';

interface BottomNavProps {
  onAdd: () => void;
}

// Phones: navigation fixed to the bottom of the screen, within thumb reach.
// The add button sits in the middle: home, letters, +, pen pals, settings.
export function BottomNav({ onAdd }: BottomNavProps) {
  const { pathname } = useLocation();
  const { t } = useTranslation();

  const renderLinks = (items: readonly (typeof navItems)[number][]) =>
    items.map(({ key, path, labelKey, icon: Icon }) => (
      <BottomNavigationAction
        key={key}
        value={key}
        label={t(labelKey)}
        icon={<Icon />}
        component={Link}
        to={path}
      />
    ));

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
        {renderLinks(navItems.slice(0, 2))}
        {/* Must be a BottomNavigationAction too: BottomNavigation passes
            props such as `selected` to every child. Its value matches no
            page, so it is never highlighted. */}
        <BottomNavigationAction
          value="add"
          aria-label={t('recordLetter.title')}
          onClick={onAdd}
          icon={
            <Box
              sx={{
                width: 40,
                height: 40,
                borderRadius: '50%',
                bgcolor: 'primary.main',
                color: 'primary.contrastText',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AddRounded />
            </Box>
          }
        />
        {renderLinks(navItems.slice(2))}
      </BottomNavigation>
    </Paper>
  );
}
