# Change and Defect Register (Deliverable 2 — Part A)

**Product:** Equipment Inventory and Borrowing System (Theme 2)  
**Course:** CPE 334, Semester 1/2026  
**Team:** DUBROEUCQ Baptiste [69540460002] and LEPOUTRE Léo [69540460045]  
**Repository:** https://github.com/Bptdbr/cpe334-inventory-borrowing  
**Related Issue:** S2-02 (#65), S2-17 (#70)  
**Version:** 1.1  
**Last updated:** 2026-12-07  

This register tracks baseline continuity from Sprint 1, approved baseline revisions, inherited open points, and findings from Labs 5, 6, and 7 for Deliverable 2 Part A.

---

## 1. Sprint 1 Baseline & Staging Setup Verification

| Item | Verified State | Evidence / Commit |
|---|---|---|
| **Sprint 1 release tag** | `v1.0-sprint1` present and immutable | Tag `v1.0-sprint1` → `f5475dd865a0699fcdd349e8b1ea029b7cf1e576` (PR #32); Sprint 1 release merge to `main` at `8b56e5a` (PR #34) |
| **Main baseline entering Sprint 2** | Includes Sprint 1 + Lab 5 (Docker, CI/CD, Cloud Run) | `9117364` (PR #61 merged into `main`) |
| **Sprint 2 staging branch** | `sprint-2-staging` created from `main` (`9117364`) | Active; PR #62 and PR #63 (`S2-01`) merged |
| **Branch protection (`sprint-2-staging`)** | Protected by GitHub ruleset `#26428171` (`protect-main-and-staging`) | Active enforcement: blocks deletion & force-push, requires 1 peer approval, requires status check `test-and-docker`, no bypass |
| **CI workflow trigger** | `.github/workflows/ci-docker.yml` triggers on PRs to `sprint-2-staging` | Updated in PR #62 (`b2a20d5`); verified passing on PR #63 (`93d2cc9`) |
| **Lab 5 GCP deployment settings** | Preserved unchanged entering Sprint 2 | Service `s9bc98308`, job `s9bc98308-migrate`, `deploy.yml` on `main` only |
| **Sprint 1 continuity status** | Sprint 1 workflow (`PENDING` → checkout → `FULFILLED`) preserved by `D-22` | Automated regression & E2E continuity check enforced in `S2-14` and `S2-15` |

---

## 2. Change, Revision, and Defect Register

**Status values:** `Resolved`, `Accepted` (acknowledged with no change required), `Remaining` (planned in Sprint 2/3 or post-Sprint 2).

### 2.1 Approved Baseline Revisions

| ID | Source | Affected Requirement / Feature | Description | Accepted Decision | Status | Fix / Target Release | Re-test Result |
|---|---|---|---|---|---|---|---|
| **CHG-01** | Sprint 2 planning (`S2-01`, #64) | `FR-19`, `BR-13`, `F-14`, `D-15` | Remove the intermediate `APPROVED` request step in Sprint 2; keep Sprint 1 direct `PENDING` → checkout → `FULFILLED` flow while adding explicit custodian rejection (`REJECTED` with reason) and borrower cancellation (`CANCELLED`). | `D-22` (supersedes `D-15`) and `D-25` in `docs/decisions.md` v2.0 | Implemented in `S2-09` (PR #92) & `docs/srs.md` v2.0; verified end-to-end on `v2.0-sprint2` (`8b1c23d`) | `v2.0-sprint2` (`8b1c23d`) | Verified (`int/request-reject-cancel.test.ts`, `e2e/f09-request-reject-cancel.spec.ts`, `fig4_f09_rejected_reason_my.png`) |
| **CHG-02** | Sprint 2 planning (`S2-01`, #64) | `FR-13`, `FR-14`, `BR-10`, `F-08` | Fix `due_at` at checkout (default 7 days, bounds 1–30 days); compute `OVERDUE` at read time (`status = ACTIVE AND now > due_at`), never stored; use injectable `Clock` for testing. | `D-24` (resolves `G-04`, `G-05`) | Implemented in `S2-08` (PR #91) with backfill migration for Sprint 1 loans; verified on `8b1c23d` & live Cloud Run | `v2.0-sprint2` (`8b1c23d`) | Verified (`unit/overdue.test.ts`, `int/due-date-overdue.test.ts`, `e2e/f08-due-date-overdue.spec.ts`, live `EQ-001` due `13/12/2026`) |
| **CHG-03** | Sprint 2 setup (`S2-02`, PR #62) | `SYS-01`, CI (`ci-docker.yml`) | Add `sprint-2-staging` and `sprint-3-staging` to `on.pull_request.branches` in `.github/workflows/ci-docker.yml` so Sprint 2/3 PRs trigger `test-and-docker`. `deploy.yml` stays `main`-only. | Accepted and merged in PR #62 (`b2a20d5`) | Resolved | Sprint 2 staging (`b2a20d5`) | Passed (`test-and-docker` green on PR #63) |

### 2.2 Sprint 1 Inherited Open Items & Technical Debt

| ID | Source | Affected Requirement / Feature | Description | Accepted Decision | Status | Fix / Target Release | Re-test Result |
|---|---|---|---|---|---|---|---|
| **DEF-S1-01** | Sprint 1 Traceability (`G-13`) | `FR-18`, `NFR-03`, `F-03` | `TEST-40` to `TEST-44` (seed repeatability and persistence across restart) were verified manually (`M-1`, `M-2`) rather than automated in Vitest. | Automate or verify in Sprint 2 integration/regression suite | Remaining | `v2.0-sprint2` (`S2-14` / `S2-15`) | Pending |
| **DEF-S1-02** | Sprint 1 Traceability (`G-09`, `G-12`, `G-14`) | `F-03`, `F-04`, `NFR-07` | Add item form (`TEST-45`), Request button (`TEST-57`), and dedicated UI loading/empty state checks lack dedicated E2E tests. | Cover critical journeys in `S2-14` E2E or keep disclosed in Sprint 2/3 hardening (`F-13`) | Remaining | `v2.0-sprint2` / Sprint 3 | Pending |
| **DEF-S1-03** | Sprint 1 `README.md` | `SYS-01`, `NFR-04` | Root scripts `db:migrate`, `db:seed`, `db:reset` do not load root `.env`; `dotenv-cli` workaround is documented instead. | Keep documented setup & `S2-15` `.env.example` / `README.md` (`S2-15`) | Documented workaround; workspace script requires `.env.test` / `DATABASE_URL` | `v2.0-sprint2` (`8b1c23d`) | Open (documented in `README.md` & Deliverable 2 Part E; tracked for Sprint 3 `S3-01`/`S3-03`) |
| **DEF-S1-04** | Sprint 1 Decision `D-21` | `F-01`, `NFR-01` | JWT stored in `sessionStorage` (script-readable) and no login rate limiting. | Accepted course-project limitation (`D-21`, synthetic data only) | Accepted | Deferred (`F-13` review if needed) | n/a |

### 2.3 Findings from Labs 5, 6, and 7

| ID | Source | Affected Requirement / Feature | Description | Accepted Decision | Status | Fix / Target Release | Re-test Result |
|---|---|---|---|---|---|---|---|
| **L5-F01** | Lab 5 (`L5-5`, `deployment.md` §7) | `SYS-01`, `NFR-04` | Portal secret `ADMIN_PASSWORD` is injected into Cloud Run but unused by the application. | Keep Lab 5 portal configuration untouched; confirmed unused in `backend/src/` | Accepted | Lab 5 (`9117364`) | Verified (source search) |
| **L5-F02** | Lab 5 (`L5-5`, `deployment.md` §7) | `SYS-01`, `NFR-04` | `SEED_DEMO_PASSWORD` is attached to both the web service and migration job by the course kit. | Keep Lab 5 configuration; server treats it as optional (`config.ts`), seed requires non-default in prod | Accepted | Lab 5 (`9117364`) | Passed (`TEST-L5-06`, `TEST-L5-07`) |
| **L5-F03** | Lab 5 (`L5-5`, `deployment.md` §7) | `SYS-01` | `CORS_ORIGIN` retains its development default in production. | Keep Lab 5 settings; no impact under single-origin serving (`P-01`) | Accepted | Lab 5 (`9117364`) | Verified on public URL |
| **L5-F04** | Lab 5 (`L5-3`, `deployment.md` §1, §7) | `NFR-10` | Runtime image keeps full `node_modules`, tests, and `vitest.config.ts` so `s9bc98308-migrate` can run `prisma migrate deploy` and `tsx` seed. | Keep single-image layout per Lab 5 | Accepted | Lab 5 (`9117364`) | Passed (`s9bc98308-migrate` & CI) |
| **L5-F05** | Lab 5 (`L5-5`, `deployment.md` §7) | `SYS-01` | Cloud Run `min-instances=0` introduces cold-start latency after idle periods. | Keep Lab 5 settings (shared GCP credits); `deploy/smoke_test.py` handles cold-start retries | Accepted | Lab 5 (`9117364`) | Passed (`deploy.yml` smoke test) |
| **L5-F06** | Lab 5 (`L5-6`, PR #51) | `SYS-01`, Security | `gitleaks` full-history scan flagged 3 dummy test/CI constants (`generic-api-key`). | Allowlisted by fingerprint in `.gitleaksignore` without rewriting history (`R-10`) | Resolved | Lab 5 (`1e5f67d`) | Passed (`gitleaks` rescan clean) |
| **L6-01** | Lab 6 (Cross-team UAT) | `F-01`–`F-06`, deployed app | Cross-team UAT completed on the deployed release; partner team reported no defects requiring changes. | No code or specification change required; retain Lab 5 deployment settings | Resolved (no changes required) | n/a | Passed in Lab 6 |
| **L7-01** | Lab 7 (Maintenance & readiness) | Existing baseline | Lab 7 maintenance activity is scheduled to be performed **after Sprint 2** (`S2-15` / post-Sprint 2). | Keep Lab 7 entry tracked here and update once executed after Sprint 2 | Remaining (post-Sprint 2) | Post-Sprint 2 | Pending |

---

## 3. Summary Status of Labs 5 to 7 (Part A Checklist)

| Lab | Scope | Current Status | Impact on Sprint 2 |
|---|---|---|---|
| **Lab 5** | Docker, CI (`test-and-docker`), CD (`deploy.yml`), GCP Cloud Run + Cloud SQL | **Completed** (`9117364`) | Settings preserved; `ci-docker.yml` extended to `sprint-2-staging` in PR #62 |
| **Lab 6** | Cross-team UAT on deployed system | **Completed** | No changes or bug fixes requested |
| **Lab 7** | Maintenance change, metrics, release readiness | **Scheduled after Sprint 2** | Tracked under `L7-01`; no blocking impact on Sprint 2 start |

---

## 4. Change History

| Version | Date | Change | Author |
|---|---|---|---|
| 1.0 | 2026-12-05 | Initial change and defect register for Issue S2-02 (Sprint 1 continuity, baseline revisions, Lab 5–7 status) | Léo |
| 1.1 | 2026-12-07 | Record verified `v2.0-sprint2` (`8b1c23d`) re-test outcomes for `CHG-01`, `CHG-02`, and `DEF-S1-03` for Issue S2-17 | Baptiste |
