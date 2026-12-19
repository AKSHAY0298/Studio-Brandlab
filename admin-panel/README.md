# BrandStudio Admin Panel

React 18 + TypeScript + Vite admin panel for the BrandStudio AI image/video generation app.

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure Firebase

Copy `.env.example` to `.env.local` and fill in your Firebase project values:

```bash
cp .env.example .env.local
```

Open [Firebase Console → Project Settings → General → Your Apps](https://console.firebase.google.com/) to get the config values.

### 3. Seed an admin user

1. Create a user in Firebase Auth (or use an existing one).
2. Note their UID (visible in Firebase Console → Authentication → Users).
3. In Firestore, manually create the document **`adminpanel/{uid}`** with any content (e.g. `{ "role": "admin" }`). The presence of the document is what grants access.

### 4. Run the dev server

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) and sign in with the admin email/password.

## Build for production

```bash
npm run build
```

Output is in `dist/`. Deploy to Firebase Hosting, Vercel, or any static host.

## Deploy Firestore rules & indexes

```bash
firebase deploy --only firestore:rules,firestore:indexes
```

## Project structure

```
src/
  lib/          Firebase singletons, TanStack Query client, cn() utility
  types/        TypeScript interfaces matching Firestore schemas exactly
  utils/        timestamp helpers, canvas thumbnail, cursor pagination
  hooks/        onSnapshot-based real-time hooks + mutation hooks
  components/
    layout/     Sidebar, TopBar, AdminGuard
    ui/         shadcn/ui components (Radix-based)
    forms/      Prompt, Category, ApiModel, CreditPackage forms
    tables/     TanStack Table wrapper
    upload/     ImageDropzone with thumbnail generation
  pages/        One file per route
  router.tsx    react-router-dom v6 route tree
  App.tsx       Providers: QueryClient, Toaster, Router
```

## Notes

- All Firestore field names match the Flutter app exactly — do not rename them.
- Timestamps are always written as `Timestamp.fromDate()` or `serverTimestamp()`, never raw ISO strings.
- Credits in the ledger are always positive integers; the `type` field determines direction.
- CollectionGroup queries (`generations`, `transactions`, `chatSessions/messages`) require the composite indexes in `firestore.indexes.json` to be deployed.
