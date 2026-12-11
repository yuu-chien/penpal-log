/**
 * 技術驗證用：Google 登入 + Sheets / Drive API
 *
 * 整體流程：
 * 1. 載入 Google Identity Services（GIS）的腳本
 * 2. 使用者點按鈕 → 跳出 Google 登入／授權視窗 → 拿到「存取權杖」（access token）
 * 3. 帶著權杖，用 fetch 呼叫 Google 的 REST API（不需要任何 SDK）
 *
 * 這裡沒有後端：權杖只存在瀏覽器的記憶體裡，資料直接在
 * 「使用者的瀏覽器」和「使用者的 Google 帳號」之間往返。
 */

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

/** 只申請 drive.file：App 只能存取「它自己建立的檔案」 */
const SCOPE = 'https://www.googleapis.com/auth/drive.file';

const GIS_SRC = 'https://accounts.google.com/gsi/client';

// ---------------------------------------------------------------------------
// GIS 的最小型別宣告
// （正式開發可改裝 @types/google.accounts，這裡只宣告用得到的部分）
// ---------------------------------------------------------------------------

interface TokenResponse {
  access_token: string;
  expires_in: number; // 幾秒後過期，通常是 3599（約一小時）
  scope: string;
  error?: string;
  error_description?: string;
}

interface TokenClient {
  requestAccessToken(overrides?: { prompt?: string }): void;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient(config: {
            client_id: string;
            scope: string;
            callback: (response: TokenResponse) => void;
            error_callback?: (error: {
              type: string;
              message?: string;
            }) => void;
          }): TokenClient;
          hasGrantedAllScopes(
            response: TokenResponse,
            ...scopes: string[]
          ): boolean;
        };
      };
    };
  }
}

// ---------------------------------------------------------------------------
// 1. 載入 GIS 腳本
// ---------------------------------------------------------------------------

let scriptPromise: Promise<void> | null = null;

/** 動態插入 <script>，只會載入一次。請在畫面一出現時就呼叫（見 App.tsx 的 useEffect） */
export function loadGis(): Promise<void> {
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = GIS_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null; // 允許之後重試
      reject(new Error('無法載入 Google 登入元件，請檢查網路'));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

// ---------------------------------------------------------------------------
// 2. 取得存取權杖
// ---------------------------------------------------------------------------

export interface AccessToken {
  value: string;
  /** 過期的時間點（毫秒時間戳記） */
  expiresAt: number;
}

let tokenClient: TokenClient | null = null;

/**
 * GIS 是用 callback 回傳結果，這裡把它包成 Promise 比較好用。
 * pending 記住「正在等結果的那一次請求」。
 */
let pending: {
  resolve: (token: AccessToken) => void;
  reject: (error: Error) => void;
} | null = null;

function getTokenClient(): TokenClient {
  if (tokenClient) return tokenClient;

  const oauth2 = window.google?.accounts.oauth2;
  if (!oauth2) throw new Error('Google 登入元件尚未載入');
  if (!CLIENT_ID)
    throw new Error('缺少 VITE_GOOGLE_CLIENT_ID，請檢查 .env.local');

  tokenClient = oauth2.initTokenClient({
    client_id: CLIENT_ID,
    scope: SCOPE,

    // 使用者完成（或拒絕）授權後會呼叫這裡
    callback: (response) => {
      const current = pending;
      pending = null;
      if (!current) return;

      if (response.error) {
        current.reject(
          new Error(`${response.error}：${response.error_description ?? ''}`),
        );
        return;
      }
      // 新版授權畫面可以讓使用者「取消勾選」個別權限，所以要再確認一次
      if (!oauth2.hasGrantedAllScopes(response, SCOPE)) {
        current.reject(
          new Error('沒有取得雲端硬碟權限：授權時請勾選雲端硬碟的選項'),
        );
        return;
      }
      current.resolve({
        value: response.access_token,
        expiresAt: Date.now() + response.expires_in * 1000,
      });
    },

    // 彈出視窗被擋、使用者直接關掉視窗等狀況
    error_callback: (error) => {
      const current = pending;
      pending = null;
      current?.reject(new Error(`登入視窗錯誤：${error.type}`));
    },
  });
  return tokenClient;
}

/**
 * 跳出 Google 授權視窗並取得權杖。
 *
 * ⚠️ 必須在「使用者點擊」的事件處理中直接呼叫，
 * 否則瀏覽器會把彈出視窗當成廣告擋掉。
 */
export function requestAccessToken(): Promise<AccessToken> {
  return new Promise((resolve, reject) => {
    pending = { resolve, reject };
    try {
      getTokenClient().requestAccessToken();
    } catch (error) {
      pending = null;
      reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
}

// ---------------------------------------------------------------------------
// 3. 呼叫 Google API 的共用函式
// ---------------------------------------------------------------------------

export class GoogleApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function api<T>(
  token: AccessToken,
  url: string,
  init: RequestInit = {},
): Promise<T> {
  // 權杖在本機就已經過期的話，不用浪費一次請求
  if (Date.now() >= token.expiresAt) {
    throw new GoogleApiError(401, '存取權杖已過期，請重新登入');
  }

  const response = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token.value}`,
      'Content-Type': 'application/json',
      ...init.headers,
    },
  });

  if (!response.ok) {
    // Google 的錯誤內容是 JSON，直接整段顯示出來方便除錯
    const body = await response.text();
    throw new GoogleApiError(
      response.status,
      `HTTP ${response.status}：${body}`,
    );
  }
  return (await response.json()) as T;
}

// ---------------------------------------------------------------------------
// 4. 試算表操作
// ---------------------------------------------------------------------------

/** 測試用的檔名和分頁名稱，跟之後正式的試算表分開 */
const SPREADSHEET_TITLE = 'penpal-log-test';
const SHEET = 'test';
const HEADER = ['id', 'note', 'date', 'createdAt'];

const SHEETS_API = 'https://sheets.googleapis.com/v4/spreadsheets';
const DRIVE_API = 'https://www.googleapis.com/drive/v3/files';

/** 把 "test!A1" 這種範圍轉成網址可用的格式 */
const range = (a1: string) => encodeURIComponent(`${SHEET}!${a1}`);

/**
 * 用 Drive API 找之前建立過的測試試算表。
 *
 * 驗證重點：在 drive.file 權限下，搜尋只會找到「這個 App 建立的檔案」。
 * 就算你的雲端硬碟裡有其他同名檔案，也不會被找到。
 */
export async function findSpreadsheet(
  token: AccessToken,
): Promise<string | null> {
  const q = [
    `name = '${SPREADSHEET_TITLE}'`,
    `mimeType = 'application/vnd.google-apps.spreadsheet'`,
    'trashed = false',
  ].join(' and ');
  const url = `${DRIVE_API}?q=${encodeURIComponent(q)}&fields=files(id,name)`;
  const data = await api<{ files: { id: string; name: string }[] }>(token, url);
  return data.files[0]?.id ?? null;
}

/**
 * 建立新的試算表，並寫入標題列。
 *
 * 驗證重點：只有 drive.file 權限時，能不能用 Sheets API 建立和寫入試算表。
 */
export async function createSpreadsheet(token: AccessToken): Promise<string> {
  const created = await api<{ spreadsheetId: string }>(token, SHEETS_API, {
    method: 'POST',
    body: JSON.stringify({
      properties: { title: SPREADSHEET_TITLE },
      sheets: [{ properties: { title: SHEET } }],
    }),
  });

  await api(
    token,
    `${SHEETS_API}/${created.spreadsheetId}/values/${range('A1:D1')}?valueInputOption=RAW`,
    {
      method: 'PUT',
      body: JSON.stringify({ values: [HEADER] }),
    },
  );

  return created.spreadsheetId;
}

/**
 * 在最後面新增一列。
 *
 * valueInputOption=RAW：照原樣存成文字。
 * 如果改成 USER_ENTERED，"2026-12-11" 會被試算表自動轉成日期格式，
 * 讀回來的樣子可能會跟寫進去的不一樣。可以兩種都試試看。
 */
export async function appendRow(
  token: AccessToken,
  spreadsheetId: string,
  row: string[],
): Promise<void> {
  await api(
    token,
    `${SHEETS_API}/${spreadsheetId}/values/${range('A1')}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    { method: 'POST', body: JSON.stringify({ values: [row] }) },
  );
}

/** 讀取整張分頁（第一列是標題）。空的儲存格在回傳結果中會被省略。 */
export async function readRows(
  token: AccessToken,
  spreadsheetId: string,
): Promise<string[][]> {
  const data = await api<{ values?: string[][] }>(
    token,
    `${SHEETS_API}/${spreadsheetId}/values/${range('A:D')}`,
  );
  return data.values ?? [];
}
