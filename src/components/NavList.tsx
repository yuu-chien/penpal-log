import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';

import {
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
} from '@mui/material';

import { selectAuthStatus } from '@/auth/authSlice';
import { useAppSelector } from '@/hooks/storeHooks';

import { getActiveNavKey, navItems } from './navItems';

interface NavListProps {
  onNavigate?: () => void;
}

export function NavList({ onNavigate }: NavListProps) {
  const { pathname } = useLocation();
  const { t } = useTranslation();
  const activeKey = getActiveNavKey(pathname);
  const isSignedIn = useAppSelector(selectAuthStatus) === 'signedIn';
  const items = navItems.filter(
    ({ requiresSignIn }) => isSignedIn || !requiresSignIn,
  );

  return (
    <List component="nav">
      {items.map(({ key, path, labelKey, icon: Icon }) => (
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
