# penpal-log

A web app for keeping track of letters exchanged with pen pals: log the letters you receive and send, and see at a glance who you still owe a reply.

There is no backend. Each user's data lives in a Google Sheets spreadsheet in **their own** Google Drive. The app only requests the `drive.file` scope, so it can access only the file it created.

> 🚧 Work in progress.

## Built with

React, TypeScript and Vite, with MUI for the interface, Redux Toolkit for state, React Hook Form and Zod for forms, and react-i18next for translations. Tested with Vitest and Testing Library.

Developed with the help of [Claude](https://claude.com), Anthropic's AI assistant.

## Development

Requirements: Node.js 24 (see `.nvmrc`).

```bash
npm install
cp .env.example .env.local   # then fill in your Google OAuth Client ID
npm run dev
```

The app runs at `http://localhost:5173`. That origin must be listed under "Authorized JavaScript origins" in your Google OAuth client.

## Deployment

Every push to `main` that passes the checks is deployed to GitHub Pages by `.github/workflows/ci.yml`. To deploy your own copy:

1. **Settings → Pages → Build and deployment → Source**: choose "GitHub Actions".
2. **Settings → Secrets and variables → Actions → Variables**: add `VITE_GOOGLE_CLIENT_ID` with your OAuth Client ID. It is a variable rather than a secret because the ID ends up in the built JavaScript anyway.
3. In your Google OAuth client, add `https://<your-user>.github.io` to "Authorized JavaScript origins" (the origin only, without the repository path).

The build is served from `/<repository>/`, set by `base` in `vite.config.ts`. Change it if your repository has another name.

## License

[MIT](./LICENSE)

The illustration on the sign-in page, [Stack of envelopes with red ribbon](https://unsplash.com/illustrations/stack-of-envelopes-with-red-ribbon-AuCnyxUfINQ) by [Alghozy](https://unsplash.com/@artgho) on Unsplash, is used under the [Unsplash License](https://unsplash.com/license), not the MIT License.

The favicon is based on the [Lucide](https://lucide.dev) icon `circle-letter-p`, used under the [ISC License](https://lucide.dev/license); the notice is kept in `public/favicon.svg`.
