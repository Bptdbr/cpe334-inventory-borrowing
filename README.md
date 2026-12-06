# Equipment Inventory and Borrowing System

Full-stack web application for lending department equipment (catalog, search & filtering, borrow requests, custodian checkout, returns, due dates & overdue tracking, and item lifecycle management). CPE 334 Software Engineering project, KMUTT, Semester 1/2026. Theme 2, Sprint 2 release `v2.0-sprint2`.

## Architecture

- **Backend:** Node.js 24 LTS, Express, TypeScript, Zod, Argon2, JSON Web Tokens
- **Database:** PostgreSQL 16 or later, Prisma ORM (additive migrations + partial unique indexes)
- **Frontend:** React, TypeScript, Vite, plain CSS
- **Tests:** Vitest and Supertest (unit and API/database integration), Playwright (end-to-end)
- **Deployment:** Multi-stage Docker image serving the API and built SPA on the same origin (`PORT`), CI/CD via GitHub Actions (`ci-docker.yml`, `deploy.yml`) to Google Cloud Run

Documents are in `docs/` (SRS, decisions, features, traceability, system SDS, change register, feature contracts in `docs/sprints/sprint-1/`, `docs/sprints/sprint-2/`, `docs/sprints/sprint-3/`, and verification evidence in `docs/evidence/`).

## Prerequisites

- Node.js 24 LTS (see `.nvmrc`) and npm 10 or later
- PostgreSQL 16 or later, running locally (a role that can create databases)
- Docker (optional, for containerized production build verification)

## Setup

### 1. Install

```bash
git clone https://github.com/Bptdbr/cpe334-inventory-borrowing.git
cd cpe334-inventory-borrowing
npm install
```

`package.json` authorizes the install scripts of Prisma, argon2 and esbuild (`allowScripts`). If the Prisma client is reported as not initialized, run `npx prisma generate --schema backend/prisma/schema.prisma`.

### 2. Create the databases

Create two empty databases, for example with `psql`:

```bash
psql -U postgres -h localhost -c "CREATE ROLE inventory_app LOGIN PASSWORD '<choose-a-local-password>' CREATEDB;"
psql -U postgres -h localhost -c "CREATE DATABASE inventory_dev OWNER inventory_app;"
psql -U postgres -h localhost -c "CREATE DATABASE inventory_test OWNER inventory_app;"
```

### 3. Environment files (never committed)

```bash
cp .env.example .env
cp .env.example .env.test
```

Edit both files:

| Variable | `.env` (development) | `.env.test` (tests) |
|---|---|---|
| `NODE_ENV` | `development` | `test` |
| `DATABASE_URL` | `postgresql://inventory_app:<password>@localhost:5432/inventory_dev?schema=public` | same, database `inventory_test` |
| `JWT_SECRET` | a random value of at least 32 characters | any value of at least 32 characters |
| `JWT_EXPIRES_IN_MINUTES` | `60` | `60` |
| `SEED_DEMO_PASSWORD` | password of the demo accounts | the same value |
| `CORS_ORIGIN` | `http://localhost:5173` | `http://localhost:5173` |
| `VITE_API_URL` | `http://localhost:3000` | not needed |

Generate a secret with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
The automated tests refuse to run unless `.env.test` points to a database named `inventory_test`, so they can never touch the development data.

### 4. Migrate and seed

The Prisma CLI and the seed script do not read the root `.env`, so run them through `dotenv-cli` (verified in a fresh clone):

```bash
cd backend
npx dotenv-cli -e ../.env -- npx prisma migrate deploy
npx dotenv-cli -e ../.env -- npm run db:seed
cd ..
```

Seed content: 2 borrowers (`borrower1`, `borrower2`), 2 custodians (`custodian1`, `custodian2`), 8 items (4 per custodian), and one item (`EQ-001`) already on loan. Every demo account uses the value of `SEED_DEMO_PASSWORD`, shared privately and never written in the repository. The seed is repeatable.

### 5. Run the application

```bash
npm run dev
```

API on http://localhost:3000 (`GET /health`, `GET /api/ready`), web application on http://localhost:5173.

### 6. Docker production build

```bash
docker build -t cpe334-inventory:local .
```

The container runs `node backend/dist/server.js`, serves the built frontend SPA from `CLIENT_DIST_PATH=/app/frontend/dist`, and exposes `/health` and `/api/ready` on port `3000`.

## Tests

Prepare the test database once:

```bash
cd backend
npx dotenv-cli -e ../.env.test -- npx prisma migrate deploy
cd ..
```

| Command | What it runs |
|---|---|
| `npm test` | Unit and API/database integration tests (Vitest) on `inventory_test` |
| `npm run build` | TypeScript compilation (`backend`) and Vite production build (`frontend`) |
| `npx playwright install chromium` | One-time download of the E2E browser |
| `npm run db:seed:e2e --workspace=backend` | Seed the demo accounts into `inventory_test` (before the E2E tests) |
| `npm run test:e2e` | End-to-end tests (Playwright), started on `inventory_test` |
| `npm run e2e:cleanup --workspace=backend` | Delete the `E2E-*` data created by the E2E tests |
| `python3 -m unittest discover -s deploy/tests` | Offline deployment smoke-test unit suite |

Notes:
- Stop any backend already running on port 3000 before the E2E tests: Playwright refuses to reuse it, because it could be connected to the development database.
- Test files run one after the other because they share one database.

## Roles & Capabilities (Sprint 2 — F-01 to F-11)

| Role | Can do |
|---|---|
| Borrower | View and search/filter catalog (`F-03`, `F-11`), request available items (`F-04`), cancel own pending requests (`F-09`), view own requests (including rejection reasons) and active loans with due dates & overdue status (`F-06`, `F-08`, `F-11`) |
| Custodian | View and search/filter catalog (`F-03`, `F-11`), create/edit/manage lifecycle (`AVAILABLE`, `MAINTENANCE`, `RETIRED`) of own items (`F-03`, `F-10`), view requests and active loans for managed items (`F-06`, `F-11`), check out requests with configurable `dueDays` (`F-05`, `F-08`), reject pending requests with a reason (`F-09`), record loan returns (`F-07`) |

Authorization is enforced by the API (`401`, `403`, `404`, `409`, `422` as defined in `docs/system-sds.md` and feature contracts).

## Known limitations (Sprint 2)

- Inventory summary dashboard (`F-12`) and hardening/accessibility polish (`F-13`) are scheduled for Sprint 3.
- No self-registration or password recovery (seeded accounts only).
- The token is kept in `sessionStorage` (readable by scripts); no rate limiting.
- `npm run db:migrate`, `npm run db:seed` and `npm run db:reset` from the repository root do not load the root `.env`; use the `dotenv-cli` commands above.
