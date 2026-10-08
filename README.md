# DevOps SQL Academy — web app

The Next.js frontend of DevOps SQL Academy: pages, components and styling, and nothing else. It has no
database and no business logic — every piece of data comes from the API, which is a separate repository.

## Requirements

Node.js 22.18 or newer, and the API running (locally on `http://localhost:4000`).

## Install and run

```bash
npm install
npm run dev     # http://localhost:3000
```

The API's address comes from `BACKEND_URL` (default `http://localhost:4000`). To point somewhere else, copy
`.env.example` to `.env` and change it.

| Script | Does |
|--------|------|
| `npm run dev` | development server on :3000 |
| `npm run build` / `npm start` | production build, then serve it |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run test:e2e` | Playwright walk-through of the whole learning flow (needs the API running; starts this app if it isn't) |

The first time you run the browser tests: `npx playwright install chromium`.

## How it talks to the API

- The browser only ever talks to this app. `/api/*` is proxied to `BACKEND_URL` by a rewrite in
  `next.config.ts`, so the session cookie stays first-party and the API's Origin check stays strict — no CORS.
- Server components call the API directly (`src/lib/api.ts`), forwarding the cookie.
- `src/lib/types.ts` is this app's copy of the API's response shapes. When an endpoint changes shape in the
  API repository, update it here too.
- The API must have this app's public address as its `APP_URL`, or it refuses sign-ins and answers.

## Deploying to Vercel

1. Import this repository; Vercel detects Next.js.
2. Add the environment variable `BACKEND_URL` = the API's public address, e.g. `https://your-api.onrender.com`,
   with no trailing slash. Set it before the first deploy: the `/api` proxy is built with it.
3. Deploy, then set the API's `APP_URL` to this app's address (e.g. `https://your-app.vercel.app`).

The character images in `public/assets/baki/` are artwork you supplied — keep the repository private if you
don't have the rights to share them.

## Keyboard

| | |
|---|---|
| `Ctrl/Cmd + Shift + F` | focus mode (hides everything but the lesson; a faint **Exit focus** button stays, for touch devices) |
| `Ctrl/Cmd + Enter` | run the query |
| `Ctrl/Cmd + Shift + Enter` | submit the answer |
| `↑` / `↓` in the terminal | command history |
| `Ctrl + L` | clear the terminal |
