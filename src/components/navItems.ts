import {
  BadgeInfo,
  BookKey,
  FolderOpen,
  Mailbox,
  SlidersHorizontal,
  UsersCollaboration,
} from 'lucide-react';

export const NAV_WIDTH = 160;

export const navItems = [
  {
    key: 'home',
    path: '/',
    labelKey: 'nav.home',
    icon: Mailbox,
  },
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
    key: 'about',
    path: '/about',
    labelKey: 'nav.about',
    icon: BadgeInfo,
  },
  {
    key: 'privacy',
    path: '/privacy',
    labelKey: 'nav.privacy',
    icon: BookKey,
  },
] as const;

export type NavKey = (typeof navItems)[number]['key'];

// A sub-page highlights its section: /penpals/abc highlights pen pals
export function getActiveNavKey(pathname: string): NavKey | null {
  const item = navItems.find(({ path }) =>
    path === '/'
      ? pathname === '/'
      : pathname === path || pathname.startsWith(`${path}/`),
  );
  return item?.key ?? null;
}
