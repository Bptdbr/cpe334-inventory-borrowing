# Feature Contract F-10: Item Lifecycle and Maintenance

**Product:** Equipment Inventory and Borrowing System (Theme 2), CPE 334, Semester 1/2026  
**Related Issue:** S2-05 (#68)  
**Feature:** F-10 Item lifecycle and maintenance  
**Requirements:** FR-11, FR-20, BR-02 (request and checkout update), BR-03 (managed scope), BR-08 (edit and status), BR-12, BR-16, BR-17, NFR-01, NFR-05, NFR-07, NFR-08  
**Decisions:** D-03, D-07, D-26 (confirms Q-04, Q-05, Q-06, Q-09)  
**Version:** 1.0 (written before implementation)  
**Last updated:** 2026-12-05  
**Author:** Baptiste (ID 69540460002)  

This contract defines the observable behavior, data migration, API specification, UI behavior, acceptance criteria (`AC-77` to `AC-84`), and software test specification (`TEST-127` to `TEST-143`) for **F-10: Item lifecycle and maintenance**.

---

## 1. Objective and scope

Feature F-10 allows a **managing custodian** to maintain the catalog items they own (`items.managed_by`):
1. Edit an item's `name` and/or `description` (`PATCH /api/items/{id}`, `FR-11`, `BR-08`).
2. Transition an item not on loan between `AVAILABLE` and `MAINTENANCE` (`FR-20`, `D-26`).
3. Permanently retire an item not on loan (`AVAILABLE` or `MAINTENANCE` → `RETIRED`, terminal per `Q-06` / `BR-17`).
4. Enforce `BR-02`, `BR-12`, and `BR-16`: items in `MAINTENANCE` or `RETIRED` cannot be requested (`F-04`) or checked out (`F-05`), and items `ON_LOAN` cannot enter `MAINTENANCE` or `RETIRED`.

| In scope | Out of scope |
|---|---|
| `PATCH /api/items/{id}` (`name?`, `description?`) for managed items | Changing `assetTag` or transferring `managedBy` ownership |
| `POST /api/items/{id}/status` (`AVAILABLE`, `MAINTENANCE`, `RETIRED`) for managed items | Setting `ON_LOAN` directly via `/status` (checkout `F-05` and return `F-07` only) |
| Confirming `Q-04` (existing `PENDING` requests stay `PENDING`, checkout returns `409`), `Q-05` (`MAINTENANCE`/`RETIRED` unrequestable), `Q-06` (`RETIRED` terminal) | Hard-deleting items from PostgreSQL (`ON DELETE RESTRICT` history preserved) |
| Additive `items` enum migration (`MAINTENANCE`, `RETIRED`, owned by Baptiste for `S2-10`) | Item categories (`FR-21`, deferred to Sprint 3 `F-11`) |
| UI edit form, status actions, and confirmation prompt before `RETIRED` on `/items` | Maintenance scheduling / repair cost logs |

**Dependencies:** `F-03` (Catalog), `F-04` (Borrow request `BR-02` regression), `F-05` (Checkout `BR-02` regression), `F-07` (Return sets `ON_LOAN` → `AVAILABLE`). Migration `S2-10` runs **after** `S2-09` (`loan_requests`) on `sprint-2-staging` (`S2-09` → `S2-10`).

---

## 2. Workflow and state transitions

```mermaid
stateDiagram-v2
  [*] --> AVAILABLE: Custodian creates item (F-03)
  AVAILABLE --> ON_LOAN: Custodian checkout (F-05)
  ON_LOAN --> AVAILABLE: Managing custodian return ONLY (F-07)
  AVAILABLE --> MAINTENANCE: Managing custodian /status (F-10)
  MAINTENANCE --> AVAILABLE: Managing custodian /status (F-10)
  AVAILABLE --> RETIRED: Managing custodian /status (F-10)
  MAINTENANCE --> RETIRED: Managing custodian /status (F-10)
  RETIRED --> [*]: Terminal state (Q-06 / BR-17)
```

### 2.1 Allowed vs forbidden status transitions (`POST /api/items/{id}/status`)

| Current `Item.status` | Target `status` | Result | HTTP / Error code |
|---|---|---|---|
| `AVAILABLE` | `MAINTENANCE` | Allowed | `200 OK` |
| `MAINTENANCE` | `AVAILABLE` | Allowed | `200 OK` |
| `AVAILABLE` | `RETIRED` | Allowed (terminal) | `200 OK` |
| `MAINTENANCE` | `RETIRED` | Allowed (terminal) | `200 OK` |
| `ON_LOAN` | `MAINTENANCE` or `RETIRED` or `AVAILABLE` | **Forbidden** (`BR-12`, `BR-16`) | `409 ITEM_ON_LOAN` |
| `RETIRED` | `AVAILABLE` or `MAINTENANCE` or `RETIRED` | **Forbidden** (`Q-06`, `BR-17`) | `409 INVALID_TRANSITION` |
| `AVAILABLE` | `AVAILABLE` | **Forbidden** (no-op transition) | `409 INVALID_TRANSITION` |
| `MAINTENANCE` | `MAINTENANCE` | **Forbidden** (no-op transition) | `409 INVALID_TRANSITION` |
| Any | `ON_LOAN` or unknown string | **Rejected by schema** | `422 VALIDATION_ERROR` |

### 2.2 Transaction steps for `POST /api/items/{id}/status`
1. Auth middleware verifies JWT (`401 UNAUTHENTICATED`).
2. Role middleware checks `Role.CUSTODIAN` (`403 FORBIDDEN_ROLE` if `BORROWER`).
3. Route validates `{id}` as UUID and body `{ status: z.enum(["AVAILABLE", "MAINTENANCE", "RETIRED"]) }` (`422 VALIDATION_ERROR` otherwise).
4. Inside `prisma.$transaction`:
   - Load item where `id = :id` and `managedBy = caller.id`. If missing, roll back and return `404 NOT_FOUND` (`D-07`, `Q-09`).
   - If `item.status === ItemStatus.ON_LOAN`, roll back and return `409 ITEM_ON_LOAN` (`BR-12`, `BR-16`).
   - If `item.status === ItemStatus.RETIRED` or `item.status === targetStatus`, roll back and return `409 INVALID_TRANSITION` (`Q-06`, `BR-17`).
   - Execute conditional update `UPDATE items SET status = :targetStatus WHERE id = :id AND status = :expectedCurrentStatus` (prevents race with a concurrent checkout on an `AVAILABLE` item; if 0 rows updated, re-check or return `409 ITEM_ON_LOAN` / `409 INVALID_TRANSITION`).
5. Commit and return `200 OK` with updated `Item`.

### 2.3 Pending requests interaction (`Q-04`, `Q-05`)
- When an `AVAILABLE` item transitions to `MAINTENANCE` or `RETIRED`, any existing `PENDING` borrow requests for that item **remain `PENDING`** (`Q-04`).
- Attempting to check out such a `PENDING` request (`F-05`) fails in `checkoutRequest`'s `status = 'AVAILABLE'` conditional update and returns `409 ITEM_UNAVAILABLE`. The managing custodian may reject those requests with a reason via `F-09`.
- Attempting to create a new request (`POST /api/requests`, `F-04`) on a `MAINTENANCE` or `RETIRED` item returns `409 ITEM_UNAVAILABLE` (`Q-05`, `BR-02`, `BR-12`, `BR-16`).

---

## 3. Business rules, validation and boundaries

| Rule | Detail |
|---|---|
| Edit fields validation (`PATCH /api/items/{id}`) | Optional `name` (`trim`, `1..100` chars) and optional `description` (`0..1000` chars), matching `createItemSchema`. Request body **must include at least one** of `name` or `description` (`422 VALIDATION_ERROR` for `{}`). |
| Immutable item fields | `assetTag`, `managedBy`, `status`, and `id` cannot be modified via `PATCH /api/items/{id}` (ignored by Zod schema, never trusted from client per SDS §10.4). |
| Edit on `RETIRED` item | Editing metadata (`PATCH`) on a `RETIRED` item is rejected with `409 INVALID_TRANSITION` (`RETIRED` is terminal/archived). Editing `AVAILABLE`, `ON_LOAN`, or `MAINTENANCE` items is allowed. |
| Managing custodian scope (`BR-03`, `BR-08`, `D-07`) | Only the custodian recorded in `items.managed_by` can edit or change status of that item. Another custodian receives `404 NOT_FOUND`. Borrowers receive `403 FORBIDDEN_ROLE`. Unauthenticated receives `401 UNAUTHENTICATED`. |
| Active loan protection (`BR-12`, `BR-16`) | An item with `status = ON_LOAN` cannot be put in `MAINTENANCE` or `RETIRED` (`409 ITEM_ON_LOAN`), and its status cannot be reset to `AVAILABLE` via `/status` (must go through `POST /api/loans/{id}/return` in `F-07`). |
| Terminal retirement (`BR-17`, `Q-06`) | Once `status = RETIRED`, no transition out of `RETIRED` is permitted (`409 INVALID_TRANSITION`). |
| Concurrent checkout vs maintenance/retire | Conditional update `WHERE id = :id AND status = :expectedStatus` inside `prisma.$transaction` ensures an `AVAILABLE` item cannot simultaneously be checked out (`ON_LOAN`) and moved to `MAINTENANCE`/`RETIRED` — one succeeds and the other gets `409`. |

---

## 4. Data model and migration

Baptiste owns `items` enum evolution for `S2-10` (ordered **after** `S2-09`'s `loan_requests` migration to prevent migration conflicts with Léo's `loans` migration in `S2-07`):

```sql
ALTER TYPE "ItemStatus" ADD VALUE IF NOT EXISTS 'MAINTENANCE';
ALTER TYPE "ItemStatus" ADD VALUE IF NOT EXISTS 'RETIRED';
```

- **No column additions required:** `items` already stores `id`, `asset_tag`, `name`, `description`, `status`, `managed_by`, `created_at`.
- **Idempotency & Sprint 1 compatibility:** `ADD VALUE IF NOT EXISTS` works cleanly on both an empty DB and an existing Sprint 1 DB without altering existing rows.
- **Seed (`backend/prisma/seed.ts`):** Existing 8 seeded items (`7 AVAILABLE`, `EQ-001 ON_LOAN`) remain intact so existing Sprint 1 tests continue to pass deterministically.

---

## 5. API specification

Error body follows SDS §10.3: `{ "error": { "code": "...", "message": "..." } }`.

### 5.1 `PATCH /api/items/{id}`

Updates `name` and/or `description` of an item managed by the authenticated custodian.

- **Headers:** `Authorization: Bearer <token>` (Required, `CUSTODIAN` role)
- **URL parameter:** `id` (UUID of the item)
- **Request body:** `{ "name"?: string, "description"?: string }` (at least one key present)

| Outcome | Status | Code | Message / Body |
|---|---|---|---|
| Updated | `200` | `-` | `{ "id": "<uuid>", "assetTag": "EQ-002", "name": "<updated>", "description": "<updated>", "status": "AVAILABLE", "managedBy": "<uuid>", "createdAt": "<ISO-8601>" }` |
| Missing/invalid token | `401` | `UNAUTHENTICATED` | `"Authentication is required."` |
| Caller is `BORROWER` | `403` | `FORBIDDEN_ROLE` | `"You are not allowed to do this."` |
| Item missing or not managed by caller | `404` | `NOT_FOUND` | `"This record was not found."` |
| Item is `RETIRED` | `409` | `INVALID_TRANSITION` | `"Retired items cannot be edited."` |
| Malformed `{id}`, empty `{}` body, blank/overlong `name`, or overlong `description` | `422` | `VALIDATION_ERROR` | `"Invalid input."` with `details` array |

### 5.2 `POST /api/items/{id}/status`

Transitions the lifecycle status of a managed item (`AVAILABLE` ↔ `MAINTENANCE`, or `AVAILABLE`/`MAINTENANCE` → `RETIRED`).

- **Headers:** `Authorization: Bearer <token>` (Required, `CUSTODIAN` role)
- **URL parameter:** `id` (UUID of the item)
- **Request body:** `{ "status": "AVAILABLE" | "MAINTENANCE" | "RETIRED" }`

| Outcome | Status | Code | Message / Body |
|---|---|---|---|
| Transitioned | `200` | `-` | Updated `Item` JSON with new `status` |
| Missing/invalid token | `401` | `UNAUTHENTICATED` | `"Authentication is required."` |
| Caller is `BORROWER` | `403` | `FORBIDDEN_ROLE` | `"You are not allowed to do this."` |
| Item missing or not managed by caller | `404` | `NOT_FOUND` | `"This record was not found."` |
| Item is `ON_LOAN` | `409` | `ITEM_ON_LOAN` | `"An item on loan cannot change status."` |
| Item is `RETIRED` or transition is a no-op | `409` | `INVALID_TRANSITION` | `"This status transition is not allowed."` |
| Malformed `{id}` or invalid `status` (`"ON_LOAN"`, unknown, missing) | `422` | `VALIDATION_ERROR` | `"Invalid input."` with `details` array |

---

## 6. UI behavior

| Screen | Behavior |
|---|---|
| Catalog (`/items`, Custodian — managed items only) | Rows where `item.managedBy === user.id` display **Edit** (`data-testid="edit-item-button-<assetTag>"`) when not `RETIRED`, plus lifecycle controls based on `item.status`:<br/>- `AVAILABLE`: **Maintenance** (`data-testid="maintenance-item-button-<assetTag>"`) and **Retire** (`data-testid="retire-item-button-<assetTag>"`)<br/>- `MAINTENANCE`: **Activate** (`data-testid="activate-item-button-<assetTag>"`) and **Retire** (`data-testid="retire-item-button-<assetTag>"`)<br/>- `ON_LOAN` / `RETIRED`: lifecycle buttons hidden or disabled (with clear status badge text). |
| Edit item inline form | Clicking **Edit** opens fields `name` (`data-testid="edit-item-name-<assetTag>"`) and `description` (`data-testid="edit-item-description-<assetTag>"`), **Save** (`data-testid="save-item-button-<assetTag>"`), and **Cancel**. Shows `422` field validation errors or `409`/`404` banner. On `200`, shows `"Item updated"` and reloads catalog. |
| Confirmation before `RETIRED` | Clicking **Retire** reveals an inline confirmation (`"Confirm permanent retirement?"`, **Confirm retire** `data-testid="confirm-retire-button-<assetTag>"`, and **Cancel** `data-testid="cancel-retire-button-<assetTag>"`) before calling `POST /api/items/{id}/status` with `{ status: "RETIRED" }`. On `200`, shows `"Item retired"`. |
| Catalog (`/items`, Borrower) | `MAINTENANCE` and `RETIRED` items remain visible with textual `StatusBadge` (`MAINTENANCE`, `RETIRED`); **Request** button is disabled whenever `item.status !== "AVAILABLE"` (backend still enforces `BR-02` / `BR-12` / `BR-16`). |
| States (`NFR-07`) | Action buttons disable during in-flight requests; loading, empty, and error states follow SDS §11.2. |

---

## 7. Permissions

| Operation | Anonymous | Borrower | Custodian | Scope / Notes |
|---|---|---|---|---|
| `PATCH /api/items/{id}` | `401` | `403` | Allowed | Allowed only if `item.managed_by === caller.id` (`404` otherwise) |
| `POST /api/items/{id}/status` | `401` | `403` | Allowed | Allowed only if `item.managed_by === caller.id` (`404` otherwise) |

---

## 8. Acceptance criteria (AC)

| AC | Requirement | Expected observable outcome |
|---|---|---|
| **AC-77** | FR-11, BR-08 | A managing custodian calling `PATCH /api/items/{id}` with valid `name` and/or `description` receives `200 OK` with updated persisted fields (`assetTag` and `managedBy` unchanged); invalid input (`{}`, blank `name`, `name > 100`, `description > 1000`, malformed UUID) returns `422 VALIDATION_ERROR`. |
| **AC-78** | BR-03, BR-08, D-07, NFR-01 | On `PATCH /api/items/{id}` and `POST /api/items/{id}/status`: unauthenticated → `401`; borrower → `403`; custodian acting on another custodian's item or unknown UUID → `404 NOT_FOUND` with no DB changes. |
| **AC-79** | FR-20, D-26 | A managing custodian can transition an item `AVAILABLE` → `MAINTENANCE` and `MAINTENANCE` → `AVAILABLE` via `POST /api/items/{id}/status` (`200 OK`, persisted). |
| **AC-80** | FR-11, BR-17, Q-06 | A managing custodian can transition an `AVAILABLE` or `MAINTENANCE` item to `RETIRED` (`200 OK`); any subsequent transition from `RETIRED` (`AVAILABLE`, `MAINTENANCE`, `RETIRED`) or `PATCH` edit on `RETIRED` returns `409 INVALID_TRANSITION`. |
| **AC-81** | BR-12, BR-16 | Calling `POST /api/items/{id}/status` on an `ON_LOAN` item (targeting `MAINTENANCE`, `RETIRED`, or `AVAILABLE`) returns `409 ITEM_ON_LOAN` and leaves the item `ON_LOAN`; sending invalid target `"ON_LOAN"` returns `422 VALIDATION_ERROR`. |
| **AC-82** | BR-02, BR-12, BR-16, Q-04, Q-05 | Borrowers cannot request (`POST /api/requests`) an item in `MAINTENANCE` or `RETIRED` (`409 ITEM_UNAVAILABLE`). Existing `PENDING` requests for an item moved to `MAINTENANCE`/`RETIRED` remain `PENDING` and fail checkout (`409 ITEM_UNAVAILABLE`). |
| **AC-83** | D-26, BR-16 | Concurrent `checkout` vs `MAINTENANCE`/`RETIRED` transition on the same `AVAILABLE` item results in exactly one `201`/`200` and one `409`, leaving consistent DB state. |
| **AC-84** | FR-11, FR-20, NFR-07 | In the UI (`/items`), a custodian edits a managed item's name/description, toggles `MAINTENANCE`/`AVAILABLE`, and retires an item only after confirming; a borrower sees `MAINTENANCE` and `RETIRED` badges with **Request** disabled. |

---

## 9. Software Test Specification (STS)

| Test | AC | Level | Precondition / input | Action | Expected result |
|---|---|---|---|---|---|
| **TEST-127** | AC-77 | Integration (API + DB) | `custodian1` owns `EQ-002` (`AVAILABLE`) | `PATCH /api/items/{EQ-002.id}` with `{ name: "Oscilloscope Pro", description: "Calibrated" }`, then partial `{ name: "Oscilloscope v2" }` | `200 OK`; fields updated and persisted in DB; `assetTag` and `managedBy` unchanged |
| **TEST-128** | AC-77 | Unit & Integration (API), boundary | `custodian1` owns `EQ-002` | `PATCH` with `{}`, `{ name: "   " }`, `{ name: "x".repeat(101) }`, `{ description: "x".repeat(1001) }`, `{ name: "a" }` (1 char), `{ name: "x".repeat(100) }` (100 chars) | `422 VALIDATION_ERROR` for empty/blank/101/1001; `200 OK` for 1 and 100 chars; ignored `assetTag`/`managedBy` in body never change DB |
| **TEST-129** | AC-78 | Integration (API) | `EQ-005` owned by `custodian2` | `custodian1` calls `PATCH /api/items/{EQ-005.id}` and `POST /api/items/{EQ-005.id}/status` | `404 NOT_FOUND` on both; `EQ-005` unchanged |
| **TEST-130** | AC-78 | Integration (API) | `EQ-002` exists | Unauthenticated and `borrower1` calls to `PATCH /api/items/{id}` and `POST /api/items/{id}/status` | `401 UNAUTHENTICATED` (no token), `403 FORBIDDEN_ROLE` (`borrower1`); `EQ-002` unchanged |
| **TEST-131** | AC-79 | Integration (API + DB) | `EQ-002` is `AVAILABLE` (`custodian1`) | `POST /status { status: "MAINTENANCE" }`, then `POST /status { status: "AVAILABLE" }` | Both `200 OK`; DB status transitions `AVAILABLE` → `MAINTENANCE` → `AVAILABLE` |
| **TEST-132** | AC-80 | Integration (API + DB) | `EQ-002` (`AVAILABLE`) and `EQ-003` (`MAINTENANCE`) | `custodian1` calls `POST /status { status: "RETIRED" }` on each | Both `200 OK`; both persisted as `RETIRED` |
| **TEST-133** | AC-80 | Integration (API + DB), negative | `EQ-002` is `RETIRED` | `custodian1` calls `POST /status` with `AVAILABLE`, `MAINTENANCE`, `RETIRED`, and `PATCH` with `{ name: "New" }` | `409 INVALID_TRANSITION` in all 4 calls; `EQ-002` stays `RETIRED` and unchanged |
| **TEST-134** | AC-81 | Integration (API + DB), negative | `EQ-001` is `ON_LOAN` (`custodian1`) | `custodian1` calls `POST /status` with `MAINTENANCE`, `RETIRED`, `AVAILABLE` | `409 ITEM_ON_LOAN` in all 3 calls; `EQ-001` stays `ON_LOAN` |
| **TEST-135** | AC-81 | Integration (API), boundary | `EQ-002` is `AVAILABLE` | `custodian1` calls `POST /status` with `{ status: "ON_LOAN" }`, `{ status: "UNKNOWN" }`, `{}` and `POST /api/items/bad-id/status` | `422 VALIDATION_ERROR` in all cases; same-status `AVAILABLE` → `AVAILABLE` returns `409 INVALID_TRANSITION` |
| **TEST-136** | AC-82 | Integration (API + DB) | `EQ-002` is `MAINTENANCE`; `EQ-003` is `RETIRED` | `borrower1` calls `POST /api/requests` for `EQ-002`, then for `EQ-003` | `409 ITEM_UNAVAILABLE` in both cases; no request created |
| **TEST-137** | AC-82 | Integration (API + DB) | `borrower1` has `PENDING` request `R1` on `AVAILABLE` `EQ-002` | `custodian1` sets `EQ-002` to `MAINTENANCE`, then calls `POST /api/requests/{R1.id}/checkout`; repeat with `RETIRED` | Checkout returns `409 ITEM_UNAVAILABLE`; `R1` remains `PENDING` (`Q-04`) |
| **TEST-138** | AC-83 | Integration (Concurrency) | `PENDING` request `R1` on `AVAILABLE` `EQ-002` | Run `POST /requests/{R1.id}/checkout` and `POST /items/{EQ-002.id}/status { status: "MAINTENANCE" }` concurrently via `Promise.all` | Exactly one succeeds (`201` or `200`) and the other returns `409` (`ITEM_UNAVAILABLE` or `ITEM_ON_LOAN`); DB state consistent |
| **TEST-139** | AC-84 | E2E (Playwright) | Seeded DB, `custodian1` logged in | On `/items`, click **Edit** on `E2E-` item, update name & description, save | Banner `"Item updated"`, catalog row displays new name and description after reload |
| **TEST-140** | AC-84 | E2E (Playwright) | `custodian1` on `/items` | Click **Maintenance** on `E2E-` item, verify `MAINTENANCE` badge, then click **Activate**, verify `AVAILABLE` | Status updates cleanly in UI and persists across reload |
| **TEST-141** | AC-84 | E2E (Playwright) | `custodian1` on `/items` | Click **Retire** on `E2E-` item, verify confirmation prompt appears, cancel first (item stays `AVAILABLE`), then click **Retire** and **Confirm retire** | Banner `"Item retired"`, badge shows `RETIRED`, lifecycle/edit actions no longer shown |
| **TEST-142** | AC-84 | E2E (Playwright) | `E2E-` item in `MAINTENANCE` / `RETIRED` | `borrower1` logs in and opens `/items` | `MAINTENANCE` / `RETIRED` badge visible as text; **Request** button is disabled |
| **TEST-143** | AC-78 | E2E (Playwright), negative | `custodian1` on `/items` | Inspect rows managed by `custodian2` | Edit/Maintenance/Retire controls are not exposed for `custodian2`'s items (backend still enforces `404`) |

Every AC (`AC-77` to `AC-84`) is covered by at least one test.  
Negative cases: `TEST-128`–`TEST-130`, `TEST-133`–`TEST-137`, `TEST-143`.  
Boundary cases: `TEST-128`, `TEST-135`.  
Concurrency & inter-feature cases: `TEST-136`, `TEST-137`, `TEST-138`.

---

## 10. Definition of Done for F-10

- [ ] Behavior of sections 2 to 7 implemented on `feat/S2-10-F-10-item-lifecycle` and `feat/S2-12-ui-f09-f10`.
- [ ] `TEST-127` to `TEST-138` written before backend implementation, observed failing (red), then passing (green) with saved outputs and commit SHAs.
- [ ] `TEST-139` to `TEST-143` passing in Playwright E2E.
- [ ] Additive `items` enum migration (`S2-10`, ordered after `S2-09`) verified on both empty DB and existing Sprint 1 DB.
- [ ] No Sprint 1 test weakened, disabled, or skipped (`npm test` and Sprint 1 E2E regression green).
- [ ] PRs reviewed by teammate (Léo) with specific checks, merged into `sprint-2-staging`.

---

## 11. Assumptions and open points (Confirmed in S2-05)

- `Q-04` (**Confirmed**): Existing `PENDING` requests stay `PENDING` when an item enters `MAINTENANCE`/`RETIRED`; checkout returns `409 ITEM_UNAVAILABLE`, and custodian may reject them (`F-09`).
- `Q-05` (**Confirmed**): `MAINTENANCE` and `RETIRED` items cannot be requested (`409 ITEM_UNAVAILABLE`).
- `Q-06` (**Confirmed**): `RETIRED` is terminal (`409 INVALID_TRANSITION` on any transition out or metadata edit).
- `Q-09` (**Confirmed**): Out-of-scope access by a valid role returns `404 NOT_FOUND` (`D-07`).

---

## 12. Version history

| Version | Date | Change | Author |
|---|---|---|---|
| 1.0 | 2026-12-05 | Initial contract for F-10 (Item lifecycle and maintenance) before implementation (Issue S2-05) | Baptiste |
