import type { z } from 'zod';

import type { Letter, Penpal } from './models';

// Turning spreadsheet rows into data and back.
//
// Each sheet's first row holds the column names (English codes). Reading
// goes by those names rather than by position, so the app still works if
// someone moves a column by hand. Writing uses the order below.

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
] as const satisfies readonly (keyof Letter)[];

export type Cell = string | boolean;

// One item as a row, in the given column order
export function toRow<T extends Record<string, Cell>>(
  item: T,
  columns: readonly (keyof T)[],
): Cell[] {
  return columns.map((column) => item[column]);
}

// Rows as the Sheets API returns them, header row first. Rows that break the
// schema are skipped and counted, so one bad row doesn't break the app.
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
