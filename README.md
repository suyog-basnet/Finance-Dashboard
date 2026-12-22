# Personal Finance Dashboard

A full-stack personal finance management platform: track income, expenses, budgets, savings goals, bills, subscriptions, and investments, with AI-powered financial insights and a polished, responsive dashboard.

## 1. Project Overview

This project is split into two independent apps:

- **`backend/`** — Node.js + Express + TypeORM + PostgreSQL REST API
- **`frontend/`** — React (Vite) + TypeScript + Tailwind CSS SPA

Both applications are implemented: the frontend provides working screens for each feature area and the backend supplies the corresponding API and business logic.

## 2. Features

**Backend — fully implemented:**
- Registration with email OTP verification (5-minute expiry, resend supported), login (blocked until verified), logout
- JWT access tokens + rotating, hashed refresh tokens; forgot/reset password via OTP
- Role-based access (`user` / `admin`) with route-level guards
- User profile and settings (`GET`/`PATCH /api/users/me`, `GET`/`PATCH /api/users/me/settings`)
- **Accounts** — create, update, archive, list
- **Transactions** — create/update/delete with automatic account balance reconciliation, search, filter (type/account/category/date range), pagination
- **Budgets** — monthly/yearly with per-category limits, and a progress endpoint that computes spent/remaining/over-budget per category from real transaction data
- **Savings Goals** — CRUD, contributions, derived progress % and a linear-projection estimated completion date
- **Bills** — CRUD, mark-paid (auto-creates the next recurring bill), upcoming-bills query, and a daily scheduled job that creates reminder notifications for bills due soon
- **Subscriptions** — CRUD with derived annual cost
- **Investments** — CRUD with derived cost basis / market value / profit-loss / ROI, plus a portfolio summary with allocation by type
- **AI Financial Insights** — aggregates real spending/income/subscription data into a snapshot, sends a concise prompt (never raw transaction rows) to local Ollama, and stores the result; supports all 10 insight types from the spec
- **Reports** — monthly/quarterly/yearly summaries (income vs. expense, category breakdown, monthly trend, investment summary) with CSV and PDF export, regenerated on demand
- **Notifications** — list/mark-read/mark-all-read, plus automatic creation from large expenses, budget-threshold crossings, savings milestones (25/50/75/100%), and upcoming bill reminders
- **Admin** — paginated user list/search, role management, default category CRUD, and platform analytics (total/active users, average savings, total transactions, most-used categories, user growth)
- Helmet, CORS, rate limiting (general + strict auth limiter), input validation (express-validator), centralized error handling

**Frontend — implemented:**
- Full auth flow wired to the real backend: Register → Verify OTP → Login → Forgot/Reset Password, with automatic access-token refresh
- Dark mode following the OS setting live, with manual override
- Responsive sidebar dashboard and profile management
- Dashboard summary with accounts, transactions, budgets, and upcoming bills
- Transactions, accounts, budgets, savings goals, bills, subscriptions, investments, insights, reports, notifications, and admin management screens

## 3. Technology Stack

**Frontend:** React, Vite, TypeScript, React Router, Tailwind CSS, React Hook Form, Zod, Axios, Lucide React, Recharts, react-hot-toast

**Backend:** Node.js, Express, TypeScript, TypeORM, PostgreSQL, JWT, bcrypt, Nodemailer, express-validator, Helmet, express-rate-limit, Ollama

No Prisma, no Docker, no Firebase — plain TypeORM migrations against a PostgreSQL database you run yourself.

## 4. Folder Structure

```
finance-dashboard/
├── backend/
│   └── src/
│       ├── config/          env loader, TypeORM DataSource
│       ├── entities/        every TypeORM entity (User, Transaction, Budget, ...)
│       ├── migrations/      InitialSchema migration (creates every table/enum/index)
│       ├── repositories/    thin repository-pattern wrappers
│       ├── services/        business logic for every feature area
│       ├── controllers/     thin HTTP layer calling services
│       ├── middleware/      auth, error handling, rate limiting, validation
│       ├── validators/      express-validator chains
│       ├── routes/          one file per resource
│       ├── database/        seed.ts (default categories)
│       ├── app.ts           Express app (middleware + route mounting)
│       └── server.ts        bootstraps the DB connection and starts listening
└── frontend/
    └── src/
        ├── components/      Card, Badge, Modal, States (skeleton/empty), OtpInput, ProtectedRoute
        ├── pages/           Authentication, dashboard, profile, and all finance-management screens
        ├── layouts/          DashboardLayout (sidebar + top bar)
        ├── contexts/         AuthContext, ThemeContext
        ├── services/         api.ts (axios + refresh interceptor), authService.ts
        └── App.tsx           all routing
```

## 5. Installation

```bash
git clone https://github.com/<your-username>/<your-repo>.git
cd finance-dashboard
```

Install both apps' dependencies:

```bash
cd backend && npm install
cd ../frontend && npm install
```

## 6. PostgreSQL Setup

You need a running PostgreSQL instance. Locally:

```bash
# using the postgres CLI, or any GUI (pgAdmin, TablePlus, etc.)
createdb finance_dashboard
```

Or use a free hosted instance (e.g. [Neon](https://neon.tech), [Supabase](https://supabase.com), [Railway](https://railway.app)) and use its connection details in step 7.

## 7. Environment Variables

**Backend** (`backend/.env`, copy from `backend/.env.example`):

```bash
cd backend
cp .env.example .env
```

Fill in:
- `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_NAME` — your PostgreSQL connection
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` — generate with `openssl rand -base64 48` (use two different values)
- `EMAIL_SERVER_HOST` / `PORT` / `USER` / `PASSWORD` / `FROM` — SMTP credentials for sending OTP emails (any provider: Postmark, SendGrid, Resend SMTP, Gmail app password, etc.)
- `OLLAMA_HOST` / `OLLAMA_MODEL` — local Ollama endpoint and model for AI Insights (defaults shown in `.env.example`)
- `FRONTEND_URL` — used for CORS, e.g. `http://localhost:5173`

**Frontend** (`frontend/.env`, copy from `frontend/.env.example`):

```bash
cd frontend
cp .env.example .env
```

Set `VITE_API_BASE_URL` to your backend's API base, e.g. `http://localhost:4000/api`.

## 8. TypeORM Migration Commands

The initial schema migration is committed at
`backend/src/migrations/1797951246192-InitialSchema.ts`, so a fresh database
only needs it applied:

```bash
cd backend

# Apply pending migrations (creates every table, enum, index and foreign key)
npm run migration:run

# Seed default income/expense categories
npm run seed

# Roll back the most recent migration (only if you need to reset)
npm run migration:revert
```

If you add or change an entity later, generate a **new** migration by diffing
your entities against the database, then apply it:

```bash
npm run migration:generate -- src/migrations/YourMigrationName
npm run migration:run
```

`synchronize` is set to `false` — schema changes always go through a migration, never automatic sync.

## 9. Running Backend

```bash
cd backend
npm run dev
```

The API starts on `http://localhost:4000` (or your `PORT`). Visit `http://localhost:4000/health` to confirm it's up.

## 10. Running Frontend

```bash
cd frontend
npm run dev
```

Visit `http://localhost:5173`.

## 11. Production Build

**Backend:**
```bash
cd backend
npm run build
npm start
```

**Frontend:**
```bash
cd frontend
npm run build
npm run preview   # or serve the dist/ folder with any static host
```

## 12. Screenshots

_Add screenshots of the dashboard, login/OTP flow, and dark mode here once you have a running instance._

| Light mode | Dark mode |
|---|---|
| _screenshot placeholder_ | _screenshot placeholder_ |

## 13. AI Insights (local Ollama)

Insights run through [Ollama](https://ollama.com), so no API key or external AI billing is required. Install Ollama, then download the configured model:

```bash
ollama pull llama3.2
```

Ollama serves its local API at `http://127.0.0.1:11434` by default. Configure a different endpoint or model with `OLLAMA_HOST` and `OLLAMA_MODEL` in `backend/.env`. The insight service sends only pre-aggregated financial figures, rather than individual transaction rows, and saves the generated result as a `FinancialInsight` row.

## 14. Possible Enhancements

- Add a `Feedback` entity + admin moderation flow (mentioned in the spec but not in the original entity list)
- Live market-data integration for investment `currentPrice` updates (currently manually entered/updated)
- Receipt image upload (an endpoint using `multer`, already a dependency, is a natural next step)
- Move the refresh token out of `localStorage` into an httpOnly cookie for stronger XSS resistance (the current approach is simple and fine for a learning project, but a cookie-based refresh flow is the more production-grade pattern)
- Persist generated reports to disk/S3 instead of regenerating on export (currently regenerated from the stored period range each time, which is simpler but slightly slower)
- Pagination/virtualization for large transaction lists in the UI

## 15. Contributing

This is set up as a personal/portfolio project scaffold. If you build on it:

1. Fork or branch off `main`.
2. Add a migration for any entity changes (`npm run migration:generate`).
3. Keep controllers thin — put logic in `services/`, following the existing `authService.ts` / `userService.ts` pattern.
4. Open a PR describing your change and how to test it.
