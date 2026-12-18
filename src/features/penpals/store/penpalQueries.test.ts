import { describe, expect, it } from 'vitest';

import type { Penpal } from '@/storage/models';

import {
  matchesPenpalSearch,
  NO_PENPAL_SEARCH,
  type PenpalSearch,
  sortPenpals,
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

describe('sortPenpals', () => {
  const names = (penpals: Penpal[]) => penpals.map((p) => p.name);
  // Strokes: 丁 2, 王 4, 林 8
  const ding = penpal({ id: 'ding', name: '丁一', address: '高雄市' });
  const wang = penpal({ id: 'wang', name: '王二', address: '台北市' });
  const lin = penpal({ id: 'lin', name: '林三', address: '台北市' });
  const all = [lin, wang, ding];
  const none = new Map<string, string>();

  it('sorts by name, fewest strokes first', () => {
    expect(names(sortPenpals(all, 'name', none))).toEqual([
      '丁一',
      '王二',
      '林三',
    ]);
  });

  it('puts English names after Chinese ones', () => {
    const amy = penpal({ id: 'amy', name: 'Amy' });

    expect(names(sortPenpals([amy, lin, ding], 'name', none))).toEqual([
      '丁一',
      '林三',
      'Amy',
    ]);
  });

  it('sorts by address, fewest strokes first, then by name', () => {
    // 台 5 strokes, 高 10
    expect(names(sortPenpals(all, 'address', none))).toEqual([
      '王二',
      '林三',
      '丁一',
    ]);
  });

  it('puts the latest letter received first, then those who never wrote by name', () => {
    const lastReceived = new Map([
      ['lin', '2026-12-10'],
      ['ding', '2026-11-01'],
    ]);
    const chen = penpal({ id: 'chen', name: '陳四' });

    expect(
      names(sortPenpals([chen, ...all], 'lastReceived', lastReceived)),
    ).toEqual(['林三', '丁一', '王二', '陳四']);
  });

  it('on the same day, goes by name', () => {
    const lastReceived = new Map([
      ['lin', '2026-12-10'],
      ['wang', '2026-12-10'],
    ]);

    expect(
      names(sortPenpals([lin, wang], 'lastReceived', lastReceived)),
    ).toEqual(['王二', '林三']);
  });

  it('leaves the given array as it was', () => {
    sortPenpals(all, 'name', none);

    expect(names(all)).toEqual(['林三', '王二', '丁一']);
  });
});
