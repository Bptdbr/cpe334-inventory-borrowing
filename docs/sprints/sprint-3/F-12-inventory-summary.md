# Feature Contract F-12: Inventory Summary and Overdue Report

**Product:** Equipment Inventory and Borrowing System (Theme 2), CPE 334, Semester 1/2026  
**Related Issue:** S2-06  
**Feature:** F-12 Inventory summary and overdue report  
**Requirements:** FR-16, BR-03 (managed scope), NFR-01, NFR-05, NFR-07, NFR-08  
**Decisions:** D-03, D-07, D-24, D-27  
**Version:** 1.0 (written before implementation — scheduled for final Sprint 3 delivery, 13 Dec)  
**Last updated:** 2026-12-05  
**Author:** Léo (ID 69540460045)  

This contract defines the observable behavior, API specification, UI summary dashboard, acceptance criteria (`AC-92` to `AC-95`), and software test specification (`TEST-158` to `TEST-164`) for **F-12: Inventory summary and overdue report**. Per `D-27`, `F-12` is contracted in `S2-06` and scheduled for implementation in Sprint 3 (after Deliverable 2, before 13 Dec).

---

## 1. Objective and scope

Feature F-12 gives each custodian an at-a-glance inventory summary and overdue loan report strictly scoped to the items they manage (`items.managed_by === caller.id`).

| In scope (Sprint 3 — due 13 Dec) | Out of scope |
|---|---|
| `GET /api/inventory/summary` (`CUSTODIAN` only, managed items only) (`FR-16`) | Department-wide global summary across other custodians (`BR-03`) |
| Counts: `totalItems`, `availableCount`, `onLoanCount`, `maintenanceCount`, `retiredCount`, `overdueCount` | CSV/PDF export of reports (optional) |
| `overdueLoans`: array of overdue `ACTIVE` loans for managed items (computed via injectable `Clock`) | Email/SMS overdue reminders (excluded in SRS §3.2) |
| Custodian summary UI view (`/manage/summary` or top summary cards on `/manage/loans`) | |

**Dependencies:** `F-08` (read-time `overdue` derivation), `F-10` (`MAINTENANCE` and `RETIRED` item statuses).

---

## 2. Workflow

1. Authenticated custodian opens `/manage/summary` (or dashboard panel) which calls `GET /api/inventory/summary`.
2. Auth (`401`) and role (`403 CUSTODIAN`) middlewares validate the caller.
3. Service queries PostgreSQL for `items` where `managed_by = caller.id` (counts grouped by `ItemStatus`) and `ACTIVE` loans where `item.managed_by = caller.id`.
4. Using `clock.now()`, service filters `ACTIVE` loans where `isLoanOverdue(loan, now)` is `true`, computes `overdueCount = overdueLoans.length`, and returns `200 OK`.

---

## 3. Business rules, validation and boundaries

| Rule | Detail |
|---|---|
| Custodian-only (`NFR-01`) | Borrowers calling `GET /api/inventory/summary` receive `403 FORBIDDEN_ROLE`. Unauthenticated callers receive `401 UNAUTHENTICATED`. |
| Managed scope (`BR-03`) | Counts and `overdueLoans` include **only** items where `items.managed_by === caller.id`. Items and overdue loans of other custodians are never counted or exposed. |
| Derived overdue (`D-24`, `BR-10`) | `overdueCount` and `overdueLoans` include only `ACTIVE` loans with `now > dueAt`. `RETURNED` loans are never included. |
| Empty inventory | A custodian managing zero items receives `200 OK` with all counts `0` and `overdueLoans: []`. |

---

## 4. Data model

No new tables or columns required. Reads existing `items` and `loans` tables.

---

## 5. API specification

### `GET /api/inventory/summary`

- **Headers:** `Authorization: Bearer <token>` (Required, `CUSTODIAN` role)
- **200 OK response:**
  ```json
  {
    "counts": {
      "totalItems": 4,
      "available": 2,
      "onLoan": 1,
      "maintenance": 1,
      "retired": 0,
      "overdue": 1
    },
    "overdueLoans": [
      {
        "id": "<uuid>",
        "itemId": "<uuid>",
        "dueAt": "<ISO-8601>",
        "checkedOutAt": "<ISO-8601>",
        "item": { "id": "<uuid>", "assetTag": "EQ-001", "name": "Digital Oscilloscope" },
        "borrower": { "id": "<uuid>", "username": "borrower1", "displayName": "Alice Borrower" }
      }
    ]
  }
  ```
- **Errors:** `401 UNAUTHENTICATED`, `403 FORBIDDEN_ROLE`, `500 INTERNAL_ERROR`.

---

## 6. UI behavior

| Screen | Behavior |
|---|---|
| Summary (`/manage/summary`) | Visible only to `CUSTODIAN` (navigation link hidden for `BORROWER`; direct URL shows 403 `ErrorState`). Displays KPI cards for Available, On Loan, Maintenance, Retired, and Overdue counts, plus the Overdue Loans table (`"No overdue loans"` empty state). |

---

## 7. Permissions

| Operation | Anonymous | Borrower | Custodian | Scope / Notes |
|---|---|---|---|---|
| `GET /api/inventory/summary` | `401` | `403` | Allowed | Scoped strictly to `items.managed_by === caller.id` (`BR-03`) |

---

## 8. Acceptance criteria (AC)

| AC | Requirement | Expected observable outcome |
|---|---|---|
| **AC-92** | FR-16, BR-03 | A custodian calling `GET /api/inventory/summary` receives `200 OK` with accurate counts (`totalItems`, `available`, `onLoan`, `maintenance`, `retired`, `overdue`) for their managed items only. |
| **AC-93** | FR-16, BR-10 | `overdueLoans` contains only `ACTIVE` loans on managed items where `now > dueAt`, ordered by `dueAt` ascending (oldest overdue first); `RETURNED` loans are excluded. |
| **AC-94** | NFR-01 | Borrowers receive `403 FORBIDDEN_ROLE`; unauthenticated callers receive `401 UNAUTHENTICATED`. |
| **AC-95** | FR-16, NFR-07 | In the UI, custodian sees accurate summary cards and overdue loan list with loading, empty, and error states; borrower cannot access the summary screen. |

---

## 9. Software Test Specification (STS)

| Test | AC | Level | Precondition / input | Action | Expected result |
|---|---|---|---|---|---|
| **TEST-158** | AC-92 | Integration (API + DB) | `custodian1` manages 4 items (2 `AVAILABLE`, 1 `ON_LOAN`, 1 `MAINTENANCE`); `custodian2` manages 4 items | `custodian1` calls `GET /api/inventory/summary` | `200 OK`; `totalItems: 4`, `available: 2`, `onLoan: 1`, `maintenance: 1`, `retired: 0`; `custodian2` items excluded |
| **TEST-159** | AC-93 | Integration (API + DB) | `custodian1` has 1 overdue `ACTIVE` loan, 1 non-overdue `ACTIVE` loan, and 1 past-due `RETURNED` loan; `custodian2` has 1 overdue loan | `custodian1` calls `GET /api/inventory/summary` | `counts.overdue === 1`; `overdueLoans` contains only `custodian1`'s overdue `ACTIVE` loan |
| **TEST-160** | AC-92 | Integration (API + DB) | Fresh custodian managing 0 items | Call `GET /api/inventory/summary` | `200 OK`; all counts `0`, `overdueLoans: []` |
| **TEST-161** | AC-94 | Integration (API) | `borrower1` logged in | `GET /api/inventory/summary` | `403 FORBIDDEN_ROLE` |
| **TEST-162** | AC-94 | Integration (API) | No token | `GET /api/inventory/summary` | `401 UNAUTHENTICATED` |
| **TEST-163** | AC-93 | Unit (injectable clock) | Fixed `now` and mock loans | Compute summary with `Clock` before and after `dueAt` | `overdue` count increments from `0` to `1` across `dueAt` boundary |
| **TEST-164** | AC-95 | E2E (Playwright) | Seeded DB + 1 overdue loan for `custodian1` | `custodian1` opens `/manage/summary`; `borrower1` opens `/manage/summary` | Custodian sees summary counts and overdue row; borrower sees 403 forbidden screen |

Every AC (`AC-92` to `AC-95`) is covered by at least one test.

---

## 10. Definition of Done for F-12

- [ ] Implemented and tested in Sprint 3 (before 13 Dec) following TDD (`TEST-158`–`TEST-164`).
- [ ] Remaining work tracked in `docs/remaining-work.md` (`S2-16`).

---

## 11. Assumptions and open points

- Summary counts include `RETIRED` items under `retired` and `totalItems` so custodians have full audit visibility of their inventory.

---

## 12. Version history

| Version | Date | Change | Author |
|---|---|---|---|
| 1.0 | 2026-12-05 | Initial contract for F-12 (Inventory summary and overdue report) (Issue S2-06) | Léo |
