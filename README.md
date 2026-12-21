# SpendWise

A mobile-first personal expense tracker built with React, TypeScript, Tailwind CSS, Recharts and Lucide icons. All data stays in the browser (LocalStorage), with no backend or sign-in.

## Features

- **Dashboard**: remaining monthly budget, income, expenses, savings, transaction count, comparison with last month, 6-month spending chart, category breakdown, budget alerts and recent activity.
- **Transactions**: add, edit and delete (with undo), search, and filters by type, category and date range. Fields: amount, type, category, date, payment method, description, notes.
- **Categories**: 12 default expense categories plus income categories; create, edit and delete custom ones.
- **Budgets**: monthly limit and per-category limits, 80% warnings, overspending alerts and a safe-daily-spend figure.
- **Analytics**: daily spending, monthly income vs expense trend (6 or 12 months), category breakdown, highest category, average daily spend, savings rate and payment-method split.
- **Data**: JSON backup export and import, CSV transaction export, erase all data. The app starts empty, with default categories and no budgets.

Amounts are stored as integer paise to avoid floating-point errors and shown in INR (₹1,23,456.78). Forms validate amount format, dates and required fields, and identical double submissions are blocked.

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
  lib/                 formatting, stats, storage and validation, exporters
  state/               store (useReducer + LocalStorage), toasts, UI context
  components/          transaction form and row, stat card, donut chart
  components/ui/       modal, confirm dialog, progress bar, skeletons, chart tooltip
  components/layout/   sidebar and mobile bottom navigation
  pages/               Dashboard, Transactions, Budgets, Analytics, Manage
```

## Deployment

Every push to `main` builds the app and deploys it to GitHub Pages via `.github/workflows/deploy.yml`. One-time setup: in the repository's **Settings → Pages**, set **Source** to **GitHub Actions**. The site is then served at `https://anupdhoble.github.io/expenseTracker/`. Vite's `base: './'` keeps asset paths relative, so it works under that sub-path.
