# Software Requirements Specification (SRS)

**Product:** Equipment Inventory and Borrowing System (Theme 2)
**Course:** CPE 334, Semester 1/2026
**Team:** DUBROEUCQ Baptiste [69540460002] and LEPOUTRE Léo [69540460045]
**Repository:** https://github.com/Bptdbr/cpe334-inventory-borrowing
**Related Issues:** #2 (Sprint 1 baseline), S2-03 (#66), S3-03 (#107), S3-15 (#119), L7-1 (#143), L7-2
**Version:** 2.2 (Lab 7 `CR-L7-01` revision of `BR-06`)
**Last updated:** 2026-12-12

---

## 1. Purpose and context

### 1.1 Stakeholder problem

A university department owns shared equipment (cameras, laptops, microcontroller kits, measurement instruments) that students and staff need to borrow. Today, who has which item is tracked informally, so equipment is double-promised, lost, or returned late, and nobody can quickly see what is available.

### 1.2 Product goal

Provide a web application where **borrowers** can see which equipment is available and request it, and **custodians** (the people responsible for the equipment) can maintain the catalog and control checkout and return. The finished product handles availability, borrowing, return, overdue status and inventory reporting.

### 1.3 Chosen context

A **department equipment loan desk**. Equipment is tracked as **individual physical copies** (decision D-01). Each copy has a unique asset tag and one responsible custodian (decision D-03).

### 1.4 Product plan in three sprints

| Sprint | Goal | Checkpoint |
|---|---|---|
| 1 | Authentication, authorization, catalog, borrow request, checkout, consultation | Deliverable 1, 8 Nov 2026 (`v1.0-sprint1`) |
| 2 | Item return, due dates, derived overdue status, request rejection and cancellation, item maintenance (`MAINTENANCE`, `RETIRED`) | Deliverable 2, 29 Nov 2026 (`v2.0-sprint2`) |
| 3 | Search, category tagging and filtering (`F-11`, optional pagination, indexed 500-item catalog), inventory summary & overdue report (`F-12`), WCAG 2.1 AA accessibility, uniform error handling, and full regression hardening (`F-13`) | Progress at Deliverable 2 (`F-11` search slice per `D-27`); Feature-complete on `sprint-3-staging` (`S3-01`–`S3-14`); Final delivery, 13 Dec 2026 (`v3.0-final`) |

---

## 2. Actors and responsibilities

| Actor | Description | Main responsibilities |
|---|---|---|
| **Borrower** | A student or staff member who borrows equipment. Authenticated, role `BORROWER`. | Browse the catalog, request an available item, view their own requests and loans (including due dates and overdue status in S2), cancel their own pending request (S2), search/filter the catalog (`q`, `status`, `category`) and own loans (`status`, `overdue`, `q`) (S3). |
| **Custodian** | Equipment administrator responsible for a set of items. Authenticated, role `CUSTODIAN`. | Maintain the catalog of the items they manage (add in S1; edit, set `MAINTENANCE`, retire in S2; assign/update/clear `category` in S3), view requests and loans for those items, record checkout with due period (S1/S2) and return (S2), reject pending requests with a reason (S2), search/filter catalog and managed loans (S3), view managed inventory counts and overdue loan reports on `/manage/summary` (S3). |
| **System** | The application itself acting automatically. | Compute overdue status dynamically on read from due dates (S2, `D-24`), enforce business rules, concurrency invariants, uniform JSON error handling (`D-32`), and permissions on the backend. |

There is no global administrator in this product. Accounts are created by a seed procedure (decision D-12).

---

## 3. Scope and exclusions

### 3.1 In scope

- Authentication (login, logout, current user) and role-based authorization enforced by the backend.
- Catalog of individually tracked items with availability/maintenance/retirement lifecycle and a responsible custodian.
- Borrow requests (with explicit borrower cancellation and custodian rejection with reason), checkout creating an active loan with due date, return, and read-time overdue status.
- Search, filtering (catalog and loans) and inventory summary reports.
- Persistent storage with documented schema, reversible/idempotent migrations and reproducible demo data.
- Packaging suitable for Docker and continuous deployment on GCP (delivered in Lab 5, maintained in S2/S3).

### 3.2 Out of scope (explicit exclusions)

| Exclusion | Reason |
|---|---|
| Self-registration, password recovery, email verification, advanced account administration | Not required by the course specification (D-12). |
| Quantity-based stock tracking | Individual copies were chosen (D-01). |
| Separate `APPROVED` request step before checkout | Superseded by `D-22` (`CHG-01`): checkout remains directly from `PENDING`; custodians reject unwanted requests explicitly (`D-25`). |
| Walk-up checkout without a prior request | Checkout always starts from a request (D-06). |
| Borrower self-return | Only the managing custodian records returns (`D-23`). |
| Editing `due_at` after checkout | Out of scope for Sprint 2 (`Q-08`); `due_at` is set once at checkout (`D-24`). |
| Background cron/scheduler jobs for overdue status | Overdue is derived at read time (`D-24`). |
| Fees, fines, payments, deposits | No payment functionality required. |
| Email, SMS or other external notifications | No external messaging service required. |
| Reservations for future dates | Not part of the theme brief. |
| Multiple roles per account | Not required. |
| Real personal data | Only synthetic data is used. |

---

## 4. Assumptions and constraints

| ID | Assumption or constraint |
|---|---|
| A-01 | Every item is a single physical copy and can be held by at most one borrower at a time. |
| A-02 | Each item has exactly one responsible custodian (`managed_by`). |
| A-03 | Users and demo data are created by a seed script: 2 borrowers, 2 custodians, a small catalog. |
| A-04 | Passwords are managed locally and stored only as salted hashes. |
| A-05 | All dates and times are stored in UTC. |
| A-06 | The application runs locally with documented setup and must be suitable for containerization (configuration by environment variables, durable database, no state in process memory). |
| A-07 | The technology stack is documented in the system-level SDS (Part C). |
| A-08 | A failed/conflicted checkout (`409`) leaves the request in `PENDING` (`Q-03`); explicit rejection moves it to `REJECTED` (`D-25`). |

Decisions behind these assumptions are recorded in `docs/decisions.md`.

---

## 5. Domain glossary

| Term | Meaning |
|---|---|
| Item | One physical, individually tracked piece of equipment, with optional free-text category (`VARCHAR(50) NULL`, `D-28`). |
| Asset tag | Unique identifier printed on an item. |
| Borrow request | A borrower's request for one item (`PENDING`, `FULFILLED`, `REJECTED`, or `CANCELLED`). |
| Checkout | Custodian action that hands an item to the borrower and creates an active loan with a due date. |
| Loan | A record of an item held by a borrower (`ACTIVE` or `RETURNED`). |
| Overdue loan | An `ACTIVE` loan whose `due_at` timestamp is strictly in the past (`now > due_at`), computed on read (`D-24`). |
| Managing custodian | The custodian recorded in `managed_by` for an item. |

### State summary

- `Item.status`: `AVAILABLE` ↔ `MAINTENANCE`; `AVAILABLE` / `MAINTENANCE` → `RETIRED` (terminal); `AVAILABLE` → `ON_LOAN` (checkout); `ON_LOAN` → `AVAILABLE` (return only).
- `LoanRequest.status`: `PENDING` → `FULFILLED` (checkout) | `REJECTED` (custodian with reason) | `CANCELLED` (owning borrower). (`APPROVED` step removed per `D-22`).
- `Loan.status`: `ACTIVE` → `RETURNED` (`OVERDUE` is derived on read when `status = ACTIVE` and `now > due_at`, never persisted per `D-24`).

---

## 6. Functional requirements (FR)

Sprint column: S1, S2 or S3 = sprint in which the requirement is implemented and verified (`S3 (D2)` = Sprint 3 requirement delivered early for Deliverable 2 checkpoint per `D-27`).

### 6.1 Authentication and identity

| ID | Requirement | Actor | Sprint |
|---|---|---|---|
| FR-01 | The system shall allow a user to log in with a username and password, and shall reject invalid credentials with an error that does not reveal which part was wrong. | Borrower, Custodian | S1 |
| FR-02 | The system shall allow a logged-in user to log out, after which the session or token can no longer be used to access protected data. | Borrower, Custodian | S1 |
| FR-03 | The system shall return the identity and role of the currently authenticated user. | Borrower, Custodian | S1 |

### 6.2 Catalog

| ID | Requirement | Actor | Sprint |
|---|---|---|---|
| FR-04 | The system shall display the catalog of all items with their asset tag, name, description, optional category (`S3`), and availability status. | Borrower, Custodian | S1 (`category` in S3) |
| FR-05 | The system shall allow a custodian to add an item to the catalog (with optional `category` added in `S3`); the item is assigned to that custodian as managing custodian and starts as `AVAILABLE`. | Custodian | S1 (`category` in S3) |
| FR-11 | The system shall allow the managing custodian to edit an item's name, description, and (`S3`) category, and to retire (`RETIRED`, terminal) an item that is not currently on loan. | Custodian | S2 (`category` in S3) |
| FR-20 | The system shall allow the managing custodian to put an item that is not on loan into `MAINTENANCE` and back to `AVAILABLE`; an item in maintenance cannot be requested or checked out. | Custodian | S2 |
| FR-15 | The system shall allow users to search the catalog by name or asset tag (`q`) and to filter by status (`AVAILABLE`, `ON_LOAN`, `MAINTENANCE`, `RETIRED`) and case-insensitive exact category (`D-28`), with optional backward-compatible pagination (`page`, `pageSize` per `D-29`). | Borrower, Custodian | S3 (D2 `q`/`status`; S3 `category`/pagination) |
| FR-21 | The system shall allow the managing custodian to assign, update, or clear an optional category (`1–50` trimmed characters, `VARCHAR(50) NULL`) on items they manage (`POST /api/items`, `PATCH /api/items/:id`), and shall display and filter by the category in the catalog (`D-28`). | Custodian | S3 |

### 6.3 Borrow requests

| ID | Requirement | Actor | Sprint |
|---|---|---|---|
| FR-06 | The system shall allow a borrower to submit a request for one `AVAILABLE` item, creating a `PENDING` request linked to that borrower. | Borrower | S1 |
| FR-07 | The system shall allow a borrower to view their own requests and loans with their current status. | Borrower | S1 |
| FR-08 | The system shall allow a custodian to view the requests concerning the items they manage. | Custodian | S1 |
| FR-12 | The system shall allow a borrower to cancel their own `PENDING` request (`PENDING` → `CANCELLED`, recording `cancelled_at`). | Borrower | S2 |
| FR-19 | The system shall allow the managing custodian to reject a `PENDING` request for one of their items (`PENDING` → `REJECTED`), recording a mandatory bounded rejection reason and `rejected_at` visible to the borrower. *(Revised per `D-22` / `CHG-01`: separate `APPROVED` step removed.)* | Custodian | S2 |

### 6.4 Checkout, loans and return

| ID | Requirement | Actor | Sprint |
|---|---|---|---|
| FR-09 | The system shall allow the managing custodian to check out a `PENDING` request, which creates an `ACTIVE` loan, sets the request to `FULFILLED` and sets the item to `ON_LOAN`, as one atomic operation. | Custodian | S1 |
| FR-17 | The system shall allow a custodian to view the active loans of the items they manage. | Custodian | S1 |
| FR-10 | The system shall allow the managing custodian to record the return of an item on loan, which closes the loan (`ACTIVE` → `RETURNED`, setting `returned_at`) and sets the item to `AVAILABLE` as one atomic operation. | Custodian | S2 |
| FR-13 | The system shall record an immutable due date (`due_at`) in UTC when a checkout is made, using a default loan period of **7 days** or a custodian-chosen integer between **1 and 30 days** inclusive (`D-24`, `Q-08`). | Custodian, System | S2 |
| FR-14 | The system shall compute and flag a loan as overdue on read when `status = ACTIVE` and `now > due_at` (never stored in the database, using an injectable clock in tests), and shall show due dates and overdue status to the managing custodian and to the borrower concerned (`D-24`). | System | S2 |
| FR-22 | The system shall allow users to search and filter loans by `status`, `overdue`, and query `q` strictly within their authorized scope (own loans for borrowers; managed items' loans for custodians). | Borrower, Custodian | S3 (D2) |

### 6.5 Reporting

| ID | Requirement | Actor | Sprint |
|---|---|---|---|
| FR-16 | The system shall provide a custodian with an inventory summary (`counts.{totalItems, available, onLoan, maintenance, retired, overdue}` per `D-31`) and the list of overdue `ACTIVE` loans (`overdueLoans` ordered by `dueAt ASC, checkedOutAt ASC`) for the items they manage (`/manage/summary`). | Custodian | S3 |

### 6.6 Data setup

| ID | Requirement | Actor | Sprint |
|---|---|---|---|
| FR-18 | The system shall provide a documented, repeatable seed procedure that creates the demo accounts (2 borrowers, 2 custodians) and a small synthetic catalog. | Team / Developers | S1 |

---

## 7. Business rules (BR)

| ID | Rule | Related FR | Sprint | Verification |
|---|---|---|---|---|
| BR-01 | An item shall have at most one `ACTIVE` loan at any time. | FR-09 | S1 | Integration test; partial unique database index |
| BR-02 | Only an item with status `AVAILABLE` may be requested or checked out. A request or checkout for any other item (`ON_LOAN`, `MAINTENANCE`, `RETIRED`) is rejected with `409` and changes nothing. | FR-06, FR-09 | S1 (extended S2) | Integration test |
| BR-03 | Only the managing custodian of an item may check it out, return it, reject requests for it, or manage it, and may only see requests, loans, and inventory summaries of the items they manage (`404` outside scope per `D-07`). | FR-08, FR-09, FR-10, FR-16, FR-17, FR-19 | S1 (extended S2/S3) | Integration test (role and ownership) |
| BR-04 | A borrower may only see and act on their own requests and loans. Access to another borrower's record returns `404` and no private data. | FR-07, FR-12 | S1 (extended S2) | Integration test |
| BR-05 | Two concurrent checkouts of the same item shall never produce two `ACTIVE` loans: exactly one succeeds and the other is rejected with `409`. | FR-09 | S1 | Concurrency integration test |
| BR-06 | A borrower may not hold two `PENDING` requests for the same item (`409 DUPLICATE_PENDING_REQUEST`), and may hold **at most 3 simultaneous `PENDING` requests in total** across all items (`409 REQUEST_LIMIT_REACHED`; terminal states `FULFILLED`, `REJECTED`, `CANCELLED` excluded). *(Revised in Lab 7 `CR-L7-01` / `CHG-05`.)* | FR-06 | S1 (revised Lab 7) | Integration test |
| BR-07 | Only a `PENDING` request may be checked out, and at most once. A `FULFILLED`, `REJECTED`, or `CANCELLED` request cannot be checked out (`409`). *(Revised per `D-22` / `CHG-01`: `PENDING` remains the checkout precondition.)* | FR-09 | S1 (extended S2) | Integration test |
| BR-08 | Only the managing custodian may create or edit catalog entries for an item; a custodian cannot add, edit (including `category`), change status, or retire items on behalf of another custodian (`404` outside scope). | FR-05, FR-11, FR-20, FR-21 | S1 (add), S2 (edit/status), S3 (`category`) | Integration test |
| BR-09 | Only an `ACTIVE` loan may be returned; recording a return closes the loan (`RETURNED`) and makes the item `AVAILABLE` atomically. A double return or return of a non-active loan is rejected with `409 LOAN_NOT_ACTIVE` and changes nothing. | FR-10 | S2 | Unit, integration, and concurrency test |
| BR-10 | A loan is overdue if and only if its status is `ACTIVE` and `now > due_at` (`RETURNED` loans and `now <= due_at` are never overdue). `OVERDUE` is never stored in the database (`D-24`). | FR-13, FR-14 | S2 | Unit test with injectable clock; integration test |
| BR-11 | A borrower may only cancel their own request, and only while it is `PENDING`; cancelling a non-pending request returns `409` and another borrower's request returns `404`. | FR-12 | S2 | Integration and concurrency test |
| BR-12 | A `RETIRED` item cannot be requested or checked out (`409`), and an item currently `ON_LOAN` cannot be retired (`409`). | FR-11 | S2 | Integration test |
| BR-13 | Only the managing custodian may reject a `PENDING` request, and checkout continues directly from `PENDING` without an intermediate `APPROVED` state (`D-22`, `D-25`; revises Sprint 1 v1.1 `BR-13`). | FR-09, FR-19 | S2 | Integration test |
| BR-14 | After a loan is returned (`ACTIVE` → `RETURNED`), the item becomes `AVAILABLE` and can be requested and checked out again (a historical `RETURNED` loan does not block a new `ACTIVE` loan). | FR-10, FR-06, FR-09 | S2 | Integration test (inter-feature) |
| BR-15 | At checkout, `dueDays` defaults to `7` when omitted and must be an integer between `1` and `30` inclusive (`422` otherwise). Once created, `due_at` cannot be modified (`Q-08`). | FR-13 | S2 | Integration test (boundaries) |
| BR-16 | An item currently `ON_LOAN` cannot transition to `MAINTENANCE` or `RETIRED` (`409`); an item in `MAINTENANCE` cannot be requested or checked out (`409`); existing `PENDING` requests on an item moved to `MAINTENANCE`/`RETIRED` remain `PENDING` and fail checkout with `409` (`Q-04`, `Q-05`). | FR-11, FR-20 | S2 | Integration test |
| BR-17 | `RETIRED` is a terminal item status; transitioning from `RETIRED` to `AVAILABLE` or `MAINTENANCE` is rejected with `409 INVALID_TRANSITION` (`Q-06`). | FR-11 | S2 | Integration test |
| BR-18 | Rejecting a request requires a non-empty bounded `reason` (`422` if missing, blank, or exceeding max length) and is allowed only while the request is `PENDING` (`409` otherwise). | FR-19 | S2 | Integration test (validation and state) |

---

## 8. Non-functional requirements (NFR)

Each NFR has a measurable target, a verification method and the sprint that establishes and verifies it.

| ID | Category | Requirement and target | Verification | Sprint |
|---|---|---|---|---|
| NFR-01 | Security | An unauthenticated request to any protected endpoint is rejected with `401` and the response contains no private data; disallowed roles receive `403`. | Automated API test over every protected endpoint (`S1` + post-Sprint 1 access matrix in `S3-13`) | S1 (extended S2/S3) |
| NFR-02 | Security | No password is stored in plain text; stored credentials are salted hashes produced by a standard password-hashing algorithm (`argon2id`). | Test that the stored value differs from the password and matches the hash format; schema inspection | S1 |
| NFR-03 | Reliability | All data (items, categories, statuses, requests, rejections/cancellations, loans, returns, due dates, revoked tokens) persists across an application restart or redeployment; no domain data is held only in process memory. | Automated restart-persistence & seed repeatability integration test (`S3-11`, closing `DEF-S1-01`) & Cloud Run / Cloud SQL persistence verification | S1, Lab 5, S2, S3 |
| NFR-04 | Portability | All configuration (database location, secrets, session settings) is supplied by environment variables; no secret is committed; a `.env.example` documents every variable. | Repository inspection; `gitleaks` scan; clean-clone setup run from README | S1, Lab 5 |
| NFR-05 | Security | Error responses use the uniform `{ error: { code, message } }` format without exposing stack traces, SQL errors, or internal paths; malformed JSON returns `400 INVALID_JSON` (`D-32`). | API tests triggering malformed JSON, validation, and unexpected server errors across endpoints (`S3-09`) | S1 (hardened S3) |
| NFR-06 | Security | A session or token expires after a defined period (default: 60 minutes) and an expired one is rejected with `401`. | Test with controlled clock or short expiry in test configuration | S1 |
| NFR-07 | Usability | Each screen shows a distinct loading, empty and error state (with retry on read failure), and displays the server's rejection reason in plain language. | UI/E2E tests across catalog, requests/loans, and `/manage/summary` (`S3-07`, `S3-10`, `S3-12`, closing `DEF-S1-02`) | S1 (extended S2/S3) |
| NFR-08 | Maintainability | Every FR and BR is traceable to a feature, acceptance criterion and test. | Traceability matrix review (`docs/traceability.md`) | S1 (baseline), S2, S3 |
| NFR-09 | Performance | Listing and filtering a catalog of 500 items (with optional `page`/`pageSize`, `D-29`) returns in under 500 ms warm, backed by indexes on `items(name)`, `items(status)`, and `items(category)` (`D-30`). | Automated 500-item timed benchmark on `inventory_test` (`S3-05`) and warm post-`/api/ready` Cloud Run verification | S3 |
| NFR-10 | Deployability | The application builds and runs from a clean checkout using documented commands only, and packages into Docker for GCP Cloud Run. | README run-through (`S3-14`, closing `DEF-S1-03`); container build and CI/CD in Lab 5 | S1 (design), Lab 5, S3 |
| NFR-11 | Accessibility | Primary text, interactive controls, and status badges meet WCAG 2.1 AA contrast requirements (`>= 4.5:1`) with visible form labels (`D-32`). | Automated CSS palette contrast check and Playwright label/badge audit (`S3-08`) | S3 |
| NFR-12 | Reliability | Automated non-regression: 100% of Sprint 1, Sprint 2, and Sprint 3 tests (0 failed, 0 skipped) pass on every staging and release integration. | Automated CI run (`npm test` + `npm run build` + `npm run test:e2e` + `deploy/tests`) on `sprint-2-staging`, `sprint-3-staging`, and `main` | S2, S3 |
| NFR-13 | Reliability | Concurrency safety for Sprint 2 transitions: simultaneous returns on the same loan and simultaneous checkout vs. cancellation on the same request produce a single winner (`200`/`201`) and `409` for the loser with consistent DB state. | Concurrency integration tests executed against real PostgreSQL | S2 |
| NFR-14 | Testability | Time-dependent `overdue` evaluation uses an injectable `Clock` abstraction so boundary conditions (`now === dueAt`, `now > dueAt`) are tested deterministically without real-time waiting. | Unit tests with controlled `Clock` | S2 |
| NFR-15 | Deployability | Release traceability: the application revision deployed on GCP Cloud Run matches the immutable Git release tag/commit and its passing CI run (`test-and-docker` + `deploy.yml`). | Post-deployment verification (`release.sh` digest & smoke test) | S2, S3 |

---

## 9. Role and access summary

The complete role/permission matrix is defined in the system-level SDS (`docs/system-sds.md`). The requirements-level summary is:

| Capability | Anonymous | Borrower | Custodian | Sprint |
|---|---|---|---|---|
| Log in | Yes | n/a | n/a | S1 |
| View catalog | No (`401`) | Yes | Yes | S1 |
| Add / edit / set category / set maintenance / retire item | No (`401`) | No (`403`) | Yes (own `managed_by` items only; `404` otherwise) | S1 / S2 / S3 |
| Request an `AVAILABLE` item | No (`401`) | Yes (for themselves) | No (`403`) | S1 |
| View own requests and loans (with `dueAt` / `overdue`) | No (`401`) | Yes (own only; `404` otherwise) | No (`403`) | S1 / S2 |
| Cancel own `PENDING` request | No (`401`) | Yes (own only; `404` otherwise) | No (`403`) | S2 |
| View requests and loans of managed items (with `dueAt` / `overdue`) | No (`401`) | No (`403`) | Yes (managed items only) | S1 / S2 |
| Check out a `PENDING` request (with `dueDays` 1–30, default 7) | No (`401`) | No (`403`) | Yes (managed items only; `404` otherwise) | S1 / S2 |
| Reject a `PENDING` request with reason | No (`401`) | No (`403`) | Yes (managed items only; `404` otherwise) | S2 |
| Record return of an `ACTIVE` loan | No (`401`) | No (`403`) | Yes (managed items only; `404` otherwise) | S2 |
| Search, filter, and optionally paginate catalog (`F-11`) | No (`401`) | Yes (`q`, `status`, `category`, `page`/`pageSize`) | Yes (`q`, `status`, `category`, `page`/`pageSize`) | S3 (D2 + S3) |
| Search and filter loans (`F-11`) | No (`401`) | Yes (own loans only) | Yes (managed items' loans only) | S3 (D2) |
| View inventory summary and overdue report (`F-12`) | No (`401`) | No (`403`) | Yes (managed items only) | S3 |

Response convention (`D-07`, `D-32`, `Q-09`): **400** malformed JSON (`INVALID_JSON`), **401** unauthenticated, **403** role not allowed for the operation, **404** the record does not exist or is outside the user's scope, **409** conflict with the current state, **422** invalid input.

---

## 10. Acceptance and traceability

- Every requirement above has a stable ID and is allocated to a sprint.
- `docs/features.md` groups requirements into features (`F-01` to `F-14`).
- `docs/traceability.md` maps FR/BR/NFR → feature → sprint → acceptance criterion → test → actual test & result.
- Sprint 1 acceptance criteria and tests (`AC-01`–`AC-55`, `TEST-01`–`TEST-90`) are defined in `docs/sprints/sprint-1/`.
- Sprint 2 and 3 acceptance criteria and tests continue the numbering (`AC-56`–`AC-89` and `TEST-91`–`TEST-142` in `docs/sprints/sprint-2/`; `AC-90`–`AC-99` and `TEST-143`–`TEST-169` in `docs/sprints/sprint-3/`).

### Sprint allocation summary

| Sprint | Functional requirements | Business rules | Non-functional requirements |
|---|---|---|---|
| S1 | `FR-01` to `FR-09`, `FR-17`, `FR-18` | `BR-01` to `BR-08` (`BR-08` add only) | `NFR-01` to `NFR-08`, `NFR-10` (design) |
| S2 | `FR-10` to `FR-14`, `FR-19`, `FR-20` | `BR-02`–`BR-04`, `BR-07`–`BR-08` (extensions), `BR-09` to `BR-18` | `NFR-01`, `NFR-03`, `NFR-07`, `NFR-08` (updates), `NFR-12` to `NFR-15` |
| S3 | `FR-15`, `FR-22` (`D2` search slice); `FR-16`, `FR-21` (`S3` completion) | `BR-03`, `BR-04`, `BR-08` (summary & category extensions) | `NFR-01` (matrix), `NFR-03` (restart persistence), `NFR-05` (uniform errors), `NFR-07` (UI states E2E), `NFR-08` (final), `NFR-09` to `NFR-12`, `NFR-15` |

---

## 11. Decisions and open questions

Decisions `D-01` to `D-32` and open questions `Q-01` to `Q-09` are recorded in `docs/decisions.md` (v2.1). Sprint 2 ambiguities `Q-04` to `Q-09` were confirmed in the Sprint 2 feature contracts (`S2-04`, `S2-05`); Sprint 3 design clarifications `D-28` to `D-32` were recorded in `S3-03` (`#107`).

---

## 12. Change history

| Version | Date | Change | Author |
|---|---|---|---|
| 1.0 | 03/11/2026 | Initial baseline: FR-01 to FR-18, BR-01 to BR-12, NFR-01 to NFR-11 | Léo |
| 1.1 | 03/11/2026 | Added FR-19 to FR-21 and BR-13 (approval in Sprint 2, maintenance status, item categories); updated sprint allocation | Léo |
| 2.0 | 2026-12-05 | Issue S2-03 (#66): aligned Sprint 2/3 specs with decisions D-22 to D-27 (CHG-01, CHG-02); revised FR-11, FR-13, FR-14, FR-15, FR-19, FR-21, BR-07, BR-13 in place; added FR-22, BR-14 to BR-18, and NFR-12 to NFR-15 | Baptiste |
| 2.1 | 2026-12-10 | Issue S3-15 (#119): aligned final Sprint 3 SRS baseline with `D-28`–`D-32` and delivered `S3-04`–`S3-14` scope (categories, optional pagination, indexed 500-item catalog performance, inventory summary & overdue report, `400 INVALID_JSON` handling, WCAG 2.1 AA, automated restart persistence, UI state E2E, and post-Sprint 1 access matrix) | Baptiste |

Requirement IDs are stable. A requirement that changes is revised in place with a new row in this history; a requirement that is dropped is marked `Withdrawn`, never renumbered.
