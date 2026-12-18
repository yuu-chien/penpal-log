import {
  BadgeInfo,
  BookKey,
  FolderOpen,
  Mailbox,
  SlidersHorizontal,
  UsersCollaboration,
} from 'lucide-react';

export const NAV_WIDTH = 160;

// Home stays listed when signed out: it shows the sign-in page
export const navItems = [
  {
    key: 'home',
    path: '/',
    labelKey: 'nav.home',
    icon: Mailbox,
    requiresSignIn: false,
  },
  {
    key: 'letters',
    path: '/letters',
    labelKey: 'nav.letters',
    icon: FolderOpen,
    requiresSignIn: true,
  },
  {
    key: 'penpals',
    path: '/penpals',
    labelKey: 'nav.penpals',
    icon: UsersCollaboration,
    requiresSignIn: true,
  },
  {
    key: 'settings',
    path: '/settings',
    labelKey: 'nav.settings',
    icon: SlidersHorizontal,
    requiresSignIn: true,
  },
  {
    key: 'about',
    path: '/about',
    labelKey: 'nav.about',
    icon: BadgeInfo,
    requiresSignIn: false,
  },
  {
    key: 'privacy',
    path: '/privacy',
    labelKey: 'nav.privacy',
    icon: BookKey,
    requiresSignIn: false,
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
