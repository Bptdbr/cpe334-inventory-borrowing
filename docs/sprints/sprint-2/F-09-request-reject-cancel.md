# Feature Contract F-09: Request Rejection and Cancellation

**Product:** Equipment Inventory and Borrowing System (Theme 2), CPE 334, Semester 1/2026  
**Related Issue:** S2-05 (#68)  
**Feature:** F-09 Request rejection and cancellation  
**Requirements:** FR-12, FR-19, BR-03 (managed scope), BR-04 (borrower scope), BR-07 (non-pending checkout guard), BR-11, BR-13, BR-18, NFR-01, NFR-05, NFR-07, NFR-08, NFR-13 (checkout vs cancel concurrency)  
**Decisions:** D-03, D-05, D-07, D-22, D-25 (and Q-03, Q-09)  
**Version:** 1.0 (written before implementation)  
**Last updated:** 2026-12-05  
**Author:** Baptiste (ID 69540460002)  

This contract defines the observable behavior, data migration, API specification, UI behavior, acceptance criteria (`AC-69` to `AC-76`), and software test specification (`TEST-111` to `TEST-126`) for **F-09: Request rejection and cancellation**.

---

## 1. Objective and scope

Feature F-09 enriches the borrow-request lifecycle without introducing an intermediate `APPROVED` state (`D-22`):
1. A **managing custodian** can explicitly **reject** a `PENDING` request for an item they manage by providing a mandatory bounded reason (`PENDING` → `REJECTED`), which becomes visible to the borrower (`FR-19`).
2. A **borrower** can **cancel** their own `PENDING` request (`PENDING` → `CANCELLED`) before it is checked out or rejected (`FR-12`).

| In scope | Out of scope |
|---|---|
| `POST /api/requests/{id}/reject` by managing custodian with mandatory `reason` (`FR-19`, `D-25`) | Separate `APPROVED` request state (`D-22` supersedes `D-15`) |
| `POST /api/requests/{id}/cancel` by owning borrower (`FR-12`, `D-25`) | Re-opening a `REJECTED`, `CANCELLED`, or `FULFILLED` request (borrower submits a new request instead) |
| Exposing `rejectReason`, `rejectedAt`, `cancelledAt` in `GET /api/requests/mine` and `GET /api/requests` | External email/push notifications on rejection (excluded in SRS §3.2) |
| Concurrency safety between simultaneous `checkout` and `cancel` (or `reject`) via conditional updates in PostgreSQL (`NFR-13`) | Custodian cancelling on behalf of a borrower (custodian uses `reject`) |
| Additive `loan_requests` migration (owned by Baptiste for `S2-09`) | Bulk reject/cancel actions |

**Dependencies:** `F-04` (Request creation), `F-05` (Checkout — shares `RequestStatus.PENDING` conditional-update invariant), `F-06` (Request consultation lists).

---

## 2. Workflow and state transitions

```mermaid
stateDiagram-v2
  [*] --> PENDING: Borrower submits request (F-04)
  PENDING --> FULFILLED: Managing custodian checks out (F-05)
  PENDING --> REJECTED: Managing custodian rejects with reason (F-09)
  PENDING --> CANCELLED: Owning borrower cancels (F-09)
  FULFILLED --> [*]
  REJECTED --> [*]
  CANCELLED --> [*]
```

### 2.1 Custodian rejection flow (`POST /api/requests/{id}/reject`)
```mermaid
sequenceDiagram
  actor C as Managing Custodian
  participant API as API Server
  participant DB as PostgreSQL

  C->>API: POST /api/requests/{id}/reject { reason }
  API->>API: Verify token & require CUSTODIAN role (401 / 403)
  API->>API: Validate {id} UUID and body { reason } (422)
  API->>DB: BEGIN Transaction
  API->>DB: Load request WHERE id = :id AND item.managed_by = :callerId
  alt Request not found or item not managed by caller
    API-->>C: 404 NOT_FOUND (Rollback)
  end
  API->>DB: UPDATE loan_requests SET status='REJECTED', reject_reason=:reason, rejected_at=now() WHERE id=:id AND status='PENDING'
  alt 0 rows updated (FULFILLED, REJECTED, or CANCELLED)
    API-->>C: 409 REQUEST_NOT_PENDING (Rollback)
  end
  API->>DB: COMMIT Transaction
  API-->>C: 200 OK with updated LoanRequest (status: REJECTED, rejectReason, rejectedAt)
```

### 2.2 Borrower cancellation flow (`POST /api/requests/{id}/cancel`)
1. Auth middleware verifies JWT (`401 UNAUTHENTICATED`).
2. Role middleware checks `Role.BORROWER` (`403 FORBIDDEN_ROLE` if `CUSTODIAN`).
3. Route validates `{id}` as UUID (`422 VALIDATION_ERROR` if malformed).
4. Inside `prisma.$transaction`:
   - **Scope check:** Load `loanRequest` where `id = :id` and `borrowerId = caller.id`. If missing, roll back and return `404 NOT_FOUND` (`BR-04`, `D-07`, `Q-09`).
   - **Conditional transition:** Execute `UPDATE loan_requests SET status = 'CANCELLED', cancelled_at = now() WHERE id = :id AND status = 'PENDING'`.
   - If 0 rows are affected (`FULFILLED`, `REJECTED`, or `CANCELLED`), roll back and return `409 REQUEST_NOT_PENDING` (`BR-11`).
5. Commit and return `200 OK` with updated `LoanRequest`.

### 2.3 Concurrency safety (`NFR-13`)
Because `checkout` (`F-05`), `reject` (`F-09`), and `cancel` (`F-09`) all perform a conditional `UPDATE loan_requests ... WHERE id = :id AND status = 'PENDING'` inside a PostgreSQL transaction, PostgreSQL acquires a row-level lock on the target `loan_requests` row. If `checkout` and `cancel` race concurrently, exactly **one** transaction updates 1 row and commits (`201` or `200`), and the second transaction wakes up, sees `status !== 'PENDING'`, updates 0 rows, rolls back, and returns `409 REQUEST_NOT_PENDING` without creating an inconsistent state.

---

## 3. Business rules, validation and boundaries

| Rule | Detail |
|---|---|
| Rejection reason validation (`BR-18`) | `reason` is required, trimmed of leading/trailing whitespace, length `1` to `500` characters inclusive. Missing `reason`, `""`, whitespace-only `"   "`, non-string, or `> 500` chars returns `422 VALIDATION_ERROR`. |
| `PENDING` precondition (`BR-07`, `BR-11`, `BR-18`) | Only `PENDING` requests may be rejected or cancelled. Acting on `FULFILLED`, `REJECTED`, or `CANCELLED` requests returns `409 REQUEST_NOT_PENDING` and modifies nothing. |
| Terminal request states (`BR-07`) | `REJECTED` and `CANCELLED` requests cannot be checked out (`POST /api/requests/{id}/checkout` returns `409 REQUEST_NOT_PENDING`). |
| Ownership & scope (`BR-03`, `BR-04`, `D-07`, `Q-09`) | Custodian can reject only requests on items where `items.managed_by === caller.id` (`404 NOT_FOUND` otherwise). Borrower can cancel only their own requests where `borrower_id === caller.id` (`404 NOT_FOUND` otherwise). |
| Role enforcement (`NFR-01`) | Borrower calling `/reject` → `403 FORBIDDEN_ROLE`. Custodian calling `/cancel` → `403 FORBIDDEN_ROLE`. Unauthenticated → `401 UNAUTHENTICATED`. |
| Item status unchanged | Rejecting or cancelling a request does **not** change `items.status` (e.g., an `AVAILABLE` item stays `AVAILABLE`; an `ON_LOAN` item stays `ON_LOAN`). |
| Re-requestability after close (`BR-06`) | Because `idx_loan_requests_pending_unique` applies only `WHERE status = 'PENDING'`, once a request is `REJECTED` or `CANCELLED`, the borrower can submit a new `PENDING` request for that item if it is `AVAILABLE`. |
| Identifier validation | Malformed `{id}` (non-UUID) returns `422 VALIDATION_ERROR`. Valid random UUID returns `404 NOT_FOUND`. |

---

## 4. Data model and migration

Baptiste owns `loan_requests` schema updates for `S2-09` (placed in its own migration file, separate from Léo's `loans` migration in `S2-07`).

```sql
ALTER TYPE "RequestStatus" ADD VALUE IF NOT EXISTS 'REJECTED';
ALTER TYPE "RequestStatus" ADD VALUE IF NOT EXISTS 'CANCELLED';

ALTER TABLE "loan_requests" ADD COLUMN "reject_reason" VARCHAR(500);
ALTER TABLE "loan_requests" ADD COLUMN "rejected_at" TIMESTAMPTZ;
ALTER TABLE "loan_requests" ADD COLUMN "cancelled_at" TIMESTAMPTZ;
```

- **Partial unique index preserved:** `idx_loan_requests_pending_unique ON "loan_requests"("item_id", "borrower_id") WHERE "status" = 'PENDING'` remains unchanged.
- **Sprint 1 compatibility & idempotency:** All three new columns are nullable, so existing Sprint 1 rows (`PENDING` / `FULFILLED`) migrate cleanly with `NULL` values; migration succeeds on both an empty DB and a populated Sprint 1 DB.
- **Reversibility note:** Columns can be dropped cleanly (`DROP COLUMN ...`); PostgreSQL enum values cannot be dropped inline without recreating the type, which is acceptable for additive migrations per SDS §5.5.
- **Seed (`backend/prisma/seed.ts`):** Existing seeded accounts, items, and active loan on `EQ-001` remain untouched so Sprint 1 tests stay unchanged.

---

## 5. API specification

Error body follows SDS §10.3: `{ "error": { "code": "...", "message": "..." } }`.

### 5.1 `POST /api/requests/{id}/reject`

Rejects a `PENDING` borrow request for an item managed by the authenticated custodian.

- **Headers:** `Authorization: Bearer <token>` (Required, `CUSTODIAN` role)
- **URL parameter:** `id` (UUID of the request)
- **Request body:** `{ "reason": "Item reserved for lab exam this week" }`

| Outcome | Status | Code | Message / Body |
|---|---|---|---|
| Rejected | `200` | `-` | `{ "id": "<uuid>", "itemId": "<uuid>", "borrowerId": "<uuid>", "status": "REJECTED", "createdAt": "<ISO-8601>", "fulfilledAt": null, "rejectReason": "<trimmed string>", "rejectedAt": "<ISO-8601>", "cancelledAt": null }` |
| Missing/invalid token | `401` | `UNAUTHENTICATED` | `"Authentication is required."` |
| Caller is `BORROWER` | `403` | `FORBIDDEN_ROLE` | `"You are not allowed to do this."` |
| Request missing or item not managed by caller | `404` | `NOT_FOUND` | `"Request not found"` |
| Request is not `PENDING` | `409` | `REQUEST_NOT_PENDING` | `"This request is not pending"` |
| Malformed `{id}` or invalid `reason` | `422` | `VALIDATION_ERROR` | `"Invalid input."` with `details` array |

### 5.2 `POST /api/requests/{id}/cancel`

Cancels a `PENDING` borrow request owned by the authenticated borrower.

- **Headers:** `Authorization: Bearer <token>` (Required, `BORROWER` role)
- **URL parameter:** `id` (UUID of the request)
- **Request body:** None (empty)

| Outcome | Status | Code | Message / Body |
|---|---|---|---|
| Cancelled | `200` | `-` | `{ "id": "<uuid>", "itemId": "<uuid>", "borrowerId": "<uuid>", "status": "CANCELLED", "createdAt": "<ISO-8601>", "fulfilledAt": null, "rejectReason": null, "rejectedAt": null, "cancelledAt": "<ISO-8601>" }` |
| Missing/invalid token | `401` | `UNAUTHENTICATED` | `"Authentication is required."` |
| Caller is `CUSTODIAN` | `403` | `FORBIDDEN_ROLE` | `"You are not allowed to do this."` |
| Request missing or belongs to another borrower | `404` | `NOT_FOUND` | `"Request not found"` |
| Request is not `PENDING` | `409` | `REQUEST_NOT_PENDING` | `"This request is not pending"` |
| Malformed `{id}` | `422` | `VALIDATION_ERROR` | `"Invalid input."` with `details` array |

### 5.3 Consultation DTO extensions (`GET /api/requests/mine` and `GET /api/requests`)

Every `LoanRequest` item returned by `GET /api/requests/mine` (borrower) and `GET /api/requests` (custodian) adds:
- `"rejectReason": string | null`
- `"rejectedAt": "<ISO-8601>" | null`
- `"cancelledAt": "<ISO-8601>" | null`

---

## 6. UI behavior

| Screen | Behavior |
|---|---|
| Requests to process (`/manage/requests`, Custodian) | Each `PENDING` row displays a **Reject** button (`data-testid="reject-button-<assetTag>"`) alongside **Check out**. Clicking **Reject** reveals an inline reason input (`data-testid="reject-reason-input-<assetTag>"`), **Confirm reject** (`data-testid="confirm-reject-button-<assetTag>"`), and **Cancel** (`data-testid="cancel-reject-button-<assetTag>"`). |
| Rejection in-flight & feedback | Submitting disables the action and shows `"Rejecting..."`. On `200`, banner shows `"Request rejected"` (`data-testid="success-message"`) and the list refreshes showing `REJECTED` + the reason. On `422` / `409`, displays plain-language error without crashing. |
| My Requests and Loans (`/my`, Borrower) | Each `PENDING` request row displays a **Cancel** button (`data-testid="cancel-request-button-<assetTag>"`). Clicking **Cancel** disables the button (`"Cancelling..."`), calls `POST /api/requests/{id}/cancel`, shows `"Request cancelled"`, and refreshes (`CANCELLED`). |
| Visible rejection reason (`FR-19`) | On `/my` (and `/manage/requests`), `REJECTED` rows render the rejection reason (`data-testid="request-reject-reason-<assetTag>"`). |
| States (`NFR-07`) | Standard loading, empty, and error states from SDS §11.2 remain preserved; `StatusBadge` renders `PENDING`, `FULFILLED`, `REJECTED`, and `CANCELLED` as clear text. |

---

## 7. Permissions

| Operation | Anonymous | Borrower | Custodian | Scope / Notes |
|---|---|---|---|---|
| `POST /api/requests/{id}/reject` | `401` | `403` | Allowed | Allowed only if `item.managed_by === caller.id` (`404` otherwise) |
| `POST /api/requests/{id}/cancel` | `401` | Allowed | `403` | Allowed only if `request.borrower_id === caller.id` (`404` otherwise) |
| `GET /api/requests/mine` (with `rejectReason`) | `401` | Allowed | `403` | Own requests only (`borrower_id === caller.id`) |
| `GET /api/requests` (with `rejectReason`) | `401` | `403` | Allowed | Managed items' requests only (`item.managed_by === caller.id`) |

---

## 8. Acceptance criteria (AC)

| AC | Requirement | Expected observable outcome |
|---|---|---|
| **AC-69** | FR-19, BR-13, BR-18 | A managing custodian calling `POST /api/requests/{id}/reject` with a valid trimmed `reason` (1–500 chars) on a `PENDING` request receives `200 OK` with `status: "REJECTED"`, `rejectReason`, and `rejectedAt`; `GET /api/requests/mine` exposes the `rejectReason` to the owning borrower, and the item remains `AVAILABLE`. |
| **AC-70** | BR-18 | Calling `POST /api/requests/{id}/reject` with missing, empty, whitespace-only, or `> 500`-character `reason`, or malformed `{id}`, returns `422 VALIDATION_ERROR` and leaves the request `PENDING`. |
| **AC-71** | BR-07, BR-13, BR-18 | Calling `POST /api/requests/{id}/reject` on a `FULFILLED`, `REJECTED`, or `CANCELLED` request returns `409 REQUEST_NOT_PENDING`; calling checkout on a `REJECTED` or `CANCELLED` request also returns `409 REQUEST_NOT_PENDING`. |
| **AC-72** | BR-03, D-07, NFR-01 | On `/reject`: unauthenticated → `401`; borrower → `403`; custodian acting on another custodian's item or unknown UUID → `404 NOT_FOUND` with no state change. |
| **AC-73** | FR-12, BR-11, BR-06 | The owning borrower calling `POST /api/requests/{id}/cancel` on their `PENDING` request receives `200 OK` with `status: "CANCELLED"` and `cancelledAt`; the borrower can then submit a new request for that `AVAILABLE` item (`201`). |
| **AC-74** | BR-11 | Calling `POST /api/requests/{id}/cancel` on a `FULFILLED`, `REJECTED`, or `CANCELLED` request returns `409 REQUEST_NOT_PENDING` and changes nothing. |
| **AC-75** | BR-04, D-07, NFR-01, NFR-13 | On `/cancel`: unauthenticated → `401`; custodian → `403`; another borrower's request or unknown UUID → `404 NOT_FOUND`. Under concurrent `checkout` vs `cancel` on the same `PENDING` request, exactly one succeeds (`201`/`200`) and the other receives `409 REQUEST_NOT_PENDING`. |
| **AC-76** | FR-12, FR-19, NFR-07 | In the UI, custodian rejects a pending request with a reason on `/manage/requests` and borrower sees `"REJECTED"` + reason on `/my`; borrower cancels another pending request on `/my` and sees `"Request cancelled"`. |

---

## 9. Software Test Specification (STS)

| Test | AC | Level | Precondition / input | Action | Expected result |
|---|---|---|---|---|---|
| **TEST-111** | AC-69 | Integration (API + DB) | `PENDING` request `R1` from `borrower1` on `EQ-002` (`custodian1`) | `custodian1` calls `POST /api/requests/{R1.id}/reject` with `{ reason: "  Out for calibration  " }` | `200 OK`; `status: "REJECTED"`, `rejectReason: "Out for calibration"`, `rejectedAt` non-null; `EQ-002` stays `AVAILABLE`; `borrower1` `GET /api/requests/mine` shows `rejectReason` |
| **TEST-112** | AC-70 | Unit / Schema boundary | `rejectRequestSchema` | Validate `{ reason: "a" }` (1 char), `{ reason: "x".repeat(500) }` (500 chars), `{ reason: "" }`, `{ reason: "   " }`, `{ reason: "x".repeat(501) }`, `{}` | `1` and `500` chars pass; empty, whitespace, `501` chars, and missing field fail validation |
| **TEST-113** | AC-70 | Integration (API), boundary | `PENDING` request `R1` | `custodian1` calls `/reject` with `{ reason: "   " }`, `{ reason: "x".repeat(501) }`, and malformed UUID `/api/requests/bad-id/reject` | `422 VALIDATION_ERROR` in all cases; `R1` stays `PENDING` |
| **TEST-114** | AC-71 | Integration (API + DB) | `R_fulfilled` (`FULFILLED`), `R_rejected` (`REJECTED`), `R_cancelled` (`CANCELLED`) | `custodian1` calls `POST /api/requests/{id}/reject` on each | `409 REQUEST_NOT_PENDING` in all three cases; DB unchanged |
| **TEST-115** | AC-71 | Integration (API + DB) | `R_rejected` (`REJECTED`) and `R_cancelled` (`CANCELLED`) on `AVAILABLE` items | `custodian1` calls `POST /api/requests/{id}/checkout` on each | `409 REQUEST_NOT_PENDING` in both cases; no loan created |
| **TEST-116** | AC-72 | Integration (API) | `PENDING` request `R2` on item managed by `custodian2` | `custodian1` calls `/reject` (`404`); `custodian1` calls `/reject` on random UUID (`404`) | `404 NOT_FOUND`; `R2` stays `PENDING` |
| **TEST-117** | AC-72 | Integration (API) | `PENDING` request `R1` exists | Unauthenticated `/reject`, then `borrower1` calls `/reject` | `401 UNAUTHENTICATED`, then `403 FORBIDDEN_ROLE`; `R1` unchanged |
| **TEST-118** | AC-73 | Integration (API + DB) | `borrower1` has `PENDING` request `R1` on `AVAILABLE` `EQ-002` | `borrower1` calls `POST /api/requests/{R1.id}/cancel` | `200 OK`; `status: "CANCELLED"`, `cancelledAt` non-null; `EQ-002` stays `AVAILABLE` |
| **TEST-119** | AC-73 | Integration (API + DB) | `borrower1` had `R1` `CANCELLED` (and another `REJECTED`) on `AVAILABLE` `EQ-002` | `borrower1` calls `POST /api/requests` for `EQ-002` | `201 Created`; new `PENDING` request created (partial unique index allows it) |
| **TEST-120** | AC-74 | Integration (API + DB) | `R_fulfilled`, `R_rejected`, `R_cancelled` owned by `borrower1` | `borrower1` calls `POST /api/requests/{id}/cancel` on each | `409 REQUEST_NOT_PENDING` in all three cases; DB unchanged |
| **TEST-121** | AC-75 | Integration (API) | `PENDING` request `R1` owned by `borrower1` | `borrower2` calls `/cancel` (`404`); `borrower1` calls `/cancel` on random UUID (`404`) and malformed UUID (`422`) | `404 NOT_FOUND`, `404 NOT_FOUND`, `422 VALIDATION_ERROR`; `R1` stays `PENDING` |
| **TEST-122** | AC-75 | Integration (API) | `PENDING` request `R1` exists | Unauthenticated `/cancel`, then `custodian1` calls `/cancel` | `401 UNAUTHENTICATED`, then `403 FORBIDDEN_ROLE`; `R1` unchanged |
| **TEST-123** | AC-75 | Integration (Concurrency) | `PENDING` request `R1` on `AVAILABLE` `EQ-002` | Run `custodian1` `POST /checkout` and `borrower1` `POST /cancel` concurrently via `Promise.all` against real PostgreSQL | Exactly 1 succeeds (`201` checkout or `200` cancel) and 1 fails with `409 REQUEST_NOT_PENDING`; if checkout won, 1 `ACTIVE` loan exists & item is `ON_LOAN`; if cancel won, 0 loans exist & item is `AVAILABLE` |
| **TEST-124** | AC-76 | E2E (Playwright) | `PENDING` request on `E2E-` item | Custodian logs in, opens `/manage/requests`, clicks **Reject**, submits reason `"Needs maintenance"`, then borrower checks `/my` | Custodian sees `"Request rejected"` and `REJECTED`; borrower sees `REJECTED` and `"Needs maintenance"` on `/my` |
| **TEST-125** | AC-76 | E2E (Playwright) | `PENDING` request on `E2E-` item by `borrower1` | Borrower logs in, opens `/my`, clicks **Cancel** | Banner `"Request cancelled"`, row status updates to `CANCELLED`, **Cancel** button disappears |
| **TEST-126** | AC-76 | E2E (Playwright), negative | Custodian clicks **Reject** on `/manage/requests` | Submit blank reason `"   "` | Validation error displayed; request stays `PENDING` |

Every AC (`AC-69` to `AC-76`) is covered by at least one test.  
Negative cases: `TEST-112`–`TEST-117`, `TEST-120`–`TEST-122`, `TEST-126`.  
Boundary cases: `TEST-112`, `TEST-113`, `TEST-121`.  
Concurrency & inter-feature cases: `TEST-115`, `TEST-119`, `TEST-123`.

---

## 10. Definition of Done for F-09

- [ ] Behavior of sections 2 to 7 implemented on `feat/S2-09-F-09-reject-cancel` and `feat/S2-12-ui-f09-f10`.
- [ ] `TEST-111` to `TEST-123` written before backend implementation, observed failing (red), then passing (green) with saved outputs and commit SHAs.
- [ ] `TEST-124` to `TEST-126` passing in Playwright E2E.
- [ ] Concurrency test (`TEST-123`) executes against real PostgreSQL and passes consistently.
- [ ] Additive `loan_requests` migration verified on both empty DB and existing Sprint 1 DB.
- [ ] No Sprint 1 test weakened, disabled, or skipped (`npm test` and Sprint 1 E2E regression green).
- [ ] PRs reviewed by teammate (Léo) with specific checks, merged into `sprint-2-staging`.

---

## 11. Assumptions and open points

- `Q-03`: Failed/conflicted checkout (`409`) keeps the request `PENDING`; explicit rejection uses `POST /api/requests/{id}/reject` (`REJECTED`).
- `Q-09` (**Confirmed**): Out-of-scope access by a valid role returns `404 NOT_FOUND` (`D-07`), never `403`.

---

## 12. Version history

| Version | Date | Change | Author |
|---|---|---|---|
| 1.0 | 2026-12-05 | Initial contract for F-09 (Request rejection and cancellation) before implementation (Issue S2-05) | Baptiste |
