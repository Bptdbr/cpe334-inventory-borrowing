# Lab 7 Change Request (L7-1): Limit Borrower to 3 Simultaneous PENDING Requests (BR-06)

**Course:** CPE 334 — Software Maintenance, Metrics, and Release Readiness (Semester 1/2026)  
**Product:** Equipment Inventory and Borrowing System (Theme 2)  
**Change ID:** CR-L7-01  
**Affected Feature / Requirements:** `F-04` (Borrow Request), `FR-06`, `BR-06`  
**Sprint 1 Baseline:** `v1.0-sprint1` (`f5475dd`)  
**Pre-change Commit (`main`):** `846f105cae4434f694825c1c470d89b871f9c79c` (`v3.0-final`)  
**Status:** Proposed — awaiting Instructor / TA written approval before implementation  

---

## 1. Original Sprint 1 Rule (`BR-06`)

As implemented in Sprint 1 (`docs/srs.md`, `docs/sprints/sprint-1/F-04-borrow-request.md`, `backend/src/modules/requests/requests.service.ts` lines 20–31, verified by `TEST-49` in `backend/tests/integration/requests.test.ts`):

- A borrower cannot hold more than one `PENDING` request for the **same** item (`409 DUPLICATE_PENDING_REQUEST`).
- There is currently no cap on the total number of simultaneous `PENDING` requests a borrower can hold across distinct items.

## 2. New Rule (`BR-06`, Revised)

In addition to preventing duplicate `PENDING` requests for the same item:

- A borrower may hold **at most 3 simultaneous `PENDING` requests in total** across all items.
- Attempting to create a 4th simultaneous `PENDING` request is rejected with HTTP **`409 Conflict`** and error code **`REQUEST_LIMIT_REACHED`** (`{ "error": { "code": "REQUEST_LIMIT_REACHED", "message": "You cannot have more than 3 pending requests at the same time." } }`), without persisting a new row.
- Only requests with status `PENDING` count toward the limit. Terminal states (`FULFILLED`, `REJECTED`, `CANCELLED`) do **not** count toward the cap.
- Duplicate `PENDING` request check on the same item (`409 DUPLICATE_PENDING_REQUEST`) continues to be enforced.

## 3. Business Rationale

Prevent a single borrower from accumulating an unbounded queue of pending equipment reservations, while still allowing multi-item lab work (up to 3 simultaneous pending requests).

## 4. Scope

| In Scope | Out of Scope |
|---|---|
| Enforce max 3 simultaneous `PENDING` requests per borrower in `POST /api/requests` (`requests.service.ts`) | Database schema changes or migrations (none required) |
| New `409` error code `REQUEST_LIMIT_REACHED` | Limits on `ACTIVE` loans |
| Revisions to `docs/srs.md`, `docs/sprints/sprint-1/F-04-borrow-request.md`, and STS (`L7-2`) | Changes to Custodian approval/rejection/checkout flows |
| Integration tests covering boundaries, terminal states, borrower isolation, and Sprint 1 regressions | New UI workflows (existing `CatalogPage.tsx` already displays API error messages) |

## 5. Acceptance Criteria, Boundaries, and Invalid Cases

| ID | Criterion | Expected Outcome |
|---|---|---|
| **AC-L7-01** | **Boundary (2 → 3 accepted):** A borrower with 2 `PENDING` requests on distinct `AVAILABLE` items submits a 3rd request on another `AVAILABLE` item. | `201 Created`, 3rd `PENDING` request persisted. |
| **AC-L7-02** | **Boundary (4th rejected):** A borrower with 3 `PENDING` requests submits a 4th request on another `AVAILABLE` item. | `409 Conflict`, `error.code = "REQUEST_LIMIT_REACHED"`, no 4th row persisted (count remains 3). |
| **AC-L7-03** | **Terminal states excluded:** One of the 3 `PENDING` requests becomes `FULFILLED`, `REJECTED`, or `CANCELLED` (borrower now has 2 `PENDING`), and the borrower submits a new request on an `AVAILABLE` item. | `201 Created` (only `PENDING` requests count). |
| **AC-L7-04** | **Per-borrower isolation:** Borrower A holds 3 `PENDING` requests; Borrower B submits a request on an `AVAILABLE` item. | `201 Created` (limit is strictly per borrower). |
| **AC-L7-05** | **Preserved Sprint 1 rules & invalid cases:** Duplicate `PENDING` on the same item (`409 DUPLICATE_PENDING_REQUEST`), non-`AVAILABLE` item (`409 ITEM_UNAVAILABLE`), unknown item (`404 NOT_FOUND`), malformed `itemId` (`422 VALIDATION_ERROR`), unauthenticated (`401 UNAUTHENTICATED`), and `CUSTODIAN` caller (`403 FORBIDDEN_ROLE`). | All existing behaviors and status/error codes remain unchanged. |

## 6. Access & Roles

- **`BORROWER`:** Allowed to call `POST /api/requests`; `borrowerId` is strictly extracted from the authenticated JWT (`sub`), never from the request body.
- **`CUSTODIAN`:** Rejected with `403 FORBIDDEN_ROLE` (unchanged).
- **Unauthenticated:** Rejected with `401 UNAUTHENTICATED` (unchanged).

## 7. Instructor / TA Approval (Required Before Implementation)

- **Approved by:** `[TBD — Instructor/TA Name]`
- **Approval date:** `[TBD — YYYY-MM-DD]`
- **Notes / Decision:** `[TBD]`

---

## 8. Compact Impact Analysis (L7-2)

| Dimension | Artifact / Module | Impact | Justification / Detail |
|---|---|---|---|
| **Requirement** | `docs/srs.md` (§3.2 `BR-06`, v2.1 → v2.2) | **Updated** | Extends `BR-06` from "no duplicate `PENDING` on same item" to also cap a borrower at 3 simultaneous `PENDING` requests in total (`409 REQUEST_LIMIT_REACHED`). `FR-06` unchanged. |
| **Feature** | `F-04` (Borrow Request) | **Updated** | Sole feature owning `POST /api/requests` and `BR-06`. |
| **Feature SDS / Contract** | `docs/sprints/sprint-1/F-04-borrow-request.md` (v1.0 → v1.1) | **Updated** | Adds limit check in workflow (§2), updates `BR-06` (§3), adds `409 REQUEST_LIMIT_REACHED` in API (§5.1) and UI (§6), appends `AC-L7-01..05` (§8) and `TEST-L7-01..06` (§9). |
| **System SDS** | `docs/system-sds.md` (§6, §10.2, v2.0 → v2.1) | **Updated** | Updates `BR-06` enforcement row and adds `REQUEST_LIMIT_REACHED` to the `409` error code catalog. |
| **Change Register** | `docs/change-register.md` (§2.1 `CHG-05`, v2.0 → v2.1) | **Updated** | Logs `CR-L7-01` (`BR-06`) as approved baseline revision `CHG-05`. |
| **Acceptance Criteria** | `AC-L7-01`..`AC-L7-05` (new); `AC-29`..`AC-36` (preserved) | **Extended** | No existing Sprint 1 AC is weakened or removed. |
| **STS / Tests** | `backend/tests/integration/requests.test.ts` (`TEST-L7-01`..`TEST-L7-06`) | **Extended** | Adds 6 integration tests (boundaries 2→3 and 4th rejected, terminal states `FULFILLED`/`REJECTED`/`CANCELLED`, per-borrower isolation, duplicate precedence). All existing `TEST-46`..`TEST-56` remain unmodified. |
| **Backend Service** | `backend/src/modules/requests/requests.service.ts` (`createRequest`) | **Updated** | Adds `prisma.loanRequest.count({ where: { borrowerId, status: RequestStatus.PENDING } })` check (`>= 3` → `409 REQUEST_LIMIT_REACHED`) before insert. |
| **API Route / Validation** | `backend/src/modules/requests/requests.routes.ts`, `requests.schema.ts` | **No change** | Request payload (`{ itemId: uuid }`) and `422` Zod validation are unchanged. |
| **Callers / Frontend UI** | `frontend/src/pages/CatalogPage.tsx` (lines 70–74) | **No code change required** | `CatalogPage.tsx` calls `POST /api/requests` and displays `errorMessage(err)` directly in the feedback banner; the new `409` message renders automatically. |
| **Roles & Ownership** | `requireRole("BORROWER")`, JWT `sub` extraction | **No change** | `BORROWER` only; `CUSTODIAN` remains `403 FORBIDDEN_ROLE`; anonymous remains `401 UNAUTHENTICATED`; `borrowerId` still taken solely from JWT. |
| **Persistence & Schema** | `backend/prisma/schema.prisma` (`LoanRequest`) | **No change** | Existing `loan_requests(borrower_id, status)` columns support `count()` directly. |
| **Migrations** | `backend/prisma/migrations/` | **N/A — no migration** | No table, column, enum, or constraint change required; existing partial unique index `idx_loan_requests_pending_unique` stays intact. |
| **Historical Data** | Existing rows in `loan_requests` (seed & production) | **No impact** | Seed creates 0 `PENDING` requests (only 1 `FULFILLED` request on `EQ-001`). Existing `FULFILLED`/`REJECTED`/`CANCELLED` rows are excluded from the count. |

---

## 9. Unchanged Behavior & Regression Protection (L7-2)

The following Sprint 1 (and Sprint 2/3) behaviors **must NOT change**, and are protected by the existing automated test suites:

| Preserved Behavior | Requirement / Feature | Regression Test Protection |
|---|---|---|
| Borrower creates a `PENDING` request on an `AVAILABLE` item (`201`) and `borrowerId` is enforced from JWT | `FR-06`, `NFR-01` (`F-04`) | `backend/tests/integration/requests.test.ts` (`TEST-46`, `TEST-47`) |
| Requesting an `ON_LOAN`, `MAINTENANCE`, or `RETIRED` item returns `409 ITEM_UNAVAILABLE` | `BR-02`, `BR-12`, `BR-16` (`F-04`, `F-10`) | `requests.test.ts` (`TEST-48`), `item-lifecycle.test.ts` (`TEST-136`, `TEST-137`) |
| Duplicate `PENDING` request by the same borrower for the same item returns `409 DUPLICATE_PENDING_REQUEST` (service + DB partial unique index) | `BR-06` (`F-04`) | `requests.test.ts` (`TEST-49`), `database-indexes.test.ts` (`TEST-50`) |
| Two different borrowers can each request the same `AVAILABLE` item (`201`) | `D-05` (`F-04`) | `requests.test.ts` (`TEST-51`) |
| Custodian calling `POST /api/requests` returns `403 FORBIDDEN_ROLE`; anonymous returns `401`; unknown item returns `404`; invalid UUID returns `422` | `BR-03`, `NFR-01`, `FR-06` (`F-02`, `F-04`) | `requests.test.ts` (`TEST-52`..`TEST-56`), `authorization.test.ts`, `access-control.test.ts` |
| Checkout (`F-05`), single active loan & concurrency (`BR-01`, `BR-05`), return (`F-07`), due date/overdue (`F-08`), reject/cancel (`F-09`) | `F-05`, `F-07`, `F-08`, `F-09` | `checkout.test.ts`, `return.test.ts`, `due-date-overdue.test.ts`, `request-reject-cancel.test.ts` |
| Authentication, token expiry/revocation, borrower/custodian data isolation, and persistence across restart | `F-01`, `F-02`, `F-06`, `NFR-03` | `auth.test.ts`, `consultation.test.ts`, `post-sprint1-access-matrix.test.ts`, `restart-persistence.test.ts` |

---

## 10. Revision Sequence & Version History

| Version | Date | Issue | Change | Author |
|---|---|---|---|---|
| 1.0 | 2026-12-12 | L7-1 (#143, PR #144) | Initial change request `CR-L7-01` (`BR-06`, 3 simultaneous `PENDING` limit) | Léo |
| 1.1 | 2026-12-12 | L7-2 | Added compact impact analysis (§8) and unchanged behavior / regression matrix (§9) prior to test and code changes | Léo |

