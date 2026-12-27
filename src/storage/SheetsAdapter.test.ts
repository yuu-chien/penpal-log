import { beforeEach, describe, expect, it, vi } from 'vitest';

import { NotFoundError } from './errors';
import { GoogleApiError, googleFetch } from './googleApi';
import type { Letter, Penpal } from './models';
import { LETTER_COLUMNS, PENPAL_COLUMNS } from './rows';
import { SheetsAdapter } from './SheetsAdapter';

vi.mock('./googleApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./googleApi')>()),
  googleFetch: vi.fn(),
}));

const mockedFetch = vi.mocked(googleFetch);

const T1 = '2026-12-13T08:30:00.000Z';
const penpalRow = ['p1', '小明', '', '', '台北市', '', 'FALSE', T1, T1];
const letterRow = [
  'l1',
  'p1',
  'received',
  'letter',
  '2026-12-10',
  '',
  'FALSE',
  T1,
  T1,
];

function fakeGoogle({
  existing = ['sheet-1'] as string[],
  penpals = [[...PENPAL_COLUMNS], penpalRow] as string[][],
  letters = [[...LETTER_COLUMNS], letterRow] as string[][],
} = {}) {
  mockedFetch.mockImplementation((url: string, init) => {
    const method = init?.method ?? 'GET';
    if (url.startsWith('https://www.googleapis.com/drive/v3/files')) {
      return Promise.resolve({ files: existing.map((id) => ({ id })) });
    }
    if (
      method === 'POST' &&
      url === 'https://sheets.googleapis.com/v4/spreadsheets'
    ) {
      return Promise.resolve({ spreadsheetId: 'new-sheet' });
    }
    if (url.includes('values:batchGet')) {
      return Promise.resolve({
        valueRanges: [{ values: penpals }, { values: letters }],
      });
    }
    if (method === 'GET' && url.endsWith('/values/letters')) {
      return Promise.resolve({ values: letters });
    }
    if (method === 'GET' && url.endsWith('/values/penpals')) {
      return Promise.resolve({ values: penpals });
    }
    if (url.includes('?fields=sheets.properties')) {
      return Promise.resolve({
        sheets: [
          { properties: { sheetId: 0, title: 'penpals' } },
          { properties: { sheetId: 42, title: 'letters' } },
        ],
      });
    }
    return Promise.resolve({});
  });
}

const calls = () =>
  mockedFetch.mock.calls.map(([url, init]) => ({
    url: decodeURIComponent(url),
    method: init?.method ?? 'GET',
    body: init?.body,
  }));

beforeEach(() => {
  mockedFetch.mockReset();
});

describe('SheetsAdapter', () => {
  describe('finding the spreadsheet', () => {
    it('looks for its own spreadsheet by name, oldest first, and leaves out the trash', async () => {
      fakeGoogle();
      await new SheetsAdapter().loadAll();

      const [search] = calls();
      expect(search?.url).toContain("name = 'penpal-log'");
      expect(search?.url).toContain(
        "mimeType = 'application/vnd.google-apps.spreadsheet'",
      );
      expect(search?.url).toContain('trashed = false');
      expect(search?.url).toContain('orderBy=createdTime');
    });

    it('uses the one it found without creating another', async () => {
      fakeGoogle({ existing: ['old', 'copy'] });
      await new SheetsAdapter().loadAll();

      expect(calls().some((c) => c.method === 'POST')).toBe(false);
      expect(calls()[1]?.url).toContain('/spreadsheets/old/values:batchGet');
    });

    it('creates one with three tabs, header rows and the format version when there is none', async () => {
      fakeGoogle({
        existing: [],
        penpals: [[...PENPAL_COLUMNS]],
        letters: [[...LETTER_COLUMNS]],
      });
      const data = await new SheetsAdapter().loadAll();

      const [, create, headers, load] = calls();
      expect(create?.body).toEqual({
        properties: { title: 'penpal-log' },
        sheets: [
          { properties: { title: 'penpals' } },
          { properties: { title: 'letters' } },
          { properties: { title: 'settings' } },
        ],
      });
      expect(headers?.url).toContain(
        '/spreadsheets/new-sheet/values:batchUpdate',
      );
      expect(headers?.body).toEqual({
        valueInputOption: 'RAW',
        data: [
          { range: 'penpals!A1', values: [PENPAL_COLUMNS] },
          { range: 'letters!A1', values: [LETTER_COLUMNS] },
          {
            range: 'settings!A1',
            values: [
              ['key', 'value'],
              ['schemaVersion', 1],
            ],
          },
        ],
      });
      expect(load?.url).toContain('/spreadsheets/new-sheet/values:batchGet');
      expect(data).toEqual({ penpals: [], letters: [], skippedRows: 0 });
    });

    it('looks it up only once', async () => {
      fakeGoogle();
      const adapter = new SheetsAdapter();
      await adapter.loadAll();
      await adapter.loadAll();

      expect(calls().filter((c) => c.url.includes('drive/v3'))).toHaveLength(1);
    });

    it('tries the lookup again after it failed', async () => {
      mockedFetch.mockRejectedValueOnce(new GoogleApiError(0, 'offline'));
      const adapter = new SheetsAdapter();
      await expect(adapter.loadAll()).rejects.toMatchObject({ status: 0 });

      fakeGoogle();
      await expect(adapter.loadAll()).resolves.toMatchObject({
        skippedRows: 0,
      });
    });
  });

  describe('loadAll', () => {
    it('reads both tabs in one request and parses them', async () => {
      fakeGoogle();
      const data = await new SheetsAdapter().loadAll();

      expect(calls()[1]?.url).toContain('ranges=penpals&ranges=letters');
      expect(data.penpals).toEqual([
        {
          id: 'p1',
          name: '小明',
          social: '',
          postalCode: '',
          address: '台北市',
          note: '',
          archived: false,
          createdAt: T1,
          updatedAt: T1,
        },
      ]);
      expect(data.letters).toHaveLength(1);
      expect(data.letters[0]?.direction).toBe('received');
    });

    it('counts the rows it had to skip in both tabs', async () => {
      fakeGoogle({
        penpals: [
          [...PENPAL_COLUMNS],
          penpalRow,
          ['p2', '', '', '', '', '', '', T1, T1],
        ],
        letters: [[...LETTER_COLUMNS], ['l2', 'p1', 'lost']],
      });
      const data = await new SheetsAdapter().loadAll();

      expect(data.penpals).toHaveLength(1);
      expect(data.letters).toHaveLength(0);
      expect(data.skippedRows).toBe(2);
    });

    it('copes with tabs that come back without values', async () => {
      fakeGoogle();
      mockedFetch.mockImplementation((url: string) =>
        Promise.resolve(
          url.includes('drive/v3')
            ? { files: [{ id: 'sheet-1' }] }
            : { valueRanges: [{}, {}] },
        ),
      );

      await expect(new SheetsAdapter().loadAll()).resolves.toEqual({
        penpals: [],
        letters: [],
        skippedRows: 0,
      });
    });
  });

  describe('addPenpal', () => {
    it('appends one row in column order, as written', async () => {
      fakeGoogle();
      const penpal: Penpal = {
        id: 'p9',
        name: '小華',
        social: '@hua',
        postalCode: '',
        address: '高雄市',
        note: '喜歡貓',
        archived: false,
        createdAt: T1,
        updatedAt: T1,
      };

      await new SheetsAdapter().addPenpal(penpal);

      const append = calls()[1];
      expect(append?.method).toBe('POST');
      expect(append?.url).toContain(
        '/spreadsheets/sheet-1/values/penpals!A1:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS',
      );
      expect(append?.body).toEqual({
        values: [['p9', '小華', '@hua', '', '高雄市', '喜歡貓', false, T1, T1]],
      });
    });
  });

  describe('addLetters', () => {
    const letter = (id: string, direction: 'received' | 'sent'): Letter => ({
      id,
      penpalId: 'p1',
      direction,
      type: 'postcard',
      date: '2026-12-12',
      summary: '',
      note: '',
      noReplyNeeded: false,
      createdAt: T1,
      updatedAt: T1,
    });

    it('appends every letter in one request, in order', async () => {
      fakeGoogle();

      await new SheetsAdapter().addLetters([
        letter('l1', 'received'),
        letter('l2', 'sent'),
      ]);

      const appends = calls().filter((c) => c.url.includes(':append'));
      expect(appends).toHaveLength(1);
      expect(appends[0]?.url).toContain(
        '/spreadsheets/sheet-1/values/letters!A1:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS',
      );
      expect(appends[0]?.body).toEqual({
        values: [
          [
            'l1',
            'p1',
            'received',
            'postcard',
            '2026-12-12',
            '',
            false,
            T1,
            T1,
            '',
          ],
          ['l2', 'p1', 'sent', 'postcard', '2026-12-12', '', false, T1, T1, ''],
        ],
      });
    });

    it("adds the note column past the user's own cells in an older sheet", async () => {
      fakeGoogle({
        letters: [
          [...LETTER_COLUMNS.slice(0, -1), 'myNotes'],
          // A cell with no header above it
          [...letterRow, '自己的筆記', '沒有標題'],
        ],
      });

      await new SheetsAdapter().addLetters([
        { ...letter('l2', 'sent'), note: '貓叫小花' },
      ]);

      const [header, append] = calls().filter((c) => c.method !== 'GET');
      expect(header?.body).toEqual({
        values: [[...Array<null>(11).fill(null), 'note']],
      });
      expect(append?.url).toContain(':append');
      expect(append?.body).toEqual({
        values: [
          [
            'l2',
            'p1',
            'sent',
            'postcard',
            '2026-12-12',
            '',
            false,
            T1,
            T1,
            null,
            null,
            '貓叫小花',
          ],
        ],
      });
    });

    it('calls nothing for no letters', async () => {
      fakeGoogle();

      await new SheetsAdapter().addLetters([]);

      expect(mockedFetch).not.toHaveBeenCalled();
    });
  });

  describe('updateLetter', () => {
    const edited: Letter = {
      id: 'l2',
      penpalId: 'p1',
      direction: 'sent',
      type: 'postcard',
      date: '2026-12-11',
      summary: '聊到貓',
      note: '貓叫小花',
      noReplyNeeded: false,
      createdAt: T1,
      updatedAt: '2026-12-14T01:00:00.000Z',
    };
    const otherRow = ['l2', 'p1', 'received', 'letter', '2026-12-10'];

    it('overwrites only the row with that id', async () => {
      fakeGoogle({ letters: [[...LETTER_COLUMNS], letterRow, otherRow] });

      await new SheetsAdapter().updateLetter(edited);

      const writes = calls().filter((c) => c.method !== 'GET');
      expect(writes).toHaveLength(1);
      expect(writes[0]?.method).toBe('PUT');
      expect(writes[0]?.url).toContain(
        '/spreadsheets/sheet-1/values/letters!A3?valueInputOption=RAW',
      );
      expect(writes[0]?.body).toEqual({
        values: [
          [
            'l2',
            'p1',
            'sent',
            'postcard',
            '2026-12-11',
            '聊到貓',
            false,
            T1,
            '2026-12-14T01:00:00.000Z',
            '貓叫小花',
          ],
        ],
      });
    });

    it("writes in the sheet's column order and keeps columns it doesn't know", async () => {
      fakeGoogle({
        letters: [
          ['note', 'myNotes', ...LETTER_COLUMNS.slice(0, -1)],
          ['', '自己的筆記', 'l2'],
        ],
      });

      await new SheetsAdapter().updateLetter(edited);

      const write = calls().find((c) => c.method === 'PUT');
      expect(write?.url).toContain('letters!A2');
      expect(write?.body).toEqual({
        values: [
          [
            '貓叫小花',
            null,
            'l2',
            'p1',
            'sent',
            'postcard',
            '2026-12-11',
            '聊到貓',
            false,
            T1,
            '2026-12-14T01:00:00.000Z',
          ],
        ],
      });
    });

    it('first adds the note column to a sheet made before it existed', async () => {
      const oldColumns = LETTER_COLUMNS.slice(0, -1);
      fakeGoogle({ letters: [[...oldColumns], letterRow, otherRow] });

      await new SheetsAdapter().updateLetter(edited);

      const [header, row, ...rest] = calls().filter((c) => c.method !== 'GET');
      expect(rest).toHaveLength(0);
      expect(header?.method).toBe('PUT');
      expect(header?.url).toContain('letters!A1?valueInputOption=RAW');
      expect(header?.body).toEqual({
        values: [[...oldColumns.map(() => null), 'note']],
      });
      expect(row?.url).toContain('letters!A3');
      expect(row?.body).toEqual({
        values: [expect.arrayContaining(['l2', '貓叫小花'])],
      });
    });

    it('throws NotFoundError and writes nothing when no row has the id', async () => {
      fakeGoogle();

      await expect(
        new SheetsAdapter().updateLetter(edited),
      ).rejects.toBeInstanceOf(NotFoundError);
      expect(calls().some((c) => c.method !== 'GET')).toBe(false);
    });
  });

  describe('updatePenpal', () => {
    const edited: Penpal = {
      id: 'p2',
      name: '小華',
      social: '@hua',
      postalCode: '100',
      address: '台北市中正區',
      note: '喜歡貓',
      archived: true,
      createdAt: T1,
      updatedAt: '2026-12-16T01:00:00.000Z',
    };

    it('overwrites only the row with that id, in the penpals tab', async () => {
      fakeGoogle({
        penpals: [[...PENPAL_COLUMNS], penpalRow, ['p2', '小華']],
      });

      await new SheetsAdapter().updatePenpal(edited);

      const writes = calls().filter((c) => c.method !== 'GET');
      expect(writes).toHaveLength(1);
      expect(writes[0]?.method).toBe('PUT');
      expect(writes[0]?.url).toContain(
        '/spreadsheets/sheet-1/values/penpals!A3?valueInputOption=RAW',
      );
      expect(writes[0]?.body).toEqual({
        values: [
          [
            'p2',
            '小華',
            '@hua',
            '100',
            '台北市中正區',
            '喜歡貓',
            true,
            T1,
            '2026-12-16T01:00:00.000Z',
          ],
        ],
      });
    });

    it('throws NotFoundError and writes nothing when no row has the id', async () => {
      fakeGoogle();

      await expect(
        new SheetsAdapter().updatePenpal(edited),
      ).rejects.toBeInstanceOf(NotFoundError);
      expect(calls().some((c) => c.method !== 'GET')).toBe(false);
    });
  });

  describe('deleteLetter', () => {
    it("deletes the letter's whole row from the letters tab", async () => {
      fakeGoogle({
        letters: [[...LETTER_COLUMNS], ['l0', 'p1'], letterRow],
      });

      await new SheetsAdapter().deleteLetter('l1');

      const writes = calls().filter((c) => c.method !== 'GET');
      expect(writes).toHaveLength(1);
      expect(writes[0]?.url).toContain('/spreadsheets/sheet-1:batchUpdate');
      expect(writes[0]?.body).toEqual({
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId: 42,
                dimension: 'ROWS',
                startIndex: 2,
                endIndex: 3,
              },
            },
          },
        ],
      });
    });

    it('does nothing when the letter is gone already', async () => {
      fakeGoogle();

      await expect(
        new SheetsAdapter().deleteLetter('l9'),
      ).resolves.toBeUndefined();
      expect(calls().some((c) => c.method !== 'GET')).toBe(false);
    });

    it('throws NotFoundError when the letters tab is missing', async () => {
      fakeGoogle();
      const answer = mockedFetch.getMockImplementation()!;
      mockedFetch.mockImplementation((url, init) =>
        url.includes('?fields=sheets.properties')
          ? Promise.resolve({ sheets: [] })
          : answer(url, init),
      );

      await expect(
        new SheetsAdapter().deleteLetter('l1'),
      ).rejects.toBeInstanceOf(NotFoundError);
    });
  });
});
