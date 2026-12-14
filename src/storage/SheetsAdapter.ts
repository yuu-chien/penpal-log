import { NotFoundError } from './errors';
import { googleFetch } from './googleApi';
import { type Letter, letterSchema, type Penpal, penpalSchema } from './models';
import {
  findRowIndex,
  LETTER_COLUMNS,
  parseRows,
  PENPAL_COLUMNS,
  toRow,
  toRowByHeader,
} from './rows';
import type { LoadedData, StorageAdapter } from './StorageAdapter';

// Storage in a spreadsheet in the user's own Google Drive.
//
// With the drive.file permission the app only sees files it created, so
// it finds its spreadsheet by name among those. If there is none yet, it
// creates one with a tab per kind of data and their header rows.

export const SPREADSHEET_NAME = 'penpal-log';
export const SCHEMA_VERSION = 1;

const SHEETS_API = 'https://sheets.googleapis.com/v4/spreadsheets';
const DRIVE_API = 'https://www.googleapis.com/drive/v3/files';

// Tab names are codes too: the app finds data by them, so they can't
// change with the UI language
const TABS = {
  penpals: PENPAL_COLUMNS,
  letters: LETTER_COLUMNS,
  settings: ['key', 'value'],
} as const;

type TabName = keyof typeof TABS;

const range = (tab: TabName, cells = '') =>
  encodeURIComponent(cells ? `${tab}!${cells}` : tab);

export class SheetsAdapter implements StorageAdapter {
  // Looked up once, then reused by every call
  private spreadsheetId: Promise<string> | null = null;

  private getSpreadsheetId(): Promise<string> {
    this.spreadsheetId ??= findOrCreateSpreadsheet().catch((error: unknown) => {
      this.spreadsheetId = null; // Let the next call try again
      throw error;
    });
    return this.spreadsheetId;
  }

  async loadAll(): Promise<LoadedData> {
    const id = await this.getSpreadsheetId();
    // Both tabs in one request
    const { valueRanges } = await googleFetch<{
      valueRanges: { values?: string[][] }[];
    }>(
      `${SHEETS_API}/${id}/values:batchGet?ranges=${range('penpals')}&ranges=${range('letters')}`,
    );

    const penpals = parseRows(valueRanges[0]?.values ?? [], penpalSchema);
    const letters = parseRows(valueRanges[1]?.values ?? [], letterSchema);
    return {
      penpals: penpals.items,
      letters: letters.items,
      skippedRows: penpals.skipped + letters.skipped,
    };
  }

  async addPenpal(penpal: Penpal): Promise<void> {
    const id = await this.getSpreadsheetId();
    await googleFetch(
      `${SHEETS_API}/${id}/values/${range('penpals', 'A1')}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
      { method: 'POST', body: { values: [toRow(penpal, PENPAL_COLUMNS)] } },
    );
  }

  async addLetters(letters: Letter[]): Promise<void> {
    if (letters.length === 0) return;
    const id = await this.getSpreadsheetId();
    // One append with every row, in the order given
    await googleFetch(
      `${SHEETS_API}/${id}/values/${range('letters', 'A1')}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
      {
        method: 'POST',
        body: {
          values: letters.map((letter) => toRow(letter, LETTER_COLUMNS)),
        },
      },
    );
  }

  async updateLetter(letter: Letter): Promise<void> {
    const id = await this.getSpreadsheetId();
    // Rows can be moved or sorted by hand, so the row is looked up by id
    // each time rather than remembered
    const values = await readTab(id, 'letters');
    const index = findRowIndex(values, letter.id);
    if (index === null) {
      throw new NotFoundError(`No letter with id ${letter.id}`);
    }
    // Only that row, its cells in the sheet's own column order
    await googleFetch(
      `${SHEETS_API}/${id}/values/${range('letters', `A${index + 1}`)}?valueInputOption=RAW`,
      {
        method: 'PUT',
        body: { values: [toRowByHeader(letter, values[0] ?? [])] },
      },
    );
  }

  async deleteLetter(letterId: string): Promise<void> {
    const id = await this.getSpreadsheetId();
    // Deleting a row needs the tab's numeric id, not its name. Both
    // lookups at once.
    const [values, tabId] = await Promise.all([
      readTab(id, 'letters'),
      getTabId(id, 'letters'),
    ]);
    const index = findRowIndex(values, letterId);
    if (index === null) return; // Gone already
    // Removes the whole row: the rows below move up, leaving no gap
    await googleFetch(`${SHEETS_API}/${id}:batchUpdate`, {
      method: 'POST',
      body: {
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId: tabId,
                dimension: 'ROWS',
                startIndex: index, // 0-based, the end not included
                endIndex: index + 1,
              },
            },
          },
        ],
      },
    });
  }
}

// Every row of a tab, header row first
async function readTab(spreadsheetId: string, tab: TabName) {
  const { values = [] } = await googleFetch<{ values?: string[][] }>(
    `${SHEETS_API}/${spreadsheetId}/values/${range(tab)}`,
  );
  return values;
}

// A tab's numeric id (sheetId), which requests that change the sheet's
// structure use instead of its name
async function getTabId(spreadsheetId: string, tab: TabName) {
  const { sheets } = await googleFetch<{
    sheets: { properties: { sheetId: number; title: string } }[];
  }>(`${SHEETS_API}/${spreadsheetId}?fields=sheets.properties(sheetId,title)`);
  const found = sheets.find((sheet) => sheet.properties.title === tab);
  if (!found) throw new NotFoundError(`No ${tab} tab`);
  return found.properties.sheetId;
}

async function findOrCreateSpreadsheet(): Promise<string> {
  return (await findSpreadsheet()) ?? (await createSpreadsheet());
}

// The app's spreadsheet, if it made one before. Oldest first, so the same
// one is picked even if the user copied it.
async function findSpreadsheet(): Promise<string | null> {
  const q = [
    `name = '${SPREADSHEET_NAME}'`,
    `mimeType = 'application/vnd.google-apps.spreadsheet'`,
    'trashed = false',
  ].join(' and ');
  const { files } = await googleFetch<{ files: { id: string }[] }>(
    `${DRIVE_API}?q=${encodeURIComponent(q)}&orderBy=createdTime&fields=files(id)`,
  );
  return files[0]?.id ?? null;
}

async function createSpreadsheet(): Promise<string> {
  const tabs = Object.keys(TABS) as TabName[];
  const { spreadsheetId } = await googleFetch<{ spreadsheetId: string }>(
    SHEETS_API,
    {
      method: 'POST',
      body: {
        properties: { title: SPREADSHEET_NAME },
        sheets: tabs.map((title) => ({ properties: { title } })),
      },
    },
  );

  // Header rows, and the data format version, in one request.
  // RAW keeps values exactly as sent (no guessing dates or numbers).
  await googleFetch(`${SHEETS_API}/${spreadsheetId}/values:batchUpdate`, {
    method: 'POST',
    body: {
      valueInputOption: 'RAW',
      data: [
        { range: 'penpals!A1', values: [TABS.penpals] },
        { range: 'letters!A1', values: [TABS.letters] },
        {
          range: 'settings!A1',
          values: [TABS.settings, ['schemaVersion', SCHEMA_VERSION]],
        },
      ],
    },
  });

  return spreadsheetId;
}
