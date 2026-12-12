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
