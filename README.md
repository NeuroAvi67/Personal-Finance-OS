# My Finance OS

**Take Control of Every Rupee.**

My Finance OS is a private, offline-first personal finance management web application built for Indian Rupee (INR) tracking. It runs 100% locally in your browser using IndexedDB—with no accounts, no login, no cloud databases, and no external tracking.

---

## Screenshots

> Add your desktop and mobile screenshots here once deployed:
> - `docs/screenshots/dashboard-dark.png` — Command Centre Dashboard (Dark Navy Theme)
> - `docs/screenshots/analytics-centre.png` — 10-Chart Analytics Centre
> - `docs/screenshots/mobile-pwa.png` — Mobile Touch Navigation & Quick-Add

---

## Key Features

- **Command Centre Dashboard**: Live KPIs for Available Balance, Income, Expenses, Net Savings, Savings Rate, Monthly Budget Remaining, Active Savings Goals, Net Worth, Recent Transactions, Upcoming Bills, and Trends—with Today / This Week / This Month / Last Month / This Year / Custom date ranges.
- **Income & Expense Management**: Full CRUD ledger with Indian Rupee (`en-IN` Lakhs/Crores) formatting, `DD/MM/YYYY` dates, Quick-Add Expense bar, multi-facet filtering (type, category, account, payment method, date & amount ranges), sorting, global search, and pagination.
- **Multiple Accounts & Transfers**: Manage Savings, Current, UPI-Linked, Cash, and Other accounts with accurate ledger reconciliation. Internal transfers never distort income or expenses.
- **Budget Management**: Monthly overall budgets, weekly limits, and category-specific budgets with progress bars, variance table, and `On Track` / `Approaching Limit` / `Overspent` alerts.
- **Savings Goals**: Unlimited goals with contributions linked to accounts (never double-counted as expenses), milestone markers (25%, 50%, 75%, 100%), and contribution-pace completion estimates.
- **10-Chart Analytics Centre**: Income vs Expenses (weekly/monthly), Expense Distribution doughnut, Savings Trend, Monthly Cash Flow, Daily Spending area, Budget Performance, Net Worth Trend, Payment Method pie, Calendar Spending Heatmap, and Savings Goals completion.
- **Weekly & Monthly Reports**: Dedicated Week-over-Week, Month-over-Month, and Year-over-Year reports with plain-English spending summaries.
- **Recurring Bills & Financial Calendar**: Track weekly, monthly, quarterly, and annual subscriptions with overdue indicators, manual `Log Paid` action, and Monthly/Weekly/Daily calendar views.
- **Net Worth Tracker**: Combines tracked accounts and savings goals automatically with manual assets & liabilities (preventing duplicate accounting) and plots historical snapshots.
- **8 Financial Calculators & What-If Simulator**: Monthly Savings, Savings Goal, 50/30/20 Budget Planner, Compound Interest, Simple Interest, Emergency Fund, Expense Reduction, and What-If Simulator.
- **PWA & Offline Support**: Installable Progressive Web App with offline shell caching and update notifications.
- **Themes**: Dark Navy (default), Light, and System theme modes.

---

## Technology Stack

- **Frontend**: React 19, TypeScript (strict), Vite 8
- **Styling**: Tailwind CSS v4 + CSS custom properties
- **Local Database**: IndexedDB via Dexie.js (`dexie`, `dexie-react-hooks`) with schema versioning & v1 → v2 migrations
- **Charts**: Recharts
- **Icons & Dates**: Lucide React, `date-fns`
- **PWA**: `vite-plugin-pwa` + Workbox (caches static assets only—never user financial records)
- **Testing**: Vitest, React Testing Library, `fake-indexeddb`

---

## Project Architecture

```text
├── .github/workflows/deploy.yml   # CI test + GitHub Pages deployment
├── public/                        # PWA icons (SVG, PNG 192/512/maskable/Apple)
├── src/
│   ├── types/finance.ts           # Strict TypeScript domain models (integer paise)
│   ├── utils/
│   │   ├── currency.ts            # en-IN INR formatting, Lakhs/Crores, paise math
│   │   └── dates.ts               # DD/MM/YYYY formatting & date range presets
│   ├── db/
│   │   ├── database.ts            # Dexie schema & v1 -> v2 migration
│   │   └── repository.ts          # Atomic transactions, validation, duplicate guard
│   ├── engine/
│   │   ├── calculations.ts        # Central calculation layer (balances, budgets, reports)
│   │   ├── analytics.ts           # 10 chart series & heatmap builders
│   │   └── calculators.ts         # 8 financial calculators & What-If simulator
│   ├── hooks/                     # Theme, PWA install/offline/update, Dexie live queries
│   └── components/
│       ├── common/                # Modal, EmptyState, QuickAddModal, PWAStatus
│       ├── layout/                # Responsive desktop sidebar + mobile bottom nav
│       └── views/                 # Dashboard, Ledger, Accounts, Budgets, Goals, Analytics, etc.
```

---

## Local Installation & Commands

```bash
# 1. Clone the repository
git clone https://github.com/USERNAME/REPOSITORY-NAME.git
cd REPOSITORY-NAME

# 2. Install dependencies
npm install

# 3. Start local development server (port 3000)
npm run dev

# 4. Run TypeScript typecheck
npm run lint

# 5. Run automated tests
npm test

# 6. Build production bundle
npm run build
```

---

## GitHub Repository Setup & GitHub Pages Deployment

1. Create a **public** repository on GitHub (e.g., `my-finance-os`).
2. Push this codebase to the `main` branch:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: My Finance OS"
   git branch -M main
   git remote add origin https://github.com/USERNAME/REPOSITORY-NAME.git
   git push -u origin main
   ```
3. In your GitHub repository, open **Settings → Pages**.
4. Under **Build and deployment → Source**, select **GitHub Actions**.
5. The included `.github/workflows/deploy.yml` workflow will automatically:
   - Install dependencies (`npm ci`)
   - Run `npm run lint` and `npm test`
   - Build with `VITE_BASE_PATH=/REPOSITORY-NAME/`
   - Deploy to `https://USERNAME.github.io/REPOSITORY-NAME/`
6. Client-side navigation uses hash URLs (`#/dashboard`, `#/transactions`, etc.), ensuring deep links and browser reloads work cleanly on GitHub Pages subpaths.

---

## Offline Functionality, Local Storage & Privacy

- **Where Data Lives**: All accounts, transactions, budgets, goals, recurring schedules, and net worth items are stored locally in your browser's **IndexedDB** (`MyFinanceOSDB`). Monetary amounts are stored as integer **paise** to avoid floating-point rounding errors.
- **Offline Operation**: After the first load, the Service Worker precaches the application shell (HTML, JS, CSS, SVG/PNG icons). Private financial records in IndexedDB are never placed into any public Service Worker HTTP cache and are never transmitted over the network.
- **Privacy & Security**: Because there is no server, no account login, and no backup/restore cloud sync, your financial data remains strictly on your device and browser profile.
- **Known Limitations**:
  - Clearing browser site data/cache for the origin will erase local IndexedDB records.
  - Data does not sync across different browsers or devices.
  - On shared devices, anyone with access to the same OS/browser profile can open the app.
