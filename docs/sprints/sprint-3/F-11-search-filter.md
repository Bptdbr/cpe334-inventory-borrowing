# Feature Contract F-11: Search and Filtering (Catalog and Loans)

**Product:** Equipment Inventory and Borrowing System (Theme 2), CPE 334, Semester 1/2026  
**Related Issue:** S2-06, S3-03 (#107)  
**Feature:** F-11 Search and filtering (catalog and loans)  
**Requirements:** FR-15, FR-22 (`D2` checkpoint per `D-27`); FR-21, NFR-09 (final Sprint 3, 13 Dec); BR-03, BR-04 (scope isolation); BR-08 (category assignment); NFR-01, NFR-05, NFR-07, NFR-08, NFR-12  
**Decisions:** D-07, D-08, D-16, D-24, D-27, D-28, D-29, D-30  
**Version:** 1.1 (reviewed in `S3-03` before final Sprint 3 `S3-04` / `S3-05` implementation)  
**Last updated:** 2026-12-10  
**Author:** Léo (ID 69540460045)  

This contract defines the observable behavior, API specifications, UI behavior, acceptance criteria (`AC-85` to `AC-91`), and software test specification (`TEST-144` to `TEST-157`) for **F-11: Search and filtering**. Per decision `D-27`, catalog search/status filtering (`FR-15`) and scoped loan search/filtering (`FR-22`) are implemented and tested for Deliverable 2 (`S2-13`), while item categories (`FR-21`) and the 500-item performance benchmark (`NFR-09`) complete by final Sprint 3 delivery (13 Dec).

---

## 1. Objective and scope

Feature F-11 enables authenticated users to search and filter equipment catalog items and loans without breaking any existing role or ownership boundary (`BR-03`, `BR-04`, `D-08`).

| In scope (Deliverable 2 — `S2-13`, done) | Final Sprint 3 (`S3-04`, `S3-05`) |
|---|---|
| `GET /api/items?q=&status=` (case-insensitive search on `name` or `asset_tag`, filter by `ItemStatus`) (`FR-15`) | `items.category VARCHAR(50) NULL`, custodian assignment via `POST /api/items` & `PATCH /api/items/:id`, and `GET /api/items?category=` filter (`FR-21`, `D-28`) |
| `GET /api/loans/mine?status=&overdue=&q=` (borrower's own loans only) (`FR-22`, `BR-04`) | Non-unique indexes on `items(name)`, `items(status)`, `items(category)` (`NFR-09`, `D-30`) |
| `GET /api/loans?status=&overdue=&q=` (custodian's managed items' loans only) (`FR-22`, `BR-03`) | Optional backward-compatible pagination `?page=&pageSize=` on `GET /api/items` and 500-item `< 500 ms` timed benchmark (`D-29`, `D-30`) |
| UI search bars and filter controls on `/items`, `/my`, and `/manage/loans` | UI category input/display/filter on `/items` (`S3-04`) |

**Dependencies:** `F-03` (Catalog), `F-06` (Consultation), `F-08` (Due date & `overdue` calculation), `F-10` (`MAINTENANCE` / `RETIRED` item statuses).

---

## 2. Workflow

1. **Catalog search, category filter & optional pagination (`/items` → `GET /api/items?q=&status=&category=&page=&pageSize=`):**
   - Any authenticated user (`BORROWER` or `CUSTODIAN`) passes optional query parameters `q` (trimmed string), `status` (`AVAILABLE | ON_LOAN | MAINTENANCE | RETIRED`), `category` (trimmed string, `1..50` chars; blank ignored), and optional pagination `page` / `pageSize` (`D-28`, `D-29`).
   - Backend validates query params with Zod (`422 VALIDATION_ERROR` on invalid `status`, `category > 50` chars, or invalid `page`/`pageSize`).
   - Prisma queries `items` matching `status` (if provided), `category: { equals: category, mode: 'insensitive' }` (if provided), and `OR: [{ name: { contains: q, mode: 'insensitive' } }, { assetTag: { contains: q, mode: 'insensitive' } }]` (if `q` is non-empty).
   - When `page` and `pageSize` are omitted, returns all matching items as a JSON array (`NFR-12`). When either is supplied, orders by `createdAt ASC, id ASC`, applies `skip`/`take`, and returns `{ items, total, page, pageSize, totalPages }` (`D-29`).
   - Never exposes holder identity (`D-08`).
2. **Category assignment by custodian (`FR-21`, `D-28`):**
   - On `POST /api/items`, custodian may pass optional `category?: string | null` (trimmed; omitted or blank stores `null`; `> 50` chars returns `422`).
   - On `PATCH /api/items/:id` (managing custodian only per `BR-08`, `404` for another custodian, `409 INVALID_TRANSITION` if `RETIRED`), custodian may update `category` (`1..50` trimmed chars, or `null`/blank to clear), alongside `name` and `description` (at least one field required).
3. **Loans search & filter (`/my` → `GET /api/loans/mine`, `/manage/loans` → `GET /api/loans`):**
   - `GET /api/loans/mine` (`BORROWER` only) enforces `where: { borrowerId: caller.id }` first, then applies `status` (`ACTIVE | RETURNED | ALL`, defaulting to `ACTIVE` when omitted so existing Sprint 1/2 behavior holds), `q`, and `overdue` (`true` | `false`).
   - `GET /api/loans` (`CUSTODIAN` only) enforces `where: { item: { managedBy: caller.id } }` first, then applies `status`, `q` (matches `item.name`, `item.assetTag`, or `borrower.username`/`borrower.displayName` case-insensitively), and `overdue` (`true` | `false`, evaluated after read-time `isLoanOverdue(loan, clock.now())`).

---

## 3. Business rules, validation and boundaries

| Rule | Detail |
|---|---|
| Scope preserved (`BR-03`, `BR-04`) | Filters never bypass ownership: borrowers only ever see their own loans; custodians only ever see loans for items where `managed_by = caller.id`. |
| Backward compatibility (`NFR-12`) | Calling `GET /api/items` (without `page`/`pageSize`), `GET /api/loans`, or `GET /api/loans/mine` with **no query parameters** returns the exact Sprint 1/2 behavior (`ACTIVE` loans for loan endpoints; plain array of all items for `/api/items`). |
| Category validation (`D-28`) | `category` is free text, trimmed, `1..50` chars when non-empty. Blank string (`""` / `"   "`) or `null` clears `category` to `null` on `PATCH` and stores `null` on `POST`/filter omit. Strings `> 50` chars after trim return `422 VALIDATION_ERROR`. |
| Pagination bounds (`D-29`) | Optional `page` (`int >= 1`, defaults to `1` when `pageSize` is given) and `pageSize` (`int 1..100`, defaults to `20` when `page` is given). Non-integer, `<= 0`, or `pageSize > 100` returns `422 VALIDATION_ERROR`. |
| Query validation | Invalid `status` value or invalid `overdue` value (not `"true"` / `"false"`) returns `422 VALIDATION_ERROR`. Empty `q=""` or `category=""` is treated as no filter. |
| Empty matches | When no record matches the filter, unpaginated `GET /api/items` and loan endpoints return `200 OK` with `[]` (never `404`); paginated `GET /api/items` returns `{ items: [], total: 0, page, pageSize, totalPages: 0 }`. |
| Privacy (`D-08`) | `GET /api/items?...` never includes borrower identity or loan details. |

---

## 4. Data model

- **Deliverable 2 (`S2-13`):** No schema change required; queries existing `items`, `loans`, and `users` columns.
- **Final Sprint 3 (`S3-04`, `S3-05`):**
  - `S3-04` (`FR-21`): Additive, idempotent migration adding `items.category VARCHAR(50) NULL` (`category String? @db.VarChar(50)` in Prisma). Existing rows remain `NULL`.
  - `S3-05` (`NFR-09`): Additive, idempotent migration adding non-unique indexes on `items(name)`, `items(status)`, and `items(category)` (`@@index([name])`, `@@index([status])`, `@@index([category])`).

---

## 5. API specification

### 5.1 `GET /api/items` (extended with `category` and optional pagination)
- **Query params:**
  - `q?: string` (trimmed, max 100 chars)
  - `status?: "AVAILABLE" | "ON_LOAN" | "MAINTENANCE" | "RETIRED"`
  - `category?: string` (trimmed, `1..50` chars; case-insensitive exact match; blank ignored; `> 50` chars → `422`)
  - `page?: number` (`int >= 1`, default `1` when `pageSize` is present)
  - `pageSize?: number` (`int 1..100`, default `20` when `page` is present)
- **Responses:**
  - `200 OK` (plain `Item[]` when `page` and `pageSize` omitted, each item including `category: string | null`; or `{ items: Item[], total, page, pageSize, totalPages }` when `page` or `pageSize` is supplied)
  - `401 UNAUTHENTICATED`, `422 VALIDATION_ERROR`.

### 5.1b `POST /api/items` & `PATCH /api/items/:id` (category assignment, `FR-21`, `D-28`)
- `POST /api/items` body adds optional `category?: string | null` (trimmed, `1..50` chars or `null`/blank → `null`).
- `PATCH /api/items/:id` body accepts `{ name?, description?, category? }` (`category` trimmed `1..50` chars or `null`/blank to clear; at least one of `name`, `description`, `category` required). Managing custodian only (`404` if foreign/unknown; `409 INVALID_TRANSITION` if `RETIRED`).

### 5.2 `GET /api/loans/mine` and `GET /api/loans` (extended with query params)
- **Query params:**
  - `status?: "ACTIVE" | "RETURNED" | "ALL"` (defaults to `"ACTIVE"` when omitted for backward compatibility)
  - `overdue?: "true" | "false"`
  - `q?: string` (max 100 chars; filters by `item.assetTag` / `item.name` on both endpoints, plus `borrower.username` / `borrower.displayName` on `GET /api/loans`)
- **Responses:** `200 OK` (array of loan DTOs with `dueAt`, `returnedAt`, `overdue`), `401 UNAUTHENTICATED`, `403 FORBIDDEN_ROLE`, `422 VALIDATION_ERROR`.

---

## 6. UI behavior

| Screen | Behavior |
|---|---|
| Catalog (`/items`) | Search input (`data-testid="catalog-search-input"`), status dropdown (`ALL`, `AVAILABLE`, `ON_LOAN`, `MAINTENANCE`, `RETIRED`, `data-testid="catalog-status-filter"`), and category filter (`data-testid="catalog-category-filter"`, `S3-04`). Category column/badge displays item category (or `"—"` when `null`). Add/Edit item forms include optional Category input (`maxLength=50`). Empty match shows `"No matching items"` (`NFR-07`). |
| Active / Managed Loans (`/manage/loans`) & My Loans (`/my`) | Search input (`data-testid="loans-search-input"`), status filter (`ACTIVE`, `RETURNED`, `ALL`), and `"Overdue only"` checkbox/toggle (`data-testid="loans-overdue-filter"`). |

---

## 7. Permissions

| Operation | Anonymous | Borrower | Custodian | Scope / Notes |
|---|---|---|---|---|
| `GET /api/items?q=&status=&category=&page=&pageSize=` | `401` | Allowed | Allowed | No holder identity exposed (`D-08`) |
| `POST /api/items` / `PATCH /api/items/:id` (category) | `401` | `403` | Allowed | `PATCH` scoped strictly to `managed_by = caller.id` (`404` otherwise, `BR-08`) |
| `GET /api/loans/mine?...` | `401` | Allowed | `403` | Strictly `borrower_id = caller.id` (`BR-04`) |
| `GET /api/loans?...` | `401` | `403` | Allowed | Strictly `item.managed_by = caller.id` (`BR-03`) |

---

## 8. Acceptance criteria (AC)

| AC | Requirement | Expected observable outcome |
|---|---|---|
| **AC-85** | FR-15 | `GET /api/items?q=...` performs case-insensitive substring matching on `name` and `assetTag`; `GET /api/items?status=...` filters strictly by `ItemStatus`. |
| **AC-86** | FR-15 | Invalid `status` query parameter on `GET /api/items` returns `422 VALIDATION_ERROR`; valid filter with zero matches returns `200 OK` `[]`. |
| **AC-87** | FR-22, BR-04 | `GET /api/loans/mine?status=&overdue=&q=` filters only the authenticated borrower's loans and never returns another borrower's loans. |
| **AC-88** | FR-22, BR-03 | `GET /api/loans?status=&overdue=&q=` filters only loans for items managed by the authenticated custodian and never returns another custodian's loans. |
| **AC-89** | FR-15, FR-22, NFR-07 | In the UI, users can search and filter the catalog (`/items`) and loans (`/my`, `/manage/loans`) with distinct empty-match feedback. |
| **AC-90** | FR-21, BR-08, D-28 | Managing custodian assigns/clears `category` (trimmed, 1–50 chars or `null`) via `POST /api/items` or `PATCH /api/items/:id`, visible in catalog and filterable via `GET /api/items?category=` (case-insensitive exact match). |
| **AC-91** | NFR-09, D-29, D-30 | With DB indexes on `items(name)`, `items(status)`, `items(category)` and 500 seeded items, `GET /api/items` (including filtered & paginated `?page=&pageSize=` queries) returns in `< 500 ms` on dev/CI; omitting `page`/`pageSize` preserves plain array response (`NFR-12`). |

---

## 9. Software Test Specification (STS)

| Test | AC | Level | Precondition / input | Action | Expected result |
|---|---|---|---|---|---|
| **TEST-144** | AC-85 | Integration (API) | Seeded catalog (`EQ-001`..`EQ-008`) | `GET /api/items?q=oscilloscope` and `GET /api/items?q=eq-002` | `200 OK`; case-insensitive matches on `name` and `assetTag` |
| **TEST-145** | AC-85 | Integration (API) | Items in `AVAILABLE`, `ON_LOAN`, `MAINTENANCE` | `GET /api/items?status=MAINTENANCE` | `200 OK`; only `MAINTENANCE` items returned, no holder data |
| **TEST-146** | AC-86 | Integration (API), boundary | Authenticated user | `GET /api/items?status=INVALID`, then `GET /api/items?q=no-such-item-xyz` | `422 VALIDATION_ERROR`, then `200 OK` `[]` |
| **TEST-147** | AC-87 | Integration (API + DB) | `borrower1` has `ACTIVE` + `RETURNED` + overdue loans; `borrower2` has `ACTIVE` loan | `borrower1` calls `GET /api/loans/mine?overdue=true` and `?status=RETURNED` | Only `borrower1`'s matching loans returned; `borrower2` loans never appear |
| **TEST-148** | AC-88 | Integration (API + DB) | `custodian1` and `custodian2` each have loans (`ACTIVE`, `RETURNED`, overdue) | `custodian1` calls `GET /api/loans?status=ALL&q=EQ-005` (managed by `custodian2`) and `?overdue=true` | `EQ-005` never appears (`[]`); `?overdue=true` returns only `custodian1` overdue loans |
| **TEST-149** | AC-87, AC-88 | Integration (API), boundary | Authenticated borrower / custodian | `GET /api/loans?overdue=maybe` and `GET /api/loans/mine?status=UNKNOWN` | `422 VALIDATION_ERROR` in both cases |
| **TEST-150** | AC-87, AC-88 | Integration (API) | Unauthenticated & wrong-role callers | Call `/api/items?q=a`, `/api/loans?q=a`, `/api/loans/mine?q=a` | `401` without token; `403` for disallowed role |
| **TEST-151** | AC-89 | E2E (Playwright) | Seeded DB | On `/items`, search `"Multimeter"` and filter `ON_LOAN` | List updates to matching items; non-matching search shows empty message |
| **TEST-152** | AC-89 | E2E (Playwright) | Seeded DB + overdue loan | On `/manage/loans`, toggle `"Overdue only"` filter | Only overdue loans remain visible |
| **TEST-153** | AC-90 | Integration (API + DB) | *(S3-04)* Custodian logged in | Assign trimmed category `"  Oscilloscopes  "` via `POST`/`PATCH /api/items`, query `GET /api/items?category=oscilloscopes`, clear to `null`, test `51`-char category | `200 OK` case-insensitive match; clearing sets `null`; `51`-char category returns `422 VALIDATION_ERROR` |
| **TEST-154** | AC-90 | Integration (API) | *(S3-04)* `custodian1` and `borrower1` logged in | Try to set category on `custodian2`'s item (`PATCH`) and as `borrower1` | `404 NOT_FOUND` for foreign custodian; `403 FORBIDDEN_ROLE` for borrower |
| **TEST-155** | AC-91 | Integration (Perf + Pagination) | *(S3-05)* 500 items seeded in `inventory_test`, indexes applied | Measure `GET /api/items`, `GET /api/items?q=...&status=...`, and `GET /api/items?page=2&pageSize=20` after auth warm-up; test invalid `page=0` / `pageSize=101` | Each `200 OK` completes in `< 500 ms`; paginated response has `{ items, total: 500, page: 2, pageSize: 20, totalPages: 25 }`; unpaginated remains array; invalid pagination returns `422` |
| **TEST-156** | AC-85 | Unit | Filter query builder | Parse `q="  EQ-001  "`, `status=undefined` | Trims `q` and omits undefined filters |
| **TEST-157** | AC-87, AC-88 | Unit | Loan overdue post-filter | Filter list of `ACTIVE`/`RETURNED` loans with `overdue="true"` | Keeps only `ACTIVE` loans with `now > dueAt` |

Every AC (`AC-85` to `AC-91`) is covered by at least one test.

---

## 10. Definition of Done for F-11

- [x] Deliverable 2 scope (`AC-85`–`AC-89`, `TEST-144`–`TEST-152`, `TEST-156`, `TEST-157`) implemented in `S2-13` using TDD, passing in CI on `sprint-2-staging` and `main` (`v2.0-sprint2`, `8b1c23d`).
- [ ] Remaining Sprint 3 scope (`AC-90`, `AC-91`, `TEST-153`–`TEST-155`, E2E in `S3-12`) implemented in `S3-04` / `S3-05` before 13 Dec.

---

## 11. Assumptions and open points

- When `status` query parameter is omitted on `GET /api/loans` or `GET /api/loans/mine`, it defaults to `ACTIVE` to preserve full backward compatibility with Sprint 1 consultation contracts (`F-06`).

---

## 12. Version history

| Version | Date | Change | Author |
|---|---|---|---|
| 1.0 | 2026-12-05 | Initial contract for F-11 (Search and filtering) before implementation (Issue S2-06) | Léo |
| 1.1 | 2026-12-10 | Issue S3-03 (#107): froze `category` validation/endpoints (`D-28`), backward-compatible optional pagination (`D-29`), and local/Cloud Run `NFR-09` measurement rules (`D-30`); marked `S2-13` `D2` slice verified at `8b1c23d` | Baptiste |
