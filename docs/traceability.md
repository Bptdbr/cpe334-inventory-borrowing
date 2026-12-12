# Requirements Traceability Matrix (Deliverable 2 — Part D)

**Product:** Equipment Inventory and Borrowing System (Theme 2)  
**Course:** CPE 334, Semester 1/2026  
**Team:** DUBROEUCQ Baptiste [69540460002] and LEPOUTRE Léo [69540460045]  
**Repository:** https://github.com/Bptdbr/cpe334-inventory-borrowing  
**Verified Release:** `v2.0-sprint2` (`8b1c23d851b0f61771d72792ee1933080aa50e9a`)  
**Related Issues:** S2-03 (#66), S2-15 (#68), S2-17 (#70), S3-02 (#106), L7-5  
**Version:** 2.4  
**Last updated:** 2026-12-12  

This matrix maps all baseline Functional Requirements (`FR-01`–`FR-22`), Business Rules (`BR-01`–`BR-18`), and Non-Functional Requirements (`NFR-01`–`NFR-15`) to features (`F-01`–`F-14`, where `F-14` was superseded into `F-09` per `D-22` / `CHG-01`), contracts, acceptance criteria, executed automated tests on `v2.0-sprint2` (`8b1c23d`), and live Cloud Run / API verification results. Unimplemented Sprint 3 requirements remain explicitly marked `Specified` or `Partial`.

**Executed Baseline Totals on `8b1c23d` (re-verified on `sprint-3-staging` with identical code on 2026-12-10):**
- Vitest (`npm test`): **25 test files passed (25)**, **138 tests passed | 0 failed | 0 skipped** (`67.29s` on 2026-12-10; `76.54s` on 2026-12-07)
- Deploy tests (`python -m unittest discover -s deploy/tests`): **4/4 passed | 0 failed | 0 skipped** (`0.057s` on 2026-12-10; `0.067s` on 2026-12-07)
- Playwright E2E (`npm run test:e2e`): **25/25 passed | 0 failed | 0 skipped** (`45.2s` on 2026-12-10; `1.2m` on 2026-12-07, cleaned afterward via `e2e:cleanup`)
- Cloud Run (`https://s9bc98308-4d7hbszvwq-as.a.run.app`, rev `s9bc98308-00011-z8m`): smoke test **PASS**, CI/CD Run `#47677020313` **success**

---

## 1. Functional Requirements Traceability (`FR-01`–`FR-22`)

| Req ID | Feature & Sprint | AC & Planned Tests | Actual Implemented Tests Run on `8b1c23d` | Result (`8b1c23d`) | Status & Honest Notes |
| --- | --- | --- | --- | --- | --- |
| **FR-01** | `F-01` (S1) | `AC-01..03, 07, 09` / `TEST-03..08, 13..15` | `backend/tests/integration/auth.test.ts` (`TEST-03..08, 13, 14` — 8); `frontend/e2e/auth-shell.spec.ts` (`AC-02`, `TEST-15`) | 8/8 Int + 2/2 E2E PASS | **Verified** |
| **FR-02** | `F-01` (S1) | `AC-05, 09` / `TEST-10, 11, 15` | `backend/tests/integration/auth.test.ts` (`TEST-10, 11`); `frontend/e2e/auth-shell.spec.ts` (`TEST-15`) | 2/2 Int + 1/1 E2E PASS | **Verified** |
| **FR-03** | `F-01` (S1) | `AC-04` / `TEST-09` | `backend/tests/integration/auth.test.ts` (`TEST-09`) | 1/1 Int PASS | **Verified** |
| **FR-04** | `F-03` (S1) | `AC-20, 28` / `TEST-31, 32, 45` | `backend/tests/integration/catalog.test.ts` (`TEST-31, 32`); catalog displayed in `frontend/e2e/f10-item-lifecycle.spec.ts`; `TEST-45` open | 2/2 Int PASS | **Partial** — Add-item UI E2E open (`DEF-S1-02`, `S3-10`) |
| **FR-05** | `F-03` (S1) | `AC-21, 23, 24, 28` / `TEST-33..39, 45` | `backend/tests/integration/catalog.test.ts` (`TEST-33..39`); `TEST-45` not automated | 7/7 Int PASS | **Partial** — Form E2E tracked in `S3-10` (`G-12`) |
| **FR-06** | `F-04` (S1) | `AC-29..36` / `TEST-46..57` | `backend/tests/integration/requests.test.ts` (`TEST-46..49, 51..56` — 9), `database-indexes.test.ts` (`TEST-50` — 1); `frontend/e2e/domain.spec.ts` (`TEST-89`); `TEST-57` open | 10/10 Int + 1/1 E2E PASS | **Partial** — Request button state E2E tracked in `S3-10` |
| **FR-07** | `F-06` (S1) | `AC-47, 48, 54, 55` / `TEST-74..77, 86, 87` | `requests.test.ts` (`TEST-74, 75, 86`), `consultation.test.ts` (`TEST-76, 77`), `frontend/e2e/domain.spec.ts` (`TEST-87`) | 5/5 Int + 1/1 E2E PASS | **Verified** |
| **FR-08** | `F-06` (S1) | `AC-49, 54, 55` / `TEST-78, 88` | `backend/tests/integration/consultation.test.ts` (`TEST-78`); `frontend/e2e/domain.spec.ts` (`TEST-88`) | 1/1 Int + 1/1 E2E PASS | **Verified** |
| **FR-09** | `F-05` (S1) | `AC-37, 45, 46` / `TEST-58, 66, 67, 70..73` | `checkout.test.ts`, `checkout.service.test.ts`, `frontend/e2e/domain.spec.ts` (`TEST-73, 90`), `frontend/e2e/sprint1-continuity.spec.ts` | 3/3 Unit + 10/10 Int + 3/3 E2E PASS | **Verified** |
| **FR-10** | `F-07` (S2) | `AC-56, 62` / `TEST-91, 96, 99..101` | `unit/return.service.test.ts`, `int/return.test.ts`, `frontend/e2e/f07-loan-return.spec.ts` | 1/1 Unit + 9/9 Int + 2/2 E2E PASS | **Verified** (`8b1c23d`) |
| **FR-11** | `F-10` (S2) | `AC-77, 80, 84` / `TEST-127, 128, 132, 133, 139, 141` | `unit/item-lifecycle.schema.test.ts`, `int/item-lifecycle.test.ts`, `frontend/e2e/f10-item-lifecycle.spec.ts` | All Unit + Int + 3 E2E PASS | **Verified** (`8b1c23d`) |
| **FR-12** | `F-09` (S2) | `AC-73, 76` / `TEST-118, 119, 125` | `int/request-reject-cancel.test.ts`, `frontend/e2e/f09-request-reject-cancel.spec.ts` (`TEST-125`) | 2/2 Int + 1/1 E2E PASS | **Verified** (`8b1c23d`) |
| **FR-13** | `F-08` (S2) | `AC-63..65, 68` / `TEST-102..104, 109` | `int/due-date-overdue.test.ts`, `frontend/e2e/f08-due-date-overdue.spec.ts` (`TEST-109`) | 3/3 Int + 1/1 E2E PASS | **Verified** (`8b1c23d`, live `EQ-001`) |
| **FR-14** | `F-08` (S2) | `AC-66..68` / `TEST-105..108, 110` | `unit/overdue.test.ts`, `int/due-date-overdue.test.ts`, `frontend/e2e/f08-due-date-overdue.spec.ts` | 2/2 Unit + 2/2 Int + 1 E2E PASS | **Verified** (`8b1c23d`) |
| **FR-15** | `F-11` (S3-D2) | `AC-85, 86, 89` / `TEST-144..146, 151, 156` | `unit/search-filter.test.ts`, `int/search-filter.test.ts`, `frontend/e2e/search-filter.spec.ts` | 1/1 Unit + 3/3 Int + 1 E2E PASS | **Verified (D2 Slice)** (`?category=` scheduled in `S3-04`) |
| **FR-16** | `F-12` (S3) | `AC-92..95` / `TEST-158..164` | Contract in `docs/sprints/sprint-3/F-12-inventory-summary.md` (`S2-06`) only | Not run (Planned S3) | **Specified** (`S3-06/07`, target 9 Dec) |
| **FR-17** | `F-06` (S1) | `AC-50, 54, 55` / `TEST-79, 80, 88` | `int/consultation.test.ts` (`TEST-79, 80`), `frontend/e2e/domain.spec.ts` (`TEST-88`) | 2/2 Int + 1/1 E2E PASS | **Verified** |
| **FR-18** | `F-03` (S1) | `AC-25, 26` / `TEST-40..42` | Manual clean seed + `int/seed-password.test.ts` idempotency check; `TEST-40..42` open | Manual OK; Vitest gap | **Specified / Manual OK** (`DEF-S1-01`, `S3-11` 8 Dec) |
| **FR-19** | `F-09` (S2; supersedes `F-14` per `D-22` / `CHG-01`) | `AC-69, 76` / `TEST-111, 124` | `int/request-reject-cancel.test.ts` (`TEST-111`), `frontend/e2e/f09-request-reject-cancel.spec.ts` (`TEST-124`) | 1/1 Int + 1/1 E2E PASS | **Verified** (`CHG-01`, `F-14` consolidated into `F-09`, `8b1c23d`) |
| **FR-20** | `F-10` (S2) | `AC-79, 82, 84` / `TEST-131, 136, 137, 140, 142` | `int/item-lifecycle.test.ts`, `frontend/e2e/f10-item-lifecycle.spec.ts` | 3/3 Int + 2/2 E2E PASS | **Verified** (`8b1c23d`) |
| **FR-21** | `F-11` (S3) | `AC-90` / `TEST-153, 154` | Contract in `docs/sprints/sprint-3/F-11-search-filter.md` (`S2-06`) only | Not run (Planned S3) | **Specified** (`S3-04`, target 8 Dec) |
| **FR-22** | `F-11` (S3-D2) | `AC-87..89` / `TEST-147..150, 152, 157` | `unit/search-filter.test.ts`, `int/search-filter.test.ts`, `frontend/e2e/search-filter.spec.ts` | 1/1 Unit + 4/4 Int + 1 E2E PASS | **Verified (D2 Slice)** (`8b1c23d`) |

---

## 2. Business Rules Traceability (`BR-01`–`BR-18`)

| Rule ID | Feature & Sprint | AC & Planned Tests | Actual Executed Test File & Cases (`8b1c23d`) | Result (`8b1c23d`) | Status |
| --- | --- | --- | --- | --- | --- |
| **BR-01** | `F-05` (S1) | `AC-42, 43` / `TEST-64, 68` | `database-indexes.test.ts` (`TEST-64`), `checkout.test.ts` (`TEST-68`) | 2/2 PASS + Unique Index | **Verified** |
| **BR-02** | `F-04, F-05, F-10` (S1/S2) | `AC-30, 41, 82` / `TEST-48, 63, 136, 137` | `requests.test.ts` (`TEST-48`), `checkout.test.ts` (`TEST-63`), `item-lifecycle.test.ts` (`TEST-136, 137`) | 4/4 Int PASS | **Verified** |
| **BR-03** | `F-02, F-06, F-07, F-09..12` | `AC-11, 12, 49..52, 58, 72, 78, 88, 94` | `access-control.test.ts`, `checkout.test.ts`, `consultation.test.ts`, `return.test.ts` (`93`), `request-reject-cancel.test.ts` (`116`), `item-lifecycle.test.ts` (`129`), `search-filter.test.ts` (`148`), `frontend/e2e/f10-item-lifecycle.spec.ts` (`143`) | All S1–D2 Int + E2E PASS | **Verified (S1–D2)** (`F-12` in `S3-06`) |
| **BR-04** | `F-02, F-06, F-09, F-11` | `AC-13, 17, 47, 48, 75, 87` / `TEST-21, 22, 74, 76, 121, 147` | `access-control.test.ts`, `requests.test.ts`, `consultation.test.ts`, `request-reject-cancel.test.ts` (`121`), `search-filter.test.ts` (`147`) | 5/5 Int PASS | **Verified** |
| **BR-05** | `F-05` (S1) | `AC-42` / `TEST-68, 69` | `int/checkout.test.ts` (concurrent checkouts) | 2/2 Conc PASS | **Verified** |
| **BR-06** | `F-04` (S1, revised Lab 7 `CR-L7-01`) | `AC-31, 32, AC-L7-01..05` / `TEST-49..51, TEST-L7-01..06` | `requests.test.ts` (`TEST-49, 51, TEST-L7-01..06`), `database-indexes.test.ts` (`TEST-50`) | 9/9 Int PASS (`8903611`, full suite `176/176` PASS) | **Verified** |
| **BR-07** | `F-05, F-09` (S1/S2) | `AC-40, 44, 71` / `TEST-62, 65, 115` | `checkout.test.ts` (`62`), `database-indexes.test.ts` (`65`), `request-reject-cancel.test.ts` (`115`) | 3/3 Int PASS | **Verified** (`CHG-01`) |
| **BR-08** | `F-03, F-10` (S1/S2) | `AC-21, 22, 77, 78` / `TEST-33..36, 127..130` | `catalog.test.ts` (`33..36`), `item-lifecycle.test.ts` (`127..130`) | 8/8 Int PASS | **Verified** |
| **BR-09** | `F-07` (S2) | `AC-56, 57, 60` / `TEST-91, 92, 97, 99` | `unit/return.service.test.ts` (`99`), `int/return.test.ts` (`91, 92, 97`) | 4/4 Unit + Int PASS | **Verified** |
| **BR-10** | `F-08` (S2) | `AC-66, 67` / `TEST-105..108` | `unit/overdue.test.ts` (`105, 106`), `int/due-date-overdue.test.ts` (`107, 108`) | 4/4 Unit + Int PASS | **Verified** |
| **BR-11** | `F-09` (S2) | `AC-73, 74` / `TEST-118, 120` | `int/request-reject-cancel.test.ts` (`TEST-118, 120`) | 2/2 Int PASS | **Verified** |
| **BR-12** | `F-10` (S2) | `AC-81, 82` / `TEST-134, 136` | `int/item-lifecycle.test.ts` (`TEST-134, 136`) | 2/2 Int PASS | **Verified** |
| **BR-13** | `F-09, F-05` (S2; supersedes `F-14` per `D-22` / `CHG-01`) | `AC-69, 71` / `TEST-111, 114, 115` | `int/request-reject-cancel.test.ts` (`TEST-111, 114, 115`) | 3/3 Int PASS | **Verified** (`CHG-01`, `F-14` superseded) |
| **BR-14** | `F-07` (S2) | `AC-61` / `TEST-98` | `int/return.test.ts` (`TEST-98`), `frontend/e2e/sprint1-continuity.spec.ts` | 1 Int + 1 E2E PASS | **Verified** |
| **BR-15** | `F-08` (S2) | `AC-63..65` / `TEST-102..104` | `int/due-date-overdue.test.ts` (`TEST-102..104`) | 3/3 Int PASS | **Verified** |
| **BR-16** | `F-10` (S2) | `AC-81..83` / `TEST-134, 136..138` | `int/item-lifecycle.test.ts` (`TEST-134, 136, 137, 138`) | 4/4 Int + Conc PASS | **Verified** |
| **BR-17** | `F-10` (S2) | `AC-80` / `TEST-132, 133` | `int/item-lifecycle.test.ts` (`TEST-132, 133`) | 2/2 Int PASS | **Verified** |
| **BR-18** | `F-09` (S2) | `AC-70, 71` / `TEST-112..114, 126` | `unit/request-reject.schema.test.ts` (`112`), `int/request-reject-cancel.test.ts` (`113, 114`), `frontend/e2e/f09-request-reject-cancel.spec.ts` (`126`) | 1 Unit + 2 Int + 1 E2E PASS | **Verified** |

---

## 3. Non-Functional Requirements Traceability (`NFR-01`–`NFR-15`)

| NFR ID | Feature & Sprint | AC / Verification Target | Actual Executed Verification / Measurement (`8b1c23d`) | Result (`8b1c23d`) | Status |
| --- | --- | --- | --- | --- | --- |
| **NFR-01** | `F-02, F-07..12` | `AC-10, 15, 59, 72, 75, 78, 87, 88, 94` | `access-control`, `auth`, `return`, `request-reject-cancel`, `item-lifecycle`, `search-filter` + live GCP API probe (`401`/`403`) | All S1–D2 PASS (`F-12` in S3) | **Verified (S1–D2)** |
| **NFR-02** | `F-01` (S1) | `AC-08` / `TEST-01..03` | `unit/password.test.ts`, `int/seed-password.test.ts`, `int/auth.test.ts` | 3/3 PASS (`argon2id`) | **Verified** |
| **NFR-03** | `F-03, SYS-01` | `AC-27` / `TEST-43, 44`; Cloud SQL | Lab 5 Cloud SQL C-05 + live Cloud Run `/my` showing `2026-11-24` records still persisted on `2026-12-07`; Vitest `TEST-43/44` open | Prod DB OK; Vitest open | **Partial** (`DEF-S1-01`, `S3-11`) |
| **NFR-04** | `SYS-01` (S1, L5) | `.env.example`, `gitleaks`, clean run | `.env.example` verified, `gitleaks` clean, `unit/config.test.ts` (`TEST-L5-06/07`) | PASS (0 committed secrets) | **Verified** |
| **NFR-05** | `F-02, F-13` (S1, S3) | `AC-16` / `TEST-27`; `AC-97` / `TEST-167` | `int/authorization.test.ts` (`TEST-27`) + live GCP JSON error probe; S3 malformed JSON & full endpoint audit in `S3-09` | S1 PASS; S3 audit open | **Partial** (`S3-09`, 8 Dec) |
| **NFR-06** | `F-01` (S1) | `AC-06` / `TEST-12` | `int/auth.test.ts` (`TEST-12` short-expiry JWT rejected with `401`) | 1/1 PASS | **Verified** |
| **NFR-07** | `SYS-02` (S1–S3) | `AC-62, 68, 76, 84, 89, 95, 98` | S2 & F-11 E2E specs PASS; S1 `TEST-45, 57` + UI Retry recovery E2E (`TEST-168, 169`) open in `S3-10` | S2 + F-11 PASS; gap open | **Partial** (`DEF-S1-02`, `S3-10`) |
| **NFR-08** | `SYS-01` (S1–S3) | Matrix & gap tracking | Updated to v2.3 from executed tests on `v2.0-sprint2` (`8b1c23d`) + Deliverable 2 Part D; audited & re-executed on `sprint-3-staging` (`2026-12-10`) for `S3-02` (#106) | Updated 2026-12-10 | **Verified (D2 / S3-02)** |
| **NFR-09** | `F-11` (S3) | `AC-91` / `TEST-155` (`< 500 ms` / 500 items) | Not yet run (contract only; scheduled `S3-05`, 10 Dec) | Not run | **Specified** |
| **NFR-10** | `SYS-01` (S1, L5) | Clean build & Docker packaging | `npm run build` exit `0` + CI Docker build green (Run `#47677020313`) | PASS | **Verified** |
| **NFR-11** | `F-13` (S3) | `AC-96` / `TEST-165, 166` (WCAG 2.1 AA) | Not yet audited automatically (contract only; scheduled `S3-08`, 10 Dec) | Not run | **Specified** |
| **NFR-12** | `SYS-01, F-13` | `AC-99` / `TEST-170` (0 failed, 0 skipped) | Vitest `138/138` + Playwright `25/25` (`frontend/e2e/sprint1-continuity.spec.ts` included) on `8b1c23d` | 163/163 PASS (0 skipped) | **Verified (D2)** |
| **NFR-13** | `F-07, F-09` (S2) | `AC-60` / `TEST-97`; `AC-75` / `TEST-123` | Real PostgreSQL `Promise.all` concurrency tests in `int/return.test.ts` & `int/request-reject-cancel.test.ts` | 2/2 Conc PASS | **Verified** |
| **NFR-14** | `F-08` (S2) | `AC-66` / `TEST-105, 106` (`Clock`) | `unit/overdue.test.ts` deterministic boundary evaluation without `sleep` | 2/2 Unit PASS | **Verified** |
| **NFR-15** | `SYS-01` (S2, S3) | Deployed digest == Git tag == CI run | Tag `v2.0-sprint2` (`8b1c23d`) == Artifact Registry digest `sha256:9224cd74...` == Run `#47677020313` | Exact parity verified | **Verified** |

---

## 4. Explicit Coverage Gaps & Known Technical Debt

| Gap / Defect ID | Scope | Exact Gap at `v2.0-sprint2` (`8b1c23d`) | Target Resolution |
| --- | --- | --- | --- |
| **G-12 / DEF-S1-02** | `F-03, F-04, F-13` | Dedicated E2E specs for Add-Item form (`TEST-45`), Request button transition (`TEST-57`), and Retry error recovery (`TEST-168, 169`) remain unautomated | `S3-10` (11 Dec) |
| **G-13 / DEF-S1-01** | `F-03, SYS-01` | Automated Vitest seed repeatability (`TEST-40..42`) and persistence restart test (`TEST-43, 44`) not automated (production Cloud SQL persistence confirmed manually) | `S3-11` (8 Dec) |
| **G-14** | `F-11..F-13` | `FR-21` (categories), `NFR-09` (`< 500 ms` benchmark), `FR-16` (`F-12` summary), `NFR-11` (WCAG AA), and `NFR-05` (`S3-09` 500-error audit) are contract-specified only | `S3-04`..`S3-09` (8–11 Dec) |
| **G-15** | `docs/sprints/sprint-2/F-07-item-return.md` | Feature contract header cites `BR-13` per S2-04 draft while `docs/srs.md` v2.0 assigns re-borrowability to `BR-14` (`BR-13` = direct reject/checkout) | Cosmetic doc fix during final Sprint 3 doc pass (`S3-15`) |
| **DEF-S1-03** | `package.json`, `README.md` | Root `db:migrate`, `db:seed`, `db:reset` do not load root `.env`; documented `dotenv-cli` workaround / workspace `.env.test` required | `S3-14` (10 Dec) |

---

## Change History

| Version | Date | Summary of Change | Author |
| --- | --- | --- | --- |
| 1.0 | 2026-11-25 | Initial Sprint 1 requirements traceability matrix (`F-01`–`F-06`) | Team |
| 2.0 | 2026-12-05 | Rewrote matrix for Deliverable 2 baseline: added `FR-10`–`FR-22`, `BR-09`–`BR-18`, `NFR-01`–`NFR-15` (`S2-03` #66) | Baptiste |
| 2.1 | 2026-12-06 | Updated Sprint 2 integration/E2E file names (`S2-14`) | Léo |
| 2.2 | 2026-12-06 | Synced post-`S2-13` `F-11` partial slice markers prior to `v2.0-sprint2` release (`S2-15`) | Léo |
| 2.3 | 2026-12-07 | Recorded actual executed Vitest (138/138), Playwright (25/25), deploy test (4/4), and live Cloud Run verification results on `v2.0-sprint2` (`8b1c23d`) for Deliverable 2 Part D (`S2-17` #70) | Baptiste |
| 2.3 | 2026-12-10 | `S3-02` (#106) completion & audit pass: added explicit `F-14` consolidation mapping (`D-22` / `CHG-01`), reconciled exact per-file test counts (`FR-01`, `FR-06`–`FR-09`, `FR-17`), standardized `frontend/e2e/` paths, and re-verified full `138/138` Vitest, `25/25` Playwright, and `4/4` deploy test runs | Baptiste |
| 2.4 | 2026-12-12 | Lab 7 (`L7-5`, `CR-L7-01` / `CHG-05`): updated `BR-06` with `AC-L7-01..05` and `TEST-L7-01..06` verified on `lab7-staging` (`8903611`, full suite `35/35` files, `176/176` Vitest tests PASS, `0` failed, `0` skipped, build exit 0) | Léo |
