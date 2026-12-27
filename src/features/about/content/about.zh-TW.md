# 關於 PenpalLog

PenpalLog 是一個記錄實體信件往來的小工具。

起源於 Threads（以下簡稱脆）的「筆友計劃」標籤。在與脆上認識的筆友們開始交流後，逐漸有了整理信件、追蹤往來進度的需求，於是有了 PenpalLog。

我認為，每一封信都是一個私密的小世界。因此，設計之初便決定不使用自己的伺服器儲存使用者資料，而是讓每個人的資料都保存在自己的 Google 雲端硬碟中，讓書信紀錄保有更多自主性與隱私。

## 可以做什麼

- **記錄信件：** 記錄每封信收到或寄出的日期、信件種類，也可以留下摘要與備註。
- **追蹤待回覆信件：** 尚未回覆的信件旁會出現一隻小鳥作為提示，也可以透過搜尋條件快速找出待回覆的信件。
- **整理筆友資料：** 保存筆友的地址、社群帳號與備註，並隨時查看與每位筆友的往來紀錄。

## 開始使用

1. 使用 Google 帳戶登入，並授權 PenpalLog 存取由它建立的試算表。
2. 新增第一位筆友。
3. 開始記錄你們往來的每一封信。

**登入注意事項**

目前登入狀態約 1 小時後會失效，而且重新整理頁面後也需要重新登入，請留意這點。

## 資料存在哪裡

- 第一次登入時，PenpalLog 會在你的 Google 雲端硬碟中建立一份名為 `penpal-log` 的 Google 試算表，之後所有筆友資料與信件紀錄都會儲存在這份試算表中。

- PenpalLog 沒有自己的後端伺服器，開發者也無法透過 PenpalLog 讀取你的個人資料。

- 你可以隨時直接開啟這份試算表查看或備份資料。不過，為了讓 PenpalLog 能夠正常辨識資料，請不要自行更改**檔案名稱、工作表分頁名稱，以及第一列的欄位名稱**。

關於資料存取方式與隱私保護，詳細說明請參閱[隱私權政策](/privacy)。

## 開放原始碼

PenpalLog 以 MIT License 授權公開原始碼，任何人都可以免費使用，也歡迎自行修改或架設屬於自己的版本。

- [PenpalLog Repository（GitHub）](https://github.com/yuu-chien/penpal-log)

這個專案在開發過程中使用 Claude 輔助，並使用多種開源套件製作。

- 圖示來自 [Lucide](https://lucide.dev)。
- 登入畫面的[插圖](https://unsplash.com/illustrations/stack-of-envelopes-with-red-ribbon-AuCnyxUfINQ)由 [Alghozy](https://unsplash.com/@artgho) 創作，來自 Unsplash。

## 問題與建議

如果遇到問題，或有任何功能建議，歡迎到 [GitHub Issues](https://github.com/yuu-chien/penpal-log/issues) 提出。

請注意，GitHub Issues 的內容是公開的，請勿填寫你或筆友的姓名、地址、社群帳號等個人資料，以免洩漏隱私。
