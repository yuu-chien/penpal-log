import { describe, expect, it } from 'vitest';

import { letterSchema, type Penpal, penpalSchema } from './models';
import {
  findRowIndex,
  LETTER_COLUMNS,
  parseRows,
  PENPAL_COLUMNS,
  toRow,
  toRowByHeader,
} from './rows';

const T1 = '2026-12-13T08:30:00.000Z';

const penpal: Penpal = {
  id: 'p1',
  name: '小明',
  social: '@ming',
  postalCode: '100',
  address: '台北市中正區',
  note: '',
  archived: false,
  createdAt: T1,
  updatedAt: T1,
};

const penpalHeader = [...PENPAL_COLUMNS];

describe('toRow', () => {
  it('lists the values in column order, keeping booleans', () => {
    expect(toRow(penpal, PENPAL_COLUMNS)).toEqual([
      'p1',
      '小明',
      '@ming',
      '100',
      '台北市中正區',
      '',
      false,
      T1,
      T1,
    ]);
  });
});

describe('parseRows: pen pals', () => {
  // What the Sheets API sends back: strings, TRUE/FALSE for booleans
  const row = [
    'p1',
    '小明',
    '@ming',
    '100',
    '台北市中正區',
    '',
    'FALSE',
    T1,
    T1,
  ];

  it('reads rows by the header names', () => {
    expect(parseRows([penpalHeader, row], penpalSchema)).toEqual({
      items: [penpal],
      skipped: 0,
    });
  });

  it('still works when someone moved the columns', () => {
    const header = [...penpalHeader].reverse();
    const moved = [...row].reverse();

    expect(parseRows([header, moved], penpalSchema).items).toEqual([penpal]);
  });

  it('reads TRUE as true', () => {
    const archived = [...row];
    archived[6] = 'TRUE';

    expect(parseRows([penpalHeader, archived], penpalSchema).items[0]).toEqual({
      ...penpal,
      archived: true,
    });
  });

  it('treats cells missing from a short row as empty', () => {
    // The API leaves out trailing empty cells: here everything after address
    const short = row.slice(0, 5);
    const result = parseRows([penpalHeader, short], penpalSchema);

    // So createdAt counts as empty, and the row is invalid
    expect(result).toEqual({ items: [], skipped: 1 });
  });

  it('treats empty optional cells as empty text and an empty flag as false', () => {
    const sparse = ['p1', '小明', '', '', '台北市', '', '', T1, T1];

    expect(parseRows([penpalHeader, sparse], penpalSchema).items[0]).toEqual({
      ...penpal,
      social: '',
      postalCode: '',
      address: '台北市',
      archived: false,
    });
  });

  it('skips and counts rows that break the rules', () => {
    const noName = [...row];
    noName[1] = '   ';
    const badDate = [...row];
    badDate[7] = 'yesterday';
    const badFlag = [...row];
    badFlag[6] = 'maybe';

    expect(
      parseRows([penpalHeader, row, noName, badDate, badFlag], penpalSchema),
    ).toEqual({ items: [penpal], skipped: 3 });
  });

  it('ignores blank rows', () => {
    expect(parseRows([penpalHeader, [], ['', ' '], row], penpalSchema)).toEqual(
      { items: [penpal], skipped: 0 },
    );
  });

  it('ignores extra columns someone added', () => {
    const header = [...penpalHeader, 'myNotes'];

    expect(
      parseRows([header, [...row, 'hello']], penpalSchema).items[0],
    ).toEqual(penpal);
  });

  it('returns nothing for an empty sheet', () => {
    expect(parseRows([], penpalSchema)).toEqual({ items: [], skipped: 0 });
    expect(parseRows([penpalHeader], penpalSchema)).toEqual({
      items: [],
      skipped: 0,
    });
  });
});

describe('parseRows: letters', () => {
  const header = [...LETTER_COLUMNS];
  const row = [
    'l1',
    'p1',
    'received',
    'postcard',
    '2026-12-10',
    '',
    'FALSE',
    T1,
    T1,
  ];

  it('reads a valid letter', () => {
    expect(parseRows([header, row], letterSchema).items).toEqual([
      {
        id: 'l1',
        penpalId: 'p1',
        direction: 'received',
        type: 'postcard',
        date: '2026-12-10',
        summary: '',
        note: '',
        noReplyNeeded: false,
        createdAt: T1,
        updatedAt: T1,
      },
    ]);
  });

  it('skips an unknown direction or a date not in YYYY-MM-DD', () => {
    const badDirection = [...row];
    badDirection[2] = '收到';
    const badDate = [...row];
    badDate[4] = '2026/12/10';

    expect(parseRows([header, badDirection, badDate], letterSchema)).toEqual({
      items: [],
      skipped: 2,
    });
  });

  it('keeps kinds the user made up, as typed', () => {
    const custom = [...row];
    custom[3] = '卡片';

    expect(parseRows([header, custom], letterSchema).items[0]?.type).toBe(
      '卡片',
    );
  });
});

describe('toRowByHeader', () => {
  it("follows the sheet's column order", () => {
    expect(toRowByHeader(penpal, ['name', 'id', 'archived'])).toEqual([
      '小明',
      'p1',
      false,
    ]);
  });

  it('ignores spaces around column names', () => {
    expect(toRowByHeader(penpal, [' id ', 'name'])).toEqual(['p1', '小明']);
  });

  it("leaves columns the item doesn't have as null, so they are kept", () => {
    expect(toRowByHeader(penpal, ['id', 'myNotes', '', 'name'])).toEqual([
      'p1',
      null,
      null,
      '小明',
    ]);
  });
});

describe('findRowIndex', () => {
  const values = [
    ['name', 'id'],
    ['小明', 'p1'],
    ['小華', 'p2'],
  ];

  it('finds the row by its id column, wherever that column is', () => {
    expect(findRowIndex(values, 'p2')).toBe(2);
  });

  it('returns null when no row has the id', () => {
    expect(findRowIndex(values, 'p9')).toBeNull();
  });

  it('never matches the header row', () => {
    expect(findRowIndex(values, 'id')).toBeNull();
  });

  it('returns null without an id column', () => {
    expect(findRowIndex([['name'], ['小明']], 'p1')).toBeNull();
  });

  it('picks the first row when an id was copied', () => {
    expect(findRowIndex([...values, ['複製', 'p1']], 'p1')).toBe(1);
  });

  it('skips short rows and ignores spaces around ids', () => {
    expect(findRowIndex([['name', 'id'], ['空'], ['小明', ' p1 ']], 'p1')).toBe(
      2,
    );
  });
});
