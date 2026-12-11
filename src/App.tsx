/**
 * 技術驗證畫面：依序按下四個按鈕，確認整條路走得通
 *   1. 登入 Google
 *   2. 找到或建立測試試算表
 *   3. 寫入一列
 *   4. 讀回來顯示
 *
 * 這是驗證用的程式，畫面刻意做得很陽春，不會保留到正式版本。
 */
import { useEffect, useState } from 'react';
import {
  GoogleApiError,
  appendRow,
  createSpreadsheet,
  findSpreadsheet,
  loadGis,
  readRows,
  requestAccessToken,
} from './spike/google';
import type { AccessToken } from './spike/google';

/** 取「本地」日期。不能用 toISOString()，那是 UTC，台灣早上 8 點前會變成昨天 */
function localDate(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export default function App() {
  const [gisReady, setGisReady] = useState(false);
  const [token, setToken] = useState<AccessToken | null>(null);
  const [spreadsheetId, setSpreadsheetId] = useState<string | null>(null);
  const [rows, setRows] = useState<string[][]>([]);
  const [busy, setBusy] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);

  const log = (message: string) =>
    setLogs((prev) => [
      `${new Date().toLocaleTimeString()}  ${message}`,
      ...prev,
    ]);

  // 畫面一出現就先載入 GIS，這樣按下登入時才能「同步」跳出視窗
  useEffect(() => {
    loadGis()
      .then(() => setGisReady(true))
      .catch((error: Error) => log(`❌ ${error.message}`));
  }, []);

  /** 統一處理：顯示忙碌狀態、記錄錯誤、權杖失效時清掉 */
  async function run(label: string, task: () => Promise<void>) {
    setBusy(true);
    try {
      await task();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      log(`❌ ${label}失敗：${message}`);
      if (error instanceof GoogleApiError && error.status === 401) {
        setToken(null);
        log('權杖已失效，請重新按「登入 Google」');
      }
    } finally {
      setBusy(false);
    }
  }

  // 注意：這裡不能先 await 別的東西再呼叫 requestAccessToken，
  // 否則就不算「使用者點擊當下」，彈出視窗會被瀏覽器擋掉
  const handleLogin = () =>
    run('登入', async () => {
      const newToken = await requestAccessToken();
      setToken(newToken);
      const minutes = Math.round((newToken.expiresAt - Date.now()) / 60000);
      log(`✅ 登入成功，權杖約 ${minutes} 分鐘後過期`);
    });

  const handleFindOrCreate = () =>
    run('找到或建立試算表', async () => {
      if (!token) return;
      const existing = await findSpreadsheet(token);
      if (existing) {
        setSpreadsheetId(existing);
        log(`✅ 找到既有的測試試算表：${existing}`);
        return;
      }
      const created = await createSpreadsheet(token);
      setSpreadsheetId(created);
      log(`✅ 建立了新的測試試算表：${created}`);
    });

  const handleAppend = () =>
    run('寫入', async () => {
      if (!token || !spreadsheetId) return;
      const row = [
        crypto.randomUUID(),
        'hello penpal',
        localDate(),
        new Date().toISOString(),
      ];
      await appendRow(token, spreadsheetId, row);
      log(`✅ 寫入一列：${row.join(' | ')}`);
    });

  const handleRead = () =>
    run('讀取', async () => {
      if (!token || !spreadsheetId) return;
      const data = await readRows(token, spreadsheetId);
      setRows(data);
      log(`✅ 讀回 ${Math.max(data.length - 1, 0)} 列資料（不含標題）`);
    });

  return (
    <main
      style={{
        maxWidth: 720,
        margin: '0 auto',
        padding: 16,
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      <h1>penpal-log 技術驗證</h1>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button onClick={handleLogin} disabled={!gisReady || busy}>
          1. 登入 Google
        </button>
        <button onClick={handleFindOrCreate} disabled={!token || busy}>
          2. 找到或建立試算表
        </button>
        <button
          onClick={handleAppend}
          disabled={!token || !spreadsheetId || busy}
        >
          3. 寫入一列
        </button>
        <button
          onClick={handleRead}
          disabled={!token || !spreadsheetId || busy}
        >
          4. 讀取
        </button>
      </div>

      {spreadsheetId && (
        <p>
          <a
            href={`https://docs.google.com/spreadsheets/d/${spreadsheetId}`}
            target="_blank"
            rel="noreferrer"
          >
            在 Google 試算表中開啟
          </a>
        </p>
      )}

      {rows.length > 0 && (
        <table
          style={{ borderCollapse: 'collapse', marginTop: 16, width: '100%' }}
        >
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} style={{ fontWeight: i === 0 ? 'bold' : 'normal' }}>
                {row.map((cell, j) => (
                  // React 預設會跳脫文字，不會有 XSS 問題（不要改用 dangerouslySetInnerHTML）
                  <td key={j} style={{ border: '1px solid #ccc', padding: 4 }}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2>紀錄</h2>
      <pre
        style={{
          background: '#f4f4f4',
          padding: 8,
          whiteSpace: 'pre-wrap',
          fontSize: 13,
        }}
      >
        {logs.join('\n') || '（尚無紀錄）'}
      </pre>
    </main>
  );
}
