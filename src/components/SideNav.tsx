import { Drawer } from '@mui/material';

import { NAV_WIDTH } from './navItems';
import { NavList } from './NavList';

export function SideNav() {
  return (
    <Drawer
      variant="permanent"
      sx={{
        width: NAV_WIDTH,
        flexShrink: 0,
        '& .MuiDrawer-paper': { width: NAV_WIDTH, boxSizing: 'border-box' },
      }}
    >
      <NavList />
    </Drawer>
  );
}
