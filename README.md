# BrandStudio — Developer README

AI image & video generation platform (the "headshot" project). A public showroom
app where users generate **headshots, ad creatives, UGC videos and chat content**,
backed by a Firebase-powered admin panel, with AI generation served by
[kie.ai](https://kie.ai) (Nano Banana 2 and other models).

This README is the entry point for anyone taking over the project. Each app also
has its own README with deeper detail: [`web/README.md`](web/README.md),
[`admin-panel/README.md`](admin-panel/README.md).

## Repo layout

| Path | What it is |
|---|---|
| `web/` | Public-facing showroom app (landing, dashboard, billing, 4 studios). Read-only on public content; writes only the welcome bonus + generation flow. |
| `admin-panel/` | Back office: users, categories, prompts, AI models, credit packages, generations, transactions, chat sessions, settings. Also owns all Firebase deploy config. |
| `admin-panel/functions/` | Cloud Functions (Node 20) — the only place that calls kie.ai server-side. |
| `example_api.txt` | kie.ai (Nano Banana 2) API reference: create-task + poll-task flow, params, error codes. |
| `todos/` | Planning notes from development ("Apr 25-30 .txt", example prompts image). Historical context, not code. |

## Architecture

```
┌───────────────┐        ┌──────────────────────┐        ┌───────────────────┐
│  web/  :5174  │───────▶│  Firebase            │◀───────│ admin-panel :5173 │
│  showroom     │        │  Auth · Firestore    │        │  back office      │
└──────┬────────┘        │  Storage             │        └────────┬──────────┘
       │                 └──────────┬───────────┘                 │
       │  dev only:                 │                             │
       │  Vite /kie-proxy →         ▼                             │
       └────────────────────▶ Cloud Functions (onCall) ◀───────────┘
                             │  generateHeadshot · chatCompletion
                             ▼
                     ┌───────────────┐
                     │  kie.ai API   │  createTask → poll taskId → resultJson
                     └───────────────┘
```

- **Public content** (`categories`, `prompts`, `credit_packages`, `api_models`,
  `settings`) is read by `web/` and written only from `admin-panel/`.
- **AI calls** go through Cloud Functions so API keys stay server-side
  (except a dev-only `/kie-proxy` in `web/vite.config.ts`).
- **No hosting in `firebase.json`** — the two React apps are static builds
  (`npm run build` → `dist/`) meant for any static host (Vercel, Netlify, etc.).
  Firebase handles Firestore, Storage, and Functions only.

## Tech stack

| Layer | Tech |
|---|---|
| Both apps | React 18, TypeScript, Vite 5, Tailwind CSS 3, react-router-dom v6, TanStack Query v5, Firebase JS SDK v10 |
| Admin extras | shadcn/ui (Radix), TanStack Table, react-hook-form + zod, recharts, sonner |
| Backend | Firestore, Firebase Auth (Google + email/password), Cloud Storage, Cloud Functions v2 (Node 20, firebase-admin 12) |

## Quick start (new machine)

Prereqs: Node 18+ (Functions runtime is Node 20), npm, Firebase CLI
(`npm i -g firebase-tools`), access to the Firebase project, and a kie.ai API key.

### 1. Configure the apps

Copy the Firebase web config (Firebase Console → Project settings → Your apps) into
`web/.env.local` **and** `admin-panel/.env.local`:

```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_KIE_API_KEY=            # web + admin (client-side; see note below)
VITE_IMGBB_KEY=              # imgbb uploads
VITE_MOCK_UPLOAD=            # web only — set true to skip real uploads in dev
VITE_NGROK_URL=              # web only — set when using dev-upload-server (below)
```

`admin-panel/.env.example` is a template; never commit real `.env.local` values.

> ⚠️ **Two Firebase project IDs appear in this repo.** `admin-panel/.firebaserc`
> points `firebase deploy` at **`fir-brandstudio`**, while `.env.example` uses
> **`imagelabs-ai`**. Before deploying anything, confirm in Firebase Console which
> project is live and make sure `.firebaserc` and both `.env.local` files agree.
>
> ⚠️ `VITE_KIE_API_KEY` is compiled into the client bundle. For production,
> prefer routing generation through the Cloud Functions (`generateHeadshot`),
> which reads the key from a Functions secret — the client-side key/`/kie-proxy`
> path is a dev convenience.

### 2. Firebase one-time setup

1. **Auth providers**: Console → Authentication → Sign-in method → enable
   **Google** and **Email/Password**. Add your production domain (and localhost)
   to Authorized domains.
2. **Seed an admin**: create the user in Auth, then in Firestore create the
   document **`adminpanel/{uid}`** (any content, e.g. `{ "role": "admin" }`).
   Presence of that doc is what grants admin-panel access.
3. **Deploy rules & indexes** (from `admin-panel/`):
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes
   ```
   Composite/collection-group indexes live in `firestore.indexes.json`
   (`generations`, `transactions`, `chatSessions`/`messages` collection groups,
   plus composite indexes on `prompts`). If a query throws at runtime, the SDK
   logs a "create index" link to the console — click it once.
4. **Set Function secrets** (used by `generateHeadshot` / `chatCompletion`):
   ```bash
   firebase functions:secrets:set KIE_API_KEY        # kie.ai generation key
   firebase functions:secrets:set TEXT_MODEL_API_KEY # kie.ai text-model key
   ```

### 3. Run locally

```bash
# Terminal 1 — admin panel (http://localhost:5173)
cd admin-panel && npm install && npm run dev

# Terminal 2 — web app (http://localhost:5174, falls back to 5175 if taken)
cd web && npm install && npm run dev
```

**Testing generation without Firebase Storage** (optional, dev only):
```bash
node web/dev-upload-server.mjs   # in-memory file server on :3031
ngrok http 3031                  # expose it publicly
# set VITE_NGROK_URL=https://xxxx.ngrok-free.app in web/.env.local
```
The upload server is in-memory — files vanish on restart.

## Cloud Functions

| Function | Trigger | What it does |
|---|---|---|
| `generateHeadshot` | `onCall`, 300s timeout, secret `KIE_API_KEY` | Validates the `api_models` config, checks the user's credit balance, calls kie.ai (create task → poll), then in one Firestore transaction debits credits, writes a `transactions` spend record, and stores the `generations` doc. |
| `chatCompletion` | `onCall`, secret `TEXT_MODEL_API_KEY` | Chat with t2t models: folds message history into a prompt, create task → poll → extracts text from `resultJson`. |

The kie.ai contract (full details in `example_api.txt`):
`POST {createTaskUrl}` with `{ model: modelKey, input: {...} }` → poll
`{pollUrl}?taskId=...` until `state` is `success`/`fail` → results arrive in
`data.resultJson` as `resultUrls` (images) or `resultObject` (text).
`generateHeadshot` sends both field-name variants (`quality`/`resolution`,
`image_url`/`reference_image_urls`) because models differ on which they accept.

Deploy: `cd admin-panel && firebase deploy --only functions`

## Data model (Firestore)

Top-level collections (written by admin, read publicly when `isActive == true`):

| Collection | Contents |
|---|---|
| `categories` | Style/mood/voice chips for the studios (domain-categorized) |
| `prompts` | Prompt templates with reference images; surfaced in studio template galleries |
| `api_models` | AI model configs: `modelKey`, `modelType` (`i2i`/`t2i`/`i2v`/`t2t`), `createTaskUrl`, `pollUrl`, `creditsByQuality`/`creditsNum` |
| `credit_packages` | Billing tiers (`order asc`) |
| `settings` | Global config, e.g. `settings/global.welcomeBonusCredits` (default 25) |

Per-user collections under `users/{uid}`:

| Subcollection | Notes |
|---|---|
| `generations` | Generation results (`userId`, `model`, `imageUrl`, `isFavorite`, …) |
| `transactions` | Credit ledger — `credits` always a **positive integer**, direction from `type` (`bonus`/`spend`/…) |
| `chatSessions/{id}/messages` | Chat history |

Storage buckets: `/prompts` public read (prompt reference images), `/subjects/{uid}`
owner-only (user uploads), everything else denied — see `admin-panel/storage.rules`.

### Conventions (important for continuity)

- **Field-name contract**: `web/src/types/` and `admin-panel/src/types/` mirror
  each other **and mirror the Flutter mobile app's schema** — never rename fields.
- Timestamps are written as `serverTimestamp()` / `Timestamp.fromDate()`, never
  raw ISO strings.
- Public content is filtered by `isActive == true` everywhere; soft-delete by
  flipping that flag instead of deleting.
- The web app caches public content for 60s (TanStack `staleTime`); admin edits
  appear on next load.
- Auth: `/dashboard` and `/billing` are protected routes; the studios stay public
  for preview. First sign-in creates `users/{uid}` + welcome bonus via
  `web/src/lib/userBootstrap.ts` (idempotent, runTransaction).

## Deployment

```bash
cd admin-panel
firebase deploy --only firestore:rules,firestore:indexes   # rules + indexes
firebase deploy --only functions                            # functions (auto-builds)
firebase deploy --only storage                              # storage rules
```

Web apps (no Firebase Hosting configured): `cd web && npm run build` (output
`dist/`) and deploy to your static host of choice. Same for `admin-panel`.

## Known gaps / not yet wired

From `web/README.md` — the showroom is read-mostly; remaining write paths:

- "Generate" CTAs in some studios still only navigate (generation write path via
  `generateHeadshot` is wired for headshots).
- Dashboard generation tiles and billing transaction history aren't read yet
  (`users/{uid}/generations`, `users/{uid}/transactions` exist in Firestore).
- Background chips on Headshot and the Avatar grid on UGC have no backing
  collection yet.
- The old single-file prototype referenced in `web/README.md` was superseded by
  the Vite app and can be deleted once migration is confirmed.

## Handover checklist

- [ ] Confirm which Firebase project ID is live (`fir-brandstudio` vs `imagelabs-ai`) and align `.firebaserc` + both `.env.local` files
- [ ] Both apps build and run locally; login, admin login, and one real generation succeed
- [ ] Firestore rules + indexes deployed; Function secrets (`KIE_API_KEY`, `TEXT_MODEL_API_KEY`) set
- [ ] kie.ai account has credits; `api_models` docs in Firestore point at current model keys/URLs
- [ ] Field names untouched (Flutter contract); no `.env.local` committed

## Further reading

- [`web/README.md`](web/README.md) — Firestore wiring table, auth flow, required indexes
- [`admin-panel/README.md`](admin-panel/README.md) — setup, project structure, conventions
- [`example_api.txt`](example_api.txt) — kie.ai API reference (create task, query, errors)
- [`todos/`](todos/) — original planning notes
