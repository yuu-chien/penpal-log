import {
  FolderOpen,
  Mailbox,
  SlidersHorizontal,
  UsersCollaboration,
} from 'lucide-react';

// The one list of navigation destinations. The bottom bar (phones) and the
// side bar (tablets and up) both render from it.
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
