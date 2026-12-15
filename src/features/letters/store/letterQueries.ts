import type { Direction, Letter } from '@/storage/models';

// Both parts are fixed-width strings, so comparing them as text works
function timeKey(letter: Letter): string {
  return `${letter.date} ${letter.createdAt}`;
}

export function sortNewestFirst(letters: readonly Letter[]): Letter[] {
  return [...letters].sort((a, b) => timeKey(b).localeCompare(timeKey(a)));
}

export interface MonthGroup {
  month: string; // YYYY-MM
  letters: Letter[];
}

// Expects letters already sorted, so each month forms one run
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
