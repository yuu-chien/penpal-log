/// <reference types="vite/client" />

// 讓 TypeScript 知道 import.meta.env 裡有哪些環境變數
interface ImportMetaEnv {
  readonly VITE_GOOGLE_CLIENT_ID: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
