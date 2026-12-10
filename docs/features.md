# Feature Inventory

**Product:** Equipment Inventory and Borrowing System (Theme 2), CPE 334, Semester 1/2026  
**Related Issue:** #3 (Sprint 1 baseline), S2-03 (#66), S3-15 (#119)  
**Version:** 2.1  
**Last updated:** 2026-12-10  

Each feature has a stable ID. Cross-cutting requirements that do not belong to one domain feature are assigned to a named system responsibility (`SYS-xx`). Requirement IDs come from `docs/srs.md` (v2.1). Sprint columns follow the allocation in `docs/srs.md` (§10), `docs/sprints/plan.md` (v1.2), and `docs/decisions.md` (`D-01` to `D-32`).

## 1. Domain features

| ID | Feature | Description | Requirements | Depends on | Sprint |
|---|---|---|---|---|---|
| F-01 | Authentication | Login with username and password, logout, current user identity, session/token with expiry. | FR-01, FR-02, FR-03, NFR-02, NFR-06 | None | S1 |
| F-02 | Authorization and ownership | Backend enforcement of roles and of record ownership (borrower scope, managing custodian scope); uniform 401/403/404 behavior. | BR-03 (access part), BR-04, NFR-01, NFR-05 | F-01 | S1 |
| F-03 | Catalog and seed data | Catalog of individually tracked items with status and managing custodian; custodian adds an item; repeatable seed of demo accounts and catalog; data persistence. | FR-04, FR-05, FR-18, BR-08 (add), NFR-03 | F-01, F-02 | S1 |
| F-04 | Borrow request | A borrower requests one `AVAILABLE` item, creating a `PENDING` request; rejects unavailable items and duplicate `PENDING` requests. | FR-06, BR-02 (request side), BR-06 | F-01, F-02, F-03 | S1 |
| F-05 | Checkout | The managing custodian checks out a `PENDING` request: creates an `ACTIVE` loan, fulfills the request, sets the item `ON_LOAN`, atomically; rejects unavailable items, duplicate active loans, repeated checkout and concurrent checkouts. | FR-09, BR-01, BR-02 (checkout side), BR-03 (checkout part), BR-05, BR-07 | F-03, F-04 | S1 |
| F-06 | Consultation of requests and loans | Borrower sees own requests and loans; custodian sees requests and active loans of managed items; private data of others is never returned. | FR-07, FR-08, FR-17, BR-03 (visibility part), BR-04 | F-04, F-05 | S1 |
| F-07 | Item return | The managing custodian records a return: atomically closes the `ACTIVE` loan (`RETURNED`, sets `returned_at`) and sets the item `AVAILABLE` so it can be borrowed again; concurrent double returns rejected (`409`). | FR-10, BR-03 (managed scope), BR-09, BR-14, NFR-13 (return concurrency) | F-05 | S2 |
| F-08 | Due date and overdue status | Immutable `due_at` recorded at checkout (`dueDays` 1–30, default 7); `overdue` derived dynamically on read (`status = ACTIVE AND now > due_at`) via injectable `Clock`; displayed to custodian and borrower. | FR-13, FR-14, BR-10, BR-15, NFR-14 | F-05, F-07 | S2 |
| F-09 | Request rejection and cancellation | The managing custodian rejects a `PENDING` request for a managed item with a mandatory bounded `reason` (`REJECTED`); a borrower cancels their own `PENDING` request (`CANCELLED`). | FR-12, FR-19, BR-03 (managed scope), BR-04 (borrower scope), BR-11, BR-13, BR-18, NFR-13 (checkout vs cancel) | F-04 | S2 |
| F-10 | Item lifecycle and maintenance | The managing custodian edits an item (`name`, `description`), toggles `MAINTENANCE` status on an item not `ON_LOAN`, and retires an item (`RETIRED`, terminal); `MAINTENANCE` and `RETIRED` items cannot be requested or checked out. | FR-11, FR-20, BR-02 (request/checkout update), BR-08 (edit/status), BR-12, BR-16, BR-17 | F-03, F-04 | S2 |
| F-11 | Search, categories, and filtering (catalog and loans) | Search and filter catalog items (`q`, `status`, case-insensitive exact `category`) with optional backward-compatible pagination (`page`, `pageSize`) and PostgreSQL indexes (`NFR-09`); assign/update/clear optional `category` on managed items; search and filter loans (`status`, `overdue`, `q`) within the caller's scope. | FR-15, FR-21, FR-22, BR-03, BR-04 (scope), BR-08 (category), NFR-09 | F-03, F-06, F-08, F-10 | S3 (`D2` search slice; `S3-04`/`S3-05`/`S3-12` verified) |
| F-12 | Inventory summary and overdue report | Custodian-only summary endpoint (`GET /api/inventory/summary`) returning scoped `counts.{totalItems, available, onLoan, maintenance, retired, overdue}` and `dueAt ASC` `overdueLoans`, plus `/manage/summary` UI with KPI cards, overdue table, and error/retry handling. | FR-16, BR-03 (managed scope), NFR-01, NFR-05, NFR-07 | F-08, F-10 | S3 (`S3-06`/`S3-07`/`S3-12` verified) |
| F-13 | Hardening and accessibility | Uniform JSON errors without stack/SQL leaks (including `400 INVALID_JSON` per `D-32`), WCAG 2.1 AA contrast (`>= 4.5:1`) and visible form labels, full UI state & retry E2E coverage (closing `DEF-S1-02`), and full non-regression pass (`NFR-12`). | NFR-05, NFR-07, NFR-11, NFR-12 | All | S3 (`S3-08`/`S3-09`/`S3-10` verified) |
| F-14 | Request approval and rejection *(Superseded)* | Sprint 1 v1.1 placeholder for a separate `APPROVED` state prior to checkout. **Superseded by `D-22` (`CHG-01`)**: checkout remains directly from `PENDING`, and rejection is delivered under `F-09`. ID retained for traceability stability. | *Superseded (`FR-19`, `BR-13` revised in `F-09`)* | F-04 | *Merged into F-09 (`D-22`)* |

## 2. System responsibilities (cross-cutting)

| ID | Responsibility | Description | Requirements | Established in | Verified in |
|---|---|---|---|---|---|
| SYS-01 | Engineering baseline, CI/CD, and release readiness | Repository workflow, externalized configuration, `.env.example`, documented setup (`README.md`), Docker/Cloud Run deployment, CI gates, restart-persistence & post-Sprint 1 access matrix checks, regression suite, and traceability maintenance. | NFR-01, NFR-03, NFR-04, NFR-08, NFR-10, NFR-12, NFR-13, NFR-15 | S1 (Issues #1, #3, #5), Lab 5 | S1 (design), Lab 5 (container/GCP), S2 (`S2-14`, `S2-15`), S3 (`S3-11` `DEF-S1-01`, `S3-13` access matrix, `S3-14` `DEF-S1-03`) |
| SYS-02 | UI conventions | Loading, empty and error states (with retry) on every screen; server rejection reasons shown in plain language; visible labels, WCAG 2.1 AA contrast, and textual status/overdue badges. | NFR-07, NFR-11 | S1 (Issue #13) | S1 (selected E2E), S2 (`S2-11`, `S2-12`, `S2-14`), S3 (`S3-07`, `S3-08`, `S3-10` `DEF-S1-02`, `S3-12`) |

## 3. Notes

- A requirement split across several features lists the relevant part in parentheses, for example `BR-03 (access part)` for `F-02` and `BR-03 (managed scope)` for `F-07` / `F-09` / `F-12`. Each part gets its own acceptance criterion in the feature contracts.
- `BR-08` spans all three sprints: adding an item is `F-03` (`S1`), editing and status transitions are `F-10` (`S2`), and assigning/updating `category` is `F-11` (`S3`).
- Sprint 2 contracts (`AC-56`–`AC-89`, `TEST-91`–`TEST-142`) are in `docs/sprints/sprint-2/`; Sprint 3 contracts (`AC-90`–`AC-99`, `TEST-143`–`TEST-169`, `v1.1` aligned with `D-28`–`D-32`) are in `docs/sprints/sprint-3/`.
- Per `D-27`, `F-11` search and filtering (`FR-15`, `FR-22`) was implemented early for Deliverable 2 (`S2-13`), and Sprint 3 Issues `S3-04`–`S3-14` completed `F-11` categories/pagination/benchmark, `F-12`, `F-13`, and `DEF-S1-01..03` closures on `sprint-3-staging`.

## 4. Change history

| Version | Date | Change | Author |
|---|---|---|---|
| 1.0 | 2026-11-03 | Initial feature inventory F-01 to F-13, SYS-01, SYS-02 | Baptiste |
| 1.1 | 2026-11-05 | Added F-14 (FR-19, BR-13); allocated FR-20 to F-10 and FR-21 to F-11 | Léo |
| 2.0 | 2026-12-05 | Issue S2-03 (#66): aligned F-07..F-14 with D-22..D-27 (CHG-01, CHG-02); merged approval/rejection into F-09 (marked F-14 superseded without renumbering); updated F-11 for loan search (FR-22) and D2 scope; extended SYS-01 with NFR-12..NFR-15 | Baptiste |
| 2.1 | 2026-12-10 | Issue S3-15 (#119): finalized Sprint 3 completion state for F-11, F-12, F-13, SYS-01, and SYS-02 aligned with `D-28`–`D-32`, delivered work `S3-04`–`S3-14`, and closure of `DEF-S1-01..03` | Baptiste |
