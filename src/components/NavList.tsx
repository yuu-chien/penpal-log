import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';

import {
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
} from '@mui/material';

import { getActiveNavKey, navItems } from './navItems';

interface NavListProps {
  // Called after a page is picked, e.g. to close the phone menu
  onNavigate?: () => void;
}

// The pages, one per row, with the current one highlighted. The side bar
// (tablets and up) and the menu (phones) both show this list.
export function NavList({ onNavigate }: NavListProps) {
  const { pathname } = useLocation();
  const { t } = useTranslation();
  const activeKey = getActiveNavKey(pathname);

  return (
    <List component="nav">
      {navItems.map(({ key, path, labelKey, icon: Icon }) => (
        <ListItemButton
          key={key}
          component={Link}
          to={path}
          selected={key === activeKey}
          onClick={onNavigate}
        >
          <ListItemIcon sx={{ minWidth: 40 }}>
            <Icon />
          </ListItemIcon>
          <ListItemText primary={t(labelKey)} />
        </ListItemButton>
      ))}
    </List>
  );
}
