# Lab 7 Metrics, Release Readiness, and Retrospective (L7-7)

**Course:** CPE 334 — Software Maintenance, Metrics, and Release Readiness (Semester 1/2026)  
**Product:** Equipment Inventory and Borrowing System (Theme 2)  
**Snapshot Date:** 2026-12-12 (19:40 UTC+7 / 12:40 UTC)  
**Maintained Scope:** Sprint 1 baseline (`F-01`–`F-06`) with Lab 7 change `CR-L7-01` (`BR-06`) on evolving `main` (`1874c7a`)  
**Repository:** https://github.com/Bptdbr/cpe334-inventory-borrowing  

---

## Part C — Dated Software Metrics (5 Metrics with Embedded Source Lists)

### C.1 Summary Table

| ID | Metric | Definition & Scope | Window / Snapshot | Value (Num / Den) | Source / Evidence ID |
|---|---|---|---|---|---|
| **M-01** | **Lab 7 PRs Merged** | Pull requests labelled `lab7` merged into `lab7-staging` or `main` | Snapshot 2026-12-12 12:40Z | **7 / 7 (100.0%)** | Embedded list C.2.1 (`gh pr list --label lab7`) |
| **M-02** | **Lab 7 GitHub Issues Closed** | GitHub issues labelled `lab7` in `CLOSED` state (`#143`–`#154`) | Snapshot 2026-12-12 12:40Z | **0 / 6 (0.0%)** *(note: 5/6 integrated in `main` `1874c7a`; repo default branch is `sprint-1-staging`, so `Closes #N` did not auto-close)* | Embedded list C.2.2 (`gh issue list --label lab7`) |
| **M-03** | **Automated Test Pass Rate (`main` `1874c7a`)** | Passing automated tests (Vitest + Playwright E2E) out of total executed on `main` `1874c7a` | Snapshot 2026-12-12 12:28Z (`1874c7a`) | **208 / 208 (100.0%)** — Vitest `176/176` (`0` fail, `0` skip) + Playwright `32/32` (`0` fail, `0` skip) | Local `docs/evidence/lab07/regression-l7-05.txt` & CI run `48973958529` job `150630944987` |
| **M-04** | **Open Sprint 1 / UAT Defects** | Unresolved defects in `docs/change-register.md` (§2.2 & §2.3 `L6-01`) for maintained Sprint 1 scope | Snapshot 2026-12-12 12:40Z | **0 / 4 (0.0%)** open defects (`DEF-S1-01..03` Resolved, `DEF-S1-04` Accepted, `L6-01` 0 UAT defects) | `docs/change-register.md` v2.2 |
| **M-05** | **CI/CD Workflow Run Success Rate** | Completed GitHub Actions runs (`CI & Docker Build` + `CD Deployment Pipeline`) | Window 2026-12-10 07:03Z to 2026-12-12 12:30Z (20 runs) | **17 / 20 (85.0%)** succeeded; **3 / 20 (15.0%)** failed; **0 / 20 (0.0%)** cancelled | Embedded list C.2.3 (`gh run list --limit 20`) |

---

### C.2 Embedded Source Lists (Reconcilable Without External Links)

#### C.2.1 Lab 7 Pull Requests (`7 / 7` merged)
1. `#144` | `MERGED` | `docs/lab7-1-change-request` → `lab7-staging` | `007d151` | 2026-12-12T11:27:02Z | `[Lab7-1] docs: add change request for BR-06 pending request limit`
2. `#147` | `MERGED` | `docs/lab7-2-impact-contract` → `lab7-staging` | `abffc54` | 2026-12-12T11:34:11Z | `[Lab7-2] docs: impact analysis and contract revision for BR-06`
3. `#149` | `MERGED` | `test/lab7-3-br06-red` → `lab7-staging` | `787c87b` | 2026-12-12T11:41:14Z | `[Lab7-3] test: add TDD red tests for BR-06 3-PENDING limit`
4. `#151` | `MERGED` | `feat/lab7-4-br06-limit` → `lab7-staging` | `8903611` | 2026-12-12T11:49:27Z | `[Lab7-4] feat: enforce BR-06 max 3 simultaneous PENDING requests`
5. `#153` | `MERGED` | `docs/lab7-5-regression` → `lab7-staging` | `6d5d6db` | 2026-12-12T11:59:30Z | `[Lab7-5] docs: record full regression (176/176 pass) and build evidence`
6. `#156` | `MERGED` | `fix/lab7-6-e2e-pending-cleanup` → `lab7-staging` | `9a36409` | 2026-12-12T12:20:26Z | `[Lab7-6] test: isolate E2E PENDING requests between tests under BR-06 cap`
7. `#155` | `MERGED` | `lab7-staging` → `main` | `1874c7a` | 2026-12-12T12:25:21Z | `[Lab7-6] release: merge lab7-staging (CR-L7-01 BR-06) into main`

#### C.2.2 Lab 7 Issues (`0 / 6` closed on GitHub at snapshot)
1. `#143` | `OPEN` | 2026-12-12T11:21:14Z | `[Lab7-1] Change Request: Limit borrower to 3 simultaneous PENDING requests (BR-06)`
2. `#145` | `OPEN` | 2026-12-12T11:30:59Z | `[Lab7-2] Impact analysis and contract revision for BR-06 (CR-L7-01)`
3. `#148` | `OPEN` | 2026-12-12T11:36:52Z | `[Lab7-3] TDD Red: Add integration tests for BR-06 3-PENDING limit (TEST-L7-01..06)`
4. `#150` | `OPEN` | 2026-12-12T11:42:33Z | `[Lab7-4] TDD Green: Implement BR-06 3-PENDING limit per borrower`
5. `#152` | `OPEN` | 2026-12-12T11:51:51Z | `[Lab7-5] Full regression verification for BR-06 change (CR-L7-01)`
6. `#154` | `OPEN` | 2026-12-12T11:59:59Z | `[Lab7-6] Release lab7-staging to main, CI, GCP deploy, and post-deploy verification`

#### C.2.3 CI/CD Runs Window: 2026-12-10 to 2026-12-12 (`17` success, `3` failure, `0` cancelled = `20` total)
| # | Run ID | Timestamp (UTC) | Workflow | Branch | Conclusion |
|---|---|---|---|---|---|
| 1 | `48973958529` | 2026-12-12T12:25:24Z | CD Deployment Pipeline | `main` | `failure` *(CI gate PASS; `s9bc98308-migrate-xdg92` failed)* |
| 2 | `48973503865` | 2026-12-12T12:20:31Z | CI & Docker Build | `lab7-staging` | `success` |
| 3 | `48971636666` | 2026-12-12T12:00:16Z | CI & Docker Build | `lab7-staging` | `failure` *(E2E hit new `BR-06` 409 cap; fixed in PR #156)* |
| 4 | `48969016891` | 2026-12-12T11:31:05Z | CI & Docker Build | `docs/S3-20-video-link-pdf` | `success` |
| 5 | `48715393003` | 2026-12-11T04:43:43Z | CI & Docker Build | `docs/S3-21-final-delivery-pdf` | `success` |
| 6 | `48667963991` | 2026-12-10T22:59:38Z | CI & Docker Build | `docs/S3-19-final-traceability` | `success` |
| 7 | `48548789718` | 2026-12-10T12:44:49Z | CD Deployment Pipeline | `main` | `success` *(rev `s9bc98308-00013-qzf`)* |
| 8 | `48547046795` | 2026-12-10T12:34:48Z | CD Deployment Pipeline | `main` | `success` |
| 9 | `48546393675` | 2026-12-10T12:31:03Z | CI & Docker Build | `sprint-3-staging` | `success` |
| 10 | `48545486402` | 2026-12-10T12:25:52Z | CD Deployment Pipeline | `sprint-3-staging` | `failure` |
| 11 | `48543115329` | 2026-12-10T12:12:09Z | CI & Docker Build | `docs/S3-15-finalize-core-docs` | `success` |
| 12 | `48539084585` | 2026-12-10T11:48:24Z | CI & Docker Build | `docs/S3-14-final-readme` | `success` |
| 13 | `48537704458` | 2026-12-10T11:40:10Z | CI & Docker Build | `test/S3-13-access-matrix` | `success` |
| 14 | `48516784787` | 2026-12-10T09:39:26Z | CI & Docker Build | `test/S3-12-E2E-f11-categories-f12-summary` | `success` |
| 15 | `48504438793` | 2026-12-10T08:25:18Z | CI & Docker Build | `test/S3-11-DEF-S1-01-restart-persistence` | `success` |
| 16 | `48501660768` | 2026-12-10T08:07:25Z | CI & Docker Build | `feat/S3-10-F-13-ui-states` | `success` |
| 17 | `48500610397` | 2026-12-10T08:00:38Z | CI & Docker Build | `feat/S3-09-F-13-error-handling` | `success` |
| 18 | `48495174226` | 2026-12-10T07:23:07Z | CI & Docker Build | `feat/S3-08-F-13-accessibility` | `success` |
| 19 | `48493643720` | 2026-12-10T07:12:19Z | CI & Docker Build | `feat/S3-07-F-12-summary-ui` | `success` |
| 20 | `48492430493` | 2026-12-10T07:03:41Z | CI & Docker Build | `feat/S3-05-F-11-performance-pagination` | `success` |

---

### C.3 Metrics Interpretation (<= 100 words)

> Automated quality on `main` (`1874c7a`) is strong (`208/208` tests passing, `0` open Sprint 1 defects), and the `BR-06` cap caught an implicit E2E state-leakage assumption (run `48971636666`, fixed in PR `#156`). However, the concrete release risk is deployment reliability: CD run `48973958529` failed in Cloud Run migration job `s9bc98308-migrate-xdg92`, leaving `main` undeployed while `s9bc98308-00013-qzf` (`846f105`) still serves traffic. **Action:** Léo will inspect `s9bc98308-migrate-xdg92` Cloud Run logs, verify Cloud SQL availability, rerun CD (`48973958529`), and execute live post-deploy checks before 2026-12-13 18:00 UTC+7.

*(Word count: 85 words.)*

---

## Part D — Release Readiness Checklist, Technical Debt, and Retrospective

### D.1 Release Readiness Checklist (Maintained Sprint 1 Scope)

| Check Area | Current Verified State | Status |
|---|---|---|
| **Submitted / Deployed Version** | Code merged on `main` at `1874c7a` (PR `#155`); **not yet live** on Cloud Run (`s9bc98308-migrate-xdg92` failed in run `48973958529`). Live URL `https://s9bc98308-4d7hbszvwq-as.a.run.app` currently serves pre-change revision `s9bc98308-00013-qzf` (`846f105`). | **FAIL (Blocking)** |
| **Defects by Severity / Status** | Critical: `0` open. High: `0` open. Medium/Low: `0` open (`DEF-S1-01..03` Resolved; `DEF-S1-04` Accepted; Lab 6 UAT `0` defects). | **PASS** |
| **Automated Test Results** | Vitest `176/176` PASS (`0` failed, `0` skipped, 35 files); Playwright E2E `32/32` PASS (`0` failed, `0` skipped) on `1874c7a` (CI run `48973958529` job `150630944987`). | **PASS** |
| **Configuration & Secrets** | Zero secrets committed; `.env.example` up to date; `JWT_SECRET` and `SEED_DEMO_PASSWORD` injected via GCP Secret Manager; no new env vars needed for `CR-L7-01`. | **PASS** |
| **Documentation & Traceability** | `docs/labs/lab07/change-request.md` v1.1, `F-04` v1.1, `SRS` v2.2, `System SDS` v2.1, `Traceability` v2.4, `Change Register` v2.2 updated prior to/alongside code. | **PASS** |
| **Instructor/TA Approval Record** | Approval block in `docs/labs/lab07/change-request.md` §7 still marked `[TBD]` pending written instructor/TA signature capture. | **OPEN (Admin)** |
| **Post-Deploy Live Smoke & Verification** | Blocked until `1874c7a` is deployed to Cloud Run and both the changed `BR-06` rule (`409 REQUEST_LIMIT_REACHED`) and a preserved Sprint 1 flow are verified live. | **FAIL (Blocking)** |

### D.2 Release Readiness Verdict

**Verdict: `NOT READY`**

**Reasons:**
1. Although all automated tests (`208/208`) and Docker packaging passed on `main` (`1874c7a`), the CD deployment job `s9bc98308-migrate-xdg92` (run `48973958529`) failed, so `1874c7a` is not yet serving traffic on Cloud Run.
2. Post-deployment live verifications of the changed `BR-06` rule and a preserved Sprint 1 path cannot be marked complete until the new Cloud Run revision is live.
3. Written Instructor/TA approval details (`approver` + `date`) must be recorded in `change-request.md` §7 for Part A compliance.

*(Once CD succeeds, live checks pass, and approval is logged, the verdict can be re-evaluated to `READY`.)*

---

### D.3 Technical Debt Register

| Debt Item | Impact | Priority | Concrete Action |
|---|---|---|---|
| **TD-01: Default GitHub branch still `sprint-1-staging`** | `Closes #N` in PRs merged to `main` does not auto-close issues (`M-02` shows `0/6` closed on GitHub). | Medium | Update repository default branch to `main` in GitHub Settings (owner `Bptdbr`) and close integrated issues `#143`–`#152`. |
| **TD-02: Non-atomic count-then-insert on `BR-06` global cap** | Two simultaneous requests by the same borrower at count `2` could race past the `>= 3` check without a serializable transaction or row lock on `users`. | Low | Wrap `createRequest` count+insert in a `Serializable` transaction or `SELECT ... FOR UPDATE` on the borrower row in a future maintenance sprint. |
| **TD-03: Shared E2E demo accounts rely on `afterEach` API cleanup** | If an E2E test crashes before `afterEach`, leftover `PENDING` requests could accumulate toward the `BR-06` cap on the next run. | Medium | Move `cancelAllPendingRequests` into a global `beforeEach` or run `e2e:cleanup` per spec file. |
| **TD-04: `DEF-S1-04` JWT in `sessionStorage` & no login rate limiting** | Accepted course-project security limitation (`D-21`); tokens are script-readable in browser. | Low | Migrate to `HttpOnly; Secure; SameSite=Strict` cookies and add Express rate limiting before any real-world production use. |
| **TD-05: Unused `ADMIN_PASSWORD` secret & `min-instances=0` cold starts (`L5-F01`, `L5-F05`)** | Minor operational clutter and cold-start latency on Cloud Run free/course tier. | Low | Keep Lab 5 portal configuration intact during course; clean up secrets and set `min-instances=1` for production SLA. |

---

### D.4 Retrospective (3 Questions)

1. **What helped?**  
   Writing the revised `F-04` contract, impact table, and `TEST-L7-01..06` before touching `requests.service.ts` kept the production diff to 19 lines and gave immediate, unambiguous red-to-green verification.
2. **What got in the way?**  
   Existing Playwright E2E specs implicitly assumed unbounded `PENDING` requests per borrower and failed in CI (`48971636666`), and the Cloud Run migration job (`s9bc98308-migrate-xdg92`) failed during CD despite zero schema changes.
3. **What would we change next time?**  
   Run the full Playwright E2E suite locally before opening the release PR and add pre-deploy Cloud SQL health checks / better migration-job error logging to `deploy/release.sh`.
