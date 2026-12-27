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

// drive.file only shows files the app created, so finding its spreadsheet by
// name is safe.

export const SPREADSHEET_NAME = 'penpal-log';
export const SCHEMA_VERSION = 1;

const SHEETS_API = 'https://sheets.googleapis.com/v4/spreadsheets';
const DRIVE_API = 'https://www.googleapis.com/drive/v3/files';

// The app finds data by tab name, so names are codes, not translated
const TABS = {
  penpals: PENPAL_COLUMNS,
  letters: LETTER_COLUMNS,
  settings: ['key', 'value'],
} as const;

type TabName = keyof typeof TABS;

const range = (tab: TabName, cells = '') =>
  encodeURIComponent(cells ? `${tab}!${cells}` : tab);

export class SheetsAdapter implements StorageAdapter {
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
    const header = await ensureColumns(
      id,
      'letters',
      await readTab(id, 'letters'),
    );
    await googleFetch(
      `${SHEETS_API}/${id}/values/${range('letters', 'A1')}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
      {
        method: 'POST',
        body: {
          values: letters.map((letter) => toRowByHeader(letter, header)),
        },
      },
    );
  }

  updatePenpal(penpal: Penpal): Promise<void> {
    return this.updateRow('penpals', penpal);
  }

  updateLetter(letter: Letter): Promise<void> {
    return this.updateRow('letters', letter);
  }

  private async updateRow(
    tab: 'penpals' | 'letters',
    item: Penpal | Letter,
  ): Promise<void> {
    const id = await this.getSpreadsheetId();
    // Rows can be moved or sorted by hand, so look the row up each time
    const values = await readTab(id, tab);
    const index = findRowIndex(values, item.id);
    if (index === null) {
      throw new NotFoundError(`No row in ${tab} with id ${item.id}`);
    }
    const header = await ensureColumns(id, tab, values);
    await googleFetch(
      `${SHEETS_API}/${id}/values/${range(tab, `A${index + 1}`)}?valueInputOption=RAW`,
      {
        method: 'PUT',
        body: { values: [toRowByHeader(item, header)] },
      },
    );
  }

  async deleteLetter(letterId: string): Promise<void> {
    const id = await this.getSpreadsheetId();
    // deleteDimension needs the tab's numeric sheetId, not its name
    const [values, tabId] = await Promise.all([
      readTab(id, 'letters'),
      getTabId(id, 'letters'),
    ]);
    const index = findRowIndex(values, letterId);
    if (index === null) return; // Gone already
    await googleFetch(`${SHEETS_API}/${id}:batchUpdate`, {
      method: 'POST',
      body: {
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId: tabId,
                dimension: 'ROWS',
                startIndex: index, // 0-based, end exclusive
                endIndex: index + 1,
              },
            },
          },
        ],
      },
    });
  }
}

async function readTab(spreadsheetId: string, tab: TabName) {
  const { values = [] } = await googleFetch<{ values?: string[][] }>(
    `${SHEETS_API}/${spreadsheetId}/values/${range(tab)}`,
  );
  return values;
}

// Sheets made before a column existed lack it, and writing by header would drop its
// value. Added past every used cell, so nothing the user wrote ends up under it.
async function ensureColumns(
  spreadsheetId: string,
  tab: TabName,
  values: string[][],
): Promise<string[]> {
  const header = values[0] ?? [];
  const names = header.map((name) => name.trim());
  const columns: readonly string[] = TABS[tab];
  const missing = columns.filter((column) => !names.includes(column));
  if (missing.length === 0) return header;

  const width = values.reduce((max, row) => Math.max(max, row.length), 0);
  await googleFetch(
    `${SHEETS_API}/${spreadsheetId}/values/${range(tab, 'A1')}?valueInputOption=RAW`,
    {
      method: 'PUT',
      // null leaves a cell as it is
      body: { values: [[...Array<null>(width).fill(null), ...missing]] },
    },
  );
  return [
    ...header,
    ...Array<string>(width - header.length).fill(''),
    ...missing,
  ];
}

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

// Oldest first, so the same one is picked even if the user copied it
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

  // RAW keeps values exactly as sent (no guessing dates or numbers)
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
