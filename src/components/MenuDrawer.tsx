import { Drawer } from '@mui/material';

import { NAV_WIDTH } from './navItems';
import { NavList } from './NavList';

interface MenuDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function MenuDrawer({ open, onClose }: MenuDrawerProps) {
  return (
    <Drawer
      variant="temporary"
      open={open}
      onClose={onClose}
      sx={{
        '& .MuiDrawer-paper': { width: NAV_WIDTH, boxSizing: 'border-box' },
      }}
    >
      <NavList onNavigate={onClose} />
    </Drawer>
  );
}
