import {
  BadgeInfo,
  BookKey,
  FolderOpen,
  Mailbox,
  SlidersHorizontal,
  UsersCollaboration,
} from 'lucide-react';

// Width of the side bar (tablets and up) and of the menu (phones)
export const NAV_WIDTH = 160;

// The one list of navigation destinations. The side bar (tablets and up)
// and the menu (phones) both render from it, through NavList.
export const navItems = [
  { key: 'home', path: '/', labelKey: 'nav.home', icon: Mailbox },
  {
    key: 'letters',
    path: '/letters',
    labelKey: 'nav.letters',
    icon: FolderOpen,
  },
  {
    key: 'penpals',
    path: '/penpals',
    labelKey: 'nav.penpals',
    icon: UsersCollaboration,
  },
  {
    key: 'settings',
    path: '/settings',
    labelKey: 'nav.settings',
    icon: SlidersHorizontal,
  },
  {
    // About page
    key: 'about',
    path: '/about',
    labelKey: 'nav.about',
    icon: BadgeInfo,
  },
  {
    // Privacy page
    key: 'privacy',
    path: '/privacy',
    labelKey: 'nav.privacy',
    icon: BookKey,
  },
] as const;

export type NavKey = (typeof navItems)[number]['key'];

// Which item to highlight. A sub-page highlights its section, so a single
// penpal's page (/penpals/abc) highlights "pen pals". Unknown paths
// highlight nothing.
export function getActiveNavKey(pathname: string): NavKey | null {
  const item = navItems.find(({ path }) =>
    path === '/'
      ? pathname === '/'
      : pathname === path || pathname.startsWith(`${path}/`),
  );
  return item?.key ?? null;
}
