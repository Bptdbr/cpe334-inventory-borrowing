# Requirements Traceability Matrix

**Product:** Equipment Inventory and Borrowing System (Theme 2), CPE 334, Semester 1/2026  
**Related Issue:** #3 (Sprint 1 baseline), S2-03 (#66), S2-05 (#68), S2-06  
**Version:** 2.2 (updated with F-11, F-12, and F-13 Sprint 3 contracts from S2-06)  
**Last updated:** 2026-12-05  

This matrix maps every requirement of `docs/srs.md` (v2.0) to a feature or system responsibility (`docs/features.md` v2.0), the sprint that establishes and verifies it, its planned/contracted acceptance criteria and tests, and its current verification status.

**Status values:**
- `Planned`: allocated to a feature and sprint; contract (`AC` / `TEST` IDs) not yet written.
- `Specified`: `AC` and `TEST` IDs defined in a merged feature contract (`docs/sprints/...`), not yet executed/passed in code.
- `Partially verified`: some planned tests executed and passing; remaining gaps recorded in §5.
- `Verified` / `Verified (backend)`: tests executed and passing on a recorded commit (historical Sprint 1 status preserved; re-verified in Sprint 2 via `NFR-12` regression).

Sprint 1 `AC-01`–`AC-55` and `TEST-01`–`TEST-90` live in `docs/sprints/sprint-1/`. Sprint 2 continues from `AC-56` and `TEST-91`: `F-07` and `F-08` contracts (`AC-56`–`AC-68`, `TEST-91`–`TEST-110`) are merged (`S2-04`, PR #72); `F-09` and `F-10` contracts (`AC-69`–`AC-84`, `TEST-111`–`TEST-143`) are merged (`S2-05`, PR #74); `F-11`–`F-13` Sprint 3 contracts (`AC-85`–`AC-99`, `TEST-144`–`TEST-170`) are added in `S2-06`.

---

## 1. Functional requirements

| Requirement | Summary | Feature | Sprint | AC / TEST | Actual test / Result | Status |
|---|---|---|---|---|---|---|
| FR-01 | Login, reject invalid credentials without revealing which part is wrong | F-01 | S1 | AC-01, AC-02, AC-03, AC-07, AC-09 / TEST-03 to TEST-08, TEST-13, TEST-14, TEST-15 | S1 Vitest passing; TEST-15 E2E pending | Verified (backend), TEST-15 E2E pending |
| FR-02 | Logout invalidates the session or token | F-01 | S1 | AC-05, AC-09 / TEST-10, TEST-11, TEST-15 | S1 Vitest + auth E2E passing | Verified (backend), TEST-15 E2E pending |
| FR-03 | Return identity and role of the current user | F-01 | S1 | AC-04 / TEST-09 | S1 Vitest passing | Verified (backend) |
| FR-04 | Display the catalog with status | F-03 | S1 | AC-20, AC-28 / TEST-31, TEST-32, TEST-45 *(TEST-45 not implemented, G-14)* | S1 Vitest passing | Verified (backend), TEST-45 E2E pending |
| FR-05 | Custodian adds an item (becomes managing custodian, starts AVAILABLE) | F-03 | S1 | AC-21, AC-23, AC-24, AC-28 / TEST-33, TEST-34, TEST-37, TEST-38, TEST-39, TEST-45 *(G-14)* | S1 Vitest passing | Verified (backend), TEST-45 E2E pending |
| FR-06 | Borrower requests one AVAILABLE item, creating a PENDING request | F-04 | S1 | AC-29, AC-30, AC-31, AC-32, AC-34, AC-35, AC-36 / TEST-46, TEST-47, TEST-51, TEST-53..57 *(TEST-57 not implemented, G-14)* | S1 Vitest passing | Verified (backend), TEST-57 E2E pending |
| FR-07 | Borrower views own requests and loans | F-06 | S1 | AC-47, AC-48, AC-54, AC-55 / TEST-74 to TEST-77, TEST-86, TEST-87 | S1 Vitest + Playwright passing | Verified |
| FR-08 | Custodian views requests of managed items | F-06 | S1 | AC-49, AC-54, AC-55 / TEST-78, TEST-88 | S1 Vitest + Playwright passing | Verified |
| FR-09 | Managing custodian checks out a PENDING request atomically | F-05 | S1 | AC-37, AC-45, AC-46 / TEST-58, TEST-66, TEST-67, TEST-70 to TEST-73 | S1 Vitest + Playwright passing | Verified |
| FR-10 | Custodian records the return of an active loan (`ACTIVE` → `RETURNED`, item → `AVAILABLE`) | F-07 | S2 | AC-56, AC-62 / TEST-91, TEST-96, TEST-99, TEST-100, TEST-101 | Pending (`S2-07`, `S2-11`, `S2-14`) | Specified (`S2-04`) |
| FR-11 | Custodian edits item name/description and retires item (`RETIRED`, terminal) not on loan | F-10 | S2 | AC-77, AC-80, AC-84 / TEST-127, TEST-128, TEST-132, TEST-133, TEST-139, TEST-141 | Pending (`S2-10`, `S2-12`, `S2-14`) | Specified (`S2-05`) |
| FR-12 | Borrower cancels own `PENDING` request (`PENDING` → `CANCELLED`) | F-09 | S2 | AC-73, AC-76 / TEST-118, TEST-119, TEST-125 | Pending (`S2-09`, `S2-12`, `S2-14`) | Specified (`S2-05`) |
| FR-13 | Immutable `due_at` recorded at checkout (`dueDays` 1–30, default 7) | F-08 | S2 | AC-63, AC-64, AC-65, AC-68 / TEST-102, TEST-103, TEST-104, TEST-109 | Pending (`S2-08`, `S2-11`, `S2-14`) | Specified (`S2-04`) |
| FR-14 | Read-time overdue flag (`status = ACTIVE AND now > due_at`) shown to custodian and borrower | F-08 | S2 | AC-66, AC-67, AC-68 / TEST-105, TEST-106, TEST-107, TEST-108, TEST-110 | Pending (`S2-08`, `S2-11`, `S2-14`) | Specified (`S2-04`) |
| FR-15 | Catalog search (`q`) and filtering (`status`, plus category in final S3) | F-11 | S3 (`D2` checkpoint per `D-27`) | AC-85, AC-86, AC-89 / TEST-144, TEST-145, TEST-146, TEST-151, TEST-156 | Pending (`S2-13`) | Specified (`S2-06`) |
| FR-16 | Inventory summary (available, on-loan, maintenance/retired, overdue counts) and overdue list | F-12 | S3 | AC-92, AC-93, AC-94, AC-95 / TEST-158 to TEST-164 | Deferred to post-D2 (by 13 Dec) | Specified (`S2-06`) |
| FR-17 | Custodian views active loans of managed items | F-06 | S1 | AC-50, AC-54, AC-55 / TEST-79, TEST-80, TEST-88 | S1 Vitest + Playwright passing | Verified |
| FR-18 | Repeatable seed of demo accounts and catalog | F-03 | S1 | AC-25, AC-26 / TEST-40, TEST-41, TEST-42 | Manual check (`DEF-S1-01`); automated test pending | Specified |
| FR-19 | Managing custodian rejects a `PENDING` request with mandatory bounded reason (`REJECTED`), visible to borrower *(revised per `D-22` / `CHG-01`)* | F-09 | S2 | AC-69, AC-76 / TEST-111, TEST-124 | Pending (`S2-09`, `S2-12`, `S2-14`) | Specified (`S2-05`) |
| FR-20 | Managing custodian toggles `AVAILABLE` ↔ `MAINTENANCE` for item not `ON_LOAN` | F-10 | S2 | AC-79, AC-82, AC-84 / TEST-131, TEST-136, TEST-137, TEST-140, TEST-142 | Pending (`S2-10`, `S2-12`, `S2-14`) | Specified (`S2-05`) |
| FR-21 | Custodian assigns item category, displayed and filterable in catalog | F-11 | S3 (final 13 Dec) | AC-90 / TEST-153, TEST-154 | Deferred to final S3 (by 13 Dec) | Specified (`S2-06`) |
| FR-22 | Users search and filter loans (`status`, `overdue`, `q`) within authorized scope | F-11 | S3 (`D2` checkpoint per `D-27`) | AC-87, AC-88, AC-89 / TEST-147, TEST-148, TEST-149, TEST-150, TEST-152, TEST-157 | Pending (`S2-13`) | Specified (`S2-06`) |

---

## 2. Business rules

Rules that span several features or sprints are split by part so each feature contract owns its acceptance criteria.

| Requirement | Summary | Feature (part) | Sprint | AC / TEST | Actual test / Result | Status |
|---|---|---|---|---|---|---|
| BR-01 | At most one `ACTIVE` loan per item | F-05 | S1 | AC-42, AC-43 / TEST-64, TEST-68 | S1 Vitest + DB constraint passing | Verified |
| BR-02 | Only an `AVAILABLE` item may be requested or checked out (`409`, no change) | F-04 (request side) | S1 | AC-30 / TEST-48 | S1 Vitest passing | Verified |
| BR-02 | (same rule) | F-05 (checkout side) | S1 | AC-41 / TEST-63 | S1 Vitest passing | Verified |
| BR-02 | (extended to `MAINTENANCE` and `RETIRED`) | F-10, F-04/F-05 update | S2 | AC-82 / TEST-136, TEST-137 | Pending (`S2-10`) | Specified (`S2-05`) |
| BR-03 | Managing custodian scope for checkout and visibility | F-02 (access part) | S1 | AC-11, AC-12, AC-14, AC-18, AC-19 / TEST-18..20, 23, 24, 29, 30 | S1 Vitest + Playwright passing | Verified |
| BR-03 | (same rule) | F-06 (visibility part) | S1 | AC-49..52, AC-55 / TEST-78, 79, 81..84, 88 | S1 Vitest + Playwright passing | Verified |
| BR-03 | (managed scope on loan return — `404` outside scope) | F-07 (return scope) | S2 | AC-58 / TEST-93 | Pending (`S2-07`) | Specified (`S2-04`) |
| BR-03 | (managed scope on request reject & item edit/status — `404` outside scope) | F-09, F-10 | S2 | AC-72, AC-78 / TEST-116, TEST-129, TEST-143 | Pending (`S2-09`, `S2-10`) | Specified (`S2-05`) |
| BR-03 | (managed scope on loan filter and inventory summary) | F-11, F-12 | S3 | AC-88, AC-92, AC-93 / TEST-148, TEST-158, TEST-159 | Pending (`S2-13`, post-D2) | Specified (`S2-06`) |
| BR-04 | Borrower sees and acts only on own records (`404` otherwise) | F-02, F-06 | S1 | AC-13, AC-17, AC-19 / TEST-21, 22, 28, 30 | S1 Vitest + Playwright passing | Verified |
| BR-04 | (borrower scope on request cancellation — `404` otherwise) | F-09 | S2 | AC-75 / TEST-121 | Pending (`S2-09`) | Specified (`S2-05`) |
| BR-04 | (borrower scope on loan search/filter) | F-11 | S3 | AC-87 / TEST-147 | Pending (`S2-13`) | Specified (`S2-06`) |
| BR-05 | Concurrent checkouts never create two `ACTIVE` loans | F-05 | S1 | AC-42 / TEST-68, TEST-69 | S1 concurrency test passing | Verified |
| BR-06 | No two `PENDING` requests of one borrower for one item (`409`) | F-04 | S1 | AC-31, AC-32 / TEST-49, TEST-50, TEST-51 | S1 Vitest passing | Verified |
| BR-07 | Only a `PENDING` request may be checked out, once *(revised per `D-22`: stays `PENDING`, rejects `REJECTED`/`CANCELLED` too)* | F-05 | S1 | AC-40, AC-44 / TEST-62, TEST-65 | S1 Vitest passing | Verified |
| BR-07 | (cannot check out `REJECTED` or `CANCELLED` request) | F-09 | S2 | AC-71 / TEST-115 | Pending (`S2-09`) | Specified (`S2-05`) |
| BR-08 | Only the managing custodian changes catalog entries of an item | F-03 (add) | S1 | AC-21, AC-22 / TEST-33, TEST-35, TEST-36 | S1 Vitest passing | Verified |
| BR-08 | (same rule — edit, status, retire) | F-10 (edit/status) | S2 | AC-77, AC-78 / TEST-127, TEST-128, TEST-129, TEST-130 | Pending (`S2-10`) | Specified (`S2-05`) |
| BR-09 | Only an `ACTIVE` loan may be returned; return closes loan and frees item (`409 LOAN_NOT_ACTIVE` on double return) | F-07 | S2 | AC-56, AC-57, AC-60 / TEST-91, TEST-92, TEST-97, TEST-99 | Pending (`S2-07`) | Specified (`S2-04`) |
| BR-10 | Overdue iff `status = ACTIVE` and `now > due_at` (never stored) | F-08 | S2 | AC-66, AC-67 / TEST-105, TEST-106, TEST-107, TEST-108 | Pending (`S2-08`) | Specified (`S2-04`) |
| BR-11 | Borrower cancels only own `PENDING` request (`409` non-pending, `404` other user) | F-09 | S2 | AC-73, AC-74 / TEST-118, TEST-120 | Pending (`S2-09`) | Specified (`S2-05`) |
| BR-12 | `RETIRED` item cannot be requested/checked out; `ON_LOAN` item cannot be retired | F-10, F-04 update | S2 | AC-81, AC-82 / TEST-134, TEST-136 | Pending (`S2-10`) | Specified (`S2-05`) |
| BR-13 | Managing custodian rejects `PENDING` request; checkout stays direct from `PENDING` *(revised per `D-22` / `CHG-01`)* | F-09, F-05 | S2 | AC-69, AC-71 / TEST-111, TEST-114, TEST-115 | Pending (`S2-09`) | Specified (`S2-05`) |
| BR-14 | After return (`ACTIVE` → `RETURNED`), item becomes `AVAILABLE` and requestable/borrowable again *(see `G-15`)* | F-07 | S2 | AC-61 / TEST-98 | Pending (`S2-07`) | Specified (`S2-04`) |
| BR-15 | `dueDays` integer `1`–`30` (default `7`, `422` invalid); `due_at` immutable after checkout | F-08 | S2 | AC-63, AC-64, AC-65 / TEST-102, TEST-103, TEST-104 | Pending (`S2-08`) | Specified (`S2-04`) |
| BR-16 | `ON_LOAN` cannot enter `MAINTENANCE`/`RETIRED`; `MAINTENANCE` cannot be requested/checked out (`409`) | F-10 | S2 | AC-81, AC-82, AC-83 / TEST-134, TEST-136, TEST-137, TEST-138 | Pending (`S2-10`) | Specified (`S2-05`) |
| BR-17 | `RETIRED` is terminal (`409 INVALID_TRANSITION` on any transition out) | F-10 | S2 | AC-80 / TEST-132, TEST-133 | Pending (`S2-10`) | Specified (`S2-05`) |
| BR-18 | Rejection requires non-empty bounded `reason` (`422`) and `PENDING` status (`409`) | F-09 | S2 | AC-70, AC-71 / TEST-112, TEST-113, TEST-114, TEST-126 | Pending (`S2-09`) | Specified (`S2-05`) |

---

## 3. Non-functional requirements

| Requirement | Summary | Responsibility / Feature | Established | Verified | AC / TEST | Actual test / Result | Status |
|---|---|---|---|---|---|---|---|
| NFR-01 | Unauthenticated → `401` (no private data); disallowed role → `403` | F-02 (S1), F-07..F-12 (S2/S3) | S1 | S1, S2, S3 | S1: AC-10, 15, 07 / TEST-13, 14, 16, 17, 25, 26<br/>S2 (`F-07`–`F-10`): AC-59, 72, 75, 78 / TEST-94, 95, 108, 117, 122, 130<br/>S3 (`F-11`–`F-12`): AC-87, 88, 94 / TEST-150, 161, 162 | S1 backend passing; S2/S3 pending | Verified (S1 backend); Specified (`F-07`–`F-12`) |
| NFR-02 | Passwords stored as salted `argon2id` hashes | F-01 | S1 | S1 | AC-08 / TEST-01, TEST-02, TEST-03 | S1 Vitest passing | Verified |
| NFR-03 | Data persists across restart and redeployment | F-03, SYS-01 | S1, Lab 5, S2 | S1, Lab 5, S2 | AC-27 / TEST-43, TEST-44; Lab 5 C-05 | Lab 5 Cloud SQL verified; automated S2 test pending (`DEF-S1-01`) | Specified (S1); Verified in Lab 5 (`C-05`) |
| NFR-04 | Config via env vars, no secrets in Git, `.env.example` | SYS-01 | S1, Lab 5 | S1, Lab 5 | Clean-clone README check (2026-11-07); `gitleaks` clean (PR #51) | Verified | Verified |
| NFR-05 | Error responses expose no stack traces or internal details | F-02, F-13 | S1 | S1, S3 | AC-16 / TEST-27; S3: AC-97 / TEST-167 | S1 Vitest passing; S3 pending | Verified (S1); Specified (S3) |
| NFR-06 | Token expires (default 60 min) and expired token returns `401` | F-01 | S1 | S1 | AC-06 / TEST-12 | S1 Vitest passing | Verified |
| NFR-07 | Loading, empty, error states and plain-language server rejections | SYS-02 | S1 | S1, S2, S3 | S1: Issue #13/#14; S2 (`F-07`–`F-10`): AC-62, 68, 76, 84 / TEST-101, 109, 110, 124–126, 139–142; S3 (`F-11`–`F-13`): AC-89, 95, 98 / TEST-151, 152, 164, 168, 169 | S1 partial (`G-09`); S2/S3 pending | Partially verified (S1); Specified (`F-07`–`F-13`) |
| NFR-08 | Every FR and BR traceable to feature, AC and test | SYS-01 | S1 | S1, S2, S3 | `docs/traceability.md` (v2.2) | Updated for S2-03, S2-05, S2-06 | Verified (S1 baseline); In progress (S2) |
| NFR-09 | Catalog of 500 items listed/filtered in under 500 ms | F-11 | S3 | S3 | AC-91 / TEST-155 | Deferred to final S3 | Specified (`S2-06`) |
| NFR-10 | Builds/runs from clean checkout; Docker + Cloud Run packaging | SYS-01 | S1, Lab 5 | S1, Lab 5 | S1 clean clone (78 Vitest, 10 Playwright); Lab 5 `Dockerfile` + CI | Verified (`9117364`) | Verified (S1 + Lab 5) |
| NFR-11 | WCAG 2.1 AA contrast compliance | F-13 | S3 | S3 | AC-96 / TEST-165, TEST-166 | Deferred to final S3 | Specified (`S2-06`) |
| NFR-12 | Automated non-regression of Sprint 1 API + E2E continuity suite | SYS-01, F-13 | S2 | S2, S3 | AC-99 / TEST-170 | Pending (`S2-14`, `S2-15`) | Specified (`S2-06`) |
| NFR-13 | Concurrency safety for Sprint 2 transitions (concurrent returns; checkout vs cancel) | F-07, F-09 | S2 | S2 | `F-07`: AC-60 / TEST-97<br/>`F-09`: AC-75 / TEST-123 | Pending (`S2-07`, `S2-09`) | Specified (`F-07`, `F-09`) |
| NFR-14 | Deterministic overdue testing via injectable `Clock` | F-08 | S2 | S2 | AC-66 / TEST-105, TEST-106 | Pending (`S2-08`) | Specified (`S2-04`) |
| NFR-15 | Release traceability: deployed GCP revision = tag/commit = green CI run | SYS-01 | S2 | S2, S3 | Post-deploy verification (`S2-15`) | Pending (`S2-15`) | Planned |

---

## 4. Coverage check

| Category | Total | Allocated to feature / SYS | Sprint 1 | Sprint 2 | Sprint 3 |
|---|---|---|---|---|---|
| **FR** | **22** | 22 | 11 (`FR-01`–`FR-09`, `FR-17`, `FR-18`) | 7 (`FR-10`–`FR-14`, `FR-19`, `FR-20`) | 4 (`FR-15`, `FR-22` at D2; `FR-16`, `FR-21` final S3) |
| **BR** | **18** | 18 | 8 (`BR-01`–`BR-08` add) | 10 new (`BR-09`–`BR-18`) + S2 extensions on `BR-02`, `BR-03`, `BR-04`, `BR-07`, `BR-08` | Scope/ownership inherited (`BR-03`, `BR-04`) |
| **NFR** | **15** | 15 | 9 (`NFR-01`–`NFR-08`, `NFR-10`) | 4 new (`NFR-12`–`NFR-15`) + S2 extensions on `NFR-01`, `NFR-03`, `NFR-07`, `NFR-08` | 2 new (`NFR-09`, `NFR-11`) + S3 checks (`NFR-08`, `NFR-12`, `NFR-15`) |

Result: all **22 FRs**, **18 BRs**, and **15 NFRs** from `docs/srs.md` (v2.0) are accounted for with complete feature and sprint allocation. All Sprint 2 features (`F-07`–`F-10`) and all Sprint 3 features (`F-11`–`F-13`) are now **`Specified`** (`AC-56`–`AC-99`, `TEST-91`–`TEST-170`).

---

## 5. Coverage gaps and open points

| ID | Gap or open point | Impact | Resolution plan |
|---|---|---|---|
| G-01 | Sprint 1 AC and TEST IDs elaboration. | Completed for Sprint 1 (`F-01`–`F-06`). | Closed in Sprint 1. |
| G-02 | Sprint 3 (`F-11`–`F-13`) contracts elaboration. | Completed in `S2-06` (`AC-85`–`AC-99`, `TEST-144`–`TEST-170`); all Sprint 2 and Sprint 3 requirements are now `Specified`. | Closed (`S2-06`). |
| G-03 | Session mechanism and expiry duration (`Q-02`). | Resolved by `D-14` and `D-18`. | Closed in Sprint 1. |
| G-04 | Default loan period used by `FR-13`. | Resolved by `D-24` (`CHG-02`) and `F-08` contract: **7 days default, 1–30 days integer bounds**. | Closed (`S2-01` / `S2-03` / `S2-04`). |
| G-05 | Stored vs derived `OVERDUE` status. | Resolved by `D-24` (`CHG-02`) and `F-08` contract: **derived at read time**, never stored, injectable `Clock`. | Closed (`S2-01` / `S2-03` / `S2-04`). |
| G-06 | `BR-12` / `BR-16` (`RETIRED` and `MAINTENANCE` items cannot be requested or checked out) affects `F-04` and `F-05`. | Specified in `F-10` contract (`AC-82` / `TEST-136`, `TEST-137`, confirming `Q-04` & `Q-05`). | Test in `S2-10` and `S2-14`. |
| G-07 | Assumption `A-08` (`Q-03`) on failed checkout vs explicit rejection. | Resolved by `D-22` + `D-25`: failed checkout (`409`) keeps `PENDING`; explicit rejection moves to `REJECTED`. | Closed (`S2-01`); specify reject endpoint in `S2-05`. |
| G-08 | `F-02`: `TEST-21` adapted; `TEST-30` covered by auth-shell E2E (`#13`). | Minor Sprint 1 traceability note. | Preserved from Sprint 1. |
| G-09 | Dedicated E2E tests for loading and empty states (`NFR-07`, `DEF-S1-02`). | `NFR-07` partially verified in S1. | Address selected UI states in `S2-11`, `S2-12`, `S2-14`, or `F-13`. |
| G-10 | Sprint 1 TDD ordering note on `TEST-70`–`72` and `76`–`85`. | Honest disclosure in Deliverable 1 PDF. | Preserved from Sprint 1; enforce strict red→green TDD in `S2-07`–`S2-10`, `S2-13`. |
| G-11 | `TEST-89` and `TEST-90` added in `ui-spec.md`. | Traceability linkage only. | Preserved from Sprint 1. |
| G-12 | Add item form (`TEST-45`) has API tests only, no E2E (`DEF-S1-02`). | `AC-21`–`AC-24` verified at API level. | Add E2E in `S2-14` or keep disclosed. |
| G-13 | `TEST-40`–`TEST-44` (seed repeatability, persistence across restart) lack automated Vitest tests (`DEF-S1-01`). | `FR-18` and `NFR-03` stay `Specified` at automated unit/integration level (`C-05` verified on Cloud Run). | Automate in Sprint 2 (`S2-14` / `S2-15`). |
| G-14 | `TEST-45` and `TEST-57` specified in `F-03`/`F-04` contracts but not implemented (`DEF-S1-02`). | `AC-28` and `AC-36` partially verified. | Implement in `S2-14` or disclose. |
| G-15 | ID cross-reference note in `F-07-item-return.md` (`S2-04`, PR #72): `AC-61` cites `BR-13` for *"re-borrowable after return"*, whereas `docs/srs.md` v2.0 reserves `BR-13` for the revised rejection/direct-checkout rule (`CHG-01`) and assigns re-borrowability to **`BR-14`**. | Traceability cross-reference clarity only; behavior and tests (`TEST-98`) are unaffected. | Documented here; align `F-07` header/`AC-61` reference to `BR-14` in a small doc follow-up or during `S2-07` review. |
| G-16 | Sprint 2/3 code and tests (`S2-07`–`S2-15`) not yet implemented or executed; `F-12` and `F-13` (plus `FR-21` categories, `NFR-09` timing, `NFR-11` contrast) remain deferred to post-Deliverable 2 (`D-27`). | Expected at initial Sprint 2 stage (`S2-03`). | Track honestly to completion through `S2-16` remaining-work plan (due 13 Dec). |

---

## 6. Approved changes

| Change | Requirement / Feature | Date | Justification | Approved by |
|---|---|---|---|---|
| `CHG-01` (`D-22`) | `FR-19`, `BR-07`, `BR-13`, `F-14`, `D-15` | 2026-12-05 | Remove intermediate `APPROVED` state; keep Sprint 1 direct `PENDING` → checkout → `FULFILLED` flow (`D-22` supersedes `D-15`) and deliver explicit rejection (`REJECTED` with reason) + cancellation (`CANCELLED`) under `F-09` (`D-25`). Preserves Sprint 1 continuity required by Deliverable 2 Part A. | Baptiste, Léo (`S2-01` / `S2-02`) |
| `CHG-02` (`D-24`) | `FR-13`, `FR-14`, `BR-10`, `F-08` | 2026-12-05 | Fix `due_at` at checkout (`dueDays` 1–30, default 7, immutable); derive `overdue` dynamically on read (`status = ACTIVE AND now > due_at`), never stored; use injectable `Clock` (`G-04`, `G-05` resolved). | Baptiste, Léo (`S2-01` / `S2-04`) |
| `CHG-03` (`S2-02`) | `SYS-01` (CI workflow) | 2026-12-05 | Extend `ci-docker.yml` `pull_request` triggers to `sprint-2-staging` and `sprint-3-staging` (`PR #62`). | Baptiste, Léo (`S2-02`) |

Any later change to scope, allocation or requirements is added here and in `docs/change-register.md` with its justification. Requirements are never silently removed or renumbered.

---

## 7. Maintenance

- This matrix is updated when a contract is merged (`AC` and `TEST` IDs → `Specified`), and when tests are executed (actual test file/name, pass/fail/skip result, commit SHA → `Verified`).
- Sprint 1 test file names and results appear in the Deliverable 1 PDF (Part F). Sprint 2/3 test results will be collected continuously in `docs/evidence/sprint-2/` for `S2-17`.

---

## 8. Change history

| Version | Date | Change | Author |
|---|---|---|---|
| 1.0 | 2026-11-03 | Initial matrix for FR-01 to FR-18, BR-01 to BR-12, NFR-01 to NFR-11 | Baptiste |
| 1.1 | 2026-11-05 | AC/TEST IDs of F-01 and F-02 added (AC-01 to AC-19, TEST-01 to TEST-30); status Specified | Baptiste |
| 1.2 | 2026-11-05 | AC/TEST IDs of F-03 and F-04 added (AC-20 to AC-36, TEST-31 to TEST-57); status Specified | Léo |
| 1.3 | 2026-11-05 | AC/TEST IDs of F-05 and F-06 added (AC-37 to AC-55, TEST-58 to TEST-88); all Sprint 1 requirements Specified | Léo |
| 1.4 | 2026-11-05 | Traceability aligned with SRS 1.1: FR-19 to FR-21 and BR-13 added; total coverage 21 FR / 13 BR | Léo |
| 1.5 | 2026-11-06 | Marked F-03 and F-04 backend tests as Verified (Issue #11) | Léo |
| 1.6 | 2026-11-06 | F-05 and F-06 backend tests executed (TEST-58 to TEST-63, TEST-66 to TEST-86 except E2E); F-02 tests completed on real endpoints (TEST-16, 18 to 24) | Baptiste |
| 1.7 | 2026-11-06 | Updated SYS-02 / NFR-07 status following Issue #13 (UI auth shell, role navigation and shared states) | Léo |
| 1.8 | 2026-11-06 | Domain UI implemented; E2E TEST-73, 87, 88, 89, 90 passing on inventory_test | Baptiste |
| 1.9 | 2026-11-07 | Statuses aligned with executed tests; README verified in a clean clone; G-13 and G-14 added | Baptiste |
| 2.0 | 2026-12-05 | Issue S2-03 (#66): Deliverable 2 Part D initial matrix — aligned with SRS 2.0 and features 2.0; added FR-22, BR-14..BR-18, NFR-12..NFR-15; traced F-07/F-08 contracts (AC-56..AC-68, TEST-91..TEST-110) as Specified; closed G-04/G-05/G-07 and added G-15/G-16 and CHG-01..CHG-03 | Baptiste |
| 2.1 | 2026-12-05 | Issue S2-05 (#68): traced F-09 and F-10 contracts (AC-69..AC-84, TEST-111..TEST-143) as Specified; updated G-02 and G-06 | Baptiste |
| 2.2 | 2026-12-05 | Issue S2-06: added Sprint 3 contracts F-11, F-12, F-13 (AC-85..AC-99, TEST-144..TEST-170) as Specified; closed G-02 | Léo |
