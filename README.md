# Cove

Cove is a customer-support chat app with an AI assistant. A customer signs in,
starts a conversation, attaches screenshots or files, and gets a reply that
streams in word by word. A knowledge-base panel suggests help articles for the
conversation.

## Architecture

```
  Browser
    │
    ▼
  apps/web ─────────────── Next.js 16, React 19, Redux Toolkit + RTK Query
    │  fetch /api, with a session cookie
    │  (or MSW answers in the browser, with mock data)
    ▼
  apps/web passes /api on ─ a rewrite in next.config.ts
    │
    ▼
  apps/api ─────────────── Express 5, Mongoose 9
    │               │
    ▼               ▼
  MongoDB         Groq
  data, sessions  AI replies, streamed back to the browser
  and files       with Server-Sent Events
  (GridFS)
```

- **apps/web** is the app people see. Server data (conversations, messages,
  articles, the session) goes through RTK Query. Client-only state (theme,
  sidebar, drafts) lives in Redux slices. Components only take props; hooks in
  `hooks/` are the only place that talks to the store.
- **apps/api** is a JSON API under `/api`. The browser never calls it
  directly: it calls the web app's own `/api`, which passes requests on, so
  the session cookie stays on one site and the API needs no CORS. It signs customers in with a
  password or Google, stores conversations and attachments in MongoDB, and
  asks Groq for replies, which it streams back and saves.
- **packages/shared-types** holds the types both apps use, so the web app and
  the API agree on every request and response.
- **packages/seed-data** holds the sample articles, the demo account and its
  conversations. The mock API serves them, and the API's seed command writes
  them to the database.

The web app can run on its own: with mock data on, [MSW](https://mswjs.io)
answers every `/api` request in the browser, so no API or database is needed.

## Directory structure

```
cove/
├── apps/
│   ├── web/                 the Next.js app
│   │   ├── app/             routes: (auth) sign-in and sign-up, (chat) the app
│   │   ├── components/      presentational components; ui/ holds shadcn/ui
│   │   ├── hooks/           facade hooks over the store
│   │   ├── lib/store/       the Redux store, RTK Query API and slices
│   │   ├── mocks/           the mock API (MSW handlers)
│   │   ├── styles/          design tokens as CSS custom properties
│   │   └── e2e/             Playwright tests, with axe accessibility checks
│   └── api/                 the Express API
│       └── src/
│           ├── routes/      auth, conversations, messages, articles, attachments
│           ├── models/      Mongoose models
│           ├── auth/        passwords, Google sign-in, sessions, rate limits
│           ├── ai/          Groq replies and their rate limit
│           ├── attachments/ file storage in GridFS
│           └── scripts/     the seed command
├── packages/
│   ├── shared-types/        types shared by web and API
│   └── seed-data/           sample articles, demo account and conversations
└── .github/workflows/       CI: checks, tests, Playwright and SonarQube Cloud
```

## Running it

You need Node.js 24 (see `.nvmrc`) and pnpm 12:

```sh
corepack enable
pnpm install
```

### With mock data (no setup)

```sh
pnpm --filter web dev
```

Open http://localhost:3000 and sign in with the demo account,
`aram@cove.app` / `cove-demo`. Everything runs in the browser; replies and
files are mocked.

### With the real API

1. Create `apps/api/.env` from the example and fill in `MONGODB_URI` with a
   MongoDB connection string. A free [MongoDB Atlas](https://www.mongodb.com/atlas)
   cluster works.

   ```sh
   cp apps/api/.env.example apps/api/.env
   ```

   For AI replies, add a free `GROQ_API_KEY` from
   [console.groq.com](https://console.groq.com). For Google sign-in, add
   `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` (see the comments in the
   example file).

2. Fill the database with the sample articles and the demo account:

   ```sh
   pnpm --filter api seed
   ```

3. Tell the web app to use the API by creating `apps/web/.env.local`:

   ```sh
   NEXT_PUBLIC_USE_MOCK_DATA=false
   # Only for Google sign-in: the same client id as in apps/api/.env.
   NEXT_PUBLIC_GOOGLE_CLIENT_ID=
   ```

4. Run both apps:

   ```sh
   pnpm dev
   ```

   Open http://localhost:3000. The web app passes `/api` requests on to the
   API at http://localhost:4000 (set `API_ORIGIN` when the API runs
   elsewhere).

`.env` and `.env.local` are not committed, so keys stay on your machine. The
committed `apps/web/.env.development` and `.env.production` hold only public
defaults.

## Deploying

Both apps run on [Vercel](https://vercel.com), as two projects from this
repository:

| Project | Root directory | Build | Environment variables |
|---|---|---|---|
| API | `apps/api` | `pnpm build` writes `.vercel/output`: the API bundled into one Node.js function | `MONGODB_URI`, `GROQ_API_KEY`, optional `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` |
| Web | `apps/web` | Next.js, as Vercel detects it | `API_ORIGIN` (the API project's URL), optional `NEXT_PUBLIC_GOOGLE_CLIENT_ID` |

- The browser only talks to the web project, which passes `/api` on to the
  API project. Vercel passes on the visitor's address and replaces any the
  visitor sent, so the default `TRUST_PROXY` is right there.
- Set each project's root directory and Node.js 24 in its settings; the web
  project's `vercel.json` says it's a Next.js app.
- Vercel takes requests of up to 4.5 MB, so attachments are limited to 4 MB.
- MongoDB Atlas must accept connections from anywhere (`0.0.0.0/0` under
  Network Access), as Vercel's addresses change.
- For Google sign-in, add the web project's address to the OAuth client's
  authorised JavaScript origins.

## Checks

```sh
pnpm check       # formatting, lint, types and unit tests
pnpm test:e2e    # Playwright, with axe accessibility checks
pnpm build       # production build
```

Git hooks run `pnpm check` before each commit and add the build before each
push. CI runs all of them, plus SonarQube Cloud, on every pull request.
