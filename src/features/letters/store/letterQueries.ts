import type { Direction, Letter } from '@/storage/models';

// Both parts are fixed-width strings, so comparing them as text works
function timeKey(letter: Letter): string {
  return `${letter.date} ${letter.createdAt}`;
}

export function sortNewestFirst(letters: readonly Letter[]): Letter[] {
  return [...letters].sort((a, b) => timeKey(b).localeCompare(timeKey(a)));
}

// Expects letters already sorted, so each key forms one run
function groupRuns(
  letters: readonly Letter[],
  keyOf: (letter: Letter) => string,
): { key: string; letters: Letter[] }[] {
  const groups: { key: string; letters: Letter[] }[] = [];
  for (const letter of letters) {
    const key = keyOf(letter);
    const last = groups.at(-1);
    if (last?.key === key) {
      last.letters.push(letter);
    } else {
      groups.push({ key, letters: [letter] });
    }
  }
  return groups;
}

export interface MonthGroup {
  month: string; // YYYY-MM
  letters: Letter[];
}

export function groupByMonth(letters: readonly Letter[]): MonthGroup[] {
  return groupRuns(letters, (letter) => letter.date.slice(0, 7)).map(
    ({ key, letters }) => ({ month: key, letters }),
  );
}

export interface DayGroup {
  date: string; // YYYY-MM-DD
  letters: Letter[];
}

export function groupByDay(letters: readonly Letter[]): DayGroup[] {
  return groupRuns(letters, (letter) => letter.date).map(
    ({ key, letters }) => ({ date: key, letters }),
  );
}

// Received after the last letter sent to that pen pal. noReplyNeeded isn't used yet.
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

export function countByDirection(letters: readonly Letter[]): {
  received: number;
  sent: number;
} {
  const received = letters.filter((l) => l.direction === 'received').length;
  return { received, sent: letters.length - received };
}

// Pen pal id → date of the latest letter received from them
export function lastReceivedDates(
  letters: readonly Letter[],
): Map<string, string> {
  const dates = new Map<string, string>();
  for (const letter of letters) {
    if (letter.direction !== 'received') continue;
    const current = dates.get(letter.penpalId);
    if (current === undefined || letter.date > current) {
      dates.set(letter.penpalId, letter.date);
    }
  }
  return dates;
}

// Unreplied letters are always received ones, so it's one choice, not a separate toggle
export type LetterStatus = 'all' | Direction | 'unreplied';

export interface LetterFilter {
  year: string; // YYYY, or '' for every year
  status: LetterStatus;
  penpalId: string; // '' for every pen pal
}

export const NO_FILTER: LetterFilter = {
  year: '',
  status: 'all',
  penpalId: '',
};

export function yearsOf(letters: readonly Letter[]): string[] {
  const years = new Set(letters.map((letter) => letter.date.slice(0, 4)));
  return [...years].sort().reverse();
}

function matchesStatus(
  letter: Letter,
  status: LetterStatus,
  unrepliedIds: ReadonlySet<string>,
): boolean {
  switch (status) {
    case 'all':
      return true;
    case 'unreplied':
      return unrepliedIds.has(letter.id);
    default:
      return letter.direction === status;
  }
}

export function matchesFilter(
  letter: Letter,
  filter: LetterFilter,
  unrepliedIds: ReadonlySet<string>,
): boolean {
  return (
    (filter.year === '' || letter.date.startsWith(filter.year)) &&
    matchesStatus(letter, filter.status, unrepliedIds) &&
    (filter.penpalId === '' || letter.penpalId === filter.penpalId)
  );
}
