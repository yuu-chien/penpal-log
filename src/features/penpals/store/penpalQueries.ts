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

export type PenpalSort = 'lastReceived' | 'name' | 'address';

// Fixed to zh-TW whatever the app's language: its default order is by stroke count
const byStrokes = new Intl.Collator('zh-TW');

// lastReceived: pen pal id → date of the latest letter from them
export function sortPenpals(
  penpals: readonly Penpal[],
  sort: PenpalSort,
  lastReceived: ReadonlyMap<string, string>,
): Penpal[] {
  const byName = (a: Penpal, b: Penpal) => byStrokes.compare(a.name, b.name);

  const compare = (a: Penpal, b: Penpal): number => {
    switch (sort) {
      case 'name':
        return byName(a, b);
      case 'address':
        return byStrokes.compare(a.address, b.address) || byName(a, b);
      case 'lastReceived': {
        // Pen pals who never wrote go last
        const dateA = lastReceived.get(a.id) ?? '';
        const dateB = lastReceived.get(b.id) ?? '';
        return dateB.localeCompare(dateA) || byName(a, b);
      }
    }
  };

  return [...penpals].sort(compare);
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
