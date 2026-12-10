# Remaining Work Plan and Release Readiness Review

| Field | Value |
|---|---|
| Document | `docs/remaining-work.md` (Issue S2-16, Deliverable 2 Parts C and E) |
| Version / date | v1.2, 2026-12-07 |
| Authors | Léo (LeoMin13), reviewed by Baptiste (Bptdbr) |
| Assessed baseline | Tag `v2.0-sprint2` -> commit `8b1c23d851b0f61771d72792ee1933080aa50e9a` on `main` |
| Previous release | Tag `v1.0-sprint1` -> commit `f5475dd` |
| Final delivery target | 13 December 2026 (Final Delivery, 100 points; demo video max 4 minutes) |

Status vocabulary: **planned**, **in progress**, **implemented**, **tested** (automated tests executed and passing on the stated commit), **accepted** (merged to `main` in a tagged release). "Pending" never means "done".

---

## 1. Release readiness review (Part E)

### 1.1 Candidate identification

| Item | Value |
|---|---|
| Tag / commit | `v2.0-sprint2` / `8b1c23d` (merge of PR #101, `sprint-2-staging` -> `main`, 2026-12-06) |
| Scope | Sprint 2 (F-07, F-08, F-09, F-10, F-14) + early Sprint 3 (F-11 search and filtering, partial) |
| Deployed URL | https://s9bc98308-4d7hbszvwq-as.a.run.app |
| Image digest | `asia-southeast1-docker.pkg.dev/cpe-se-course-2026/s9bc98308/s9bc98308@sha256:9224cd74db046c1f67fced1170411e6fe96aedac63fd6599cccddeb74063a61e` |
| CI/CD run | https://github.com/Bptdbr/cpe334-inventory-borrowing/actions/runs/47677020313 (CI gate `test-and-docker` = success, `Deploy to Cloud Run` = success) |
| Deployed version = tag = commit = CI run | Yes (all reference `8b1c23d`) |

### 1.2 Build and automated test evidence (tested commit `8b1c23d`)

Command: `npm test && npm run test:e2e && npm run e2e:cleanup --workspace=backend`

| Suite | Files | Passed | Failed | Skipped |
|---|---|---|---|---|
| Vitest (backend: unit + API/DB integration) | 25 | 138 | 0 | 0 |
| Playwright (frontend E2E) | 8 specs | 25 | 0 | 0 |
| **Total** | | **163** | **0** | **0** |

Playwright specs: `auth-shell`, `domain`, `f07-loan-return`, `f08-due-date-overdue`, `f09-request-reject-cancel`, `f10-item-lifecycle`, `search-filter`, `sprint1-continuity` (regression of the original Sprint 1 journey). E2E cleanup removed the `E2E-*` data. A textual search found no skipped or disabled tests.

### 1.3 Post-deployment check (`deploy/smoke_test.py`)

| Check | Result |
|---|---|
| Liveness `/health` | PASS |
| Readiness `/api/ready` | PASS |
| SPA served at `/` | PASS |
| Auth and catalog workflow | PASS |

### 1.4 Readiness criteria

| Criterion | Status | Evidence / note |
|---|---|---|
| All Sprint 2 features integrated on `main` | Met | Tag message; E2E specs F-07..F-10 passing; tests reviewed and approved by the team |
| Sprint 1 journey still works | Met | `sprint1-continuity.spec.ts` passing |
| Authentication, permissions, ownership after new features | Met (automated) | Vitest + E2E, 0 failures |
| At least one Sprint 3 workflow implemented and tested | Met | F-11: FR-15 and FR-22 (unit, integration, E2E) |
| Deployed on GCP, matched to tag/CI | Met | Section 1.1 |
| Post-deployment critical journey | Met | Section 1.3 |
| Traceability shows executed results | Not yet met | `docs/traceability.md` v2.2 lists Sprint 2 rows as "Pending"; fixed by S3-02 |
| README current | Largely met | Final refresh in S3-14 |
| All planned features complete | Not met (expected) | F-12 and F-13 contract only; F-11 partial; see Section 3 |

### 1.5 Known failures, skips, defects and debt

- Failed tests: none. Skipped tests: none.
- Open from `docs/change-register.md`: DEF-S1-01 (no automated restart-persistence test for FR-18 / NFR-03), DEF-S1-02 (Sprint 1 UI-state gaps G-09, G-12, G-14 / NFR-07), DEF-S1-03 (README gaps).
- Accepted: DEF-S1-04, L5-F01..L5-F05. Resolved: CHG-01..CHG-03, L5-F06, L6-01 (no defects in cross-team UAT).

---

## 2. Status of features

| Feature | Requirements | Status at `8b1c23d` | Gap / Issue |
|---|---|---|---|
| F-07 Item return | FR-10, BR-09, BR-14 | Implemented, tested, accepted | Matrix update (S3-02) |
| F-08 Due date and overdue | FR-13, FR-14, BR-10, BR-15 | Implemented, tested, accepted | Matrix update (S3-02) |
| F-09 Request cancellation / rejection | FR-12, FR-19, BR-11, BR-13, BR-18 | Implemented, tested, accepted | Matrix update (S3-02) |
| F-10 Item maintenance and lifecycle | FR-11, FR-20, BR-12, BR-16, BR-17 | Implemented, tested, accepted | Matrix update (S3-02) |
| F-14 Request approval and rejection | FR-19, BR-13 | Accepted (tests reviewed and approved) | Matrix update (S3-02) |
| F-11 Search, categories, filtering | FR-15, FR-21, FR-22, NFR-09 | **In progress**: FR-15 and FR-22 tested; FR-21 (AC-90) and NFR-09 (AC-91) not implemented | S3-04, S3-05 |
| F-12 Inventory summary | FR-16 | **Planned**: contract only | S3-06, S3-07 |
| F-13 Hardening and accessibility | NFR-05, NFR-07, NFR-11, NFR-12 | **Planned**: contract only | S3-08, S3-09, S3-10, S3-17 |

---

## 3. Remaining work table (Sprint 3)

Owners: **Léo** (LeoMin13) takes all feature code and migrations; **Baptiste** (Bptdbr) takes documents, evidence, and test/backend Issues. TDD applies to every code Issue (tests committed and run red before implementation). Base branch for all PRs: `sprint-3-staging`.

| Issue | Feature / defect | Current status | Remaining action | Owner; target |
|---|---|---|---|---|
| S3-01 | Process setup | No `sprint-3-staging` | Create and protect branch; create Issues, labels, board | Léo; 7 Dec |
| S3-02 | Traceability v2.3 | Sprint 1-2 rows "Pending" | Executed results on `8b1c23d` (incl. NFR-12, NFR-15) | Baptiste; 7 Dec |
| S3-03 | Contracts F-11..F-13 | Written (v1.0) | Review, revise if needed, keep history visible | Baptiste; 8 Dec |
| S3-04 | F-11 categories (FR-21, AC-90, TEST-153/154) | Not implemented | Migration `items.category`, assignment, `?category=` filter, UI | Léo; 8 Dec |
| S3-05 | F-11 performance (NFR-09, AC-91, TEST-155) | Not implemented | Indexes, 500-item timed test < 500 ms, pagination | Léo; 10 Dec |
| S3-06 | F-12 backend (FR-16, AC-92..94, TEST-158..162) | Contract only | `GET /api/inventory/summary`, custodian scope | Léo; 9 Dec |
| S3-07 | F-12 UI (AC-95, TEST-163/164) | Contract only | `/manage/summary` with loading/empty/error states | Léo; 9 Dec |
| S3-08 | F-13 accessibility (NFR-11, AC-96, TEST-165/166) | Contract only | WCAG AA contrast, visible labels | Léo; 10 Dec |
| S3-09 | F-13 errors (NFR-05, AC-97, TEST-167) | Contract only | Uniform errors without stack traces on all endpoints | Baptiste; 8 Dec |
| S3-10 | F-13 UI states (NFR-07, AC-98, DEF-S1-02, TEST-168/169) | Contract only | Add item form, Request button, retry states, E2E | Léo; 11 Dec |
| S3-11 | DEF-S1-01 (FR-18, NFR-03, TEST-40..44) | Manual check only | Automated restart-persistence test | Baptiste; 8 Dec |
| S3-12 | E2E for F-11 categories and F-12 | Not started | Write E2E from contracts, run on integration | Baptiste; 10 Dec |
| S3-13 | Access matrix tests (NFR-01, BR-03, BR-04) | Partial | 401/403/other-user tests on every endpoint added after Sprint 1 | Baptiste; 9 Dec |
| S3-14 | DEF-S1-03 README | Remaining | Setup, env names, Docker, migrations, seed, commands, roles F-01..F-13, limits | Baptiste; 10 Dec |
| S3-15 | Final documents | Partly stale | SRS, features, system SDS, change register match the final release | Baptiste; 11 Dec |
| S3-16 | Independent UAT and re-test | L6-01 closed, no defects | Hand Lab 6 cases to the partner team on the RC; fix accepted defects; re-test | Léo (Baptiste records results); 11-12 Dec |
| S3-17 | Integration and release candidate (AC-99, TEST-170) | Not started | Merge PRs, full Vitest + Playwright, verify all AC, tag `v3.0-rc1`, deploy | Léo; 11 Dec |
| S3-18 | Final release | Not started | PR `sprint-3-staging` -> `main`, tag `v3.0-final`, CI/CD, smoke test, durability check after restart | Léo; 12 Dec |
| S3-19 | Final traceability | v2.3 | All FR/BR/NFR with actual test, result and final commit; NFR checks against targets | Baptiste; 12 Dec |
| S3-20 | Demo video (max 4 min) | Not started | YouTube unlisted link; deployed version, one workflow, one rule, one rejection; both present | Léo + Baptiste; 12 Dec |
| S3-21 | Final PDF (Parts A-E) | Not started | Assemble and submit on LEB2 | Baptiste (Léo supplies evidence); 12-13 Dec |

### Dependencies

- S3-01 first (feature branches start from `sprint-3-staging`).
- S3-04 before S3-05 (same migration area, both owned by Léo); S3-06 before S3-07; S3-07 and S3-08 before S3-10.
- S3-04..S3-13 before S3-17; S3-17 before S3-16 and S3-18; S3-18 before S3-19, S3-20, S3-21.
- Léo owns all migrations in Sprint 3, so there are no migration conflicts.

---

## 4. Dated plan (7-13 December 2026)

Both students are available at any time.

| Day | Léo | Baptiste |
|---|---|---|
| Mon 7 | S3-01, start S3-04 | S3-02, S3-03 |
| Tue 8 | S3-04, start S3-06 | S3-09, S3-11 |
| Wed 9 | S3-06, S3-07 | S3-13, start S3-12 |
| Thu 10 | S3-05, S3-08 | S3-12, S3-14 |
| Fri 11 | S3-10, **S3-17 (RC)**, hand UAT to partner | S3-15, video script |
| Sat 12 | S3-18 (final release), S3-16 fixes, S3-20 | S3-19, S3-20, S3-21 |
| Sun 13 | Buffer, submit before 23:59 | Buffer, PDF fixes |

Main workflows are finished by Friday 11 December; the weekend is reserved for release, evidence and submission.

---

## 5. Risks, assumptions and open question

### 5.1 Open question

1. **Partner availability**: the partner team must run UAT on the RC on 11-12 December. Confirm this with them now.

### 5.2 Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| F-12 and F-13 have no code yet; time is short | Incomplete Sprint 3 | Smallest F-12 slice first (counts + overdue list). If F-13 must shrink, record an approved scope revision and cut UI polish, never contracts or tests |
| Late integration | Missed deadline | RC on 11 Dec, final release on 12 Dec, Sunday as buffer |
| Flaky E2E or data pollution | False failures | Keep `e2e:cleanup` in the run command; fix flaky tests, never skip |
| Documents drifting from code | Lost Part C points | Update the matrix as each feature merges |
| Both students must understand all code | Team assessment | Baptiste writes tests and backend Issues; both review every PR with a specific remark |

### 5.3 Assumptions

- The calendar is shifted from the official schedule; the final delivery date of 13 December is unchanged.
- PRs target `sprint-3-staging`, never `main` by default.
