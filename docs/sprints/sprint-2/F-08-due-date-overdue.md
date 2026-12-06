# Feature Contract F-08: Due Date and Overdue Status

**Product:** Equipment Inventory and Borrowing System (Theme 2), CPE 334, Semester 1/2026  
**Related Issue:** S2-04 (#67)  
**Feature:** F-08 Due date and overdue status  
**Requirements:** FR-13, FR-14, BR-10 (supports NFR-01, NFR-05, NFR-07, NFR-08)  
**Decisions:** D-09, D-24 (and Q-07, Q-08)  
**Version:** 1.0 (written before implementation)  
**Last updated:** 2026-12-05  
**Author:** Léo (ID 69540460045)  

This contract defines the observable behavior, data migration and backfill, API specification, acceptance criteria (`AC-63` to `AC-68`), and software test specification (`TEST-102` to `TEST-110`) for **F-08: Due date and overdue status**.

---

## 1. Objective and scope

Feature F-08 adds a mandatory return due date (`due_at`) recorded when a custodian checks out a borrow request, and derives `overdue` status on read for active loans whose due date has passed. Per decision `D-24`, `OVERDUE` is **never stored in the database** and is computed dynamically using an injectable `Clock` so overdue logic is deterministic and unit-testable without real-time waiting.

| In scope | Out of scope |
|---|---|
| Optional `dueDays` (integer 1–30, default 7) on `POST /api/requests/{id}/checkout` (`FR-13`) | Modifying `dueAt` after checkout (`Q-08`) |
| Computing `dueAt = checkedOutAt + dueDays * 24h` in UTC | Background cron/scheduler jobs (`D-24`) |
| Read-time derivation `overdue = (status === 'ACTIVE' && now > dueAt)` (`FR-14`, `BR-10`) | Automatic email/SMS overdue notifications (excluded in SRS §3.2) |
| Exposing `dueAt`, `returnedAt`, `overdue` on loan DTOs (`GET /api/loans`, `/mine`, checkout, return) | Overdue summary counts / reports (deferred to `F-12` in Sprint 3) |
| Injectable `Clock` utility (`backend/src/lib/clock.ts`) | Overdue filtering query parameters (deferred to `F-11`) |
| Additive DB migration + backfill for existing Sprint 1 loans | |

**Dependencies:** `F-05` (extends checkout), `F-06` (extends loan consultation DTOs), `F-07` (shares `loans` table migration; returned loans are never overdue).

---

## 2. Workflow and computation

### 2.1 Checkout with due date (`FR-13`)
1. Custodian calls `POST /api/requests/{id}/checkout` with optional JSON body `{ dueDays?: number }`.
2. Auth (`401`) and role (`403 CUSTODIAN`) checks run first, followed by `{id}` UUID validation and body validation (`422` if `dueDays` is provided and is not an integer in `[1, 30]`).
3. If `dueDays` is omitted or body is empty, `dueDays = 7`.
4. Using `now = clock.now()`, `checkedOutAt = now` and `dueAt = new Date(now.getTime() + dueDays * 86_400_000)`.
5. Loan is created with `status: ACTIVE`, `checkedOutAt`, `dueAt`, `returnedAt: null`; response includes `overdue: false`.

### 2.2 Read-time overdue derivation (`FR-14`, `BR-10`)
- Pure helper `isLoanOverdue(loan: { status: LoanStatus; dueAt: Date }, now: Date): boolean`:
  - Returns `true` **if and only if** `loan.status === LoanStatus.ACTIVE` **and** `now.getTime() > loan.dueAt.getTime()`.
  - Boundary: when `now.getTime() === loan.dueAt.getTime()`, returns `false`.
  - Returned loans (`status === RETURNED`) always return `false`, even if `now > dueAt` (`BR-10`, `D-24`).

---

## 3. Business rules, validation and boundaries

| Rule | Detail |
|---|---|
| Default loan period (`D-24`, `FR-13`) | `7` days when `dueDays` is omitted or request body is empty. |
| `dueDays` bounds (`D-24`) | Must be an integer with `1 <= dueDays <= 30`. Values `0`, `-1`, `31`, floats (`3.5`), or non-numbers (`"7"`) return `422 VALIDATION_ERROR`. |
| Overdue definition (`BR-10`, `D-24`) | `overdue === true` iff `status === 'ACTIVE'` and `now > dueAt`. Never persisted in PostgreSQL. |
| Immutability (`Q-08`) | `due_at` is set once at checkout and cannot be edited afterwards. |
| UTC storage (`A-05`) | `due_at` is stored as `TIMESTAMPTZ` in UTC and serialized as ISO-8601 UTC. |
| Scope & privacy (`BR-03`, `BR-04`) | Existing `GET /api/loans` (custodian, managed items only) and `GET /api/loans/mine` (borrower, own loans only) ownership rules remain strictly enforced. |

---

## 4. Data model, migration, and backfill

The `loans` table migration (shared cleanly with `F-07`) adds `due_at` and `returned_at`:

```sql
ALTER TYPE "LoanStatus" ADD VALUE IF NOT EXISTS 'RETURNED';
ALTER TABLE "loans" ADD COLUMN "due_at" TIMESTAMPTZ;
ALTER TABLE "loans" ADD COLUMN "returned_at" TIMESTAMPTZ;
UPDATE "loans" SET "due_at" = "checked_out_at" + INTERVAL '7 days' WHERE "due_at" IS NULL;
ALTER TABLE "loans" ALTER COLUMN "due_at" SET NOT NULL;
```

- **Backfill justification:** Existing Sprint 1 loans (including production Cloud SQL data or seeded `EQ-001`) have no `due_at`. Backfilling `checked_out_at + 7 days` before setting `NOT NULL` guarantees idempotent migration on both an empty database and an existing Sprint 1 database.
- **Seed update (`backend/prisma/seed.ts`):** The seeded active loan on `EQ-001` sets `dueAt = checkedOutAt + 7 days` so `npm run db:seed` remains repeatable and valid.

---

## 5. API specification

### 5.1 `POST /api/requests/{id}/checkout` (extended from F-05)

- **Optional request body:** `{ "dueDays": 14 }` (or empty body `{}` / no body → defaults to `7`).
- **201 Created response:**
  ```json
  {
    "id": "<uuid>",
    "itemId": "<uuid>",
    "borrowerId": "<uuid>",
    "requestId": "<uuid>",
    "custodianId": "<uuid>",
    "status": "ACTIVE",
    "checkedOutAt": "<ISO-8601>",
    "dueAt": "<ISO-8601>",
    "returnedAt": null,
    "overdue": false
  }
  ```
- **422 VALIDATION_ERROR:** Returned when `{id}` is not a UUID or `dueDays` is not an integer in `[1, 30]`. All existing `401`, `403`, `404`, `409` behaviors from `F-05` remain unchanged.

### 5.2 `GET /api/loans/mine` and `GET /api/loans` (extended from F-06)

Each loan element adds:
- `"dueAt": "<ISO-8601>"`
- `"returnedAt": null` (for `ACTIVE` loans)
- `"overdue": true | false` (computed at read time using `clock.now()`)

---

## 6. UI behavior

| Screen | Behavior |
|---|---|
| Requests to process (`/manage/requests`) | Each `PENDING` row provides a numeric `Due days` input (`min=1`, `max=30`, default `7`, `data-testid="due-days-input-<assetTag>"`) passed to `POST /api/requests/{id}/checkout`. |
| Active Loans (`/manage/loans`) & My Requests and Loans (`/my`) | Loan tables display **Due date** (`dueAt` formatted cleanly) and a textual **OVERDUE** badge (`data-testid="loan-overdue-badge-<assetTag>"`) whenever `overdue === true` (never color alone, SDS §11.5). |
| States | Standard loading, empty, and error states (`NFR-07`, `422` field error if invalid `dueDays`). |

---

## 7. Permissions

No new routes. Permissions for `POST /api/requests/{id}/checkout` (`CUSTODIAN`, managed item), `GET /api/loans` (`CUSTODIAN`, managed items), and `GET /api/loans/mine` (`BORROWER`, own loans) remain identical to Sprint 1 SDS §8.2.

---

## 8. Acceptance criteria (AC)

| AC | Requirement | Expected observable outcome |
|---|---|---|
| **AC-63** | FR-13, D-24 | Calling `POST /api/requests/{id}/checkout` without `dueDays` creates an `ACTIVE` loan with `dueAt = checkedOutAt + 7 days` and `overdue: false`. |
| **AC-64** | FR-13, D-24 | Calling `POST /api/requests/{id}/checkout` with `dueDays` in `[1, 30]` (e.g., `1`, `14`, `30`) creates an `ACTIVE` loan with `dueAt = checkedOutAt + dueDays days`. |
| **AC-65** | FR-13, D-24 | Calling `POST /api/requests/{id}/checkout` with invalid `dueDays` (`0`, `31`, `3.5`, `"abc"`) returns `422 VALIDATION_ERROR` and leaves request/item/loans unchanged. |
| **AC-66** | FR-14, BR-10 | Overdue computation returns `true` iff `status === 'ACTIVE'` and `now > dueAt`; returns `false` when `now <= dueAt` or when `status === 'RETURNED'`. |
| **AC-67** | FR-14, BR-10 | `GET /api/loans` and `GET /api/loans/mine` include `dueAt`, `returnedAt`, and computed `overdue` (`true` when `dueAt` is past and `ACTIVE`), strictly preserving role/ownership scope. |
| **AC-68** | FR-13, FR-14, NFR-07 | In the UI, custodian can choose `dueDays` at checkout, and both `/manage/loans` and `/my` show `dueAt` plus an `"OVERDUE"` badge when `overdue === true`. |

---

## 9. Software Test Specification (STS)

| Test | AC | Level | Precondition / input | Action | Expected result |
|---|---|---|---|---|---|
| **TEST-102** | AC-63 | Integration (API + DB) | `PENDING` request `R1` on `AVAILABLE` item `EQ-002` | `custodian1` calls `POST /api/requests/{R1.id}/checkout` with empty body | `201 Created`; `dueAt - checkedOutAt === 7 days`; `returnedAt: null`, `overdue: false` |
| **TEST-103** | AC-64 | Integration (API + DB), boundary | Two `PENDING` requests on `AVAILABLE` items | Checkout with `{ dueDays: 1 }`, and another with `{ dueDays: 30 }` | `201 Created` for both; `dueAt` matches `+1 day` and `+30 days` |
| **TEST-104** | AC-65 | Integration (API), boundary | `PENDING` request `R1` | Checkout with `{ dueDays: 0 }`, `{ dueDays: 31 }`, `{ dueDays: 3.5 }`, `{ dueDays: "7" }` | `422 VALIDATION_ERROR` in all four cases; `R1` stays `PENDING` |
| **TEST-105** | AC-66 | Unit (injectable clock) | `ACTIVE` loan with fixed `dueAt` | Evaluate `isLoanOverdue` at `now === dueAt` and at `now === dueAt + 1ms` | `false` at `now === dueAt` (boundary), `true` at `dueAt + 1ms` |
| **TEST-106** | AC-66 | Unit (injectable clock) | `RETURNED` loan with `dueAt` in the past | Evaluate `isLoanOverdue` at `now = dueAt + 1 day` | `false` (returned loans are never overdue) |
| **TEST-107** | AC-67 | Integration (API + DB) | `ACTIVE` loan for `borrower1` on `custodian1`'s item with `dueAt` in the past | `borrower1` calls `GET /api/loans/mine`; `custodian1` calls `GET /api/loans` | Both `200 OK`; loan includes `dueAt`, `returnedAt: null`, and `overdue: true` |
| **TEST-108** | AC-67 | Integration (API) | `borrower2` and `custodian2` logged in; unauthenticated call | Call `GET /api/loans/mine` and `GET /api/loans` | `401` without token; `403` wrong role; `borrower2`/`custodian2` never see `borrower1`/`custodian1`'s overdue loan |
| **TEST-109** | AC-68 | E2E (Playwright) | Seeded DB with `PENDING` request on `E2E-` item | Custodian sets `dueDays = 10` on `/manage/requests` and checks out; borrower checks `/my` | Loan displays due date on `/manage/loans` and `/my` |
| **TEST-110** | AC-68 | E2E (Playwright) | `ACTIVE` loan in `inventory_test` with `dueAt` in the past | Custodian opens `/manage/loans`; borrower opens `/my` | Visible `"OVERDUE"` badge rendered on both screens |

Every AC (`AC-63` to `AC-68`) is covered by at least one test.  
Negative cases: `TEST-104`, `TEST-106`, `TEST-108`.  
Boundary cases: `TEST-103`, `TEST-104`, `TEST-105`.

---

## 10. Definition of Done for F-08

- [ ] Behavior of sections 2 to 7 implemented on `feat/S2-08-F-08-due-date-overdue` and `feat/S2-11-ui-f07-f08`.
- [ ] `TEST-102` to `TEST-108` written before implementation, observed failing (red), then passing (green) with saved outputs and commit SHAs.
- [ ] `TEST-109` and `TEST-110` passing in Playwright E2E.
- [ ] Additive migration with Sprint 1 `due_at` backfill verified on both empty DB and Sprint 1 DB.
- [ ] No Sprint 1 test weakened, disabled, or skipped (`npm test` and Sprint 1 E2E regression green).
- [ ] PRs reviewed by teammate (Baptiste) with specific checks, merged into `sprint-2-staging`.

---

## 11. Assumptions and open points

- `Q-08`: `dueAt` cannot be modified after checkout in Sprint 2.
- `Q-07`: Returned overdue loans have `overdue: false` while retaining `dueAt` and `returnedAt`.

---

## 12. Version history

| Version | Date | Change | Author |
|---|---|---|---|
| 1.0 | 2026-12-05 | Initial contract for F-08 (Due date and overdue status) before implementation (Issue S2-04) | Léo |
