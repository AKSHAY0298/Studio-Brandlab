# BrandStudio Showroom (web/)

The public-facing BrandStudio app — landing page + dashboard + studios. Reads content from the same Firebase project as `admin-panel/`. The admin panel is the back office; this is the showroom.

## Stack

React 18 + TypeScript + Vite, Tailwind CSS, react-router-dom v6, TanStack Query, Firebase JS SDK v10.

## Running

```bash
cd web
npm install
npm run dev
```

Dev server defaults to port 5174 (or 5175 if 5174 is in use by admin-panel).

## Environment

`web/.env.local` must contain the same Firebase config as `admin-panel/.env.local` (same project):

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

## What is wired to Firestore (read-only)

No auth yet. All queries filtered to `isActive == true`.

| UI surface | Firestore collection | Filter / sort |
|---|---|---|
| Landing `#pricing` section | `credit_packages` | order asc |
| Billing page tiers | `credit_packages` | order asc |
| Headshot Studio → Style chips | `categories` | order asc |
| Ad Creative → Mood chips (question 3) | `categories` | order asc |
| UGC Studio → Voice tone chips | `categories` | order asc |
| Headshot → Model picker | `api_models` | modelType=`i2i`, order asc |
| Ad Creative → Model picker (stage 0) | `api_models` | modelType in (`i2i`,`t2i`), order asc |
| UGC → Model picker | `api_models` | modelType=`i2v`, order asc |
| Headshot → Templates gallery | `prompts` | categoryId=selected style, useCount desc |
| Ad Creative → "Or start from a template" (stage 0) | `prompts` | useCount desc (no category filter) |
| UGC → Templates gallery | `prompts` | categoryId=selected tone, useCount desc |

Changes in the admin panel appear here on next page load (TanStack Query staleTime is 60s).

## Required Firestore indexes

The composite queries on `prompts` need an index:

- collection: `prompts`, fields: `isActive` (asc), `categoryId` (asc), `useCount` (desc)
- collection: `prompts`, fields: `isActive` (asc), `useCount` (desc)

If a query throws, the Firestore SDK logs a "create index" link to console — click it once.

## Auth

- Sign-in methods: Google (popup) + email/password — both enabled at `/login`.
- Protected routes: `/dashboard` and `/billing` redirect unauthenticated users to `/login?next=...`. Studios (`/headshot`, `/ad`, `/ugc`, `/chat`) stay public so visitors can preview them.
- First sign-in: `web/src/lib/userBootstrap.ts` creates `users/{uid}` in a Firestore runTransaction and grants the welcome bonus (credits + a `bonus` transaction record). Idempotent.
- Welcome bonus value: read from `settings/global.welcomeBonusCredits` (admin manages this in admin-panel → Settings → App Settings). Defaults to 25 if the doc is missing.
- Sidebar (signed-in): shows real `displayName`, photo, and live credits from `users/{uid}` (onSnapshot). Click avatar → sign-out menu.
- Sidebar (signed-out): shows a Sign in button.

### Required Firebase Console steps

1. **Enable providers**: Firebase Console → Authentication → Sign-in method → enable **Google** and **Email/Password**.
2. **Authorized domains**: add `localhost` (already there by default) and your production domain.
3. **Deploy updated firestore.rules** from `admin-panel/firestore.rules` — they now allow public read on `settings/{docId}` so the welcome bonus value is fetchable at sign-up.

## Not yet wired

- Write paths beyond the welcome bonus (generations, transactions on purchase, prompt useCount increments, chat sessions)
- "Generate" CTAs on studios — these still just navigate; would need to write a `generations` doc + debit credits
- Dashboard generation tiles + Billing transaction history — `users/{uid}/generations` and `users/{uid}/transactions` are not yet read
- Background chips on Headshot, Avatar grid on UGC — no Firestore collection backs them

## Field-name contract

`web/src/types/category.ts` and `web/src/types/creditPackage.ts` mirror `admin-panel/src/types/`. These field names are also contracts with the Flutter app — never rename them.

## Old single-file index.html

The original prototype is still at `../index.html`. It is now superseded by this Vite app and can be removed once you confirm the migration is complete.
