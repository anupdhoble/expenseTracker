# SpendWise

A mobile-first personal expense tracker built with React, TypeScript, Tailwind CSS, Recharts and Lucide icons.

With a Firebase project configured, users sign in (email/password or Google) and their data is stored in Firestore: it syncs live across devices, works offline and is private to each account. Without a Firebase config the app runs in local-only mode, saving data in the browser's LocalStorage.

## Features

- **Dashboard**: remaining monthly budget, income, expenses, savings, transaction count, comparison with last month, 6-month spending chart, category breakdown, budget alerts and recent activity.
- **Transactions**: add, edit and delete (with undo), search, and filters by type, category and date range. Fields: amount, type, category, date, payment method, description, notes.
- **Categories**: 12 default expense categories plus income categories; create, edit and delete custom ones.
- **Budgets**: monthly limit and per-category limits, 80% warnings, overspending alerts and a safe-daily-spend figure.
- **Analytics**: daily spending, monthly income vs expense trend (6 or 12 months), category breakdown, highest category, average daily spend, savings rate and payment-method split.
- **Data**: JSON backup export and import, CSV transaction export, erase all data. The app starts empty, with default categories and no budgets.

Amounts are stored as integer paise to avoid floating-point errors and shown in INR (₹1,23,456.78). Forms validate amount format, dates and required fields, and identical double submissions are blocked.

- **Accounts (Firebase)**: sign up, sign in, Google sign-in, password reset, sign out. On first sign-in, data already saved in that browser can be uploaded to the account.

## Backend: Firebase (free Spark plan)

| Piece | Used for |
|---|---|
| Firebase Authentication | Email/password and Google sign-in |
| Cloud Firestore | `users/{uid}` (categories, budgets) and `users/{uid}/transactions/{id}` |
| `firestore.rules` | Each user can read and write only their own data |

### One-time setup

1. Create a project at [console.firebase.google.com](https://console.firebase.google.com) (the free Spark plan is enough).
2. **Authentication → Sign-in method**: enable **Email/Password** and **Google**.
3. **Authentication → Settings → Authorized domains**: add `anupdhoble.github.io` (and `localhost` for development).
4. **Firestore Database → Create database** (production mode), then paste the contents of `firestore.rules` into the **Rules** tab and publish.
5. **Project settings → Your apps → Add app → Web**, and copy the config values.
6. For local development, copy `.env.example` to `.env.local` and fill them in.
7. For GitHub Pages, add them under **Settings → Secrets and variables → Actions → Variables** as `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_APP_ID`, `FIREBASE_STORAGE_BUCKET`, `FIREBASE_MESSAGING_SENDER_ID`, then re-run the deploy workflow.

Firebase web config values are not secrets; they identify the project. Access is controlled by `firestore.rules`.

### Developing against the local emulators

No Firebase account needed (requires Java and `firebase-tools`):

```bash
npm run emulators      # starts Auth + Firestore emulators with firestore.rules
npm run dev:emulator   # runs the app against them (.env.emulator)
```

## Getting started

```bash
npm install
npm run dev      # start the dev server
npm run build    # type-check and build to dist/
npm run preview  # serve the production build
```

## Project structure

```
src/
  types.ts             shared TypeScript types
  lib/                 formatting, stats, storage and validation, exporters, firebase + cloud sync
  state/               store (local or cloud mode), auth, toasts, UI context
  components/          transaction form and row, stat card, donut chart
  components/ui/       modal, confirm dialog, progress bar, skeletons, chart tooltip
  components/layout/   sidebar and mobile bottom navigation
  pages/               SignIn, Dashboard, Transactions, Budgets, Analytics, Manage
```

## Deployment

Every push to `main` builds the app and deploys it to GitHub Pages via `.github/workflows/deploy.yml`. One-time setup: in the repository's **Settings → Pages**, set **Source** to **GitHub Actions**. The site is then served at `https://anupdhoble.github.io/expenseTracker/`. Vite's `base: './'` keeps asset paths relative, so it works under that sub-path.
