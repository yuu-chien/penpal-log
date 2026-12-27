import { describe, expect, it } from 'vitest';

import type { Letter } from '@/storage/models';

import {
  countByDirection,
  groupByDay,
  groupByMonth,
  lastReceivedDates,
  type LetterFilter,
  matchesFilter,
  NO_FILTER,
  sortNewestFirst,
  unrepliedLetterIds,
  yearsOf,
} from './letterQueries';

let count = 0;

// createdAt adds a counter, so letters made later sort later
function letter(fields: Partial<Letter> & Pick<Letter, 'date'>): Letter {
  count += 1;
  const createdAt =
    fields.createdAt ??
    `${fields.date}T12:00:00.${String(count).padStart(3, '0')}Z`;
  return {
    id: `l${count}`,
    direction: 'received',
    penpalId: 'p1',
    type: 'letter',
    summary: '',
    note: '',
    noReplyNeeded: false,
    updatedAt: createdAt,
    ...fields,
    createdAt,
  };
}

const ids = (letters: Letter[]) => letters.map((l) => l.id);

describe('sortNewestFirst', () => {
  it('puts later dates first', () => {
    const a = letter({ id: 'a', date: '2026-11-30' });
    const b = letter({ id: 'b', date: '2026-12-13' });
    const c = letter({ id: 'c', date: '2026-12-01' });

    expect(ids(sortNewestFirst([a, b, c]))).toEqual(['b', 'c', 'a']);
  });

  it('within one day, puts the letter recorded later first', () => {
    const early = letter({
      id: 'early',
      date: '2026-12-13',
      createdAt: '2026-12-13T01:00:00.000Z',
    });
    const late = letter({
      id: 'late',
      date: '2026-12-13',
      createdAt: '2026-12-13T09:00:00.000Z',
    });

    expect(ids(sortNewestFirst([early, late]))).toEqual(['late', 'early']);
  });

  it('goes by the letter date, not by when it was recorded', () => {
    const recordedLate = letter({
      id: 'old',
      date: '2026-12-01',
      createdAt: '2026-12-13T09:00:00.000Z',
    });
    const recordedEarly = letter({
      id: 'new',
      date: '2026-12-10',
      createdAt: '2026-12-10T09:00:00.000Z',
    });

    expect(ids(sortNewestFirst([recordedLate, recordedEarly]))).toEqual([
      'new',
      'old',
    ]);
  });

  it('leaves the given array as it was', () => {
    const input = [
      letter({ date: '2026-12-01' }),
      letter({ date: '2026-12-13' }),
    ];
    const before = [...input];

    sortNewestFirst(input);

    expect(input).toEqual(before);
  });
});

describe('groupByMonth', () => {
  it('groups sorted letters by month, keeping their order', () => {
    const letters = [
      letter({ id: 'a', date: '2026-12-13' }),
      letter({ id: 'b', date: '2026-12-01' }),
      letter({ id: 'c', date: '2026-11-20' }),
      letter({ id: 'd', date: '2025-12-24' }),
    ];

    const groups = groupByMonth(letters);

    expect(groups.map((g) => g.month)).toEqual([
      '2026-12',
      '2026-11',
      '2025-12',
    ]);
    expect(groups.map((g) => ids(g.letters))).toEqual([
      ['a', 'b'],
      ['c'],
      ['d'],
    ]);
  });

  it('gives no groups for no letters', () => {
    expect(groupByMonth([])).toEqual([]);
  });
});

describe('groupByDay', () => {
  it('groups sorted letters by day, keeping their order', () => {
    const letters = [
      letter({ id: 'a', date: '2026-12-13' }),
      letter({ id: 'b', date: '2026-12-13', direction: 'sent' }),
      letter({ id: 'c', date: '2026-12-01' }),
    ];

    const groups = groupByDay(letters);

    expect(groups.map((g) => g.date)).toEqual(['2026-12-13', '2026-12-01']);
    expect(groups.map((g) => ids(g.letters))).toEqual([['a', 'b'], ['c']]);
  });

  it('gives no groups for no letters', () => {
    expect(groupByDay([])).toEqual([]);
  });
});

describe('matchesFilter', () => {
  const received = letter({ id: 'r', date: '2026-12-01', penpalId: 'p1' });
  const sent = letter({
    id: 's',
    date: '2026-12-01',
    penpalId: 'p2',
    direction: 'sent',
  });
  const unreplied = new Set(['r']);

  it('lets every letter through with no filter', () => {
    expect(matchesFilter(received, NO_FILTER, unreplied)).toBe(true);
    expect(matchesFilter(sent, NO_FILTER, unreplied)).toBe(true);
  });

  const filter = (changes: Partial<LetterFilter>): LetterFilter => ({
    ...NO_FILTER,
    ...changes,
  });

  it('matches by status', () => {
    const repliedTo = letter({ id: 'old', date: '2026-11-01', penpalId: 'p1' });

    expect(
      matchesFilter(received, filter({ status: 'received' }), unreplied),
    ).toBe(true);
    expect(matchesFilter(sent, filter({ status: 'received' }), unreplied)).toBe(
      false,
    );
    expect(matchesFilter(sent, filter({ status: 'sent' }), unreplied)).toBe(
      true,
    );
    expect(
      matchesFilter(received, filter({ status: 'unreplied' }), unreplied),
    ).toBe(true);
    expect(
      matchesFilter(repliedTo, filter({ status: 'unreplied' }), unreplied),
    ).toBe(false);
    expect(
      matchesFilter(sent, filter({ status: 'unreplied' }), unreplied),
    ).toBe(false);
  });

  it('matches by year', () => {
    const lastYear = letter({ date: '2025-12-31' });

    expect(matchesFilter(received, filter({ year: '2026' }), unreplied)).toBe(
      true,
    );
    expect(matchesFilter(lastYear, filter({ year: '2026' }), unreplied)).toBe(
      false,
    );
  });

  it('needs status, pen pal and year to pass', () => {
    expect(
      matchesFilter(
        received,
        filter({ year: '2025', status: 'unreplied', penpalId: 'p1' }),
        unreplied,
      ),
    ).toBe(false);
  });

  it('needs both status and pen pal to pass', () => {
    expect(matchesFilter(sent, filter({ penpalId: 'p1' }), unreplied)).toBe(
      false,
    );
    expect(
      matchesFilter(
        received,
        filter({ status: 'unreplied', penpalId: 'p2' }),
        unreplied,
      ),
    ).toBe(false);
    expect(
      matchesFilter(
        received,
        filter({ status: 'unreplied', penpalId: 'p1' }),
        unreplied,
      ),
    ).toBe(true);
  });
});

describe('yearsOf', () => {
  it('lists each year once, newest first', () => {
    const letters = [
      letter({ date: '2025-03-01' }),
      letter({ date: '2026-12-01' }),
      letter({ date: '2024-07-15' }),
      letter({ date: '2026-01-10' }),
    ];

    expect(yearsOf(letters)).toEqual(['2026', '2025', '2024']);
  });

  it('lists nothing without letters', () => {
    expect(yearsOf([])).toEqual([]);
  });
});

describe('unrepliedLetterIds', () => {
  it('counts every letter received after the last one sent', () => {
    const letters = [
      letter({ direction: 'sent', date: '2026-11-20' }),
      letter({ id: 'r1', date: '2026-12-01' }),
      letter({ id: 'r2', date: '2026-12-05' }),
    ];

    expect(unrepliedLetterIds(letters)).toEqual(new Set(['r1', 'r2']));
  });

  it('counts nothing once a letter has been sent back', () => {
    const letters = [
      letter({ date: '2026-12-01' }),
      letter({ direction: 'sent', date: '2026-12-03' }),
    ];

    expect(unrepliedLetterIds(letters).size).toBe(0);
  });

  it('counts received letters from a pen pal never written to', () => {
    const letters = [letter({ id: 'r', date: '2026-12-01' })];

    expect(unrepliedLetterIds(letters)).toEqual(new Set(['r']));
  });

  it('looks at each pen pal on their own', () => {
    const letters = [
      letter({ id: 'ming', penpalId: 'ming', date: '2026-12-01' }),
      letter({ penpalId: 'hua', date: '2026-12-01' }),
      letter({ direction: 'sent', penpalId: 'hua', date: '2026-12-03' }),
    ];

    expect(unrepliedLetterIds(letters)).toEqual(new Set(['ming']));
  });

  it('uses the latest letter sent, whatever the order given', () => {
    const letters = [
      letter({ id: 'r', date: '2026-12-05' }),
      letter({ direction: 'sent', date: '2026-12-10' }),
      letter({ direction: 'sent', date: '2026-11-01' }),
    ];

    expect(unrepliedLetterIds(letters).size).toBe(0);
  });

  it('on the same day, goes by which was recorded first', () => {
    const receivedFirst = [
      letter({ date: '2026-12-13', createdAt: '2026-12-13T01:00:00.000Z' }),
      letter({
        direction: 'sent',
        date: '2026-12-13',
        createdAt: '2026-12-13T02:00:00.000Z',
      }),
    ];
    const sentFirst = [
      letter({
        direction: 'sent',
        date: '2026-12-13',
        createdAt: '2026-12-13T01:00:00.000Z',
      }),
      letter({
        id: 'r',
        date: '2026-12-13',
        createdAt: '2026-12-13T02:00:00.000Z',
      }),
    ];

    expect(unrepliedLetterIds(receivedFirst).size).toBe(0);
    expect(unrepliedLetterIds(sentFirst)).toEqual(new Set(['r']));
  });

  it('never counts letters sent', () => {
    const letters = [letter({ direction: 'sent', date: '2026-12-01' })];

    expect(unrepliedLetterIds(letters).size).toBe(0);
  });
});

describe('lastReceivedDates', () => {
  it('gives each pen pal the date of the latest letter received', () => {
    const letters = [
      letter({ date: '2026-12-01' }),
      letter({ date: '2026-12-10' }),
      letter({ date: '2026-11-20' }),
      letter({ penpalId: 'p2', date: '2026-10-05' }),
    ];

    expect(lastReceivedDates(letters)).toEqual(
      new Map([
        ['p1', '2026-12-10'],
        ['p2', '2026-10-05'],
      ]),
    );
  });

  it('leaves out letters sent, and pen pals only written to', () => {
    const letters = [
      letter({ date: '2026-12-01' }),
      letter({ direction: 'sent', date: '2026-12-15' }),
      letter({ penpalId: 'p2', direction: 'sent', date: '2026-12-10' }),
    ];

    expect(lastReceivedDates(letters)).toEqual(new Map([['p1', '2026-12-01']]));
  });
});

describe('countByDirection', () => {
  it('counts letters received and sent', () => {
    const letters = [
      letter({ date: '2026-12-01' }),
      letter({ date: '2026-12-02', direction: 'sent' }),
      letter({ date: '2026-12-03' }),
    ];

    expect(countByDirection(letters)).toEqual({ received: 2, sent: 1 });
  });

  it('counts zero for no letters', () => {
    expect(countByDirection([])).toEqual({ received: 0, sent: 0 });
  });
});
