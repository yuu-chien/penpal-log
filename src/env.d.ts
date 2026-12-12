// Environment variables the app reads through import.meta.env.
// Set them in .env.local (see .env.example).
interface ImportMetaEnv {
  readonly VITE_GOOGLE_CLIENT_ID: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
