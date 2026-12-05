# Feature Contract F-11: Search and Filtering (Catalog and Loans)

**Product:** Equipment Inventory and Borrowing System (Theme 2), CPE 334, Semester 1/2026  
**Related Issue:** S2-06  
**Feature:** F-11 Search and filtering (catalog and loans)  
**Requirements:** FR-15, FR-22 (`D2` checkpoint per `D-27`); FR-21, NFR-09 (final Sprint 3, 13 Dec); BR-03, BR-04 (scope isolation); NFR-01, NFR-05, NFR-07, NFR-08  
**Decisions:** D-07, D-08, D-16, D-24, D-27  
**Version:** 1.0 (written before implementation)  
**Last updated:** 2026-12-05  
**Author:** Léo (ID 69540460045)  

This contract defines the observable behavior, API specifications, UI behavior, acceptance criteria (`AC-85` to `AC-91`), and software test specification (`TEST-144` to `TEST-157`) for **F-11: Search and filtering**. Per decision `D-27`, catalog search/status filtering (`FR-15`) and scoped loan search/filtering (`FR-22`) are implemented and tested for Deliverable 2 (`S2-13`), while item categories (`FR-21`) and the 500-item performance benchmark (`NFR-09`) complete by final Sprint 3 delivery (13 Dec).

---

## 1. Objective and scope

Feature F-11 enables authenticated users to search and filter equipment catalog items and loans without breaking any existing role or ownership boundary (`BR-03`, `BR-04`, `D-08`).

| In scope (Deliverable 2 — `S2-13`) | Deferred to final Sprint 3 (13 Dec) |
|---|---|
| `GET /api/items?q=&status=` (case-insensitive search on `name` or `asset_tag`, filter by `ItemStatus`) (`FR-15`) | Item `category` column, assignment by managing custodian, and `?category=` filter (`FR-21`) |
| `GET /api/loans/mine?status=&overdue=&q=` (borrower's own loans only) (`FR-22`, `BR-04`) | 500-item catalog `< 500 ms` timed benchmark & pagination (`NFR-09`) |
| `GET /api/loans?status=&overdue=&q=` (custodian's managed items' loans only) (`FR-22`, `BR-03`) | |
| UI search bars and filter controls on `/items`, `/my`, and `/manage/loans` | |

**Dependencies:** `F-03` (Catalog), `F-06` (Consultation), `F-08` (Due date & `overdue` calculation), `F-10` (`MAINTENANCE` / `RETIRED` item statuses).

---

## 2. Workflow

1. **Catalog search & filter (`/items` → `GET /api/items?q=&status=`):**
   - Any authenticated user (`BORROWER` or `CUSTODIAN`) passes optional query parameters `q` (trimmed string) and `status` (`AVAILABLE | ON_LOAN | MAINTENANCE | RETIRED`).
   - Backend validates query params with Zod (`422 VALIDATION_ERROR` on invalid `status` enum).
   - Prisma queries `items` matching `status` (if provided) and `OR: [{ name: { contains: q, mode: 'insensitive' } }, { assetTag: { contains: q, mode: 'insensitive' } }]` (if `q` is non-empty).
   - Never exposes holder identity (`D-08`).
2. **Loans search & filter (`/my` → `GET /api/loans/mine`, `/manage/loans` → `GET /api/loans`):**
   - `GET /api/loans/mine` (`BORROWER` only) enforces `where: { borrowerId: caller.id }` first, then applies `status` (`ACTIVE | RETURNED`, defaulting to all or `ACTIVE` only when `status` omitted? **Rule:** if `status` is omitted, keep Sprint 1 default `ACTIVE` for backward compatibility, or return matching `status` when `status` is explicitly passed; `status=ALL` or `ACTIVE|RETURNED` — **explicit contract:** when `status` is omitted, behavior matches Sprint 1 (`ACTIVE` only) so existing tests `TEST-76`, `TEST-79` remain 100% compatible; passing `status=RETURNED` or `status=ALL` returns returned/all loans).
   - `GET /api/loans` (`CUSTODIAN` only) enforces `where: { item: { managedBy: caller.id } }` first, then applies `status`, `q` (matches `item.name`, `item.assetTag`, or `borrower.username`/`borrower.displayName` case-insensitively), and `overdue` (`true` | `false`, evaluated after read-time `isLoanOverdue(loan, clock.now())`).

---

## 3. Business rules, validation and boundaries

| Rule | Detail |
|---|---|
| Scope preserved (`BR-03`, `BR-04`) | Filters never bypass ownership: borrowers only ever see their own loans; custodians only ever see loans for items where `managed_by = caller.id`. |
| Backward compatibility (`NFR-12`) | Calling `GET /api/items`, `GET /api/loans`, or `GET /api/loans/mine` with **no query parameters** returns the exact Sprint 1/2 behavior (`ACTIVE` loans for loan endpoints; all items for `/api/items`). |
| Query validation | Invalid `status` value or invalid `overdue` value (not `"true"` / `"false"`) returns `422 VALIDATION_ERROR`. Empty `q=""` is treated as no text filter. |
| Empty matches | When no record matches the filter, endpoints return `200 OK` with `[]` (never `404`). |
| Privacy (`D-08`) | `GET /api/items?q=&status=` never includes borrower identity or loan details. |

---

## 4. Data model

- **Deliverable 2 (`S2-13`):** No schema change required; queries existing `items`, `loans`, and `users` columns.
- **Final Sprint 3 (`FR-21`, `NFR-09`):** Additive migration adding `items.category VARCHAR(50) NULL` and search indexes on `items(name)` / `items(status)` before 13 Dec.

---

## 5. API specification

### 5.1 `GET /api/items` (extended with query params)
- **Query params:** `q?: string` (max 100 chars), `status?: "AVAILABLE" | "ON_LOAN" | "MAINTENANCE" | "RETIRED"` (and `category?: string` in final S3).
- **Responses:** `200 OK` (array of items), `401 UNAUTHENTICATED`, `422 VALIDATION_ERROR` (invalid `status`).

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
| Catalog (`/items`) | Search input (`data-testid="catalog-search-input"`) and status dropdown (`ALL`, `AVAILABLE`, `ON_LOAN`, `MAINTENANCE`, `RETIRED`, `data-testid="catalog-status-filter"`). Empty match shows `"No matching items"` (`NFR-07`). |
| Active / Managed Loans (`/manage/loans`) & My Loans (`/my`) | Search input (`data-testid="loans-search-input"`), status filter (`ACTIVE`, `RETURNED`, `ALL`), and `"Overdue only"` checkbox/toggle (`data-testid="loans-overdue-filter"`). |

---

## 7. Permissions

| Operation | Anonymous | Borrower | Custodian | Scope / Notes |
|---|---|---|---|---|
| `GET /api/items?q=&status=` | `401` | Allowed | Allowed | No holder identity exposed (`D-08`) |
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
| **AC-90** | FR-21 | *(Final Sprint 3, 13 Dec)* Managing custodian can assign a `category` to an item and filter catalog items by `category`. |
| **AC-91** | NFR-09 | *(Final Sprint 3, 13 Dec)* `GET /api/items` with 500 seeded items returns in `< 500 ms` on the development machine. |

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
| **TEST-153** | AC-90 | Integration (API + DB) | *(Final S3)* Custodian logged in | Assign category `"Oscilloscopes"` to item and query `GET /api/items?category=Oscilloscopes` | `200 OK`; only matching category items returned |
| **TEST-154** | AC-90 | Integration (API) | *(Final S3)* `custodian1` logged in | Try to set category on `custodian2`'s item | `404 NOT_FOUND` |
| **TEST-155** | AC-91 | Integration (Perf) | *(Final S3)* 500 items seeded in `inventory_test` | Measure `GET /api/items` response time | `200 OK` in `< 500 ms` |
| **TEST-156** | AC-85 | Unit | Filter query builder | Parse `q="  EQ-001  "`, `status=undefined` | Trims `q` and omits undefined filters |
| **TEST-157** | AC-87, AC-88 | Unit | Loan overdue post-filter | Filter list of `ACTIVE`/`RETURNED` loans with `overdue="true"` | Keeps only `ACTIVE` loans with `now > dueAt` |

Every AC (`AC-85` to `AC-91`) is covered by at least one test.

---

## 10. Definition of Done for F-11

- [ ] Deliverable 2 scope (`AC-85`–`AC-89`, `TEST-144`–`TEST-152`, `TEST-156`, `TEST-157`) implemented in `S2-13` using TDD, passing in CI on `sprint-2-staging` and `main`.
- [ ] Remaining Sprint 3 scope (`AC-90`, `AC-91`, `TEST-153`–`TEST-155`) tracked explicitly in `docs/remaining-work.md` (`S2-16`) for completion before 13 Dec.

---

## 11. Assumptions and open points

- When `status` query parameter is omitted on `GET /api/loans` or `GET /api/loans/mine`, it defaults to `ACTIVE` to preserve full backward compatibility with Sprint 1 consultation contracts (`F-06`).

---

## 12. Version history

| Version | Date | Change | Author |
|---|---|---|---|
| 1.0 | 2026-12-05 | Initial contract for F-11 (Search and filtering) before implementation (Issue S2-06) | Léo |
