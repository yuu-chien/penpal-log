import { describe, expect, it } from 'vitest';

import type { Penpal } from '@/storage/models';

import {
  matchesPenpalSearch,
  NO_PENPAL_SEARCH,
  type PenpalSearch,
} from './penpalQueries';

const penpal = (fields: Partial<Penpal>): Penpal => ({
  id: 'p1',
  name: 'Ming',
  social: '@HuaWrites',
  postalCode: '400',
  address: '台北市中正區',
  note: '',
  archived: false,
  createdAt: 'T',
  updatedAt: 'T',
  ...fields,
});

const search = (fields: Partial<PenpalSearch>): PenpalSearch => ({
  ...NO_PENPAL_SEARCH,
  ...fields,
});

describe('matchesPenpalSearch', () => {
  it('lets every pen pal still being written to through with no search', () => {
    expect(matchesPenpalSearch(penpal({}), NO_PENPAL_SEARCH)).toBe(true);
  });

  it('matches part of the name, ignoring case and spaces around', () => {
    expect(matchesPenpalSearch(penpal({}), search({ name: ' min ' }))).toBe(
      true,
    );
    expect(matchesPenpalSearch(penpal({}), search({ name: 'hua' }))).toBe(
      false,
    );
  });

  it('matches part of the address, but not the postal code', () => {
    expect(matchesPenpalSearch(penpal({}), search({ address: '中正' }))).toBe(
      true,
    );
    expect(matchesPenpalSearch(penpal({}), search({ address: '400' }))).toBe(
      false,
    );
  });

  it('needs both the name and the address to match', () => {
    expect(
      matchesPenpalSearch(
        penpal({}),
        search({ name: 'ming', address: '台中' }),
      ),
    ).toBe(false);
  });

  it('filters by status', () => {
    const active = penpal({});
    const archived = penpal({ archived: true });

    expect(matchesPenpalSearch(archived, search({ status: 'active' }))).toBe(
      false,
    );
    expect(matchesPenpalSearch(archived, search({ status: 'archived' }))).toBe(
      true,
    );
    expect(matchesPenpalSearch(active, search({ status: 'archived' }))).toBe(
      false,
    );
    expect(matchesPenpalSearch(active, search({ status: 'all' }))).toBe(true);
    expect(matchesPenpalSearch(archived, search({ status: 'all' }))).toBe(true);
  });
});
