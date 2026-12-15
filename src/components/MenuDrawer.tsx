import { Drawer } from '@mui/material';

import { NAV_WIDTH } from './navItems';
import { NavList } from './NavList';

interface MenuDrawerProps {
  open: boolean;
  onClose: () => void;
}

// Phones: the same navigation as the side bar, sliding in from the left
// when the menu button in the header is pressed. Picking a page, tapping
// the dimmed area or pressing Esc closes it.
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
