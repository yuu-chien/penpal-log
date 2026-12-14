import type { z } from 'zod';

import type { Letter, Penpal } from './models';

// Turning spreadsheet rows into data and back.
//
// Each sheet's first row holds the column names (English codes). Reading
// goes by those names rather than by position, so the app still works if
// someone moves a column by hand. Adding rows uses the order below;
// changing a row follows the sheet's header row (toRowByHeader).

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

// One item as a row, following a header row read from the sheet, so the
// values land in the right columns even if someone moved them by hand.
// Columns the item doesn't have get null, which the Sheets API leaves as
// they are: a column the user added keeps what they wrote in it.
export function toRowByHeader<T extends Record<string, Cell>>(
  item: T,
  header: readonly string[],
): (Cell | null)[] {
  return header.map((name) => {
    const column = name.trim();
    return Object.hasOwn(item, column) ? item[column]! : null;
  });
}

// Where the row with this id is, as an index into the rows the Sheets API
// returned (header row first, so 0 is the header): the sheet's row number
// minus one. null when no row has it. The first one wins if the id was
// copied to several rows.
export function findRowIndex(values: string[][], id: string): number | null {
  const [header = [], ...rows] = values;
  const idColumn = header.findIndex((name) => name.trim() === 'id');
  if (idColumn === -1) return null;
  const found = rows.findIndex((row) => row[idColumn]?.trim() === id);
  return found === -1 ? null : found + 1;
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
