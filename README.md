# Equipment Inventory and Borrowing System

Full-stack web application for lending department equipment (`F-01` to `F-14`): equipment catalog with categories, search/filtering and optional pagination, borrow requests, custodian checkout with configurable due dates, returns, overdue tracking, item lifecycle management, custodian inventory summary and overdue report, uniform error handling, and WCAG 2.1 AA accessibility hardening. CPE 334 Software Engineering project, KMUTT, Semester 1/2026 (Theme 2).

## Architecture

- **Backend:** Node.js 24 LTS, Express, TypeScript, Zod, Argon2 (`argon2id`), JSON Web Tokens (`HS256`)
- **Database:** PostgreSQL 16 or later, Prisma ORM (additive migrations + indexes on `items(name)`, `items(status)`, `items(category)` + partial unique indexes)
- **Frontend:** React, TypeScript, Vite, plain CSS (WCAG 2.1 AA contrast & accessible labels)
- **Tests:** Vitest and Supertest (unit, API/database integration, 500-item catalog benchmark, restart persistence, and post-Sprint 1 access matrix), Playwright (Chromium end-to-end)
- **Deployment:** Multi-stage Docker image serving the API and built SPA on the same origin (`PORT`), CI/CD via GitHub Actions (`.github/workflows/ci-docker.yml`, `.github/workflows/deploy.yml`) to Google Cloud Run

Project documentation lives in `docs/` (`docs/srs.md`, `docs/decisions.md`, `docs/features.md`, `docs/traceability.md`, `docs/system-sds.md`, `docs/change-register.md`, feature contracts in `docs/sprints/sprint-1/`, `docs/sprints/sprint-2/`, `docs/sprints/sprint-3/`, and verification evidence in `docs/evidence/`).

## Prerequisites

- Node.js 24 LTS (see `.nvmrc`, `engines.node >= 20.0.0`) and npm 10 or later
- PostgreSQL 16 or later running locally (with a role permitted to create databases)
- Docker (optional, for containerized production build and runtime verification)
- Python 3 (optional, for running offline deployment unit tests in `deploy/tests/`)

## Setup

### 1. Install

```bash
git clone https://github.com/Bptdbr/cpe334-inventory-borrowing.git
cd cpe334-inventory-borrowing
npm install
```

`package.json` authorizes the install scripts of Prisma, `argon2`, and `esbuild` (`allowScripts`). If the Prisma client is reported as not initialized, run:

```bash
npx prisma generate --schema backend/prisma/schema.prisma
```

### 2. Create the databases

Create separate development and test databases so automated tests never touch development data (for example via `psql`):

```bash
psql -U postgres -h localhost -c "CREATE ROLE inventory_app LOGIN PASSWORD '<choose-a-local-password>' CREATEDB;"
psql -U postgres -h localhost -c "CREATE DATABASE inventory_dev OWNER inventory_app;"
psql -U postgres -h localhost -c "CREATE DATABASE inventory_test OWNER inventory_app;"
```

### 3. Environment variables (never commit secrets)

Copy the template without committing `.env` or `.env.test` (names only; never store real secrets or passwords in Git or documentation):

```bash
cp .env.example .env
cp .env.example .env.test
```

Configure the environment variables below in `.env` (development) and `.env.test` (tests):

| Variable | Purpose | `.env` (development) | `.env.test` (tests) |
|---|---|---|---|
| `NODE_ENV` | Runtime mode (`development \| test \| production`) | `development` | `test` |
| `PORT` | HTTP server listen port (default `3000`) | `3000` | `3000` |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://inventory_app:<local-password>@localhost:5432/inventory_dev?schema=public` | Same host, database `inventory_test` |
| `JWT_SECRET` | `HS256` signing secret (minimum 32 characters) | Random hex string (`>= 32` chars) | Test secret (`>= 32` chars) |
| `JWT_EXPIRES_IN_MINUTES` | JWT session TTL in minutes | `60` | `60` |
| `SEED_DEMO_PASSWORD` | Password assigned to demo accounts during `db:seed` (read only by seed script; blocked in production if unchanged default) | `<local-demo-password>` | `<test-demo-password>` |
| `CORS_ORIGIN` | Allowed frontend origin in development | `http://localhost:5173` | `http://localhost:5173` |
| `VITE_API_URL` | Backend base URL used by Vite dev client | `http://localhost:3000` | `http://localhost:3000` |
| `CLIENT_DIST_PATH` | Optional built frontend directory for single-origin production serving (`../frontend/dist` by default, `/app/frontend/dist` in Docker) | Optional / unset | Optional / unset |

Generate a random `JWT_SECRET` locally with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Safety guard: automated tests (`backend/tests/setup-env.ts`, `frontend/playwright.config.ts`, and `backend/scripts/e2e-cleanup.ts`) verify that `DATABASE_URL` points to a database named `inventory_test` and refuse to run against `inventory_dev`.

### 4. Prisma migrations and reproducible seed

Because the root workspace scripts (`npm run db:migrate`, `npm run db:seed`, `npm run db:reset`) do not automatically read a root `.env` file, run Prisma CLI and seeding via `dotenv-cli` from `backend/`:

```bash
cd backend
npx dotenv-cli -e ../.env -- npx prisma migrate deploy
npx dotenv-cli -e ../.env -- npm run db:seed
cd ..
```

Migrations are additive and idempotent across empty and existing databases (`items.category` nullable column + search indexes on `items(name)`, `items(status)`, `items(category)`).

**Seeded dataset (`backend/prisma/seed.ts` — repeatable/idempotent):**
- 2 borrowers: `borrower1`, `borrower2`
- 2 custodians: `custodian1`, `custodian2`
- 8 equipment items (`EQ-001` through `EQ-008`: 4 managed by `custodian1`, 4 managed by `custodian2`)
- 1 initial active loan on `EQ-001` (`ON_LOAN`, borrowed by `borrower1`, checked out by `custodian1`, `FULFILLED` request)
- Passwords for all seeded accounts are hashed with `argon2id` using `SEED_DEMO_PASSWORD` (shared privately, never stored in Git). Re-running the seed produces no errors or duplicates.

### 5. Run the application locally

Start the backend API and the Vite frontend dev server in separate terminals:

```bash
npm run dev:backend   # API on http://localhost:3000 (/health, /api/ready)
npm run dev:frontend  # Web UI on http://localhost:5173
```

(`npm run dev` from the repository root runs the backend workspace.)

### 6. Docker production build and container run

Build the multi-stage production image (compiles `backend` TypeScript, generates Prisma client, builds `frontend` Vite bundle, runs as non-root `node` user on port `3000`):

```bash
docker build -t cpe334-inventory:local .
```

Run migrations/seed or start the container by passing runtime environment variables (never bake secrets into the image):

```bash
docker run --rm -p 3000:3000 \
  -e PORT=3000 \
  -e DATABASE_URL="postgresql://<user>:<password>@<host>:5432/<db>?schema=public" \
  -e JWT_SECRET="<32+-char-random-secret>" \
  cpe334-inventory:local
```

In production mode (`NODE_ENV=production`), `backend/dist/server.js` serves the API and the static frontend SPA (`CLIENT_DIST_PATH=/app/frontend/dist`) on the same origin, exposing `/health` (liveness) and `/api/ready` (PostgreSQL readiness check).

## Build and Test Commands

Prepare the `inventory_test` database schema once (or after pulling new migrations):

```bash
cd backend
npx dotenv-cli -e ../.env.test -- npx prisma migrate deploy
cd ..
```

| Command | Scope |
|---|---|
| `npm test` | Backend Vitest suite (`tests/unit/` + `tests/integration/` on `inventory_test`, running sequentially via `fileParallelism: false`) |
| `npm run test:watch` | Vitest watch mode in `backend` |
| `npm run build` | Backend `tsc` compilation and frontend `tsc && vite build` |
| `npx playwright install chromium` | One-time Chromium browser download for Playwright E2E tests |
| `npm run db:seed:e2e --workspace=backend` | Seeds demo accounts/items into `inventory_test` using `.env.test` before E2E runs |
| `npm run test:e2e` | Full Playwright Chromium E2E suite against `inventory_test` |
| `npm run e2e:cleanup --workspace=backend` | Deletes `E2E-*` test items, requests, and loans created during E2E runs |
| `python3 -m unittest discover -s deploy/tests` | Offline Python unit tests for deployment smoke checks (`deploy/smoke_test.py`) |

**Execution notes:**
- Stop any backend process listening on port `3000` before running `npm run test:e2e`: Playwright spawns a dedicated backend connected to `.env.test` (`reuseExistingServer: false` for the backend).
- CI (`.github/workflows/ci-docker.yml`) runs Prisma generate/deploy, `npm test`, `npm run build`, `npm run test:e2e` + `e2e:cleanup`, `deploy/tests`, and `docker build`.

## Roles and Capabilities (`F-01` to `F-14`)

| Role | Capabilities and Restrictions |
|---|---|
| **Unauthenticated / Public** | Access `GET /health`, `GET /api/ready`, and `POST /api/auth/login` (`F-01`, `SYS-01`). Every protected `/api/*` endpoint rejects missing, invalid, expired, or revoked tokens with `401 UNAUTHENTICATED`. |
| **Borrower** | Authenticate, inspect `/api/auth/me`, and log out with persisted JWT revocation (`F-01`); browse and search/filter the equipment catalog by keyword `q`, `status`, and exact case-insensitive `category`, with optional `?page=&pageSize=` pagination and zero holder identity exposure (`F-03`, `F-11`, `D-08`); submit borrow requests for `AVAILABLE` items (`F-04`); cancel own `PENDING` requests (`F-09`); view own requests including rejection reasons (`F-06`, `F-09`, `F-14`); view/search/filter own loans with due dates and read-time `OVERDUE` status (`F-06`, `F-08`, `F-11`). Forbidden (`403 FORBIDDEN_ROLE`) from custodian routes (`/items` mutations, `/manage/requests`, `/manage/loans`, `/manage/summary`). |
| **Custodian** | All `F-01`/`F-03`/`F-11` catalog view/search capabilities; create equipment items with optional `category` (`managed_by` bound server-side to caller, `F-03`, `F-11`, `BR-08`); edit managed item details/category and transition lifecycle `AVAILABLE` / `MAINTENANCE` / `RETIRED` (`F-10`, `F-11`); view requests and check out loans with configurable `dueDays` (`1..30`, default `7`) or reject `PENDING` requests with a mandatory reason (`F-05`, `F-08`, `F-09`, `F-14`); view/search/filter managed loans and record returns (`F-06`, `F-07`, `F-08`, `F-11`); inspect managed inventory KPI counts and `dueAt ASC`-sorted overdue loan report on `/manage/summary` (`F-12`). Operating on another custodian's item, request, or loan returns `404 NOT_FOUND` (`BR-03`). |

Cross-cutting (`F-13`): uniform `{ error: { code, message } }` JSON payloads across all endpoints (including `400 INVALID_JSON` on malformed JSON and `500 INTERNAL_ERROR` with no stack trace, SQL, or file path leakage), WCAG 2.1 AA contrast (`>= 4.5:1`) with visible labels and uppercase status badges, and distinct loading/empty/error/retry UI states across all screens.

## Known Limitations

- **Account management:** Only seeded accounts exist; self-registration, profile editing, and password recovery are out of scope per `docs/srs.md`.
- **Browser token storage & throttling:** JWTs are stored in browser `sessionStorage` (cleared on logout/tab close); refresh-token rotation and API rate limiting are not implemented.
- **Notifications & exports:** No email/SMS overdue notifications (`OVERDUE` is derived dynamically at read time via `isLoanOverdue`, never stored), no CSV/PDF export on `/manage/summary`, and no barcode/RFID scanner integration.
- **Catalog pagination UI:** `GET /api/items` supports optional backward-compatible `?page=&pageSize=` pagination (`D-29`), while the `/items` web UI currently displays the full filtered catalog array.
- **Root Prisma CLI commands:** Running `npm run db:migrate`, `npm run db:seed`, or `npm run db:reset` directly from the repo root does not auto-load `.env`; use `dotenv-cli -e ../.env` inside `backend/` as documented in Setup.
