# System-Level Software Design Specification (SDS)

**Product:** Equipment Inventory and Borrowing System (Theme 2)
**Course:** CPE 334, Semester 1/2026
**Team:** DUBROEUCQ Baptiste [69540460002] and LEPOUTRE Léo [69540460045]
**Repository:** https://github.com/Bptdbr/cpe334-inventory-borrowing
**Related Issues:** #4 (sections 1 to 7), #5 (sections 8 to 12), S3-15 (#119)
**Version:** 2.1 (Lab 7 `CR-L7-01` revision of `BR-06` and `409` error codes)
**Last updated:** 2026-12-12

---

## 1. Introduction

### 1.1 Purpose

This document defines the shared technical decisions that apply across the whole application: architecture, technology stack, major components, data model and database setup. Feature-level designs (detailed endpoints, screens, test cases) live in the feature engineering contracts under `docs/sprints/sprint-1/`, `docs/sprints/sprint-2/`, and `docs/sprints/sprint-3/`.

### 1.2 Inputs

- `docs/srs.md` version 2.1 (requirements FR-01 to FR-22, BR-01 to BR-18, NFR-01 to NFR-15).
- `docs/decisions.md` version 2.1 (decisions D-01 to D-32; D-14 to D-21 are summarized below, and D-22 to D-32 capture Sprint 2 and Sprint 3 architectural clarifications).

### 1.3 Design decisions taken for this document

These decisions are also recorded in `docs/decisions.md` (v2.1). D-17 to D-21 were confirmed in Sprint 1, D-22 superseded D-15 in Sprint 2, and D-28 to D-32 finalized Sprint 3 behavior.

| ID | Decision | Rationale |
|---|---|---|
| D-14 | Authentication uses a **signed token** (JWT) sent in the `Authorization: Bearer` header. Token lifetime: 60 minutes (NFR-06). | Stateless API, easy to test, suitable for containers. Resolves Q-02. |
| D-15 | **Superseded by D-22:** Approval of requests was originally planned for Sprint 2; D-22 kept the direct `PENDING` → checkout → `FULFILLED` flow alongside explicit rejection (`REJECTED`). | Preserves Sprint 1 continuity while supporting explicit custodian rejection. |
| D-16 | The `MAINTENANCE` item status (Sprint 2) and item categories (Sprint 3) are part of the product. | They remain in scope of the full product (`RETIRED` also delivered in Sprint 2). |
| D-17 | Stack: TypeScript, Node.js, Express, React with Vite, PostgreSQL, Prisma. | Same family of tools as in Labs 1 to 4, one language across the stack. |
| D-18 | Logout is implemented by **revoking the token's identifier (`jti`)** in a `revoked_tokens` table until its natural expiry. | A signed token cannot be invalidated otherwise, and FR-02 requires logout to invalidate it. |
| D-19 | Passwords hashed using **argon2id** (`argon2` package). | Salt embedded in the hash string, current recommended standard (NFR-02). |
| D-20 | JWT token carries only identity claims (`sub`, `jti`, `iat`, `exp`), no role; role loaded from DB per request. | Eliminates stale roles and prevents privilege tampering. |
| D-21 | The SPA stores the token in `sessionStorage`. | Survives page refresh, ends when tab closes, deleted on logout or 401. |
| D-22 – D-26 | **Sprint 2 lifecycle rules:** direct checkout from `PENDING` with configurable `dueDays` (1–30, default 7), derived read-time `OVERDUE` (`now > due_at` via injectable `Clock`), custodian return (`ACTIVE` → `RETURNED`), custodian rejection (`reason`) / borrower cancellation, and `AVAILABLE`/`MAINTENANCE`/`RETIRED` transitions. | Keeps schema additive and concurrency-safe without background schedulers. |
| D-28 | Item `category` is nullable `VARCHAR(50) NULL` (trimmed, 1–50 chars, blank cleared to `null`) on `POST /api/items` and `PATCH /api/items/:id`; `GET /api/items?category=` uses trimmed case-insensitive exact match. | Additive schema and backward-compatible with Sprint 1/2 items. |
| D-29 | `GET /api/items` uses optional pagination (`page`, `pageSize`): omits envelope when neither is supplied (`[...]`) and returns `{ items, total, page, pageSize, totalPages }` with deterministic `created_at ASC, id ASC` ordering when provided. | Preserves existing array clients (`NFR-12`) while enabling bounded page fetches (`NFR-09`). |
| D-30 – D-31 | Non-unique indexes on `items(name)`, `items(status)`, `items(category)` support `< 500 ms` warm `NFR-09` latency; `GET /api/inventory/summary` returns `counts.{totalItems, available, onLoan, maintenance, retired, overdue}` and `dueAt ASC`-sorted `overdueLoans`. | Ensures scalable indexed search and consistent reporting contracts. |
| D-32 | Malformed JSON bodies map to uniform `400 INVALID_JSON` in `errorHandler`; WCAG 2.1 AA palette contrast (`>= 4.5:1`) and visible labels are verified automatically. | Prevents body-parser `SyntaxError` 500 leaks and guarantees UI accessibility (`F-13`). |

### 1.4 Scope of this document

| In this document | Elsewhere |
|---|---|
| Architecture, stack, repository layout, final data model, rule enforcement, database setup, permission matrix, API/UI conventions, and deployed Docker/Cloud Run configuration | Feature-level endpoints, schemas, and acceptance tests (`TEST-01`–`TEST-169`): contracts in `docs/sprints/sprint-1/`, `sprint-2/`, `sprint-3/` and `docs/traceability.md` |

---

## 2. Architecture

### 2.1 Architectural style

A **modular monolith** with three logical layers: a single-page web application, a REST API with a service layer, and a relational database. The three layers do not require three servers: the API and the database are two processes (or containers), and the frontend is static files served separately or by the API.

### 2.2 Components and responsibilities

| Component | Responsibility | Does **not** do |
|---|---|---|
| **React SPA** (frontend) | Screens, navigation by role, client-side input hints, display of server errors, storing the token for the session | Enforce permissions or business rules (a hidden button is not authorization) |
| **API routes** | HTTP mapping, input validation (schemas), calling services, mapping errors to HTTP codes | Business rules |
| **Auth middleware** | Verify the token signature, expiry and revocation; attach the current user to the request | Decide domain access |
| **Role middleware** | Reject operations the user's role is not allowed to perform (403) | Check ownership of a specific record |
| **Services** (business layer) | Business rules, ownership and scope checks, transactions, state transitions | HTTP concerns |
| **Prisma data access** | Queries and transactions against PostgreSQL | Business decisions |
| **PostgreSQL** | Durable storage, referential integrity, last-line constraints (unique indexes, foreign keys, enums) | Role logic |

### 2.3 Component diagram

```mermaid
flowchart LR
  U[Browser<br/>React SPA] -- "HTTPS, JSON<br/>Authorization: Bearer token" --> R

  subgraph API[Node.js API - Express]
    R[Routes and<br/>input validation] --> A[Auth middleware<br/>token check]
    A --> RM[Role middleware<br/>403 by role]
    RM --> S[Services<br/>business rules,<br/>ownership, transactions]
    S --> P[Prisma<br/>data access]
  end

  P --> DB[(PostgreSQL)]
```

### 2.4 Backend modules

| Module | Sprints | Content |
|---|---|---|
| `auth` | 1 | Login, logout (`revoked_tokens`), current user (`/api/auth/me`), token creation and verification |
| `catalog` | 1–3 | List/search/filter/paginate items (`q`, `status`, `category`, `page`, `pageSize`), add item (optional `category`), edit item (`name`, `description`, `category`), status lifecycle (`AVAILABLE`, `MAINTENANCE`, `RETIRED`) |
| `requests` | 1–2 | Create request, list own requests, list managed requests, reject `PENDING` request with `reason`, cancel own `PENDING` request |
| `loans` | 1–3 | Checkout (`dueDays` 1–30, default 7), list/filter own and managed loans (`status`, `overdue`, `q`), record return (`RETURNED`), derive `overdue` at read time via `Clock` (`D-24`) |
| `inventory` | 3 | Custodian-scoped inventory summary counts (`available`, `onLoan`, `maintenance`, `retired`, `totalItems`, `overdue`) and `dueAt ASC`-sorted `overdueLoans` (`GET /api/inventory/summary`, `F-12`) |

Each module contains its routes, its service and its input schemas. Modules communicate through service functions (`inventory` reuses `isLoanOverdue` from `loans`), never through cross-module raw table coupling.

### 2.5 Where each category of rule is enforced

| Category | Enforced in | Why there |
|---|---|---|
| Authentication (valid token) | Auth middleware | Single entry point for all protected routes |
| Role permission (is this role allowed?) | Role middleware, declared per route | Visible and testable per endpoint |
| Ownership and scope (is this record mine or in my scope?) | Services, through the query filter | The decision depends on the record |
| State transitions and business rules | Services, inside a transaction | Rules must hold regardless of which client calls the API |
| Uniqueness and integrity (one active loan per item, etc.) | **Database constraints** | Last line of defense under concurrent requests |
| Input shape and types | Route validation (schemas) | Reject malformed input before any logic |

---

## 3. Technology stack

| Layer | Technology | Purpose | Alternative not chosen |
|---|---|---|---|
| Language | TypeScript (strict mode) | One typed language for frontend and backend | Plain JavaScript |
| Runtime | Node.js, current LTS version, pinned in `.nvmrc` and `engines` | Run the API | Other runtimes |
| API framework | Express | HTTP routing and middleware | Fastify, NestJS |
| Validation | Zod | Request schemas, typed inputs | Manual validation |
| ORM and migrations | Prisma and Prisma Migrate | Typed data access, versioned migrations | Raw SQL, TypeORM |
| Database | PostgreSQL 16 | Durable relational storage, partial unique indexes, row locking | MySQL (no partial indexes), SQLite (file lost on redeployment without a volume) |
| Authentication | Signed JWT (D-14) with revocation list (D-18); library and password-hashing algorithm are specified in section 9 | Stateless session | Server-side sessions |
| Frontend | React with Vite and React Router | Single-page application | Server-rendered pages |
| Unit and integration tests | Vitest, with Supertest for HTTP-level API tests | Rules, persistence, permissions | Jest |
| End-to-end tests | Playwright | Critical user journeys through the UI | Cypress |
| Package manager | npm, with a committed lock file | Reproducible installs | pnpm, yarn |

Exact dependency versions are fixed by the lock files and are not repeated in this document.

---

## 4. Repository structure

```
cpe334-inventory-borrowing/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/            # 6 additive SQL migrations (constraints & indexes)
│   │   └── seed.ts                # idempotent demo accounts, items, initial loan
│   ├── src/
│   │   ├── app.ts                 # Express app + /health + /api/ready + production SPA fallback
│   │   ├── server.ts              # process entry point
│   │   ├── config.ts              # Zod-validated environment variables
│   │   ├── middleware/            # authenticate, requireRole, validateUuidParam, errorHandler
│   │   ├── lib/                   # prisma client, AppError helpers, injectable Clock
│   │   └── modules/
│   │       ├── auth/
│   │       ├── catalog/
│   │       ├── requests/
│   │       ├── loans/
│   │       └── inventory/
│   └── tests/
│       ├── unit/
│       └── integration/
├── frontend/
│   ├── src/                       # pages, shared UI state/badge components, api client, AuthContext
│   └── e2e/                       # Playwright tests (Chromium)
├── deploy/                        # Cloud Run smoke check script & offline Python tests
├── docs/                          # srs, decisions, features, system-sds, change-register, traceability
│   ├── sprints/                   # sprint-1, sprint-2, sprint-3 feature contracts & plan
│   └── evidence/                  # Sprint 2 & Sprint 3 captured test outputs & screenshots
├── .github/workflows/             # ci-docker.yml & deploy.yml
├── Dockerfile                     # multi-stage API + static SPA production image
├── .env.example
├── .gitignore
└── README.md
```

The Express `app` is exported separately from the code that starts the server, so integration tests can call the API without opening a network port.

---

## 5. Data model

### 5.1 Entities and relationships

```mermaid
erDiagram
  USER ||--o{ ITEM : "manages (managed_by)"
  USER ||--o{ LOAN_REQUEST : "submits (borrower_id)"
  ITEM ||--o{ LOAN_REQUEST : "is requested in"
  LOAN_REQUEST ||--o| LOAN : "is fulfilled by"
  ITEM ||--o{ LOAN : "is lent in"
  USER ||--o{ LOAN : "borrows (borrower_id)"
  USER ||--o{ LOAN : "checks out (custodian_id)"

  USER {
    uuid id PK
    string username UK
    string password_hash
    string display_name
    enum role
    timestamptz created_at
  }
  ITEM {
    uuid id PK
    string asset_tag UK
    string name
    text description
    string category "nullable, indexed (S3)"
    enum status "AVAILABLE, ON_LOAN, MAINTENANCE, RETIRED"
    uuid managed_by FK
    timestamptz created_at
  }
  LOAN_REQUEST {
    uuid id PK
    uuid item_id FK
    uuid borrower_id FK
    enum status "PENDING, FULFILLED, REJECTED, CANCELLED"
    timestamptz created_at
    timestamptz fulfilled_at
    string reject_reason "nullable (S2)"
    timestamptz rejected_at "nullable (S2)"
    timestamptz cancelled_at "nullable (S2)"
  }
  LOAN {
    uuid id PK
    uuid item_id FK
    uuid borrower_id FK
    uuid request_id FK
    uuid custodian_id FK
    enum status "ACTIVE, RETURNED"
    timestamptz checked_out_at
    timestamptz due_at "S2"
    timestamptz returned_at "nullable (S2)"
  }
  REVOKED_TOKEN {
    string jti PK
    timestamptz expires_at
    timestamptz revoked_at
  }
```

### 5.2 Tables (Final Sprint 3 Schema)

All identifiers are UUIDs. All timestamps are `timestamptz` and are stored in UTC.

**`users`**

| Column | Type | Constraints |
|---|---|---|
| id | uuid | PK |
| username | varchar(50) | NOT NULL, UNIQUE |
| password_hash | varchar | NOT NULL (hash only, never the password) |
| display_name | varchar(100) | NOT NULL |
| role | enum `Role` (`BORROWER`, `CUSTODIAN`) | NOT NULL |
| created_at | timestamptz | NOT NULL, default now |

**`items`**

| Column | Type | Constraints |
|---|---|---|
| id | uuid | PK |
| asset_tag | varchar(30) | NOT NULL, UNIQUE |
| name | varchar(100) | NOT NULL, non-unique index (`S3-05`) |
| description | text | NOT NULL, default empty string |
| category | varchar(50) | NULL, non-unique index (`S3-04`/`S3-05`, `D-28`) |
| status | enum `ItemStatus` (`AVAILABLE`, `ON_LOAN`, `MAINTENANCE`, `RETIRED`) | NOT NULL, default `AVAILABLE`, non-unique index (`S3-05`) |
| managed_by | uuid | NOT NULL, FK → `users.id`, ON DELETE RESTRICT |
| created_at | timestamptz | NOT NULL, default now |

**`loan_requests`**

| Column | Type | Constraints |
|---|---|---|
| id | uuid | PK |
| item_id | uuid | NOT NULL, FK → `items.id`, ON DELETE RESTRICT |
| borrower_id | uuid | NOT NULL, FK → `users.id`, ON DELETE RESTRICT |
| status | enum `RequestStatus` (`PENDING`, `FULFILLED`, `REJECTED`, `CANCELLED`) | NOT NULL, default `PENDING` |
| created_at | timestamptz | NOT NULL, default now |
| fulfilled_at | timestamptz | NULL until fulfilled |
| reject_reason | varchar(500) | NULL unless `REJECTED` (`S2`) |
| rejected_at | timestamptz | NULL unless `REJECTED` (`S2`) |
| cancelled_at | timestamptz | NULL unless `CANCELLED` (`S2`) |

**`loans`**

| Column | Type | Constraints |
|---|---|---|
| id | uuid | PK |
| item_id | uuid | NOT NULL, FK → `items.id`, ON DELETE RESTRICT |
| borrower_id | uuid | NOT NULL, FK → `users.id`, ON DELETE RESTRICT |
| request_id | uuid | NOT NULL, UNIQUE, FK → `loan_requests.id` (one loan per request) |
| custodian_id | uuid | NOT NULL, FK → `users.id`, ON DELETE RESTRICT |
| status | enum `LoanStatus` (`ACTIVE`, `RETURNED`) | NOT NULL, default `ACTIVE` |
| checked_out_at | timestamptz | NOT NULL, default now |
| due_at | timestamptz | NOT NULL, default `CURRENT_TIMESTAMP + INTERVAL '7 days'` (`S2`, `D-24`) |
| returned_at | timestamptz | NULL unless `RETURNED` (`S2`, `D-23`) |

`OVERDUE` is never stored in `loans.status`; it is computed on read (`status = 'ACTIVE' AND now > due_at`) via `isLoanOverdue` (`D-24`).

**`revoked_tokens`** (D-18)

| Column | Type | Constraints |
|---|---|---|
| jti | varchar | PK (the token's unique identifier) |
| expires_at | timestamptz | NOT NULL, indexed (expired rows can be deleted) |
| revoked_at | timestamptz | NOT NULL, default now |

### 5.3 Constraints that protect the business rules

| Constraint | Definition | Protects |
|---|---|---|
| One active loan per item | **Partial unique index** on `loans(item_id)` where `status = 'ACTIVE'` | BR-01, BR-05 |
| One pending request per borrower and item | **Partial unique index** on `loan_requests(item_id, borrower_id)` where `status = 'PENDING'` | BR-06 |
| One loan per request | UNIQUE on `loans(request_id)` | BR-07 |
| Unique login and asset tag | UNIQUE on `users(username)` and `items(asset_tag)` | Identification |
| Valid statuses and roles | PostgreSQL enum types | Invalid states cannot be stored |
| Referential integrity | Foreign keys with ON DELETE RESTRICT | No orphan records |

**Prisma limitation.** Prisma's schema language cannot express partial unique indexes. They are created by hand-written SQL inside a migration (created with `prisma migrate dev --create-only`, then the SQL is edited). Consequences for the team:

- Use `prisma migrate` only. Do **not** use `prisma db push`, which compares the database to `schema.prisma` and may drop indexes it does not know.
- The raw SQL migration is committed and reviewed like any other code.
- A test verifies that the partial indexes exist and reject a second active loan inserted directly in the database.

### 5.4 Ownership and visibility at data level

| Link | Meaning | Used for |
|---|---|---|
| `items.managed_by` → custodian | The managing custodian of an item | BR-03, BR-08: scope of a custodian |
| `loan_requests.borrower_id` | Owner of a request | BR-04: borrower sees only their own |
| `loans.borrower_id` | Owner of a loan | BR-04 |
| `loans.custodian_id` | Custodian who performed the checkout (audit) | History |

Services never fetch a record by id alone. Every query includes the scope of the current user:

- Borrower: `where borrower_id = currentUser.id`.
- Custodian: `where item.managed_by = currentUser.id`.

A record outside the scope is reported as **404** (D-07), so a user cannot learn whether another user's record exists. A malformed identifier is rejected with 422.

The rule that `items.managed_by` must reference a user with role `CUSTODIAN` cannot be expressed as a simple foreign key. It is enforced in the catalog service when an item is created, and by the seed script.

### 5.5 Implemented schema evolution (Sprints 2 and 3)

The model grew through additive, non-destructive Prisma migrations; no Sprint 1 table was redesigned.

| Sprint | Migration | Change | Requirement |
|---|---|---|---|
| 1 | `20261105000000_init_database` | Base `users`, `items`, `loan_requests`, `loans`, `revoked_tokens`, plus partial unique indexes (`BR-01`, `BR-05`, `BR-06`) | FR-01–FR-09 |
| 2 | `20261205000000_add_loan_return_and_due_date` | `loans` gains `due_at` and `returned_at` (with backfill for active/existing Sprint 1 loans); `LoanStatus` gains `RETURNED` (`OVERDUE` derived on read per `D-24`) | FR-10, FR-13, FR-14 |
| 2 | `20261206000000_add_request_reject_cancel` | `RequestStatus` gains `REJECTED` and `CANCELLED`; `loan_requests` gains `reject_reason`, `rejected_at`, `cancelled_at` (`D-22` keeps checkout from `PENDING`) | FR-12, FR-19, D-22, D-25 |
| 2 | `20261206000100_add_item_lifecycle_statuses` | `ItemStatus` gains `MAINTENANCE` and `RETIRED` | FR-11, FR-20, D-16, D-26 |
| 3 | `20261210000000_add_item_category` | `items` gains nullable `category VARCHAR(50)` | FR-21, D-28 |
| 3 | `20261210000100_add_item_search_indexes` | Non-unique indexes added on `items(name)`, `items(status)`, and `items(category)` | FR-15, FR-21, NFR-09, D-30 |

---

## 6. Business-rule enforcement map

Test IDs are assigned in the feature contracts (`docs/sprints/sprint-1/`, `sprint-2/`, `sprint-3/`). The test level is fixed here.

| Rule | Application layer | Database safeguard | Test level |
|---|---|---|---|
| BR-01 One active loan per item | Checkout service | Partial unique index on active loans | Integration (API + database) |
| BR-02 Only an `AVAILABLE` item can be requested or checked out | Request and checkout services (`ON_LOAN`, `MAINTENANCE`, `RETIRED` → `409`) | (none) | Integration |
| BR-03 Only the managing custodian can act on or inspect managed items, requests, loans, and inventory summaries | Role middleware and service scope filter (`404` otherwise) | (none) | Integration (role and ownership) |
| BR-04 A borrower only sees and acts on their own records | Service scope filter (`404` otherwise) | (none) | Integration |
| BR-05 Concurrent checkouts produce exactly one active loan | Conditional update inside a transaction | Partial unique index on active loans | Concurrency integration test |
| BR-06 No second pending request for the same item & max 3 simultaneous `PENDING` requests per borrower (`CR-L7-01`) | Request service pre-check (duplicate check + `PENDING` count `< 3`) | Partial unique index on pending requests | Integration (incl. boundary tests) |
| BR-07 Only a `PENDING` request can be checked out, and at most once | Conditional update of the request status (`D-22`: direct from `PENDING`) | UNIQUE on `loans(request_id)` | Integration |
| BR-08 Only the managing custodian adds, edits (name, description, `category`), or changes status of their items | Catalog service sets `managed_by` from token and filters updates by `managed_by` | Foreign key | Integration |
| BR-09 Only an `ACTIVE` loan may be returned (`ACTIVE` → `RETURNED`, item → `AVAILABLE`) | Conditional `updateMany` inside transaction (`409 LOAN_NOT_ACTIVE`) | (none) | Unit, integration, concurrency |
| BR-10 `OVERDUE` derived on read (`status = ACTIVE AND now > due_at`), never stored | `isLoanOverdue` helper using injectable `Clock` (`D-24`) | (none) | Unit (`Clock`) + integration |
| BR-11 Borrower cancels only own `PENDING` request (`409` non-pending, `404` foreign) | Conditional update in request service (`D-25`) | (none) | Integration + concurrency |
| BR-12 – BR-17 `RETIRED` terminal; `ON_LOAN` locked from edit/status transitions; return enables re-borrow; `dueDays` 1–30 immutable (`due_at`) | Catalog, checkout, and request services + Zod schemas (`409` / `422`) | Partial active-loan index + constraints | Integration |
| BR-18 Rejection requires non-empty bounded `reason` on `PENDING` request | `rejectRequestSchema` (`422`) + conditional update (`409`) | (none) | Integration |

### 6.1 Checkout transaction (F-05)

The checkout is the central transition of the product. It runs in a single database transaction and relies on **conditional updates**: the status change itself is the check, so two concurrent requests cannot both pass it.

```mermaid
sequenceDiagram
  actor C as Custodian
  participant API as API (middleware + service)
  participant DB as PostgreSQL

  C->>API: POST checkout for a request
  API->>API: Token valid? Role is CUSTODIAN? (401 / 403)
  API->>DB: BEGIN
  API->>DB: Load request and item in the custodian's scope
  alt not found or not managed by this custodian
    API-->>C: 404
  end
  API->>DB: UPDATE request SET FULFILLED WHERE id AND status = PENDING
  alt 0 rows updated
    API->>DB: ROLLBACK
    API-->>C: 409 request not pending
  end
  API->>DB: UPDATE item SET ON_LOAN WHERE id AND status = AVAILABLE
  alt 0 rows updated
    API->>DB: ROLLBACK
    API-->>C: 409 item unavailable
  end
  API->>DB: INSERT loan (ACTIVE)
  alt unique index violated
    API->>DB: ROLLBACK
    API-->>C: 409 active loan already exists
  end
  API->>DB: COMMIT
  API-->>C: 201 with the loan
```

Why this is concurrency-safe: when two checkouts target the same item, the second conditional update waits for the first transaction's row lock, then finds the status already `ON_LOAN`, updates zero rows, and rolls back with 409. If both somehow reached the insert, the partial unique index rejects the second loan. The API maps a unique-violation error from Prisma (code `P2002`) to 409.

*Other pending requests:* Under assumption A-08 (Q-03), if other borrowers submitted pending requests for the same item, those requests remain in `PENDING` status. They cannot be fulfilled while the item is `ON_LOAN`.

### 6.2 Request creation (F-04)

The request service checks that the item exists, is `AVAILABLE` (409 otherwise), then inserts a `PENDING` request. The partial unique index rejects a second pending request from the same borrower for the same item (409).

---

## 7. Database setup, migrations and seed

### 7.1 Environments

| Database | Purpose |
|---|---|
| `inventory_dev` | Local development and demonstration |
| `inventory_test` | Automated tests, emptied and re-seeded before each integration test run |

PostgreSQL runs locally or in a container started for development. The connection is given only through the `DATABASE_URL` environment variable (documented in `.env.example`).

### 7.2 Commands (documented in `README.md`)

| Command | Effect |
|---|---|
| `cd backend && npx dotenv-cli -e ../.env -- npx prisma migrate deploy` | Apply pending migrations (`npm run db:migrate` runs inside `backend/`, so `dotenv-cli` loads the root `.env`) |
| `cd backend && npx dotenv-cli -e ../.env -- npm run db:seed` | Insert demo data (idempotent) |
| `npm run db:reset` | Drop, recreate, migrate and seed (when database env is loaded) |
| `npm test` | Run Vitest unit and integration tests sequentially against `inventory_test` |
| `npm run test:e2e` | Run Playwright Chromium end-to-end suite against `inventory_test` (with `db:seed:e2e` / `e2e:cleanup`) |

### 7.3 Seed content (synthetic data only)

| Data | Content |
|---|---|
| Users | 2 borrowers (`borrower1`, `borrower2`) and 2 custodians (`custodian1`, `custodian2`) with synthetic names. All share `SEED_DEMO_PASSWORD`, hashed with `argon2id` (`backend/prisma/seed.ts` refuses the default demo password when `NODE_ENV=production`) |
| Items | 8 items (`EQ-001` to `EQ-008`) with unique asset tags, split between the two custodians (4 each) |
| State | `EQ-001` already `ON_LOAN`, with a `FULFILLED` request and an `ACTIVE` loan, so unavailability rejections and due-date behavior can be demonstrated immediately |

Seed properties:

- **Repeatable:** items and users are upserted by `asset_tag` and `username`; running the seed twice creates no duplicates (`TEST-40`–`TEST-42`, `S3-11`).
- **No secrets in Git:** `.env.example` contains only dummy values; real passwords live in private handoffs or Cloud Run Secret Manager.
- **Reproducible demo:** re-running migrations + seed or `e2e:cleanup` returns the database to a clean known state.

### 7.4 Persistence

All domain data lives in PostgreSQL. The API keeps no domain state in memory, so items, categories, requests, loans, and revoked tokens survive an API process restart or Cloud Run redeployment (`NFR-03`, verified automatically in `backend/tests/integration/restart-persistence.test.ts`).

---

## 8. Role and permission matrix

Authorization is enforced by the backend on every request. Hiding a button in the UI is never an authorization mechanism. The identity and role of the caller come from the authenticated token and the database (section 9), never from a client-supplied user id or role.

### 8.1 Response convention (D-07, D-32)

| Code | Meaning | Example |
|---|---|---|
| 400 | Malformed JSON request body (`INVALID_JSON`) | Invalid syntax caught by `errorHandler` |
| 401 | Not authenticated (missing, invalid, expired or revoked token) | Anonymous call to `GET /api/items` |
| 403 | Authenticated, but the role is not allowed for the operation | Borrower calls checkout or `/api/inventory/summary` |
| 404 | Role allowed, but the record does not exist or is outside the caller's scope | Borrower reads/cancels another borrower's request; custodian acts on another's item |
| 409 | Conflict with the current state | Request for a non-`AVAILABLE` item; edit `RETIRED` item |
| 422 | Invalid input | Missing `itemId`, invalid UUID param, `category > 50` chars, invalid `dueDays` |

### 8.2 Permission matrix (Final Sprint 3)

| Operation | Endpoint | Anonymous | Borrower | Custodian | Record scope |
|---|---|---|---|---|---|
| Log in | `POST /api/auth/login` | Allowed | n/a | n/a | n/a |
| Log out | `POST /api/auth/logout` | 401 | Allowed | Allowed | Own token |
| Current user | `GET /api/auth/me` | 401 | Allowed | Allowed | Own identity |
| Health check | `GET /health` | Allowed | Allowed | Allowed | Liveness only, no private data |
| Readiness check | `GET /api/ready` | Allowed | Allowed | Allowed | Executes `SELECT 1` (`200` / `503`), no private data |
| List / search / paginate catalog | `GET /api/items?q=&status=&category=&page=&pageSize=` | 401 | Allowed | Allowed | All items with status & `category`; holder identity never exposed (`D-08`) |
| Add item | `POST /api/items` | 401 | 403 | Allowed | New item gets `managed_by` = caller (`BR-08`), optional `category` |
| Edit item (`name`, `description`, `category`) | `PATCH /api/items/:id` | 401 | 403 | Allowed | Managed item only (`404` otherwise); `409` if `RETIRED` (`S2`, `S3`) |
| Transition item status (`AVAILABLE`, `MAINTENANCE`, `RETIRED`) | `POST /api/items/:id/status` | 401 | 403 | Allowed | Managed item only (`404` otherwise); `409` if `ON_LOAN` or invalid transition (`S2`) |
| Request an item | `POST /api/requests` | 401 | Allowed | 403 | Borrower is the caller; item must be `AVAILABLE` (`409` otherwise) |
| List own requests | `GET /api/requests/mine` | 401 | Allowed | 403 | Own requests only (with `rejectReason` if rejected) |
| Cancel own `PENDING` request | `POST /api/requests/:id/cancel` | 401 | Allowed | 403 | Own `PENDING` request only (`404` foreign, `409` non-pending) (`S2`) |
| List managed requests | `GET /api/requests` | 401 | 403 | Allowed | Requests of items where `managed_by` = caller |
| Check out a request (`dueDays` 1–30, default 7) | `POST /api/requests/:id/checkout` | 401 | 403 | Allowed | Request concerns a managed item (`404` otherwise) and is `PENDING` (`409` otherwise) (`S1`, `S2`) |
| Reject a `PENDING` request (`reason`) | `POST /api/requests/:id/reject` | 401 | 403 | Allowed | Managed item (`404` otherwise), `PENDING` (`409` otherwise), bounded non-empty `reason` (`422`) (`S2`) |
| List / filter own loans | `GET /api/loans/mine?status=&overdue=&q=` | 401 | Allowed | 403 | Own loans only, with `dueAt` and read-time `overdue` (`S1`, `S2`, `S3-D2`) |
| List / filter managed loans | `GET /api/loans?status=&overdue=&q=` | 401 | 403 | Allowed | Loans of items where `managed_by` = caller (`S1`, `S2`, `S3-D2`) |
| Record return of an `ACTIVE` loan | `POST /api/loans/:id/return` | 401 | 403 | Allowed | Managed item's `ACTIVE` loan (`404` foreign, `409 LOAN_NOT_ACTIVE` otherwise) (`S2`) |
| Inventory summary & overdue report | `GET /api/inventory/summary` | 401 | 403 | Allowed | Counts + `dueAt ASC` overdue `ACTIVE` loans for items where `managed_by` = caller (`S3`) |

### 8.3 Ownership rules

| Rule | Requirement |
|---|---|
| A borrower sees and acts only on their own requests and loans; another borrower's record returns 404 with no private data. | BR-04 |
| A custodian sees and acts only on requests and loans of items they manage; another custodian's record returns 404. | BR-03 |
| Only the managing custodian can check out a request. | BR-03 |
| A custodian cannot add or modify items on behalf of another custodian. | BR-08 |
| No endpoint accepts a user id, role or `managed_by` value from the client. | NFR-01 |

### 8.4 Where each check happens

| Check | Layer (section 2.5) |
|---|---|
| Valid token | Auth middleware |
| Role (401/403) | Role middleware, declared per route |
| Ownership and scope (404) | Service, through the query filter |

### 8.5 Delivered Sprint 2 and 3 extensions

All Sprint 2 and Sprint 3 extensions are integrated into section 8.2: return (`FR-10`), borrower cancellation (`FR-12`), custodian rejection with reason (`FR-19`), item edit/maintenance/retire (`FR-11`, `FR-20`), search/filtering (`FR-15`, `FR-22`), item categories and optional pagination (`FR-21`, `D-28`, `D-29`), and custodian inventory summary (`FR-16`, `D-31`). Per `D-22`, checkout continues directly from `PENDING` without an intermediate `APPROVED` state. Post-Sprint 1 role and scope isolation across every added endpoint is verified in `backend/tests/integration/post-sprint1-access-matrix.test.ts` (`S3-13`).

## 9. Authentication and token lifecycle

This section implements D-14 (signed token, 60 minutes) and D-18 (logout by revocation of the token identifier). It covers FR-01, FR-02, FR-03, NFR-02 and NFR-06.

### 9.1 Credential handling

| Aspect | Design | Requirement |
|---|---|---|
| Storage | Only a salted hash is stored in `users.password_hash`. The plain password is never stored or logged. | NFR-02 |
| Algorithm | **argon2id** through the `argon2` package, default parameters. The salt is generated by the library and embedded in the hash string (D-19). | NFR-02 |
| Seed accounts | The seed hashes `SEED_DEMO_PASSWORD` with the same function. No password appears in Git. | NFR-04 |
| Verification | `argon2.verify(hash, password)`. | FR-01 |

### 9.2 Token format

A signed JWT (HS256) sent in the `Authorization: Bearer <token>` header. The signing secret comes from the `JWT_SECRET` environment variable and is never committed.

| Claim | Content |
|---|---|
| `sub` | User id (uuid) |
| `jti` | Unique token identifier (random uuid), used for revocation |
| `iat` | Issued-at time |
| `exp` | Expiry time: `iat` + `JWT_EXPIRES_IN_MINUTES` (default 60, NFR-06) |

The token carries no role. On every request the auth middleware loads the user from the database by `sub`, so the role used for authorization is always the current one (D-20). A request body or header can never supply a user id or role.

### 9.3 Lifecycle

| Step | Behavior |
|---|---|
| Login | `POST /api/auth/login` with `{ username, password }`. On success: 200 with `{ token, expiresAt, user: { id, username, displayName, role } }`. No refresh token in Sprint 1. |
| Use | The SPA sends the token on every request. The auth middleware checks, in this order: header present, signature valid, `exp` not passed, `jti` not in `revoked_tokens`, user still exists. Any failure returns 401 with the generic error body. |
| Current user | `GET /api/auth/me` returns the identity and role of the authenticated user (FR-03). |
| Logout | `POST /api/auth/logout` inserts the token's `jti` with its `exp` into `revoked_tokens` and returns 204. The same token is rejected with 401 afterwards (FR-02). |
| Expiry | After 60 minutes the token is rejected with 401. The user must log in again. |
| Cleanup | Rows of `revoked_tokens` whose `expires_at` has passed are useless and can be deleted by a periodic cleanup (not required in Sprint 1). |

```mermaid
sequenceDiagram
  actor U as User (SPA)
  participant API as API
  participant DB as PostgreSQL

  U->>API: POST /api/auth/login {username, password}
  API->>DB: SELECT user by username
  API->>API: argon2.verify(hash, password)
  alt unknown user or wrong password
    API-->>U: 401 "Invalid username or password"
  end
  API-->>U: 200 {token (sub, jti, exp), user}
  U->>API: GET /api/items (Bearer token)
  API->>API: verify signature and exp
  API->>DB: jti revoked? user exists?
  API-->>U: 200
  U->>API: POST /api/auth/logout (Bearer token)
  API->>DB: INSERT revoked_tokens (jti, exp)
  API-->>U: 204
  U->>API: GET /api/auth/me (same token)
  API->>DB: jti revoked?
  API-->>U: 401
```

### 9.4 Invalid credentials

Unknown username and wrong password return the **same** 401 response with the same message, "Invalid username or password" (FR-01). For an unknown username the service still runs a verification against a fixed dummy hash, so response time does not reveal whether the account exists.

### 9.5 Client-side token storage

The SPA keeps the token in `sessionStorage`, so a page refresh keeps the session and closing the tab ends it (D-21). On logout, and on any 401 response, the SPA deletes the token and returns to the login screen. This storage is readable by scripts, which is an accepted limitation for a course project with synthetic data. It is listed in the limitations of the final report.

### 9.6 Failure behavior

| Situation | Response |
|---|---|
| Missing, malformed or badly signed token | 401 |
| Expired token | 401 |
| Revoked token (after logout) | 401 |
| Token of a deleted user | 401 |
| Validation error on the login body (missing field) | 422 |

Error bodies follow the uniform format of section 10 and never contain stack traces or internal details (NFR-05).

### 9.7 Verification

| Requirement | Verified by |
|---|---|
| FR-01 | Integration test: valid login, wrong password and unknown user return the identical 401 body |
| FR-02 | Integration test: token rejected with 401 after logout |
| FR-03 | Integration test: `/me` returns the caller's identity and role |
| NFR-02 | Test: stored value differs from the password and has the argon2id format |
| NFR-06 | Test with a short expiry in the test configuration: expired token returns 401 |

Test IDs are assigned in the contract of F-01 (Issue #6).

## 10. API conventions and error handling

This section applies to every endpoint. Detailed request and response shapes are fixed in the feature contracts (Issues #6 to #8).

### 10.1 Endpoint conventions

| Aspect | Convention |
|---|---|
| Base path | All application endpoints are under `/api`. `GET /health` is outside `/api`; `GET /api/ready` checks PostgreSQL readiness. |
| Format | JSON only (`Content-Type: application/json`), UTF-8. Malformed JSON payloads return `400 INVALID_JSON` (`D-32`). |
| Resource names | Plural nouns in lowercase for collections (`/api/items`, `/api/requests`, `/api/loans`) and `/api/inventory/summary` for the custodian report. |
| Actions that are state transitions | A sub-resource verb on the record (`POST /api/requests/{id}/checkout`, `/reject`, `/cancel`; `POST /api/loans/{id}/return`; `POST /api/items/{id}/status`). |
| Views scoped to the caller | `/mine` suffix for the borrower's own records (`/api/requests/mine`, `/api/loans/mine`). |
| Identifiers | UUIDs. A malformed identifier returns 422 (`validateUuidParam`). |
| Dates | ISO 8601 strings in UTC, for example `2026-11-04T11:30:00.000Z` (A-05). |
| Field names | camelCase in JSON (`itemId`, `assetTag`, `dueAt`, `totalItems`), snake_case in the database. |
| Caller identity | Always from the token. No request carries a user id, role or `managed_by` value. |

### 10.2 Success responses

| Case | Status | Body |
|---|---|---|
| Read | 200 | The resource, plain array (default for `GET /api/items` when `page`/`pageSize` are omitted), or `{ items, total, page, pageSize, totalPages }` when pagination params are requested (`D-29`) |
| Creation | 201 | The created resource |
| Action without content (logout) | 204 | Empty |

`GET /api/items` preserves plain-array responses by default for `NFR-12` backward compatibility, and switches to deterministic `ORDER BY created_at ASC, id ASC` pagination when either `page` (default `1`) or `pageSize` (`1..100`, default `20`) is provided (`D-29`, `S3-05`).

### 10.3 Error format

Every error has the same body:

    { "error": { "code": "ITEM_UNAVAILABLE", "message": "This item is not available." } }

| Status | Codes (examples) | Used when |
|---|---|---|
| 400 | `INVALID_JSON` | Malformed JSON request body (`errorHandler` catches body-parser `SyntaxError`, `D-32`) |
| 401 | `UNAUTHENTICATED`, `INVALID_CREDENTIALS` | Missing, invalid, expired or revoked token; wrong login |
| 403 | `FORBIDDEN_ROLE` | Role not allowed for the operation |
| 404 | `NOT_FOUND` | Record absent or outside the caller's scope |
| 409 | `ITEM_UNAVAILABLE`, `REQUEST_NOT_PENDING`, `DUPLICATE_PENDING_REQUEST`, `REQUEST_LIMIT_REACHED`, `ACTIVE_LOAN_EXISTS`, `DUPLICATE_ASSET_TAG`, `LOAN_NOT_ACTIVE`, `ITEM_ON_LOAN`, `INVALID_TRANSITION` | Conflict with current entity state or unique database constraint |
| 422 | `VALIDATION_ERROR` | Invalid input (Zod schema or invalid UUID parameter); may include `details` |
| 500 | `INTERNAL_ERROR` | Unexpected failure (generic message only) |

Rules:

- `code` is stable and machine-readable; `message` is plain language for the user.
- A 500 returns a generic message. Stack traces, SQL errors, file paths and library messages are logged on the server and never sent (NFR-05).
- A 401 or 404 body never contains private data (NFR-01, BR-04).
- Unknown routes return 404 with the same format.

### 10.4 Validation

| Aspect | Convention |
|---|---|
| Where | Route layer, with Zod schemas, before any service call. |
| Unknown fields | Ignored, never trusted; identity fields are never read from the body. |
| Order of checks | Authentication (401), role (403), input validation (422), scope (404), state (409). |

### 10.5 Mapping of database errors

| Database error | HTTP result |
|---|---|
| Unique violation (Prisma `P2002`) on active-loan, pending-request, or item asset_tag index | 409 with the matching code (`ACTIVE_LOAN_EXISTS`, `DUPLICATE_PENDING_REQUEST`, `DUPLICATE_ASSET_TAG`) |
| Zero rows updated by a conditional update | 409 |
| Any other database error | 500 `INTERNAL_ERROR`, details logged only |

### 10.6 Verification

| Requirement | Verified by |
|---|---|
| NFR-01 | API test over every protected endpoint without a token: 401 and no private data |
| NFR-05 | API test that triggers a server error and inspects the body |
| D-07 | Integration tests per code: 401, 403, 404, 409, 422 |

Test IDs are assigned in the feature contracts (Issues #6 to #8).

## 11. UI conventions

This section applies to every screen. It implements NFR-07 and the role-based navigation of the SPA. The UI never enforces authorization: it only reflects what the API allows, and every rule is enforced by the backend (section 8).

### 11.1 Screens and navigation (Final Sprint 3)

| Screen | Route | Borrower | Custodian | Feature |
|---|---|---|---|---|
| Login | `/login` | Public | Public | F-01 |
| Catalog | `/items` | Yes (search `q`, filter `status`/`category`) | Yes (search/filter + Add/Edit/Category/Maintenance/Retire) | F-03, F-10, F-11 |
| My requests and loans | `/my` | Yes (cancel `PENDING`, search/filter loans, view `dueAt`/`OVERDUE`) | Hidden | F-04, F-06, F-08, F-09, F-11 |
| Requests to process | `/manage/requests` | Hidden | Yes (`dueDays` 1–30 checkout, reject with `reason`) | F-05, F-06, F-08, F-09 |
| Active loans | `/manage/loans` | Hidden | Yes (search/filter `status`/`overdue`/`q`, record return) | F-06, F-07, F-08, F-11 |
| Inventory summary | `/manage/summary` | Hidden | Yes (KPI cards & `dueAt ASC` overdue loans table + retry) | F-12 |
| Not found fallback | `*` | Yes | Yes | UI shell |

- The navigation bar shows only the entries of the current role, read from `GET /api/auth/me`. It also shows the user's display name and a **Log out** button.
- An unauthenticated visitor is redirected to `/login`. After login, the user lands on `/items`.
- Typing the URL of a hidden screen does not grant access: the API answers 403 and the screen shows the error state.

### 11.2 Shared behavior of every screen that loads data

| State | Behavior | Test |
|---|---|---|
| Loading | A visible loading indicator replaces the content. Action buttons are disabled while their request is pending (prevents double submit). | E2E |
| Empty | A message states that there is nothing to show and, where useful, what to do next (for example "No requests yet"). | E2E |
| Error | A message shows the reason returned by the server, in plain language, with a retry action for read errors. | E2E |
| Success | The result is displayed after the server confirms. The UI never assumes success before the response. | E2E |

### 11.3 Server errors shown to the user

| Status | Display |
|---|---|
| 401 | The token is deleted and the user is sent to `/login` with the message "Your session has expired, please log in again." |
| 403 | "You are not allowed to do this." |
| 404 | "This record was not found." |
| 409 | The `message` from the server (for example "This item is not available."). The screen refreshes its data. |
| 422 | Field-level messages from `details`, next to the fields. |
| 500 or network failure | A generic message, "Something went wrong, please try again." No technical detail is shown. |

### 11.4 Forms

| Rule | Detail |
|---|---|
| Client-side checks | Required fields and length hints only, to help the user. They are not trusted: the server always validates (section 10.4). |
| Login form | One generic message for invalid credentials, identical for an unknown user and a wrong password (FR-01). The password field is never prefilled or logged. |
| Add / Edit item form | Fields: asset tag (on create), name, description, optional category (`1–50` chars, blank clears on edit). `managed_by` is never sent (BR-08). |
| Request action | Button "Request" on an `AVAILABLE` item; non-`AVAILABLE` items cannot be borrowed and the server enforces `BR-02` (`409`). |
| Checkout & reject actions | Custodian sets `dueDays` (visible label "Due days", default 7, 1–30) before checkout, or enters a mandatory rejection `reason`. |

### 11.5 Accessibility and consistency

- Status and `OVERDUE` badges are always rendered as uppercase text labels, never by color alone.
- Every form control has an explicit visible label or `aria-label` (including `Due days`, category, and filter controls).
- Shared `LoadingState`, `EmptyState`, and `ErrorState` components render consistent loading, empty, and error/retry states across all screens (`S3-07`, `S3-10`).
- Contrast compliance (`NFR-11`, WCAG 2.1 AA `>= 4.5:1`) was hardened in `frontend/src/index.css` and verified automatically in `S3-08` (`D-32`).

### 11.6 Verification

| Requirement | Verified by |
|---|---|
| NFR-07 | Playwright E2E tests covering loading, empty, and error+retry states, Add Item (`TEST-45`), Request button (`TEST-57`), `/manage/summary` (`TEST-164`), and UI states (`TEST-168`, `TEST-169`) |
| NFR-11 | Automated CSS token contrast ratio test (`TEST-165`) and Playwright label/badge check (`TEST-166`) (`S3-08`) |
| FR-02 | E2E: after logout the user is back on `/login` and a protected screen is not reachable |

---

## 12. Configuration and deployment architecture

This section covers NFR-04 (externalized configuration, no committed secret) and NFR-10 (clean checkout, Docker/Cloud Run deployment delivered in Lab 5 and maintained through Sprint 3).

### 12.1 Configuration principles

| Principle | Detail |
|---|---|
| Environment only | All configuration is read from environment variables in `backend/src/config.ts`. No value is hard-coded. |
| Fail fast | At startup the API validates the variables with a Zod schema. A missing or invalid required variable stops the process with a clear message that never prints secret values. |
| No secret in Git | `.env` is listed in `.gitignore`. `.env.example` is committed and contains only dummy values. |
| Same code everywhere | Local, test and deployed environments differ only by variable values. |

### 12.2 Environment variables

| Variable | Required | Example (dummy) | Purpose | Secret |
|---|---|---|---|---|
| `NODE_ENV` | Yes | `development` | `development`, `test` or `production` | No |
| `PORT` | No (default 3000) | `3000` | API listening port | No |
| `DATABASE_URL` | Yes | `postgresql://user:password@localhost:5432/inventory_dev` | PostgreSQL connection (section 7.1) | Yes |
| `JWT_SECRET` | Yes | `change-me-use-a-long-random-value` | HS256 signing key (section 9.2); at least 32 characters | Yes |
| `JWT_EXPIRES_IN_MINUTES` | No (default 60) | `60` | Token lifetime (NFR-06); shortened in tests | No |
| `SEED_DEMO_PASSWORD` | Seed only | `change-me-demo` | Password given to the demo accounts by the seed (section 7.3) | Yes |
| `CORS_ORIGIN` | No (default `http://localhost:5173`) | `http://localhost:5173` | Allowed browser origin in split-origin dev | No |
| `VITE_API_URL` | No (default `http://localhost:3000`) | `http://localhost:3000` | API base URL compiled into the SPA (dev/build) | No |
| `CLIENT_DIST_PATH` | No (defaults to `../frontend/dist`, `/app/frontend/dist` in Docker) | `/app/frontend/dist` | Directory containing built Vite SPA served by Express in production | No |

The test environment uses `DATABASE_URL` pointing to `inventory_test` (section 7.1). Real values are never written in the PDF, the README or Git; demo credentials are shared through the private course handoff.

### 12.3 Local setup (summary, detailed in the README)

| Step | Command |
|---|---|
| 1. Install dependencies | `npm install` (backend and frontend) |
| 2. Configure | Copy `.env.example` to `.env` and set the values |
| 3. Start PostgreSQL | Local installation or a development container |
| 4. Create schema and demo data | `npm run db:migrate`, then `npm run db:seed` |
| 5. Run | Start the API and the SPA (commands in the README) |
| 6. Test | `npm test` (unit and integration), then the Playwright command for E2E |

### 12.4 Container-readiness design

| Requirement | Design choice |
|---|---|
| Stateless API | No domain state in process memory; sessions are tokens plus the `revoked_tokens` table (D-14, D-18). Several API instances can run behind a load balancer. |
| Durable data | All data lives in PostgreSQL, which needs a persistent volume or a managed instance (NFR-03). |
| Config by environment | Section 12.2; nothing is read from local files at runtime. |
| Logs | Written to standard output, one line per event, with no secret or password. |
| Health | `GET /health` returns 200 for the platform health check and does not expose private data. |
| Migrations | `prisma migrate deploy` is run as an explicit step before starting the new API version, never by `db push`. |
| Reproducible build | npm lock files committed; Node version pinned in `.nvmrc` and `engines`. |

### 12.5 Implemented Docker packaging (Lab 5, maintained S2–S3)

| Layer | Content |
|---|---|
| Single multi-stage `Dockerfile` | Builds `backend` TypeScript + Prisma client and `frontend` Vite SPA into a single Node.js runtime image running as non-root `node` on `PORT` (default `3000`). In production (`NODE_ENV=production`), `backend/dist/server.js` serves both `/api/*` and the static SPA (`CLIENT_DIST_PATH=/app/frontend/dist`), exposing `/health` and `/api/ready`. |
| Migrations & seed execution | Runs cleanly via `npx prisma migrate deploy` and `npm run db:seed` using the same image (`s9bc98308-migrate` Cloud Run Job). |

### 12.6 Implemented GCP deployment (Lab 5, maintained S2–S3)

| Component | GCP service | Notes |
|---|---|---|
| API + SPA container | Cloud Run (`s9bc98308`) | Single-origin stateless service scaling to zero (`min-instances=0`), configured via env vars and Secret Manager |
| Database | Cloud SQL for PostgreSQL | Managed persistent instance; schema managed via `s9bc98308-migrate` before traffic switch |
| Secrets | Secret Manager | `DATABASE_URL`, `JWT_SECRET`, and `SEED_DEMO_PASSWORD` injected at runtime |
| Images | Artifact Registry | Built and pushed by GitHub Actions workflows |
| Delivery & Verification | `.github/workflows/ci-docker.yml` + `deploy.yml` | PRs to `sprint-1/2/3-staging` and `main` run Vitest, `npm run build`, Playwright E2E, `deploy/tests`, and Docker build; `deploy.yml` deploys accepted releases on `main` and runs `deploy/smoke_test.py` (`NFR-15`) |

### 12.7 Release flow

`feature branch` → PR into `sprint-<N>-staging` (reviewed by peer + green CI) → integration & RC validation → reviewed release PR into `main` → immutable tag (`v1.0-sprint1`, `v2.0-sprint2`, `v3.0-final`) → `deploy.yml` builds, migrates, and deploys to Cloud Run.

### 12.8 Verification

| Requirement | Verified by |
|---|---|
| NFR-04 | Repository inspection (`.env` ignored, `.env.example` complete), `gitleaks` history scan, and clean-clone setup (`README.md`) |
| NFR-10 | Documented setup in `README.md` (`S3-14`, `DEF-S1-03`) and multi-stage `Dockerfile` build in CI |
| NFR-03 | Automated restart-persistence integration test (`backend/tests/integration/restart-persistence.test.ts`, `S3-11`, `DEF-S1-01`) and Cloud SQL persistence check |

---

## Change history

| Version | Date | Change | Author |
|---|---|---|---|
| 0.1 | 03/11/2026 | Sections 1 to 7: architecture, stack, structure, data model, rule enforcement, database setup and seed | Léo |
| 0.2 | 04/11/2026 | sections 8 to 12 : permissions, authentication, API, UI, configuration | Baptiste |
| 2.0 | 2026-12-10 | Issue S3-15 (#119): updated system SDS to final Sprint 3 architecture (`inventory` module, all 6 Prisma migrations & search indexes, full Sprint 1–3 endpoints and permission matrix, `400 INVALID_JSON`, optional pagination, `/manage/summary`, WCAG 2.1 AA, and implemented Docker/Cloud Run setup) | Baptiste |
