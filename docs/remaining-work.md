# Remaining Work Plan and Release Readiness Review

| Field | Value |
|---|---|
| Document | `docs/remaining-work.md` (Issue S2-16, Deliverable 2 Parts C and E) |
| Version / date | v1.1, 2026-12-07 |
| Authors | Léo (LeoMin13), reviewed by Baptiste (Bptdbr) |
| Assessed baseline | Tag `v2.0-sprint2` -> commit `8b1c23d851b0f61771d72792ee1933080aa50e9a` on `main` |
| Previous release | Tag `v1.0-sprint1` -> commit `f5475dd` |
| Final delivery target | 13 December 2026 (Final Delivery, 100 points) |

Status vocabulary used below: **planned**, **in progress**, **implemented**, **tested** (automated tests executed and passing on the stated commit), **accepted** (merged to `main` in a tagged release). "Pending" never means "done".

---

## 1. Release readiness review (Part E)

### 1.1 Candidate identification

| Item | Value |
|---|---|
| Tag / commit | `v2.0-sprint2` / `8b1c23d` (merge of PR #101, `sprint-2-staging` -> `main`, 2026-12-06) |
| Scope of the release | Sprint 2 (F-07, F-08, F-09, F-10) + early Sprint 3 (F-11 search and filtering, partial) |
| Deployed URL | https://s9bc98308-4d7hbszvwq-as.a.run.app |
| Deployed image digest | `asia-southeast1-docker.pkg.dev/cpe-se-course-2026/s9bc98308/s9bc98308@sha256:9224cd74db046c1f67fced1170411e6fe96aedac63fd6599cccddeb74063a61e` |
| CI/CD run | https://github.com/Bptdbr/cpe334-inventory-borrowing/actions/runs/47677020313 (`CD Deployment Pipeline`: CI gate `test-and-docker` = success, `Deploy to Cloud Run` = success) |
| Deployed version = tag = commit = CI run | Yes (all reference `8b1c23d`) |

### 1.2 Build and automated test evidence (tested commit `8b1c23d`)

Command: `npm test && npm run test:e2e && npm run e2e:cleanup --workspace=backend`

| Suite | Files | Passed | Failed | Skipped |
|---|---|---|---|---|
| Vitest (backend: unit + API/DB integration) | 25 | 138 | 0 | 0 |
| Playwright (frontend E2E) | 8 specs | 25 | 0 | 0 |
| **Total** | | **163** | **0** | **0** |

Playwright specs executed: `auth-shell`, `domain`, `f07-loan-return`, `f08-due-date-overdue`, `f09-request-reject-cancel`, `f10-item-lifecycle`, `search-filter`, `sprint1-continuity` (regression check of the original Sprint 1 journey). E2E cleanup removed the `E2E-*` test data. A textual search found no skipped or disabled tests.

### 1.3 Post-deployment check (`deploy/smoke_test.py` on the deployed URL)

| Check | Result |
|---|---|
| Liveness `/health` | PASS |
| Readiness `/api/ready` | PASS |
| SPA served at `/` | PASS |
| Auth and catalog workflow | PASS |

### 1.4 Readiness criteria

| Criterion | Status | Evidence / note |
|---|---|---|
| All Sprint 2 features integrated on `main` | Met | Tag message `v2.0-sprint2`; E2E specs for F-07..F-10 passing; Sprint 2 tests reviewed and approved by the team |
| Sprint 1 journey still works | Met | `sprint1-continuity.spec.ts` passing |
| Authentication, permissions, ownership after new features | Met (automated) | Vitest + E2E suites, 0 failures |
| At least one Sprint 3 workflow implemented and tested | Met | F-11: FR-15 and FR-22 (unit, integration and E2E search-filter tests) |
| Deployed on GCP, matched to tag/CI | Met | Section 1.1 |
| Post-deployment critical journey | Met | Section 1.3 |
| Docker, env vars, migrations, README current | Largely met | README refresh tracked in RW-10 (DEF-S1-03) |
| Traceability matrix shows executed results | Not yet met | `docs/traceability.md` v2.2 still lists Sprint 2 rows as "Pending"; update tracked in RW-02, RW-03 |
| All planned features complete | Not met (expected) | F-12 and F-13 have contracts only; F-11 is partial. Tracked in RW-05..RW-08 |

### 1.5 Known failures, skips, defects and debt

- Failed tests: none. Skipped tests: none.
- Open defects/debt from `docs/change-register.md`: DEF-S1-01 (no automated restart-persistence test for FR-18 / NFR-03; manual check only), DEF-S1-02 (Sprint 1 UI-state gaps G-09, G-12, G-14 / NFR-07), DEF-S1-03 (README gaps).
- Accepted items: DEF-S1-04, L5-F01..L5-F05. Resolved: CHG-01..CHG-03, L5-F06, L6-01 (no defects found in cross-team UAT).
- Documentation debt: traceability matrix statuses not yet updated to the executed results (see above).

---

## 2. Status of Sprint 2 and Sprint 3 features

| Feature | Requirements | Status at `8b1c23d` | Gap to close |
|---|---|---|---|
| F-07 Item return | FR-10, BR-09, BR-14 | Implemented, tested, accepted (`v2.0-sprint2`) | Matrix status update (RW-02) |
| F-08 Due date and overdue status | FR-13, FR-14, BR-10, BR-15 | Implemented, tested, accepted | Matrix status update (RW-02) |
| F-09 Request cancellation / rejection | FR-12, FR-19, BR-11, BR-13, BR-18 | Implemented, tested, accepted | Matrix status update (RW-03) |
| F-10 Item maintenance and lifecycle | FR-11, FR-20, BR-12, BR-16, BR-17 | Implemented, tested, accepted | Matrix status update (RW-03) |
| F-14 Request approval and rejection | FR-19, BR-13 | Accepted (tests reviewed and approved by the team) | Matrix status update (RW-03) |
| F-11 Catalog search, categories, filtering | FR-15, FR-21, FR-22, NFR-09 | **In progress**: FR-15 and FR-22 implemented and tested; FR-21 (categories, AC-90) and NFR-09 (performance, AC-91) not yet implemented | RW-06 |
| F-12 Inventory summary and overdue report | FR-16 | **Planned**: contract only (`docs/sprints/sprint-3/F-12-inventory-summary.md`), no code or tests | RW-05 |
| F-13 Hardening and accessibility | NFR-05 (AC-97), NFR-07 (AC-98), NFR-11 (AC-96), NFR-12 (AC-99) | **Planned**: contract only, no dedicated code or tests | RW-07, RW-08 |

---

## 3. Remaining work table

Owners: **Léo** (LeoMin13), **Baptiste** (Bptdbr). Every item gets a GitHub Issue (RW-01). Contract-first and TDD rules apply to all code items (tests committed and run red before implementation).

| ID | Feature / defect | Current status | Remaining action | Owner; target date |
|---|---|---|---|---|
| RW-01 | Process setup | No `sprint-3-staging` branch; only Issue #70 open | Create `sprint-3-staging` from `main` and protect it; create one Issue per RW item with labels; update board | Léo; 7 Dec |
| RW-02 | Traceability (Part D), Léo's rows | v2.2 lists F-07 and F-08 rows as "Pending" | Update to v2.3 with executed results on commit `8b1c23d` for F-07, F-08, NFR-12 and NFR-15 (smoke test evidence) | Léo; 7 Dec |
| RW-03 | Traceability (Part D), Baptiste's rows | F-09, F-10, F-11 and F-14 rows "Pending" | Same update for F-09, F-10, F-14 and F-11; keep F-11 partial status explicit | Baptiste; 8 Dec (after RW-02 is merged) |
| RW-04 | S2-17 PDF for Deliverable 2 (Issue #70) | Open | Assemble the PDF from `docs/`, evidence and this plan; both students' contributions; AI-use declaration | Baptiste (Léo supplies and reviews evidence); 8 Dec |
| RW-05 | F-12 Inventory summary (FR-16; AC-92..95; TEST-158..164) | Contract only | TDD: summary endpoint (available / on loan / overdue, custodian scope), UI, integration tests, one E2E journey | Léo; 8-10 Dec |
| RW-06 | F-11 remainder (FR-21 AC-90, TEST-153/154; NFR-09 AC-91, TEST-155) | FR-15/FR-22 done; categories and performance check not implemented | TDD: categories (migration on `items`) + filter, UI, performance test with measured target | Baptiste; 8-10 Dec |
| RW-07 | F-13 part A: accessibility and UI states (NFR-11 AC-96 TEST-165/166; NFR-07 AC-98 TEST-168/169; DEF-S1-02) | Contract only | Loading/empty/error states and accessibility fixes, with tests | Léo; 10-11 Dec |
| RW-08 | F-13 part B: error handling and final regression (NFR-05 AC-97 TEST-167; NFR-12 AC-99 TEST-170) | Contract only | Safe error responses for new endpoints, final regression test | Baptiste; 10-11 Dec |
| RW-09 | DEF-S1-01: automated restart-persistence test (FR-18, NFR-03; AC-25..27; TEST-40..44) | Manual check only | Add an automated integration test; update matrix | Léo; 9 Dec |
| RW-10 | DEF-S1-03: README (SYS-01, NFR-04) | Remaining | Re-read the register entry, then update README (setup, env names, Docker, migrations, seed, test commands) | Baptiste; 11 Dec |
| RW-11 | Sprint 3 integration | Not started | Merge reviewed feature PRs into `sprint-3-staging`; run full Vitest + Playwright; verify every Sprint 3 AC | Léo; 11 Dec |
| RW-12 | Final release | Not started | PR `sprint-3-staging` -> `main` (reviewed by Baptiste), tag the final release, CI/CD deploy, run `smoke_test.py`, record commit/run/digest | Léo; 12 Dec |
| RW-13 | Final traceability (all FR/BR/NFR with executed results) | v2.2 | Final matrix with actual tests and results on the final commit; list any gaps | Baptiste; 12 Dec |
| RW-14 | Demo video (max 10 min, both students) | Not started | Record live workflows, one rejected case, one access case, brief architecture, test/CI and one requirement-to-test chain | Léo + Baptiste; 12 Dec |
| RW-15 | Final PDF report and one-page release summary | Not started | Assemble and submit on LEB2 | Baptiste (Léo reviews); 12 Dec evening, 13 Dec as buffer |

### Dependencies

- RW-01 blocks RW-05..RW-08 (feature branches start from `sprint-3-staging`).
- RW-02 before RW-03 (same file, avoid merge conflicts), both before RW-04 and RW-13.
- RW-05..RW-10 before RW-11; RW-11 before RW-12; RW-12 before RW-14 and RW-15.
- Migration ownership stays as in Sprint 2: Baptiste owns `items` and `loan_requests` (RW-06), Léo owns `loans`. RW-05 is expected to need no migration (derived counts); confirm in its contract.

---

## 4. Dated plan (7-13 December 2026)

Both students are available at any time during the period.

| Day | Léo | Baptiste |
|---|---|---|
| Mon 7 Dec | RW-01, RW-02 | Review this plan; start RW-04 |
| Tue 8 Dec | RW-05 contract check + failing tests (TDD red) | RW-03, RW-04 (submit D2 PDF); RW-06 tests (red) |
| Wed 9 Dec | RW-05 backend green; RW-09 | RW-06 backend green |
| Thu 10 Dec | RW-05 UI + E2E; start RW-07 | RW-06 UI + performance test; start RW-08 |
| Fri 11 Dec | RW-07, RW-11 (integration, full suite) | RW-08, RW-10 |
| Sat 12 Dec | RW-12 (release, deploy, smoke test), RW-14 | RW-13, RW-14, RW-15 draft |
| Sun 13 Dec | Buffer: fixes, final check, submit RW-15 before 23:59 | Buffer: PDF corrections |

Main workflows are finished by Friday 11 December; Saturday and Sunday are reserved for release, evidence and submission.

---

## 5. Risks, assumptions and open questions

### 5.1 Open question

1. **UAT re-test for the Final**: L6-01 closed with no defects. Confirm whether the instructor expects an additional partner re-test of the final release.

### 5.2 Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| F-12 and F-13 have no code yet and time is short | Incomplete Sprint 3 | Deliver the smallest vertical slice of F-12 first (three counts + overdue list). If F-13 must shrink, record an approved scope revision (CHG entry) and cut UI polish, never contracts or tests |
| Merge conflicts on the traceability file | Delays | RW-02 merged before RW-03; small PRs |
| E2E data pollution or flaky runs | False failures | Keep `e2e:cleanup` in the run command; fix flaky tests, never skip them |
| Release or deployment problems on 12 Dec | Missed deadline | Rehearse with `sprint-3-staging` on 11 Dec; keep Sunday as buffer |
| Documents drifting from code | Lost Part D points | Update the matrix as each feature merges, not at the end |

### 5.3 Assumptions

- The calendar is shifted from the official schedule (the `v2.0-sprint2` tag was created on 6 December); the final delivery date of 13 December is unchanged.
- The PR for this document targets `sprint-3-staging` (created in RW-01). If that branch is not created, use the base your team agrees on, never `main` by default.
