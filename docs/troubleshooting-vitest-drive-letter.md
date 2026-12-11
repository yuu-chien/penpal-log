# 排錯紀錄：Windows 磁碟代號大小寫導致 Vitest 全部失敗

> 2026-12-11，建立專案骨架第 3 步（Vitest + Testing Library）時遇到。

## 症狀

執行 `npm test` 時，每個測試檔都失敗，一個測試都沒有執行（`Tests  no tests`）。錯誤訊息會是下列其中一種：

```
Error: Vitest failed to find the current suite. One of the following is possible:
- "vitest" is imported directly without running "vitest" command
...
 ❯ src/test/setup.ts:8:1
      8| afterEach(() => {
```

```
TypeError: Cannot read properties of undefined (reading 'config')
 ❯ src/App.test.tsx:6:1
      6| describe('App', () => {
```

連最簡單的 `expect(1).toBe(1)` 也會失敗。

## 原因

**終端機的工作目錄是小寫磁碟代號 `c:\...`，Vitest 內部卻把路徑轉成大寫 `C:/...`。**

Windows 的檔案系統不分大小寫，但 Node.js 會用「路徑字串」判斷兩個模組是不是同一個。在這個情況下：

1. 執行測試的 Vitest 執行器，從 `C:/.../node_modules/vitest/...` 載入
2. 測試檔裡的 `import { describe } from 'vitest'`，卻是從 `c:/.../node_modules/vitest/...` 載入
3. 兩個路徑字串不同，Node.js 把它們當成**兩份不同的 Vitest**
4. 測試檔呼叫的 `describe`、`afterEach` 屬於沒在執行的那一份，所以找不到目前的 suite

VS Code 以小寫路徑開啟資料夾時（例如從 `c:\Chien\...` 開啟），內建終端機的工作目錄就會是小寫的 `c:`。

## 排查過程

| 嘗試                                                                 | 結果                 | 結論                         |
| -------------------------------------------------------------------- | -------------------- | ---------------------------- |
| 檢查 `vitest.config.ts` 匯入 `vite.config` 的寫法，補上 `.ts` 副檔名 | 仍失敗               | 修掉了一個警告，但不是主因   |
| `npm ls vitest` 檢查是否裝了兩份                                     | 只有一份             | 不是重複安裝                 |
| 拿掉 setup 檔裡的 `afterEach`                                        | 換成 `describe` 出錯 | 不是 setup 檔的問題          |
| 用不合併 `vite.config.ts` 的最小設定                                 | 仍失敗               | 不是設定合併的問題           |
| 拿掉 jsdom、React plugin，只測 `expect(1).toBe(1)`                   | 仍失敗               | 問題在 Vitest 本身的執行環境 |
| 注意到輸出的 `RUN  v5.1.2 C:/...` 是大寫，終端機卻在 `c:\...`        | —                    | 懷疑路徑大小寫               |
| **在大寫 `C:\` 路徑下執行**                                          | **全部通過**         | 確認原因                     |

## 解法

在大寫磁碟代號的路徑下執行測試即可，專案設定不需要修改。

**Git Bash／cmder**

```bash
cd /C/Chien/personal/repo/penpal-log
npm test
```

**PowerShell**

```powershell
Set-Location 'C:\Chien\personal\repo\penpal-log'
npm test
```

**VS Code（長久之計）**：關閉資料夾，再用「檔案 → 開啟資料夾」重新開啟，並確認路徑是大寫的 `C:\Chien\personal\repo\penpal-log`。之後內建終端機的工作目錄就會是大寫。

## 檢查方式

不確定目前路徑是大寫還是小寫時：

```bash
node -e "console.log(process.cwd())"
# C:\Chien\...  → 正常
# c:\Chien\...  → 會出錯
```

在 Git Bash 也可以直接看 `pwd`：`/C/Chien/...` 正常，`/c/Chien/...` 會出錯。

## 不受影響的地方

- `npm run dev`、`npm run build`、`npm run lint`、`npm run typecheck` 都正常
- GitHub Actions 在 Linux 上執行，沒有磁碟代號，不會遇到這個問題
- husky 的 pre-commit 只跑 ESLint 和 Prettier，不跑測試
