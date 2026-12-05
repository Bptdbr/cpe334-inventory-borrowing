# Feature Inventory

**Product:** Equipment Inventory and Borrowing System (Theme 2), CPE 334, Semester 1/2026  
**Related Issue:** #3 (Sprint 1 baseline), S2-03 (#66)  
**Version:** 2.0  
**Last updated:** 2026-12-05  

Each feature has a stable ID. Cross-cutting requirements that do not belong to one domain feature are assigned to a named system responsibility (`SYS-xx`). Requirement IDs come from `docs/srs.md` (v2.0). Sprint columns follow the allocation in `docs/srs.md` (§10) and `docs/decisions.md` (`D-22` to `D-27`).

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
| F-11 | Search and filtering (catalog and loans) | Search and filter catalog items (`q`, `status`) and loans (`status`, `overdue`, `q`) within the caller's scope (`S3 (D2)` per `D-27`); item categories (`FR-21`) and catalog 500-item timing (`NFR-09`) complete by final S3 delivery. | FR-15, FR-22 (`D2` checkpoint); FR-21, NFR-09 (final S3); BR-03, BR-04 (scope) | F-03, F-06, F-08, F-10 | S3 (`D2` partial per `D-27`) |
| F-12 | Inventory summary and overdue report | Counts of available, on-loan, maintenance/retired, and overdue items and list of overdue loans for managed items. | FR-16, BR-03 (managed scope) | F-08, F-10 | S3 |
| F-13 | Hardening and accessibility | Failure handling, usability review, full regression pass, WCAG 2.1 AA contrast compliance. | NFR-05, NFR-07, NFR-11, NFR-12 | All | S3 |
| F-14 | Request approval and rejection *(Superseded)* | Sprint 1 v1.1 placeholder for a separate `APPROVED` state prior to checkout. **Superseded by `D-22` (`CHG-01`)**: checkout remains directly from `PENDING`, and rejection is delivered under `F-09`. ID retained for traceability stability. | *Superseded (`FR-19`, `BR-13` revised in `F-09`)* | F-04 | *Merged into F-09 (`D-22`)* |

## 2. System responsibilities (cross-cutting)

| ID | Responsibility | Description | Requirements | Established in | Verified in |
|---|---|---|---|---|---|
| SYS-01 | Engineering baseline, CI/CD, and release readiness | Repository workflow, externalized configuration, `.env.example`, documented setup, Docker/Cloud Run deployment, CI gates, regression suite, and traceability maintenance. | NFR-04, NFR-08, NFR-10, NFR-12, NFR-13, NFR-15 | S1 (Issues #1, #3, #5), Lab 5 | S1 (design), Lab 5 (container/GCP), S2 (`S2-14`, `S2-15`) and S3 |
| SYS-02 | UI conventions | Loading, empty and error states on every screen; server rejection reasons shown in plain language; textual status/overdue badges. | NFR-07 | S1 (Issue #13) | S1 (selected E2E), S2 (`S2-11`, `S2-12`, `S2-14`), S3 (`F-13`) |

## 3. Notes

- A requirement split across several features lists the relevant part in parentheses, for example `BR-03 (access part)` for `F-02` and `BR-03 (managed scope)` for `F-07` / `F-09`. Each part gets its own acceptance criterion in the feature contracts.
- `BR-08` is split by sprint: adding an item is `F-03` (`S1`), editing and status transitions are `F-10` (`S2`).
- `F-07` and `F-08` contracts (`AC-56` to `AC-68`, `TEST-91` to `TEST-110`) are established in `docs/sprints/sprint-2/` (`S2-04`). Contracts for `F-09`, `F-10` (`S2-05`) and `F-11`–`F-13` (`S2-06`) follow before their implementation.
- Per `D-27`, `F-11` search and filtering (`FR-15`, `FR-22`) is implemented and tested early for Deliverable 2 (`S2-13`).

## 4. Change history

| Version | Date | Change | Author |
|---|---|---|---|
| 1.0 | 2026-11-03 | Initial feature inventory F-01 to F-13, SYS-01, SYS-02 | Baptiste |
| 1.1 | 2026-11-05 | Added F-14 (FR-19, BR-13); allocated FR-20 to F-10 and FR-21 to F-11 | Léo |
| 2.0 | 2026-12-05 | Issue S2-03 (#66): aligned F-07..F-14 with D-22..D-27 (CHG-01, CHG-02); merged approval/rejection into F-09 (marked F-14 superseded without renumbering); updated F-11 for loan search (FR-22) and D2 scope; extended SYS-01 with NFR-12..NFR-15 | Baptiste |
