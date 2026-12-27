import type { z } from 'zod';

import type { Letter, Penpal } from './models';

// Reading goes by header names, not position, so columns moved by hand
// still work.

export const PENPAL_COLUMNS = [
  'id',
  'name',
  'social',
  'postalCode',
  'address',
  'note',
  'archived',
  'createdAt',
  'updatedAt',
] as const satisfies readonly (keyof Penpal)[];

export const LETTER_COLUMNS = [
  'id',
  'penpalId',
  'direction',
  'type',
  'date',
  'summary',
  'noReplyNeeded',
  'createdAt',
  'updatedAt',
  'note', // Last, where older sheets get it too
] as const satisfies readonly (keyof Letter)[];

export type Cell = string | boolean;

export function toRow<T extends Record<string, Cell>>(
  item: T,
  columns: readonly (keyof T)[],
): Cell[] {
  return columns.map((column) => item[column]);
}

// Unknown columns get null, which the Sheets API skips, so a column the user
// added keeps its content
export function toRowByHeader<T extends Record<string, Cell>>(
  item: T,
  header: readonly string[],
): (Cell | null)[] {
  return header.map((name) => {
    const column = name.trim();
    return Object.hasOwn(item, column) ? item[column]! : null;
  });
}

// Index into values (0 is the header), i.e. the sheet's row number minus one.
// The first match wins if an id was copied to several rows.
export function findRowIndex(values: string[][], id: string): number | null {
  const [header = [], ...rows] = values;
  const idColumn = header.findIndex((name) => name.trim() === 'id');
  if (idColumn === -1) return null;
  const found = rows.findIndex((row) => row[idColumn]?.trim() === id);
  return found === -1 ? null : found + 1;
}

// Bad rows are skipped and counted, so one doesn't break the app
export function parseRows<T>(
  values: string[][],
  schema: z.ZodType<T>,
): { items: T[]; skipped: number } {
  const [header = [], ...rows] = values;
  const columns = header.map((name) => name.trim());
  const items: T[] = [];
  let skipped = 0;

  for (const row of rows) {
    // The API leaves out trailing empty cells, and may return blank rows
    if (row.every((cell) => cell.trim() === '')) continue;

    const record = Object.fromEntries(
      columns.map((column, i) => {
        const cell = row[i];
        return [column, cell === undefined || cell === '' ? undefined : cell];
      }),
    );
    const result = schema.safeParse(record);
    if (result.success) items.push(result.data);
    else skipped += 1;
  }

  return { items, skipped };
}
