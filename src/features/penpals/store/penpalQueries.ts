import type { Penpal } from '@/storage/models';

export type PenpalStatus = 'active' | 'archived' | 'all';

export interface PenpalSearch {
  name: string;
  address: string;
  status: PenpalStatus;
}

export const NO_PENPAL_SEARCH: PenpalSearch = {
  name: '',
  address: '',
  status: 'active',
};

function contains(field: string, text: string): boolean {
  const wanted = text.trim().toLowerCase();
  return wanted === '' || field.toLowerCase().includes(wanted);
}

function matchesStatus(penpal: Penpal, status: PenpalStatus): boolean {
  switch (status) {
    case 'all':
      return true;
    case 'archived':
      return penpal.archived;
    case 'active':
      return !penpal.archived;
  }
}

export function matchesPenpalSearch(
  penpal: Penpal,
  search: PenpalSearch,
): boolean {
  return (
    matchesStatus(penpal, search.status) &&
    contains(penpal.name, search.name) &&
    contains(penpal.address, search.address)
  );
}
