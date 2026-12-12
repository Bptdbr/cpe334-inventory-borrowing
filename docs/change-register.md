# Change and Defect Register

**Product:** Equipment Inventory and Borrowing System (Theme 2)  
**Course:** CPE 334, Semester 1/2026  
**Team:** DUBROEUCQ Baptiste [69540460002] and LEPOUTRE Léo [69540460045]  
**Repository:** https://github.com/Bptdbr/cpe334-inventory-borrowing  
**Related Issues:** S2-02 (#65), S2-17 (#70), S3-15 (#119), L7-1 (#143), L7-2  
**Version:** 2.1  
**Last updated:** 2026-12-12  

This register tracks baseline continuity from Sprint 1 and Sprint 2 into Sprint 3, approved baseline revisions (`CHG-01`–`CHG-04`), inherited defects (`DEF-S1-01`–`DEF-S1-04`), and Lab 5–7 / Sprint 3 readiness status.

---

## 1. Baseline & Staging Setup Verification

| Item | Verified State | Evidence / Commit |
|---|---|---|
| **Sprint 1 release tag** | `v1.0-sprint1` present and immutable | Tag `v1.0-sprint1` → `f5475dd865a0699fcdd349e8b1ea029b7cf1e576` (PR #32); merged to `main` at `8b56e5a` (PR #34) |
| **Main baseline entering Sprint 2** | Includes Sprint 1 + Lab 5 (Docker, CI/CD, Cloud Run) | `9117364` (PR #61 merged into `main`) |
| **Sprint 2 release tag** | `v2.0-sprint2` released on `main` and deployed to Cloud Run | `8b1c23d851b0f61771d72792ee1933080aa50e9a`; Cloud Run rev `s9bc98308-00011-z8m` (`deploy.yml` smoke test PASS) |
| **Sprint 3 staging branch** | `sprint-3-staging` active from `v2.0-sprint2` (`8b1c23d`) | `S3-02`–`S3-14` merged via reviewed PRs `#126`–`#138` (HEAD `9d890d7`) |
| **Branch protection (`sprint-2/3-staging`)** | Ruleset `#26428171` (`protect-main-and-staging`) | Active on `main` & `sprint-2-staging`; adding `refs/heads/sprint-3-staging` target tracked under `S3-01` (`#105`) |
| **CI workflow trigger** | `.github/workflows/ci-docker.yml` triggers on PRs to `sprint-2-staging` and `sprint-3-staging` | Configured in PR #62 (`b2a20d5`); verified across PRs `#126`–`#138` (`test-and-docker`) |
| **Lab 5 GCP deployment settings** | Preserved entering and throughout Sprint 3 | Service `s9bc98308`, job `s9bc98308-migrate`, `deploy.yml` on `main` only |
| **Sprint 1 & 2 continuity status** | All `F-01`–`F-10` workflows preserved without weakened or skipped tests (`NFR-12`) | Verified through `S3-13` (`594c3d1`): 35/35 Vitest files (170/170 tests), `npm run build` exit 0, 32/32 Playwright E2E |

---

## 2. Change, Revision, and Defect Register

**Status values:** `Resolved`, `Accepted` (acknowledged with no change required), `In Progress` (code verified on `sprint-3-staging`, pending final RC/UAT/release), `Remaining` (scheduled in pending workflow items).

### 2.1 Approved Baseline Revisions

| ID | Source | Affected Requirement / Feature | Description | Accepted Decision | Status | Fix / Target Release | Re-test Result |
|---|---|---|---|---|---|---|---|
| **CHG-01** | Sprint 2 planning (`S2-01`, #64) | `FR-19`, `BR-13`, `F-14`, `D-15` | Remove the intermediate `APPROVED` request step in Sprint 2; keep Sprint 1 direct `PENDING` → checkout → `FULFILLED` flow while adding explicit custodian rejection (`REJECTED` with reason) and borrower cancellation (`CANCELLED`). | `D-22` (supersedes `D-15`) and `D-25` in `docs/decisions.md` v2.0 | Resolved | `v2.0-sprint2` (`8b1c23d`) | Verified (`int/request-reject-cancel.test.ts`, `e2e/f09-request-reject-cancel.spec.ts`, `fig4_f09_rejected_reason_my.png`) |
| **CHG-02** | Sprint 2 planning (`S2-01`, #64) | `FR-13`, `FR-14`, `BR-10`, `F-08` | Fix `due_at` at checkout (default 7 days, bounds 1–30 days); compute `OVERDUE` at read time (`status = ACTIVE AND now > due_at`), never stored; use injectable `Clock` for testing. | `D-24` (resolves `G-04`, `G-05`) | Resolved | `v2.0-sprint2` (`8b1c23d`) | Verified (`unit/overdue.test.ts`, `int/due-date-overdue.test.ts`, `e2e/f08-due-date-overdue.spec.ts`, live `EQ-001`) |
| **CHG-03** | Sprint 2 setup (`S2-02`, PR #62) | `SYS-01`, CI (`ci-docker.yml`) | Add `sprint-2-staging` and `sprint-3-staging` to `on.pull_request.branches` in `.github/workflows/ci-docker.yml` so Sprint 2/3 PRs trigger `test-and-docker`. `deploy.yml` stays `main`-only. | Accepted and merged in PR #62 (`b2a20d5`) | Resolved | Sprint 2 staging (`b2a20d5`) | Passed (`test-and-docker` green on Sprint 2 & Sprint 3 PRs) |
| **CHG-04** | Sprint 3 planning (`S3-03`, #107, PR #127) | `FR-15`, `FR-16`, `FR-21`, `NFR-05`, `NFR-09`, `NFR-11`, `F-11`–`F-13` | Finalize Sprint 3 contracts `v1.1`: nullable `VARCHAR(50)` `items.category` (`D-28`); optional backward-compatible `GET /api/items?page=&pageSize=` pagination (`D-29`); non-unique search indexes and warm `< 500 ms` `NFR-09` benchmark (`D-30`); canonical `F-12` summary `counts` + `dueAt ASC` `overdueLoans` (`D-31`); explicit `400 INVALID_JSON` handling and automated WCAG 2.1 AA contrast & label checks (`D-32`). | `D-28`–`D-32` in `docs/decisions.md` v2.1 | Resolved (pending `v3.0-final` tag) | `sprint-3-staging` (`S3-04`–`S3-13`, PRs `#128`–`#137`) | Verified (`S3-04`–`S3-13` Vitest + Playwright suite passing on `594c3d1` / `9d890d7`) |
| **CHG-05** | Lab 7 Change Request (`CR-L7-01`, #143, L7-2..L7-5) | `FR-06`, `BR-06`, `F-04` | Extend Sprint 1 `BR-06` to cap each borrower at 3 simultaneous `PENDING` requests in total (`409 REQUEST_LIMIT_REACHED`; terminal states excluded) while preserving duplicate-item check and all other Sprint 1 rules. | `docs/labs/lab07/change-request.md` v1.1, `F-04` v1.1, `SRS` v2.2, `System SDS` v2.1 | Resolved (pending `main` release & deploy `L7-6`) | `lab7-staging` (`8903611`, PRs #144, #147, #149, #151) | Verified (`requests.test.ts` 19/19 PASS; full regression `35/35` files, `176/176` tests PASS, `0` failed, `0` skipped; build exit 0; `docs/evidence/lab07/regression-l7-05.txt`) |

### 2.2 Sprint 1 Inherited Open Items & Technical Debt

| ID | Source | Affected Requirement / Feature | Description | Accepted Decision | Status | Fix / Target Release | Re-test Result |
|---|---|---|---|---|---|---|---|
| **DEF-S1-01** | Sprint 1 Traceability (`G-13`) | `FR-18`, `NFR-03`, `F-03` | `TEST-40` to `TEST-44` (seed repeatability and persistence across restart) were verified manually (`M-1`, `M-2`) rather than automated in Vitest. | Automate seed idempotency and real API process restart persistence in Sprint 3 (`S3-11`) | **Resolved** | `S3-11` (#115, PR `#135`, `535cbde` / `6228c27`) on `sprint-3-staging` (for `v3.0-final`) | **Verified** (`tests/integration/restart-persistence.test.ts` `TEST-40..44`: 3/3 pass; full suite 34/34 Vitest + 30/30 E2E; `docs/evidence/sprint-3/s3-11-restart-persistence.txt`) |
| **DEF-S1-02** | Sprint 1 Traceability (`G-09`, `G-12`, `G-14`) | `F-03`, `F-04`, `NFR-07` | Add item form (`TEST-45`), Request button (`TEST-57`), and UI loading/empty/error+retry state checks lacked dedicated E2E tests. | Cover remaining E2E UI states and journeys under `F-13` (`S3-10`, `S3-07`, `S3-12`) | **Resolved** | `S3-10` (#114, PR `#134`, `2b993a2` / `1fb8b4b`) on `sprint-3-staging` (for `v3.0-final`) | **Verified** (`frontend/e2e/f13-ui-states.spec.ts` `TEST-168`, `TEST-169` covering `TEST-45`, `TEST-57`, Loading/Empty/Error+Retry; full suite 35/35 Vitest + 32/32 E2E on `594c3d1`) |
| **DEF-S1-03** | Sprint 1 `README.md` | `SYS-01`, `NFR-04`, `NFR-10` | Root scripts `db:migrate`, `db:seed`, `db:reset` do not load root `.env`; `dotenv-cli` usage and final Sprint 3 Docker/test instructions needed completion. | Document exact `dotenv-cli -e ../.env` commands from `backend/`, full `F-01`–`F-14` capabilities, Docker build/run, and Known Limitations in `README.md` (`S3-14`) | **Resolved** | `S3-14` (#118, PR `#138`, `fd6a9ea` / `9d890d7`) on `sprint-3-staging` (for `v3.0-final`) | **Verified** (`README.md` updated and merged cleanly via PR `#138`) |
| **DEF-S1-04** | Sprint 1 Decision `D-21` | `F-01`, `NFR-01` | JWT stored in `sessionStorage` (script-readable) and no login rate limiting. | Accepted course-project limitation (`D-21`, synthetic data only); disclosed in `README.md` Known Limitations | Accepted | Kept disclosed (`S3-14` `README.md`) | n/a |

### 2.3 Findings from Labs 5, 6, and 7

| ID | Source | Affected Requirement / Feature | Description | Accepted Decision | Status | Fix / Target Release | Re-test Result |
|---|---|---|---|---|---|---|---|
| **L5-F01** | Lab 5 (`L5-5`, `deployment.md` §7) | `SYS-01`, `NFR-04` | Portal secret `ADMIN_PASSWORD` is injected into Cloud Run but unused by the application. | Keep Lab 5 portal configuration untouched; confirmed unused in `backend/src/` | Accepted | Lab 5 (`9117364`) | Verified (source search) |
| **L5-F02** | Lab 5 (`L5-5`, `deployment.md` §7) | `SYS-01`, `NFR-04` | `SEED_DEMO_PASSWORD` is attached to both the web service and migration job by the course kit. | Keep Lab 5 configuration; server treats it as optional (`config.ts`), seed requires non-default in prod | Accepted | Lab 5 (`9117364`) | Passed (`TEST-L5-06`, `TEST-L5-07`) |
| **L5-F03** | Lab 5 (`L5-5`, `deployment.md` §7) | `SYS-01` | `CORS_ORIGIN` retains its development default in production. | Keep Lab 5 settings; no impact under single-origin serving (`P-01`) | Accepted | Lab 5 (`9117364`) | Verified on public URL |
| **L5-F04** | Lab 5 (`L5-3`, `deployment.md` §1, §7) | `NFR-10` | Runtime image keeps full `node_modules`, tests, and `vitest.config.ts` so `s9bc98308-migrate` can run `prisma migrate deploy` and `tsx` seed. | Keep single-image layout per Lab 5 | Accepted | Lab 5 (`9117364`) | Passed (`s9bc98308-migrate` & CI) |
| **L5-F05** | Lab 5 (`L5-5`, `deployment.md` §7) | `SYS-01` | Cloud Run `min-instances=0` introduces cold-start latency after idle periods. | Keep Lab 5 settings (shared GCP credits); `deploy/smoke_test.py` handles cold-start retries; warm latency tested per `D-30` | Accepted | Lab 5 (`9117364`) | Passed (`deploy.yml` smoke test) |
| **L5-F06** | Lab 5 (`L5-6`, PR #51) | `SYS-01`, Security | `gitleaks` full-history scan flagged 3 dummy test/CI constants (`generic-api-key`). | Allowlisted by fingerprint in `.gitleaksignore` without rewriting history (`R-10`) | Resolved | Lab 5 (`1e5f67d`) | Passed (`gitleaks` rescan clean) |
| **L6-01** | Lab 6 (Cross-team UAT) | `F-01`–`F-06`, deployed app | Cross-team UAT completed on the deployed release; partner team reported no defects requiring changes. | No code or specification change required; retain Lab 5 deployment settings | Resolved (no changes required) | n/a | Passed in Lab 6 |
| **L7-01** | Lab 7 / Sprint 3 hardening & readiness | `F-11`–`F-13`, `NFR-09`, `NFR-15` | Maintenance updates, performance metrics (`NFR-09` 500-item indexed query), hardening (`S3-08`–`S3-13`), RC integration (`v3.0-rc1`), partner UAT (`S3-16`), and final Cloud Run release (`v3.0-final`). | Implement hardening & metrics in Sprint 3 (`S3-04`–`S3-15`), then validate RC, partner UAT (`S3-16`), and GCP release (`S3-17`, `S3-18`) | In Progress (code complete on `sprint-3-staging`; RC/UAT & release pending) | `sprint-3-staging` (`S3-04`–`S3-15`) → `v3.0-final` (`S3-17`, `S3-18`) | Local metrics & hardening verified through `S3-13`; partner UAT (`S3-16`) & final Cloud Run release (`S3-18`) pending |

---

## 3. Summary Status of Labs 5 to 7 & Sprint 3 Readiness

| Activity | Scope | Current Status | Notes |
|---|---|---|---|
| **Lab 5** | Docker, CI (`test-and-docker`), CD (`deploy.yml`), GCP Cloud Run + Cloud SQL | **Completed** (`9117364`) | Preserved through `v2.0-sprint2` (`8b1c23d`) and `sprint-3-staging` |
| **Lab 6** | Cross-team UAT on deployed system | **Completed** | No changes or bug fixes requested |
| **Lab 7 / Sprint 3 integration** | `S3-02`–`S3-15` (contracts, `F-11`–`F-13`, `DEF-S1-01..03`, core docs) | **Integrated on `sprint-3-staging`** | PRs `#126`–`#138` merged; `S3-15` finalizes core docs; `S3-16` (partner UAT), `S3-17` (`v3.0-rc1`), `S3-18` (`v3.0-final`), and `S3-19`–`S3-21` follow |

---

## 4. Change History

| Version | Date | Change | Author |
|---|---|---|---|
| 1.0 | 2026-12-05 | Initial change and defect register for Issue S2-02 (Sprint 1 continuity, baseline revisions, Lab 5–7 status) | Léo |
| 1.1 | 2026-12-07 | Record verified `v2.0-sprint2` (`8b1c23d`) re-test outcomes for `CHG-01`, `CHG-02`, and `DEF-S1-03` for Issue S2-17 | Baptiste |
| 2.0 | 2026-12-10 | Issue S3-15 (#119): update change register for Sprint 3 (`CHG-04` from `D-28`–`D-32`; mark `DEF-S1-01`, `DEF-S1-02`, `DEF-S1-03` `Resolved` via `S3-11`, `S3-10`, `S3-14`; record `sprint-3-staging` integration status `S3-02`–`S3-14` and pending `S3-16`–`S3-18` release checks) | Baptiste |
| 2.1 | 2026-12-12 | Lab 7 (`L7-2`, `CR-L7-01` / #143): log `CHG-05` (`BR-06` max 3 simultaneous `PENDING` requests per borrower) prior to test and code changes | Léo |
| 2.2 | 2026-12-12 | Lab 7 (`L7-5`): record verified full regression (`35/35` files, `176/176` Vitest PASS, build exit 0) on `lab7-staging` (`8903611`) for `CHG-05` | Léo |
