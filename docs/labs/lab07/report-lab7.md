# Lab 7 Final Report — Software Maintenance, Metrics, and Release Readiness

**Course:** CPE 334 — Introduction to Software Engineering in the Age of AI Agents (KMUTT, Semester 1/2026)  
**Project Theme:** Theme 2 — Equipment Inventory and Borrowing System  
**Team (Section 31 — BoyziBoys):**
- **LEPOUTRE Léo** — Student ID `69540460045` (GitHub: `LeoMin13`)
- **DUBROEUCQ Baptiste** — Student ID `69540460002` (GitHub: `Bptdbr`)

**Submission Date:** 2026-12-12  
**Repository:** https://github.com/Bptdbr/cpe334-inventory-borrowing  
**Sprint 1 Baseline Tag / Commit:** `v1.0-sprint1` (`f5475dd`)  
**Pre-change Commit (`main` / `v3.0-final`):** `846f105cae4434f694825c1c470d89b871f9c79c` (`846f105`)  
**Lab 7 Release Commit (`main`):** `1874c7a13d774db85fd0a0eb57b3821b02fdd001` (`1874c7a`, PR `#155`)  
**Public Cloud Run URL:** https://s9bc98308-4d7hbszvwq-as.a.run.app  
**Deployed Cloud Run Revision:** `s9bc98308-00013-qzf` (currently serving pre-change `846f105`; CD run `48973958529` for `1874c7a` failed in migration job `s9bc98308-migrate-xdg92` — disclosed in Part B & Part D)

---

## Table of Contents & Evidence Index

| Section | Title | Key Evidence IDs |
|---|---|---|
| **0** | Version & Commit History Table | `VER-01` |
| **Part A (25 pts)** | Controlled Change Request, Impact Analysis & Pre-Code Contract Revision | `EV-A1` (`#143`/PR `#144`), `EV-A2` (`#145`/PR `#147`), `F-04` v1.1, `SRS` v2.2, `System SDS` v2.1 |
| **Part B (50 pts)** | TDD Red → Green Implementation, Full Regression, E2E Isolation Fix & Release | `EV-B1` (TDD Red `daa0bf9`), `EV-B2` (Diff + TDD Green `684541b`), `EV-B3` (Regression `8903611`), `EV-B4` (E2E CI Fix `#156`), `EV-B5` (Release PR `#155` & CD `48973958529`) |
| **Part C (15 pts)** | Dated Software Metrics (5 Metrics + Embedded Source Lists + Interpretation) | `M-01`..`M-05`, Lists `C.2.1`–`C.2.3` |
| **Part D (10 pts)** | Release Readiness Checklist, Technical Debt Register & Retrospective | Verdict `NOT READY`, `TD-01`..`TD-05`, 3 Retrospective Answers |
| **Appendix** | Team Contributions (Solo Work Disclosure), AI Usage Declaration & Known Gaps | Honest disclosure per course policy |

---

## 0. Version & Commit Sequence Table (`VER-01`)

All Lab 7 work was isolated on `lab7-staging` (branched from `main` @ `846f105`) and merged to `main` via PR `#155`. Unrelated Sprint 3 PDF branches (`docs/S3-19-final-traceability`, `docs/S3-20-video-link-pdf`, `docs/S3-21-final-delivery-pdf`) were kept strictly separate and excluded from `lab7-staging` and `main`.

| Stage | Branch / Tag | Commit | Date (UTC) | Purpose / Merge Difference |
|---|---|---|---|---|
| **Sprint 1 Baseline** | `v1.0-sprint1` | `f5475dd` | 2026-11-08 | Accepted Sprint 1 release (`F-01`–`F-06`, original `BR-06`). |
| **Pre-change `main`** | `main` / `v3.0-final` | `846f105` | 2026-12-10 | Evolving baseline entering Lab 7 (live on Cloud Run rev `s9bc98308-00013-qzf`). |
| **L7-1 Change Request** | `docs/lab7-1-change-request` → PR `#144` | `4e46ec4` → `007d151` | 2026-12-12 11:27Z | Created `docs/labs/lab07/change-request.md` v1.0 (`CR-L7-01`, `BR-06`). Docs only. |
| **L7-2 Impact & Contracts** | `docs/lab7-2-impact-contract` → PR `#147` | `6f1b7e7` → `abffc54` | 2026-12-12 11:34Z | Added impact & regression tables; revised `F-04` v1.1, `SRS` v2.2, `System SDS` v2.1, `Change Register` v2.1. **Docs only, committed before tests and code.** |
| **L7-3 TDD Red** | `test/lab7-3-br06-red` → PR `#149` | `daa0bf9` → `787c87b` | 2026-12-12 11:41Z | Added `TEST-L7-01..06` in `requests.test.ts` + red output `tdd-l7-03-red.txt`. **Zero production code touched.** |
| **L7-4 TDD Green** | `feat/lab7-4-br06-limit` → PR `#151` | `684541b` → `8903611` | 2026-12-12 11:49Z | Minimal 19-line implementation in `requests.service.ts` + green output `tdd-l7-04-green.txt`. **Zero test files touched.** |
| **L7-5 Full Regression** | `docs/lab7-5-regression` → PR `#153` | `d61c2e8` → `6d5d6db` | 2026-12-12 11:59Z | Full Vitest (`176/176` PASS) + build (`exit 0`) evidence + `traceability.md` v2.4 & `change-register.md` v2.2. |
| **L7-6 E2E Isolation Fix** | `fix/lab7-6-e2e-pending-cleanup` → PR `#156` | `2ad6ee3` → `9a36409` | 2026-12-12 12:20Z | Added `cancelAllPendingRequests` `afterEach` in E2E specs after CI `48971636666` hit new `BR-06` cap. Zero assertions weakened. |
| **L7-6 Release to `main`** | `lab7-staging` → `main` (PR `#155`) | `1874c7a` | 2026-12-12 12:25Z | Reviewed merge commit into `main`. CI Gate PASS (`208/208` tests + Docker). CD migration job `s9bc98308-migrate-xdg92` failed. |
| **L7-7 Metrics & Readiness** | `docs/lab7-7-metrics-readiness` → PR `#158` | `bb6c2e1` → `b23a5ef` | 2026-12-12 12:43Z | Added `docs/labs/lab07/metrics-readiness.md` (Parts C & D). |

---

## Part A — Controlled Change Request, Impact Analysis & Contract Revision (25 pts)

### A.1 Change Request Summary (`CR-L7-01` — Issue `#143`, PR `#144`, `EV-A1`)

- **Affected Feature & Requirements:** `F-04` (Borrow Request), `FR-06`, `BR-06`.
- **Original Sprint 1 Rule (`BR-06`):** A borrower cannot hold more than one `PENDING` request for the **same** item (`409 DUPLICATE_PENDING_REQUEST`). No cap existed on total simultaneous `PENDING` requests across different items.
- **New Rule (`BR-06` revised):** In addition to rejecting duplicate `PENDING` requests on the same item, a borrower may hold **at most 3 simultaneous `PENDING` requests in total** across all items. A 4th simultaneous `PENDING` request is rejected with **`409 Conflict`**, error code **`REQUEST_LIMIT_REACHED`**, and message `"You cannot have more than 3 pending requests at the same time."`, without persisting a new row. Terminal states (`FULFILLED`, `REJECTED`, `CANCELLED`) do **not** count toward the cap.
- **Business Rationale:** Prevent a single borrower from monopolizing the pending queue while retaining multi-item flexibility (up to 3 items).
- **Access & Roles:** `BORROWER` only (`borrowerId` strictly from JWT `sub`). `CUSTODIAN` remains `403 FORBIDDEN_ROLE`; anonymous remains `401 UNAUTHENTICATED`.
- **Instructor / TA Approval:** `[PENDING — Instructor/TA Name & Date to be recorded in docs/labs/lab07/change-request.md §7 before final submission]`

### A.2 Compact Impact Analysis Table (`EV-A2` — Issue `#145`, PR `#147`)

| Dimension | Artifact / Module | Impact | Justification / Detail |
|---|---|---|---|
| **Requirement** | `docs/srs.md` (§3.2 `BR-06`, v2.1 → v2.2) | Updated | Extends `BR-06` with max 3 simultaneous `PENDING` requests (`409 REQUEST_LIMIT_REACHED`). |
| **Feature Contract / STS** | `docs/sprints/sprint-1/F-04-borrow-request.md` (v1.0 → v1.1) | Updated | Updated workflow (§2), `BR-06` (§3), API `409 REQUEST_LIMIT_REACHED` (§5.1), UI (§6), `AC-L7-01..05` (§8), `TEST-L7-01..06` (§9). |
| **System SDS** | `docs/system-sds.md` (§6, §10.2, v2.0 → v2.1) | Updated | Updated `BR-06` enforcement row and added `REQUEST_LIMIT_REACHED` to `409` error codes. |
| **Change Register** | `docs/change-register.md` (§2.1 `CHG-05`, v2.0 → v2.2) | Updated | Logged `CR-L7-01` as baseline revision `CHG-05`. |
| **Backend Service** | `backend/src/modules/requests/requests.service.ts` | Updated | Added `count({ where: { borrowerId, status: PENDING } }) >= 3` guard before insert. |
| **API Route / Validation** | `requests.routes.ts`, `requests.schema.ts` | No change | Request payload `{ itemId: uuid }` and `422` Zod validation unchanged. |
| **Frontend UI** | `frontend/src/pages/CatalogPage.tsx` (lines 70–74) | No code change | Already renders API `errorMessage(err)` in feedback banner on `409`. |
| **Roles & Ownership** | `requireRole("BORROWER")`, JWT `sub` | No change | Role and ownership enforcement untouched. |
| **Persistence / Migrations** | `backend/prisma/schema.prisma`, `migrations/` | N/A — no migration | Existing `loan_requests(borrower_id, status)` columns and partial unique index `idx_loan_requests_pending_unique` suffice. |
| **Historical Data** | Seed & existing DB rows | No impact | Seed creates 0 `PENDING` requests; terminal states excluded from count. |

### A.3 Unchanged Behavior & Regression Protection

- **Creating a valid `PENDING` request (`201`) & JWT `borrowerId` enforcement:** Protected by `requests.test.ts` (`TEST-46`, `TEST-47`).
- **Unavailable item rejection (`409 ITEM_UNAVAILABLE` for `ON_LOAN`/`MAINTENANCE`/`RETIRED`):** Protected by `requests.test.ts` (`TEST-48`) & `item-lifecycle.test.ts` (`TEST-136`, `TEST-137`).
- **Duplicate `PENDING` on same item (`409 DUPLICATE_PENDING_REQUEST`) & DB partial unique index:** Protected by `requests.test.ts` (`TEST-49`), `database-indexes.test.ts` (`TEST-50`), and `TEST-L7-05`.
- **Multi-borrower requests on same item (`201`):** Protected by `requests.test.ts` (`TEST-51`).
- **Role/Auth/Validation (`401`, `403`, `404`, `422`):** Protected by `requests.test.ts` (`TEST-52`..`TEST-56`), `authorization.test.ts`, `access-control.test.ts`, `post-sprint1-access-matrix.test.ts`.
- **Checkout, concurrency, return, overdue, reject/cancel, restart persistence:** Protected by `checkout.test.ts`, `return.test.ts`, `due-date-overdue.test.ts`, `request-reject-cancel.test.ts`, `restart-persistence.test.ts`.

### A.4 Revised Acceptance Criteria & STS Summary (`F-04` v1.1)

| AC | STS Test | Scenario & Expected Outcome |
|---|---|---|
| **AC-L7-01** | `TEST-L7-01` | Boundary (2 → 3 accepted): 3rd simultaneous `PENDING` request returns `201 Created`, DB count = `3`. |
| **AC-L7-02** | `TEST-L7-02` | Boundary (4th rejected): 4th simultaneous `PENDING` request returns `409 REQUEST_LIMIT_REACHED`, DB count remains `3`. |
| **AC-L7-03** | `TEST-L7-03`, `TEST-L7-06` | Terminal states (`FULFILLED`, `REJECTED`, `CANCELLED`) excluded; cancelling 1 of 3 frees a slot (`201`). |
| **AC-L7-04** | `TEST-L7-04` | Per-borrower isolation: Borrower A at 3 `PENDING` does not block Borrower B (`201`). |
| **AC-L7-05** | `TEST-L7-05` | Precedence: duplicate request on one of the 3 `PENDING` items still returns `409 DUPLICATE_PENDING_REQUEST`. |

---

## Part B — TDD Implementation, Regression, CI/CD & Release Evidence (50 pts)

### B.1 TDD Red Phase (`EV-B1` — Issue `#148`, PR `#149`, commit `daa0bf9`)

- **Command:** `npm test --workspace=backend -- tests/integration/requests.test.ts`
- **Timestamp:** `2026-12-12T18:36:09+07:00`
- **Code Tested:** `test/lab7-3-br06-red` (`daa0bf9`, production code identical to `main` `846f105`)
- **Result:** `1 failed | 18 passed (19) | 0 skipped` (exit code `1`) — valid behavioral failure (zero compile or fixture errors):

```text
FAIL tests/integration/requests.test.ts > Lab 7 BR-06 Pending Request Limit (CR-L7-01, AC-L7-01 to AC-L7-05) >
     TEST-L7-02: borrower with 3 PENDING requests is rejected on a 4th with 409 REQUEST_LIMIT_REACHED (AC-L7-02, boundary)
AssertionError: expected 201 to be 409 // Object.is equality
  - Expected: 409
  + Received: 201
```

### B.2 Minimal Implementation & TDD Green Phase (`EV-B2` — Issue `#150`, PR `#151`, commit `684541b`)

**Real Diff (`backend/src/modules/requests/requests.service.ts`, +19 / -1 lines, zero test files modified):**

```diff
+export const MAX_PENDING_REQUESTS_PER_BORROWER = 3;
...
+  // 4. Enforce max simultaneous PENDING requests per borrower (BR-06, CR-L7-01)
+  const pendingCount = await prisma.loanRequest.count({
+    where: { borrowerId, status: RequestStatus.PENDING },
+  });
+  if (pendingCount >= MAX_PENDING_REQUESTS_PER_BORROWER) {
+    throw new AppError(
+      409,
+      "REQUEST_LIMIT_REACHED",
+      `You cannot have more than ${MAX_PENDING_REQUESTS_PER_BORROWER} pending requests at the same time.`,
+    );
+  }
```

- **Command:** `npm test --workspace=backend -- tests/integration/requests.test.ts`
- **Timestamp:** `2026-12-12T18:42:07+07:00`
- **Result:** `Test Files 1 passed (1) | Tests 19 passed (19) | 0 failed | 0 skipped` (7.38s, exit code `0`).

### B.3 Full Regression Suite (`EV-B3` — Issue `#152`, PR `#153`, commit `8903611`)

- **Commands:** `npm test` and `npm run build`
- **Timestamp:** `2026-12-12T18:50:04+07:00`
- **Vitest Result:** `Test Files 35 passed (35) | Tests 176 passed (176) | 0 failed | 0 skipped` (54.92s, exit code `0`) — 170 existing Sprint 1–3 tests + 6 new `TEST-L7-01..06`.
- **Build Result:** `backend tsc` + `frontend tsc && vite build` (49 modules, 1.31s, exit code `0`).

### B.4 Legitimate E2E Fixture Revision (`EV-B4` — CI Run `48971636666` → PR `#156` → CI Run `48973503865`)

- **Observed Failure (Run `48971636666`, 2026-12-12 12:00Z):** On PR `#155`, Playwright E2E failed with 16 failures starting at `frontend/e2e/domain.spec.ts:68` (`TEST-89`, `TEST-90`) receiving HTTP `409` instead of `201`.
- **Root Cause:** Existing E2E tests `TEST-87` (1 `PENDING`) and `TEST-88` (2 `PENDING`) left 3 uncleaned `PENDING` requests for `borrower1`, implicitly assuming unbounded `PENDING` requests. Under the new `BR-06` cap, `TEST-89` legitimately hit `409 REQUEST_LIMIT_REACHED`.
- **Fix (PR `#156`, commit `2ad6ee3` → `9a36409`):** Added `cancelAllPendingRequests` in `frontend/e2e/helpers.ts` (calling the real `POST /api/requests/:id/cancel` API) and invoked it in `test.afterEach` across `domain.spec.ts`, `f13-ui-states.spec.ts`, `sprint1-continuity.spec.ts`, and `f13-accessibility.spec.ts`. **Zero test assertions were weakened or removed.**
- **Re-verification:** CI run `48973503865` on `lab7-staging` (`9a36409`) and CI Gate job `150630944987` on `main` (`1874c7a`) both passed **100%** (Vitest `176/176` + Playwright `32/32` + Docker build).

### B.5 Release Integration & GCP Cloud Run Deployment Status (`EV-B5` — Issue `#154`, PR `#155`)

- **Release PR:** `#155` (`lab7-staging` `9a36409` → `main`), reviewed/merged by `Bptdbr` at `2026-12-12T12:25:21Z`, merge commit **`1874c7a`**.
- **CI Gate (`48973958529`, job `150630944987`):** **SUCCESS** (`2m44s`, Vitest `176/176`, Playwright `32/32`, Docker build).
- **CD Pipeline (`48973958529`, job `150631732354`):** **FAILURE** at step `[2/3] Executing migration job 's9bc98308-migrate'` (execution `s9bc98308-migrate-xdg92`, 2026-12-12 12:30Z). Because zero Prisma migrations were added, this indicates a Cloud SQL / runtime infrastructure issue.
- **Post-Deployment Live Checks:** **Pending** until `s9bc98308-migrate` succeeds and `1874c7a` serves traffic on `https://s9bc98308-4d7hbszvwq-as.a.run.app` (currently still serving `s9bc98308-00013-qzf` @ `846f105`).

---

## Part C — Dated Software Metrics (15 pts)

### C.1 Summary Table (Snapshot: 2026-12-12 12:40Z)

| ID | Metric | Definition & Scope | Window / Snapshot | Value (Num / Den) | Evidence Source |
|---|---|---|---|---|---|
| **M-01** | **Lab 7 PRs Merged** | PRs labelled `lab7` merged into `lab7-staging` or `main` | 2026-12-12 12:40Z | **7 / 7 (100.0%)** | Embedded List C.2.1 |
| **M-02** | **Lab 7 Issues Closed** | GitHub issues labelled `lab7` in `CLOSED` state (`#143`–`#154`) | 2026-12-12 12:40Z | **0 / 6 (0.0%)** *(default branch is `sprint-1-staging`, so `Closes #N` did not auto-close)* | Embedded List C.2.2 |
| **M-03** | **Automated Test Pass Rate** | Passing Vitest + Playwright tests on `main` `1874c7a` | 2026-12-12 12:28Z | **208 / 208 (100.0%)** (`176/176` Vitest + `32/32` Playwright; `0` fail, `0` skip) | `regression-l7-05.txt` & run `48973958529` |
| **M-04** | **Open Sprint 1 / UAT Defects** | Unresolved defects in `change-register.md` (§2.2, `L6-01`) | 2026-12-12 12:40Z | **0 / 4 (0.0%)** (`DEF-S1-01..03` Resolved, `DEF-S1-04` Accepted, `L6-01` 0 UAT) | `docs/change-register.md` v2.2 |
| **M-05** | **CI/CD Run Success Rate** | Completed GitHub Actions runs (`CI & Docker Build` + `CD`) | 2026-12-10 to 2026-12-12 (20 runs) | **17 / 20 (85.0%)** pass; **3 / 20 (15.0%)** fail; **0 / 20 (0.0%)** cancelled | Embedded List C.2.3 |

### C.2 Embedded Reconcilable Source Lists

- **C.2.1 Lab 7 PRs (`7/7` merged):** `#144` (`007d151`), `#147` (`abffc54`), `#149` (`787c87b`), `#151` (`8903611`), `#153` (`6d5d6db`), `#156` (`9a36409`), `#155` (`1874c7a` → `main`).
- **C.2.2 Lab 7 Issues (`0/6` closed on GitHub):** `#143` (L7-1), `#145` (L7-2), `#148` (L7-3), `#150` (L7-4), `#152` (L7-5), `#154` (L7-6) — all `OPEN`.
- **C.2.3 CI/CD Runs (2026-12-10 to 2026-12-12 — `17` success, `3` failure, `0` cancelled):**
  - **Failures (3):** `48973958529` (CD `main`, `s9bc98308-migrate-xdg92`), `48971636666` (CI `lab7-staging`, E2E `BR-06` 409), `48545486402` (CD `sprint-3-staging`).
  - **Successes (17):** `48973503865`, `48969016891`, `48715393003`, `48667963991`, `48548789718`, `48547046795`, `48546393675`, `48543115329`, `48539084585`, `48537704458`, `48516784787`, `48504438793`, `48501660768`, `48500610397`, `48495174226`, `48493643720`, `48492430493`.

### C.3 Metrics Interpretation (85 words — max 100 words)

Automated quality on `main` (`1874c7a`) is strong (`208/208` tests passing, `0` open Sprint 1 defects), and the `BR-06` cap caught an implicit E2E state-leakage assumption (run `48971636666`, fixed in PR `#156`). However, the concrete release risk is deployment reliability: CD run `48973958529` failed in Cloud Run migration job `s9bc98308-migrate-xdg92`, leaving `main` undeployed while `s9bc98308-00013-qzf` (`846f105`) still serves traffic. **Action:** Léo will inspect `s9bc98308-migrate-xdg92` Cloud Run logs, verify Cloud SQL availability, rerun CD (`48973958529`), and execute live post-deploy checks before 2026-12-13 18:00 UTC+7.

---

## Part D — Release Readiness, Technical Debt & Retrospective (10 pts)

### D.1 Release Readiness Checklist (Maintained Sprint 1 Scope)

| Check Area | Verified State | Status |
|---|---|---|
| **Submitted / Deployed Version** | Merged on `main` (`1874c7a`), **not yet live** on Cloud Run (`s9bc98308-migrate-xdg92` failed). Live URL serves `s9bc98308-00013-qzf` (`846f105`). | **FAIL (Blocking)** |
| **Defects by Severity / Status** | Critical `0`, High `0`, Medium/Low `0` open (`DEF-S1-01..03` Resolved; `DEF-S1-04` Accepted; `L6-01` 0 UAT defects). | **PASS** |
| **Automated Test Results** | Vitest `176/176` PASS + Playwright `32/32` PASS (`0` failed, `0` skipped) on `1874c7a`. | **PASS** |
| **Configuration & Secrets** | Zero secrets committed; Secret Manager used; `.env.example` current. | **PASS** |
| **Documentation** | `change-request.md` v1.1, `F-04` v1.1, `SRS` v2.2, `System SDS` v2.1, `Traceability` v2.4, `Change Register` v2.2 updated. | **PASS** |
| **Instructor/TA Approval** | Written approver name & date still `[TBD]` in `change-request.md` §7. | **OPEN (Admin)** |
| **Post-Deploy Live Smoke** | Blocked until `1874c7a` deploys cleanly to Cloud Run and live `BR-06` + Sprint 1 checks are recorded. | **FAIL (Blocking)** |

**Verdict: `NOT READY`** — Code quality and automated tests (`208/208`) are green on `main` (`1874c7a`), but Cloud Run deployment (`s9bc98308-migrate-xdg92`) failed, post-deploy live checks have not yet been executed on the new revision, and written Instructor/TA approval remains to be logged.

### D.2 Technical Debt Register

| ID | Debt Item | Impact | Priority | Concrete Action |
|---|---|---|---|---|
| **TD-01** | Default GitHub branch still `sprint-1-staging` | `Closes #N` on `main` PRs does not auto-close issues (`M-02` = `0/6`). | Medium | Switch default branch to `main` in GitHub Settings (`Bptdbr`) and close integrated issues. |
| **TD-02** | Non-atomic count-then-insert on `BR-06` cap | Two concurrent requests at count `2` could race past `>= 3`. | Low | Wrap count + insert in a `Serializable` transaction or borrower row lock. |
| **TD-03** | E2E cleanup runs in `afterEach` | Crash before `afterEach` could leave `PENDING` rows for next run. | Medium | Move `cancelAllPendingRequests` to global `beforeEach` or run `e2e:cleanup` per spec. |
| **TD-04** | `DEF-S1-04` JWT in `sessionStorage`, no rate limit | Accepted course limitation (`D-21`). | Low | Switch to `HttpOnly; Secure` cookies and add rate limiting before production. |
| **TD-05** | Unused `ADMIN_PASSWORD` & `min-instances=0` | Minor secret clutter and cold-start latency (`L5-F01`, `L5-F05`). | Low | Clean up portal secrets and set `min-instances=1` for production SLA. |

### D.3 Retrospective

1. **What helped?** Writing the revised `F-04` contract, impact table, and `TEST-L7-01..06` before touching `requests.service.ts` kept the production diff to 19 lines with clear red-to-green verification.
2. **What got in the way?** Existing Playwright E2E specs implicitly assumed unbounded `PENDING` requests (failing CI `48971636666`), and Cloud Run migration job `s9bc98308-migrate-xdg92` failed during CD despite zero schema changes.
3. **What would we change next time?** Run full Playwright E2E locally before opening the release PR and add Cloud SQL health checks and clearer failure logging in `deploy/release.sh`.

---

## Appendix — Contributions, Solo Work Disclosure, AI Declaration & Open Items

### Team Contributions & Honest Solo Work Disclosure
- **LEPOUTRE Léo (`69540460045`, `LeoMin13`):** Executed all Lab 7 technical, documentation, testing, metrics, and report assembly work (`L7-1` through `L7-8`) solo. Baptiste was unavailable during this period due to token and time constraints for deliverables; to make completion of the required labs feasible, Léo subscribed to an Antigravity Pro (\$20) account.
- **DUBROEUCQ Baptiste (`69540460002`, `Bptdbr`):** Performed remote PR reviews and merges on GitHub (`#144`, `#147`, `#149`, `#151`, `#153`, `#156`, `#155`, `#158`) so that the author never approved his own PRs and branch protection was respected.

### AI Usage Declaration
- **Tools used:** Antigravity (Gemini) coding assistant.
- **Tasks assisted:** Codebase audit for `BR-06`/`NFR-06`/`assetTag`, drafting change request, impact analysis, revised contracts (`F-04` v1.1, `SRS` v2.2, `System SDS` v2.1), writing `TEST-L7-01..06`, minimal `requests.service.ts` implementation, E2E `afterEach` cleanup helper, metrics extraction/formatting, and report assembly.
- **Human verification:** All tests (`176/176` Vitest, `32/32` Playwright), builds, git diffs, PRs, and GitHub Actions outputs were actually executed and inspected; no test result, metric, or deployment status was fabricated.

### Remaining Items Before Final LEB2 Submission
1. Obtain and record written Instructor/TA approval (name + date) in `docs/labs/lab07/change-request.md` §7.
2. Inspect `s9bc98308-migrate-xdg92` logs, rerun CD run `48973958529` until green, note the new Cloud Run revision, execute the 2 live post-deploy checks (`BR-06` `409 REQUEST_LIMIT_REACHED` + preserved Sprint 1 path), and update verdict from `NOT READY` to `READY`.
