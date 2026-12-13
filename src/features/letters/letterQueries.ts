import type { Direction, Letter } from '@/storage/models';

// Pure functions over letters, for the letters list and later the home page.

// Where a letter falls in time: its date, then, within one day, when it was
// recorded. Both are fixed-width strings, so comparing them as text works.
function timeKey(letter: Letter): string {
  return `${letter.date} ${letter.createdAt}`;
}

// Newest first: by date, and by createdAt within the same day
export function sortNewestFirst(letters: readonly Letter[]): Letter[] {
  return [...letters].sort((a, b) => timeKey(b).localeCompare(timeKey(a)));
}

export interface MonthGroup {
  month: string; // YYYY-MM
  letters: Letter[];
}

// Split letters into months, keeping their order. Expects them sorted, so
// each month forms one run.
export function groupByMonth(letters: readonly Letter[]): MonthGroup[] {
  const groups: MonthGroup[] = [];
  for (const letter of letters) {
    const month = letter.date.slice(0, 7);
    const last = groups.at(-1);
    if (last?.month === month) {
      last.letters.push(letter);
    } else {
      groups.push({ month, letters: [letter] });
    }
  }
  return groups;
}

// Letters not replied to yet: for each pen pal, those received after the
// last letter sent to them. No-reply marks aren't used yet (see ui-ux.md 5.3).
export function unrepliedLetterIds(letters: readonly Letter[]): Set<string> {
  const lastSent = new Map<string, string>();
  for (const letter of letters) {
    if (letter.direction !== 'sent') continue;
    const key = timeKey(letter);
    const current = lastSent.get(letter.penpalId);
    if (current === undefined || key > current) {
      lastSent.set(letter.penpalId, key);
    }
  }

  const ids = new Set<string>();
  for (const letter of letters) {
    if (letter.direction !== 'received') continue;
    const sent = lastSent.get(letter.penpalId);
    if (sent === undefined || timeKey(letter) > sent) {
      ids.add(letter.id);
    }
  }
  return ids;
}

// The letters list filters
export interface LetterFilter {
  direction: 'all' | Direction;
  penpalId: string; // '' for every pen pal
  unrepliedOnly: boolean;
}

export const NO_FILTER: LetterFilter = {
  direction: 'all',
  penpalId: '',
  unrepliedOnly: false,
};

// Whether a letter passes every part of the filter
export function matchesFilter(
  letter: Letter,
  filter: LetterFilter,
  unrepliedIds: ReadonlySet<string>,
): boolean {
  return (
    (filter.direction === 'all' || letter.direction === filter.direction) &&
    (filter.penpalId === '' || letter.penpalId === filter.penpalId) &&
    (!filter.unrepliedOnly || unrepliedIds.has(letter.id))
  );
}
