import { Drawer } from '@mui/material';

import { NAV_WIDTH } from './navItems';
import { NavList } from './NavList';

// Tablets and up: navigation always on the left. The record button is in
// the header.
export function SideNav() {
  return (
    <Drawer
      variant="permanent"
      sx={{
        width: NAV_WIDTH,
        flexShrink: 0, // Don't let the main area squeeze it
        '& .MuiDrawer-paper': { width: NAV_WIDTH, boxSizing: 'border-box' },
      }}
    >
      <NavList />
    </Drawer>
  );
}
