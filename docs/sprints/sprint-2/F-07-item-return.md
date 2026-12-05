# Feature Contract F-07: Item Return

**Product:** Equipment Inventory and Borrowing System (Theme 2), CPE 334, Semester 1/2026  
**Related Issue:** S2-04 (#67)  
**Feature:** F-07 Item return  
**Requirements:** FR-10, BR-03 (managed scope), BR-09, BR-13 (re-borrowable after return) (supports NFR-01, NFR-05, NFR-07, NFR-08)  
**Decisions:** D-01, D-03, D-04, D-07, D-23, D-24 (and Q-07, Q-09)  
**Version:** 1.0 (written before implementation)  
**Last updated:** 2026-12-05  
**Author:** Léo (ID 69540460045)  

This contract defines the observable behavior, data migration, API specification, acceptance criteria (`AC-56` to `AC-62`), and software test specification (`TEST-91` to `TEST-101`) for **F-07: Item return**.

---

## 1. Objective and scope

Feature F-07 allows the managing custodian of an equipment item to record the return of an `ACTIVE` loan. Recording a return atomically closes the loan (`ACTIVE` → `RETURNED`, setting `returned_at`), sets the item back to `AVAILABLE`, and makes the item requestable and borrowable again (`BR-13`).

| In scope | Out of scope |
|---|---|
| Atomic return transaction in PostgreSQL (`FR-10`, `BR-09`) | Borrower self-return (`D-23`) |
| Managing custodian scope check with `404 NOT_FOUND` isolation (`D-07`, `Q-09`) | Returning an item without an `ACTIVE` loan (`409 LOAN_NOT_ACTIVE`) |
| Concurrent return protection via conditional update inside transaction | Physical barcode/QR scanning or condition damage notes |
| Re-borrowing an item after its previous loan is `RETURNED` (`BR-13`) | Viewing historical `RETURNED` loans in a separate archive screen (optional filter in `F-11`) |
| Returning an overdue `ACTIVE` loan (`Q-07`) | Fines or late penalties (excluded in SRS §3.2) |

**Dependencies:** `F-05` (Checkout creates the `ACTIVE` loan) and `F-06` (Consultation displays active loans). `F-08` shares the `loans` schema migration (`due_at` and `returned_at`).

---

## 2. Workflow and state transitions

```mermaid
sequenceDiagram
  actor C as Managing Custodian
  participant API as API Server
  participant DB as PostgreSQL

  C->>API: POST /api/loans/{id}/return
  API->>API: Verify token & require CUSTODIAN role (401 / 403)
  API->>API: Validate {id} is UUID (422)
  API->>DB: BEGIN Transaction
  API->>DB: Query loan joined with item WHERE id = :id AND item.managed_by = :callerId
  alt Loan not found or item not managed by caller
    API-->>C: 404 NOT_FOUND (Rollback)
  end
  API->>DB: UPDATE loans SET status = 'RETURNED', returned_at = now() WHERE id = :id AND status = 'ACTIVE'
  alt 0 rows updated (already RETURNED)
    API-->>C: 409 LOAN_NOT_ACTIVE (Rollback)
  end
  API->>DB: UPDATE items SET status = 'AVAILABLE' WHERE id = :itemId AND status = 'ON_LOAN'
  alt 0 rows updated (unexpected item state)
    API-->>C: 409 INVALID_TRANSITION (Rollback)
  end
  API->>DB: COMMIT Transaction
  API-->>C: 200 OK with updated Loan Resource (status: RETURNED, overdue: false)
```

### Detailed steps
1. The custodian clicks **Return** on `/manage/loans` or calls `POST /api/loans/{id}/return`.
2. Auth middleware verifies the Bearer JWT (`401 UNAUTHENTICATED` if missing/invalid/expired/revoked).
3. Role middleware checks `Role.CUSTODIAN` (`403 FORBIDDEN_ROLE` if `BORROWER`).
4. Route layer validates `{id}` as a UUID (`422 VALIDATION_ERROR` if malformed).
5. Inside `prisma.$transaction`:
   - **Scope check:** Load the loan where `id = :id` and `item.managedBy = caller.id`. If missing, roll back and return `404 NOT_FOUND` (`D-07`, `Q-09`).
   - **Loan transition:** Execute conditional update `UPDATE loans SET status = 'RETURNED', returned_at = now() WHERE id = :id AND status = 'ACTIVE'`. If 0 rows are affected, roll back and return `409 LOAN_NOT_ACTIVE` (`BR-09`).
   - **Item transition:** Execute conditional update `UPDATE items SET status = 'AVAILABLE' WHERE id = :itemId AND status = 'ON_LOAN'`. If 0 rows are affected, roll back and return `409 INVALID_TRANSITION`.
6. Commit and return `200 OK` with the serialized `Loan` object (including `dueAt`, `returnedAt`, and `overdue: false`).

---

## 3. Business rules, validation and boundaries

| Rule | Detail |
|---|---|
| Active loan only (`BR-09`) | Only a loan with status `ACTIVE` can be returned. A second return on a `RETURNED` loan returns `409 LOAN_NOT_ACTIVE` and changes nothing. |
| Managing custodian scope (`D-03`, `D-07`, `D-23`) | Only the custodian recorded in `items.managed_by` may return the loan. Another custodian receives `404 NOT_FOUND` with no private data. |
| Role restriction (`NFR-01`) | Borrowers always receive `403 FORBIDDEN_ROLE`. Unauthenticated callers receive `401 UNAUTHENTICATED`. |
| Concurrency safety | Two concurrent `POST /api/loans/{id}/return` calls rely on PostgreSQL row locking on `loans`: exactly one updates 1 row (`200 OK`) and the second updates 0 rows (`409 LOAN_NOT_ACTIVE`). |
| Re-borrowable item (`BR-13`) | Once returned, `items.status` is `AVAILABLE` and no `ACTIVE` loan exists for `item_id`, so `idx_loans_active_item_unique` allows a new request and checkout for the same item. |
| Returning overdue loans (`Q-07`) | An `ACTIVE` loan whose `dueAt < now` can be returned normally (`200 OK`). Once `RETURNED`, `overdue` is `false` (per `D-24`), while `dueAt` and `returnedAt` preserve the timestamps. |
| Identifier validation | Malformed `{id}` (non-UUID) returns `422 VALIDATION_ERROR`. Valid random UUID returns `404 NOT_FOUND`. |

---

## 4. Data model and migration

F-07 updates `LoanStatus` and `loans` (combined cleanly in the `loans` migration owned by Léo for S2-07):

- Enum `LoanStatus`: `ACTIVE`, `RETURNED`.
- Table `loans`:
  - `due_at`: `TIMESTAMPTZ NOT NULL` (see `F-08` contract for checkout & backfill).
  - `returned_at`: `TIMESTAMPTZ NULL` (null while `ACTIVE`; set to current UTC timestamp on `RETURNED`).
- Existing partial unique index `idx_loans_active_item_unique ON loans(item_id) WHERE status = 'ACTIVE'` is **preserved** and unchanged.

---

## 5. API specification

Error body follows SDS §10.3: `{ "error": { "code": "...", "message": "..." } }`.

### `POST /api/loans/{id}/return`

Records the return of an active loan managed by the authenticated custodian.

- **Headers:** `Authorization: Bearer <token>` (Required, `CUSTODIAN` role)
- **URL parameter:** `id` (UUID of the loan)
- **Request body:** None (empty)

| Outcome | Status | Code | Message / Body |
|---|---|---|---|
| Returned | `200` | `-` | `{ "id": "<uuid>", "itemId": "<uuid>", "borrowerId": "<uuid>", "requestId": "<uuid>", "custodianId": "<uuid>", "status": "RETURNED", "checkedOutAt": "<ISO-8601>", "dueAt": "<ISO-8601>", "returnedAt": "<ISO-8601>", "overdue": false }` |
| Missing/invalid token | `401` | `UNAUTHENTICATED` | `"Authentication required"` |
| Caller is `BORROWER` | `403` | `FORBIDDEN_ROLE` | `"Custodian role required"` |
| Loan not found or item not managed by caller | `404` | `NOT_FOUND` | `"Loan not found"` |
| Loan is already `RETURNED` | `409` | `LOAN_NOT_ACTIVE` | `"This loan is not active"` |
| Item not `ON_LOAN` | `409` | `INVALID_TRANSITION` | `"This item is not currently on loan"` |
| Malformed `{id}` | `422` | `VALIDATION_ERROR` | Validation error with `details` array |

---

## 6. UI behavior

| Screen | Behavior |
|---|---|
| Active Loans (`/manage/loans`) | Each `ACTIVE` loan row displays a **Return** button (`data-testid="return-button-<assetTag>"`). |
| In-flight state (`NFR-07`) | Clicking **Return** disables the button and shows `"Returning..."` while the request is pending. |
| Success feedback | On `200`: banner displays `"Return recorded"` (`data-testid="success-message"`), the active loans list refreshes (the returned loan is removed from active loans), and `/items` reflects `AVAILABLE`. |
| Error feedback | On `409 LOAN_NOT_ACTIVE`: error banner displays `"This loan is not active"` and the list refreshes. On `404` / `500`: standard `ErrorState` / banner. |
| Loading & empty states | Preserved per SDS §11.2 (`"No active loans"` when empty). |

---

## 7. Permissions

| Operation | Anonymous | Borrower | Custodian | Scope / Notes |
|---|---|---|---|---|
| `POST /api/loans/{id}/return` | `401` | `403` | Allowed | Allowed only if `item.managed_by === caller.id` (`404` otherwise) |

---

## 8. Acceptance criteria (AC)

| AC | Requirement | Expected observable outcome |
|---|---|---|
| **AC-56** | FR-10, BR-09 | A managing custodian calling `POST /api/loans/{id}/return` on an `ACTIVE` loan receives `200 OK` with `status: "RETURNED"`, non-null `returnedAt`, `overdue: false`, and the item status becomes `AVAILABLE`. |
| **AC-57** | BR-09 | Calling `POST /api/loans/{id}/return` on an already `RETURNED` loan returns `409 LOAN_NOT_ACTIVE` and changes no database records. |
| **AC-58** | BR-03, D-07 | A custodian calling return on a loan for an item managed by another custodian receives `404 NOT_FOUND` and changes no database records. |
| **AC-59** | NFR-01 | A borrower calling `POST /api/loans/{id}/return` receives `403 FORBIDDEN_ROLE`; an unauthenticated caller receives `401 UNAUTHENTICATED`. |
| **AC-60** | BR-09 | When two concurrent `POST /api/loans/{id}/return` requests target the same `ACTIVE` loan, exactly one returns `200 OK` and the other returns `409 LOAN_NOT_ACTIVE`. |
| **AC-61** | BR-13 | After a loan is returned, a borrower can submit a new request for that item and the managing custodian can check it out, creating a new `ACTIVE` loan. |
| **AC-62** | FR-10, NFR-07 | In the UI (`/manage/loans`), a custodian clicks **Return**, sees in-flight feedback and `"Return recorded"`, and the item appears `AVAILABLE` on `/items`. |

---

## 9. Software Test Specification (STS)

| Test | AC | Level | Precondition / input | Action | Expected result |
|---|---|---|---|---|---|
| **TEST-91** | AC-56 | Integration (API + DB) | Seeded DB, `custodian1` logged in, `ACTIVE` loan `L1` on `EQ-001` (`ON_LOAN`) | `POST /api/loans/{L1.id}/return` | `200 OK`; `status: "RETURNED"`, `returnedAt` set, `overdue: false`; in DB loan is `RETURNED` and `EQ-001` is `AVAILABLE` |
| **TEST-92** | AC-57 | Integration (API + DB) | Loan `L1` is already `RETURNED` | `custodian1` calls `POST /api/loans/{L1.id}/return` | `409 LOAN_NOT_ACTIVE`; DB unchanged |
| **TEST-93** | AC-58 | Integration (API + DB) | `ACTIVE` loan `L2` on item managed by `custodian2` | `custodian1` calls `POST /api/loans/{L2.id}/return` | `404 NOT_FOUND`; `L2` stays `ACTIVE`, item stays `ON_LOAN` |
| **TEST-94** | AC-59 | Integration (API) | `borrower1` logged in, `ACTIVE` loan `L1` exists | `borrower1` calls `POST /api/loans/{L1.id}/return` | `403 FORBIDDEN_ROLE`; `L1` unchanged |
| **TEST-95** | AC-59 | Integration (API) | No token, `ACTIVE` loan `L1` exists | `POST /api/loans/{L1.id}/return` | `401 UNAUTHENTICATED` |
| **TEST-96** | AC-56 | Integration (API), boundary | `custodian1` logged in | `POST /api/loans/not-a-uuid/return`, then `POST /api/loans/<random-uuid>/return` | `422 VALIDATION_ERROR`, then `404 NOT_FOUND` |
| **TEST-97** | AC-60 | Integration (Concurrency) | `ACTIVE` loan `L1` on `EQ-001` | Execute two concurrent `POST /api/loans/{L1.id}/return` via `Promise.all` | Exactly one `200 OK` and one `409 LOAN_NOT_ACTIVE`; `EQ-001` is `AVAILABLE` |
| **TEST-98** | AC-61 | Integration (API + DB) | `L1` on `EQ-001` was `RETURNED` | `borrower2` requests `EQ-001` (`201`) and `custodian1` checks out (`201`) | New `ACTIVE` loan created; `EQ-001` is `ON_LOAN`; 2 total loans exist for `EQ-001` (1 `RETURNED`, 1 `ACTIVE`) |
| **TEST-99** | AC-56 | Unit | Return service with mocked `tx` | Mock `tx.loan.updateMany` returning `{ count: 0 }` | Throws typed `409 LOAN_NOT_ACTIVE`; `tx.item.updateMany` not called |
| **TEST-100** | AC-56 | Integration (API + DB) | `ACTIVE` loan `L_overdue` with `dueAt` in the past | `custodian1` calls `POST /api/loans/{L_overdue.id}/return` | `200 OK`; `status: "RETURNED"`, `overdue: false`, `returnedAt` > `dueAt` |
| **TEST-101** | AC-62 | E2E (Playwright) | Seeded DB with active loan on `E2E-` item | Custodian logs in, opens `/manage/loans`, clicks **Return** | Banner `"Return recorded"`, loan disappears from active list, `/items` shows `AVAILABLE` |

Every AC (`AC-56` to `AC-62`) is covered by at least one test.  
Negative cases: `TEST-92`, `TEST-93`, `TEST-94`, `TEST-95`, `TEST-96`.  
Boundary cases: `TEST-96`, `TEST-100`.  
Concurrency & inter-feature cases: `TEST-97`, `TEST-98`.

---

## 10. Definition of Done for F-07

- [ ] Behavior of sections 2 to 7 implemented on `feat/S2-07-F-07-loan-return` and `feat/S2-11-ui-f07-f08`.
- [ ] `TEST-91` to `TEST-100` written before backend implementation, observed failing (red), then passing (green) with saved outputs and commit SHAs.
- [ ] `TEST-101` passing in Playwright E2E.
- [ ] Concurrency test (`TEST-97`) executes against real PostgreSQL and passes consistently.
- [ ] No Sprint 1 test weakened, disabled, or skipped (`npm test` and Sprint 1 E2E regression green).
- [ ] PRs reviewed by teammate (Baptiste) with specific checks, merged into `sprint-2-staging`.

---

## 11. Assumptions and open points

- `Q-07`: Returning an overdue loan is permitted and sets `overdue: false` on the returned record; `dueAt` and `returnedAt` remain available for inspection.
- `Q-09`: Out-of-scope custodian access returns `404 NOT_FOUND` consistent with `D-07`.

---

## 12. Version history

| Version | Date | Change | Author |
|---|---|---|---|
| 1.0 | 2026-12-05 | Initial contract for F-07 (Item return) before implementation (Issue S2-04) | Léo |
