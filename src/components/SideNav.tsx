import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';

import AddRounded from '@mui/icons-material/AddRounded';
import {
  Button,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
} from '@mui/material';

import { getActiveNavKey, navItems } from './navItems';

const DRAWER_WIDTH = 160;

interface SideNavProps {
  onAdd: () => void;
}

// Tablets and up: navigation on the left, with the add button on top
export function SideNav({ onAdd }: SideNavProps) {
  const { pathname } = useLocation();
  const { t } = useTranslation();
  const activeKey = getActiveNavKey(pathname);

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: DRAWER_WIDTH,
        flexShrink: 0, // Don't let the main area squeeze it
        '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box' },
      }}
    >
      <Button
        variant="contained"
        startIcon={<AddRounded />}
        onClick={onAdd}
        aria-label={t('recordLetter.title')}
        sx={{ m: 2 }}
      >
        {t('nav.add')}
      </Button>
      <List component="nav">
        {navItems.map(({ key, path, labelKey, icon: Icon }) => (
          <ListItemButton
            key={key}
            component={Link}
            to={path}
            selected={key === activeKey}
          >
            <ListItemIcon sx={{ minWidth: 40 }}>
              <Icon />
            </ListItemIcon>
            <ListItemText primary={t(labelKey)} />
          </ListItemButton>
        ))}
      </List>
    </Drawer>
  );
}
