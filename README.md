# penpal-log

A PWA for keeping track of letters exchanged with pen pals: log the letters you receive and send, and see at a glance who you still owe a reply.

There is no backend. Each user's data lives in a Google Sheets spreadsheet in **their own** Google Drive. The app only requests the `drive.file` scope, so it can access only the file it created.

> 🚧 Work in progress.

## Development

Requirements: Node.js 24 (see `.nvmrc`).

```bash
npm install
cp .env.example .env.local   # then fill in your Google OAuth Client ID
npm run dev
```

The app runs at `http://localhost:5173`. That origin must be listed under "Authorized JavaScript origins" in your Google OAuth client.

## License

[MIT](./LICENSE)
