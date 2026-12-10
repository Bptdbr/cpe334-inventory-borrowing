# Requirements Traceability Matrix (Final Delivery — Part C)

**Product:** Equipment Inventory and Borrowing System (Theme 2)  
**Course:** CPE 334, Semester 1/2026  
**Team:** DUBROEUCQ Baptiste [69540460002] and LEPOUTRE Léo [69540460045]  
**Repository:** https://github.com/Bptdbr/cpe334-inventory-borrowing  
**Verified Release:** `v3.0-final` (`846f105cae4434f694825c1c470d89b871f9c79c`, PR `#140` `sprint-3-staging` -> `main`; pre-release parity `v3.0-rc1` at `e7f4e74`)  
**Related Issues:** `S2-03` (`#66`), `S2-15` (`#68`), `S2-17` (`#70`), `S3-02` (`#106`), `S3-19` (`#123`)  
**Version:** 3.0  
**Last updated:** 2026-12-10

This matrix maps 100% of Functional Requirements (`FR-01`–`FR-22`), Business Rules (`BR-01`–`BR-18`), and Non-Functional Requirements (`NFR-01`–`NFR-15`) to features (`F-01`–`F-14`, where `F-14` was consolidated into `F-09` per `D-22` / `CHG-01`), acceptance criteria (`AC-01`–`AC-99`), executed automated tests on `v3.0-final` (`846f105` / `e7f4e74`), NFR measurements, and live GCP Cloud Run verification results. All Sprint 1, Sprint 2, and Sprint 3 requirements and technical-debt items (`DEF-S1-01`, `DEF-S1-02`, `DEF-S1-03`) are **Verified** with zero unverified or open requirement gaps.

**Executed Verification Totals on `v3.0-final` (`846f105` / identical tree `e7f4e74` on 2026-12-10):**
- **Vitest (`npm test`):** **35 test files passed (35)** (`14` unit + `21` integration) — **170 tests passed | 0 failed | 0 skipped** (`24.74s` in GitHub Actions CI Run `#48548789718` on `846f105`; `450.46s` locally)
- **Playwright E2E (`npm run test:e2e`):** **32 passed | 0 failed | 0 skipped** across `12` Chromium E2E specs (`28.4s` in CI Run `#48548789718`; `4.9m` locally, cleaned afterward via `e2e:cleanup`)
- **Offline Deploy Tests (`python -m unittest discover -s deploy/tests`):** **4/4 passed | 0 failed | 0 skipped** (`0.003s` in CI Run `#48548789718`; `0.123s` locally)
- **Total Automated Suite:** **206/206 checks passed | 0 failed | 0 skipped** (`0` matches for `.skip(`, `.only(`, `\bxit\b`, `\bxdescribe\b`, `test.fixme`)
- **Production Build (`npm run build`):** `backend` `tsc` + `frontend` `tsc && vite build` (`49` modules transformed) exited `0`; Docker production build passed in CI Run `#48548789718`
- **Live Cloud Run (`v3.0-final`, Run `#48548789718`):** Service `s9bc98308`, revision `s9bc98308-00013-qzf` (`100%` traffic) at `https://s9bc98308-4d7hbszvwq-as.a.run.app`, immutable digest `asia-southeast1-docker.pkg.dev/cpe-se-course-2026/s9bc98308/s9bc98308@sha256:867b3ccbe24efbd56a6c4d7d44bbedd610b5597ab50eaad964b29100ba55ad29`
- **Live Post-Deployment Smoke & Durability (`S3-18`):** `deploy/smoke_test.py` **4/4 PASS** (`/health`, `/api/ready`, SPA `/`, `GET /api/items` returning `8` items + logout revocation); PostgreSQL accounts and `8` catalog items persisted intact across full container revision replacement (`#48547046795` -> `#48548789718`); warm `/api/ready` latency measured at `51 ms`, `45 ms`, `47 ms`

---

## 1. Functional Requirements Traceability (`FR-01`–`FR-22`)

| Req ID | Feature & Sprint | AC & Planned Tests | Actual Implemented Tests Executed on `v3.0-final` (`846f105`) | Result (`v3.0-final`) | Status |
| --- | --- | --- | --- | --- | --- |
| **FR-01** | `F-01` (S1) | `AC-01..03, 07, 09` / `TEST-03..08, 13..15` | `backend/tests/integration/auth.test.ts` (`TEST-03..08, 13, 14` — `8` tests); `frontend/e2e/auth-shell.spec.ts` (`AC-02`, `TEST-15` — `2` tests) | 8/8 Int + 2/2 E2E PASS | **Verified** |
| **FR-02** | `F-01` (S1) | `AC-05, 09` / `TEST-10, 11, 15` | `backend/tests/integration/auth.test.ts` (`TEST-10, 11`); `frontend/e2e/auth-shell.spec.ts` (`TEST-15`); `backend/tests/integration/restart-persistence.test.ts` (`TEST-43` token revocation across restart) | 3/3 Int + 1/1 E2E PASS | **Verified** |
| **FR-03** | `F-01` (S1) | `AC-04` / `TEST-09` | `backend/tests/integration/auth.test.ts` (`TEST-09`) | 1/1 Int PASS | **Verified** |
| **FR-04** | `F-03` (S1, S3) | `AC-20, 28, 98` / `TEST-31, 32, 45, 168` | `backend/tests/integration/catalog.test.ts` (`TEST-31, 32`); `frontend/e2e/f10-item-lifecycle.spec.ts` (catalog rendering); `frontend/e2e/f13-ui-states.spec.ts` (`TEST-168` / `TEST-45` catalog add/refresh) | 2/2 Int + 2/2 E2E PASS | **Verified** |
| **FR-05** | `F-03` (S1, S3) | `AC-21, 23, 24, 28, 90, 98` / `TEST-33..39, 45, 153, 168` | `backend/tests/integration/catalog.test.ts` (`TEST-33..35, 37..39` + `TEST-36` auth); `backend/tests/integration/item-category.test.ts` (`TEST-153`); `frontend/e2e/f13-ui-states.spec.ts` (`TEST-168` / `TEST-45` Add Item form); `frontend/e2e/f11-categories-f12-summary.spec.ts` (`AC-90`) | 8/8 Int + 2/2 E2E PASS | **Verified** |
| **FR-06** | `F-04` (S1, S3) | `AC-29..36, 98` / `TEST-46..57, 168` | `backend/tests/integration/requests.test.ts` (`TEST-46..49, 51..55` — `8` tests); `backend/tests/integration/database-indexes.test.ts` (`TEST-50`); `frontend/e2e/domain.spec.ts` (`TEST-89`); `frontend/e2e/f13-ui-states.spec.ts` (`TEST-168` / `TEST-57` Request button + duplicate guard) | 9/9 Int + 2/2 E2E PASS | **Verified** |
| **FR-07** | `F-06` (S1) | `AC-47, 48, 54, 55` / `TEST-74..77, 86, 87` | `backend/tests/integration/requests.test.ts` (`TEST-74, 75, 86` — `3` tests); `backend/tests/integration/consultation.test.ts` (`TEST-76, 77` — `2` tests); `frontend/e2e/domain.spec.ts` (`TEST-87`) | 5/5 Int + 1/1 E2E PASS | **Verified** |
| **FR-08** | `F-06` (S1) | `AC-49, 54, 55` / `TEST-78, 88` | `backend/tests/integration/consultation.test.ts` (`TEST-78`); `frontend/e2e/domain.spec.ts` (`TEST-88`) | 1/1 Int + 1/1 E2E PASS | **Verified** |
| **FR-09** | `F-05` (S1) | `AC-37, 45, 46` / `TEST-58, 66, 67, 70..73` | `backend/tests/unit/checkout.service.test.ts` (`3` tests); `backend/tests/integration/checkout.test.ts` (`10` tests); `frontend/e2e/domain.spec.ts` (`TEST-73, 90`); `frontend/e2e/sprint1-continuity.spec.ts` | 3/3 Unit + 10/10 Int + 3/3 E2E PASS | **Verified** |
| **FR-10** | `F-07` (S2) | `AC-56, 62` / `TEST-91, 96, 99..101` | `backend/tests/unit/return.service.test.ts` (`1` test); `backend/tests/integration/return.test.ts` (`9` tests); `frontend/e2e/f07-loan-return.spec.ts` (`TEST-100, 101` — `2` tests) | 1/1 Unit + 9/9 Int + 2/2 E2E PASS | **Verified** |
| **FR-11** | `F-10` (S2) | `AC-77, 80, 84` / `TEST-127, 128, 132, 133, 139, 141` | `backend/tests/unit/item-lifecycle.schema.test.ts` (`2` tests); `backend/tests/integration/item-lifecycle.test.ts` (`12` tests); `frontend/e2e/f10-item-lifecycle.spec.ts` (`5` tests) | 2/2 Unit + 12/12 Int + 5/5 E2E PASS | **Verified** |
| **FR-12** | `F-09` (S2) | `AC-73, 76` / `TEST-118, 119, 125` | `backend/tests/integration/request-reject-cancel.test.ts` (`TEST-118, 119`); `frontend/e2e/f09-request-reject-cancel.spec.ts` (`TEST-125`) | 2/2 Int + 1/1 E2E PASS | **Verified** |
| **FR-13** | `F-08` (S2) | `AC-63..65, 68` / `TEST-102..104, 109` | `backend/tests/integration/due-date-overdue.test.ts` (`TEST-102..104` — `3` tests); `frontend/e2e/f08-due-date-overdue.spec.ts` (`TEST-109`) | 3/3 Int + 1/1 E2E PASS | **Verified** |
| **FR-14** | `F-08` (S2) | `AC-66..68` / `TEST-105..108, 110` | `backend/tests/unit/overdue.test.ts` (`2` tests); `backend/tests/integration/due-date-overdue.test.ts` (`TEST-107, 108`); `frontend/e2e/f08-due-date-overdue.spec.ts` (`TEST-110`) | 2/2 Unit + 2/2 Int + 1/1 E2E PASS | **Verified** |
| **FR-15** | `F-11` (S2-D2, S3) | `AC-85, 86, 89` / `TEST-144..146, 151, 156` | `backend/tests/unit/search-filter.test.ts` (`TEST-156`); `backend/tests/integration/search-filter.test.ts` (`TEST-144..146` — `3` tests); `frontend/e2e/search-filter.spec.ts` (`TEST-151`) | 1/1 Unit + 3/3 Int + 1/1 E2E PASS | **Verified** |
| **FR-16** | `F-12` (S3) | `AC-92..95` / `TEST-158..164` | `backend/tests/unit/inventory-summary.test.ts` (`TEST-163`); `backend/tests/integration/inventory-summary.test.ts` (`TEST-158..162` — `5` tests); `backend/tests/integration/post-sprint1-access-matrix.test.ts`; `frontend/e2e/f12-inventory-summary.spec.ts` (`TEST-164`); `frontend/e2e/f11-categories-f12-summary.spec.ts` (`AC-92, AC-93, AC-95`) | 1/1 Unit + 5/5 Int (+ Matrix) + 2/2 E2E PASS | **Verified** |
| **FR-17** | `F-06` (S1) | `AC-50, 54, 55` / `TEST-79, 80, 88` | `backend/tests/integration/consultation.test.ts` (`TEST-79, 80`); `frontend/e2e/domain.spec.ts` (`TEST-88`) | 2/2 Int + 1/1 E2E PASS | **Verified** |
| **FR-18** | `F-03` (S1, S3) | `AC-25, 26` / `TEST-40..42` | `backend/tests/integration/restart-persistence.test.ts` (`TEST-40, 41, 42` baseline seed + consecutive idempotency run); `backend/tests/integration/seed-password.test.ts` (`TEST-02`) | 2/2 Int PASS (`DEF-S1-01` closed) | **Verified** |
| **FR-19** | `F-09` (S2; supersedes `F-14` per `D-22` / `CHG-01`) | `AC-69, 76` / `TEST-111, 124` | `backend/tests/integration/request-reject-cancel.test.ts` (`TEST-111`); `frontend/e2e/f09-request-reject-cancel.spec.ts` (`TEST-124`) | 1/1 Int + 1/1 E2E PASS (`CHG-01`) | **Verified** |
| **FR-20** | `F-10` (S2) | `AC-79, 82, 84` / `TEST-131, 136, 137, 140, 142` | `backend/tests/integration/item-lifecycle.test.ts` (`TEST-131, 136, 137`); `frontend/e2e/f10-item-lifecycle.spec.ts` (`TEST-140, 142`) | 3/3 Int + 2/2 E2E PASS | **Verified** |
| **FR-21** | `F-11` (S3) | `AC-90` / `TEST-153, 154` | `backend/tests/unit/item-category.schema.test.ts` (`3` tests); `backend/tests/integration/item-category.test.ts` (`TEST-153, 154` — `2` tests); `backend/tests/integration/post-sprint1-access-matrix.test.ts`; `frontend/e2e/f11-categories-f12-summary.spec.ts` (`AC-90`) | 3/3 Unit + 2/2 Int (+ Matrix) + 1/1 E2E PASS | **Verified** |
| **FR-22** | `F-11` (S2-D2, S3) | `AC-87..89` / `TEST-147..150, 152, 157` | `backend/tests/unit/search-filter.test.ts` (`TEST-157`); `backend/tests/integration/search-filter.test.ts` (`TEST-147..150` — `4` tests); `frontend/e2e/search-filter.spec.ts` (`TEST-152`) | 1/1 Unit + 4/4 Int + 1/1 E2E PASS | **Verified** |

---

## 2. Business Rules Traceability (`BR-01`–`BR-18`)

| Rule ID | Feature & Sprint | AC & Planned Tests | Actual Executed Test Files & Cases (`v3.0-final`, `846f105`) | Result (`v3.0-final`) | Status |
| --- | --- | --- | --- | --- | --- |
| **BR-01** | `F-05` (S1) | `AC-42, 43` / `TEST-64, 68` | `backend/tests/integration/database-indexes.test.ts` (`TEST-64` partial unique index); `backend/tests/integration/checkout.test.ts` (`TEST-68`) | 2/2 Int PASS + Unique Index | **Verified** |
| **BR-02** | `F-04, F-05, F-10` (S1/S2) | `AC-30, 41, 82` / `TEST-48, 63, 136, 137` | `requests.test.ts` (`TEST-48`), `checkout.test.ts` (`TEST-63`), `item-lifecycle.test.ts` (`TEST-136, 137`) | 4/4 Int PASS | **Verified** |
| **BR-03** | `F-02, F-06, F-07, F-09..12` (S1–S3) | `AC-11, 12, 49..52, 58, 72, 78, 88, 92, 94` | `access-control.test.ts` (`TEST-23, 24`), `checkout.test.ts` (`TEST-59, 60`), `consultation.test.ts` (`TEST-78, 79`), `return.test.ts` (`TEST-93`), `request-reject-cancel.test.ts` (`TEST-116`), `item-lifecycle.test.ts` (`TEST-129`), `search-filter.test.ts` (`TEST-148`), `inventory-summary.test.ts` (`TEST-158`), `item-category.test.ts` (`TEST-154`), `post-sprint1-access-matrix.test.ts`, `f10-item-lifecycle.spec.ts` (`TEST-143`), `f11-categories-f12-summary.spec.ts` | All S1–S3 Int + Matrix + E2E PASS | **Verified** |
| **BR-04** | `F-02, F-06, F-09, F-11` (S1–S3) | `AC-13, 17, 47, 48, 75, 87` / `TEST-21, 22, 74, 76, 121, 147` | `access-control.test.ts` (`TEST-21/22`), `requests.test.ts` (`TEST-74`), `consultation.test.ts` (`TEST-76`), `request-reject-cancel.test.ts` (`TEST-121`), `search-filter.test.ts` (`TEST-147`), `post-sprint1-access-matrix.test.ts` | 6/6 Int PASS | **Verified** |
| **BR-05** | `F-05` (S1) | `AC-42` / `TEST-68, 69` | `backend/tests/integration/checkout.test.ts` (`TEST-68, 69` concurrent checkouts) | 2/2 Conc PASS | **Verified** |
| **BR-06** | `F-04` (S1) | `AC-31, 32` / `TEST-49..51` | `requests.test.ts` (`TEST-49, 51`), `database-indexes.test.ts` (`TEST-50`) | 3/3 Int PASS | **Verified** |
| **BR-07** | `F-05, F-09` (S1/S2) | `AC-40, 44, 71` / `TEST-62, 65, 115` | `checkout.test.ts` (`TEST-62`), `database-indexes.test.ts` (`TEST-65`), `request-reject-cancel.test.ts` (`TEST-115`) | 3/3 Int PASS (`CHG-01`) | **Verified** |
| **BR-08** | `F-03, F-10, F-11` (S1–S3) | `AC-21, 22, 77, 78, 90` / `TEST-33..36, 127..130, 153, 154` | `catalog.test.ts` (`TEST-33..36`), `item-lifecycle.test.ts` (`TEST-127..130`), `item-category.test.ts` (`TEST-153, 154`), `post-sprint1-access-matrix.test.ts` | 11/11 Int PASS | **Verified** |
| **BR-09** | `F-07` (S2) | `AC-56, 57, 60` / `TEST-91, 92, 97, 99` | `unit/return.service.test.ts` (`1` test), `int/return.test.ts` (`TEST-91, 92, 97`) | 1/1 Unit + 3/3 Int PASS | **Verified** |
| **BR-10** | `F-08, F-12` (S2/S3) | `AC-66, 67, 93` / `TEST-105..108, 159, 163` | `unit/overdue.test.ts` (`2` tests), `int/due-date-overdue.test.ts` (`TEST-107, 108`), `unit/inventory-summary.test.ts` (`TEST-163`), `int/inventory-summary.test.ts` (`TEST-159`) | 3/3 Unit + 3/3 Int PASS | **Verified** |
| **BR-11** | `F-09` (S2) | `AC-73, 74` / `TEST-118, 120` | `backend/tests/integration/request-reject-cancel.test.ts` (`TEST-118, 120`) | 2/2 Int PASS | **Verified** |
| **BR-12** | `F-10` (S2) | `AC-81, 82` / `TEST-134, 136` | `backend/tests/integration/item-lifecycle.test.ts` (`TEST-134, 136`) | 2/2 Int PASS | **Verified** |
| **BR-13** | `F-09, F-05` (S2; supersedes `F-14` per `D-22` / `CHG-01`) | `AC-69, 71` / `TEST-111, 114, 115` | `backend/tests/integration/request-reject-cancel.test.ts` (`TEST-111, 114, 115`) | 3/3 Int PASS (`CHG-01`) | **Verified** |
| **BR-14** | `F-07` (S2) | `AC-61` / `TEST-98` | `backend/tests/integration/return.test.ts` (`TEST-98`), `frontend/e2e/sprint1-continuity.spec.ts` | 1/1 Int + 1/1 E2E PASS | **Verified** |
| **BR-15** | `F-08` (S2) | `AC-63..65` / `TEST-102..104` | `backend/tests/integration/due-date-overdue.test.ts` (`TEST-102..104`) | 3/3 Int PASS | **Verified** |
| **BR-16** | `F-10` (S2) | `AC-81..83` / `TEST-134, 136..138` | `backend/tests/integration/item-lifecycle.test.ts` (`TEST-134, 136..138`) | 4/4 Int + Conc PASS | **Verified** |
| **BR-17** | `F-10` (S2) | `AC-80` / `TEST-132, 133` | `backend/tests/integration/item-lifecycle.test.ts` (`TEST-132, 133`) | 2/2 Int PASS | **Verified** |
| **BR-18** | `F-09` (S2) | `AC-70, 71` / `TEST-112..114, 126` | `unit/request-reject.schema.test.ts` (`1` test), `int/request-reject-cancel.test.ts` (`TEST-113, 114`), `frontend/e2e/f09-request-reject-cancel.spec.ts` (`TEST-126`) | 1/1 Unit + 2/2 Int + 1/1 E2E PASS | **Verified** |

---

## 3. Non-Functional Requirements Traceability (`NFR-01`–`NFR-15`)

| NFR ID | Feature & Sprint | AC / Verification Target | Actual Executed Verification / Measurement (`v3.0-final`, `846f105`) | Result (`v3.0-final`) | Status |
| --- | --- | --- | --- | --- | --- |
| **NFR-01** | `F-02, F-07..12` (S1–S3) | `AC-10..15, 59, 72, 75, 78, 87, 88, 94` | `access-control.test.ts` (`6` tests), `authorization.test.ts` (`8` tests), `auth.test.ts`, `return.test.ts`, `request-reject-cancel.test.ts`, `item-lifecycle.test.ts`, `search-filter.test.ts`, `inventory-summary.test.ts` (`TEST-161, 162`), `item-category.test.ts` (`TEST-154`), `post-sprint1-access-matrix.test.ts` (`6` tests covering `401`/`403`/`404` on all post-S1 endpoints), `f12-inventory-summary.spec.ts`, `f11-categories-f12-summary.spec.ts`, plus Cloud Run smoke test | 100% S1–S3 auth/RBAC/isolation PASS | **Verified** |
| **NFR-02** | `F-01` (S1) | `AC-08` / `TEST-01..03` | `unit/password.test.ts` (`TEST-01`), `int/seed-password.test.ts` (`TEST-02`), `int/auth.test.ts` (`TEST-03`) | 3/3 PASS (`argon2id`, zero plaintext) | **Verified** |
| **NFR-03** | `F-03, SYS-01` (S1, S3) | `AC-27` / `TEST-43, 44`; Cloud SQL durability | `int/restart-persistence.test.ts` (`TEST-40..42`, `TEST-43` real backend stop/restart across items, requests, loans & revoked tokens, `TEST-44` fresh `PrismaClient` reconnect — `3/3` PASS) + Cloud Run cross-redeploy durability across `#48547046795` -> `#48548789718` (`s9bc98308-00013-qzf`: all accounts and `8` catalog items intact) | 3/3 Int + Prod Redeploy Durability PASS (`DEF-S1-01` closed) | **Verified** |
| **NFR-04** | `SYS-01` (S1, L5, S3) | `.env.example`, zero committed secrets, WIF keyless deploy | `.env.example` verified, `unit/config.test.ts` (`2/2 PASS`), repository secret scan clean, CI/CD uses keyless GCP Workload Identity Federation (no long-lived JSON keys committed) | PASS (0 committed secrets) | **Verified** |
| **NFR-05** | `F-02, F-13` (S1, S3) | `AC-16, 97` / `TEST-27, 167` | `unit/error-handler.test.ts` (`4/4` unit `TEST-167`), `int/error-handling.test.ts` (`3/3` tests: malformed JSON `400 INVALID_JSON`, injected unexpected errors across S1–S3 endpoints returning `500 INTERNAL_ERROR` with zero stack/SQL/path leak, unknown `/api/*` returning `404 NOT_FOUND`), `int/authorization.test.ts` (`TEST-27, 28`) | 4/4 Unit + 5/5 Int PASS (0 error leakage) | **Verified** |
| **NFR-06** | `F-01` (S1) | `AC-06` / `TEST-12` | `int/auth.test.ts` (`TEST-12` expired JWT rejected with `401`), `int/authorization.test.ts` (`TEST-17`) | 2/2 Int PASS | **Verified** |
| **NFR-07** | `SYS-02, F-13` (S1–S3) | `AC-62, 68, 76, 84, 89, 95, 98` / `TEST-45, 57, 168, 169` | All `12` Playwright E2E specs (`32/32 PASS`) including `f13-ui-states.spec.ts` (`TEST-168` covering `TEST-45` Add Item form & `TEST-57` Request button + duplicate check; `TEST-169` loading, empty, and error states with Retry recovery across screens) and `f12-inventory-summary.spec.ts` (`TEST-164` retry state) | 32/32 E2E PASS (`DEF-S1-02` closed) | **Verified** |
| **NFR-08** | `SYS-01` (S1–S3) | Full traceability & documentation parity | Matrix updated to `v3.0` (`S3-19` `#123`) directly from `v3.0-final` (`846f105`) test executions and Cloud Run deployment Run `#48548789718`; aligned with `docs/srs.md` v2.1, `docs/features.md` v2.1, `docs/system-sds.md` v2.0, `docs/change-register.md` v2.0 (`S3-15` `#119`) | 100% FR/BR/NFR mapped & verified (2026-12-10) | **Verified** |
| **NFR-09** | `F-11` (S3) | `AC-91` / `TEST-155` (`< 500 ms` on 500 items + warm Cloud Run check) | `unit/catalog-pagination.schema.test.ts` (`3/3` PASS); `int/catalog-performance.test.ts` (`2/2` PASS: verifies PostgreSQL non-unique indexes on `items(name)`, `items(status)`, `items(category)` and measures 500-item `GET /api/items` unpaginated, filtered, and paginated `?page=2&pageSize=20` completing in `< 500 ms` with `total`/`totalPages` & `422` validation); warm Cloud Run `/api/ready` measured at `51 ms`, `45 ms`, `47 ms` (`S3-18`, `< 500 ms`) | 3/3 Unit + 2/2 Int + Live Latency PASS (`< 500 ms`) | **Verified** |
| **NFR-10** | `SYS-01` (S1, L5, S3) | Clean TypeScript/Vite build, offline deploy checks, Docker image | `npm run build` exit `0` (`backend` `tsc` + `frontend` `tsc && vite build`, `49` Vite modules), `deploy/tests` `4/4 PASS`, Docker production image built and verified in CI Run `#48548789718` | PASS | **Verified** |
| **NFR-11** | `F-13` (S3) | `AC-96` / `TEST-165, 166` (WCAG 2.1 AA) | `frontend/e2e/f13-accessibility.spec.ts` (`2/2 PASS`: `TEST-165` verifies all CSS foreground/background text and badge pairs satisfy WCAG 2.1 AA `>= 4.5:1`; `TEST-166` verifies every visible form control has a visible `<label>` including `Due days` and every status badge renders text across all domain screens) | 2/2 E2E PASS (WCAG 2.1 AA) | **Verified** |
| **NFR-12** | `SYS-01, F-13` (S1–S3) | `AC-99` / `TEST-170` (`0` failed, `0` skipped, backward-compat API) | Full regression on `v3.0-final` (`846f105` / `e7f4e74`): Vitest `35/35` files `170/170` PASS + Playwright `32/32` PASS (`sprint1-continuity.spec.ts` included) + `deploy/tests` `4/4` PASS; `0` `.skip`/`.only`/`fixme`; unpaginated `GET /api/items` array compatibility verified in `TEST-155` | 206/206 PASS (`0` failed, `0` skipped) | **Verified** |
| **NFR-13** | `F-07, F-09, F-10, F-05` (S1/S2) | `AC-42, 60, 75, 83` / `TEST-68, 69, 97, 123, 138` | Real PostgreSQL `Promise.all` concurrency tests in `int/checkout.test.ts` (`TEST-68, 69`), `int/return.test.ts` (`TEST-97`), `int/request-reject-cancel.test.ts` (`TEST-123`), `int/item-lifecycle.test.ts` (`TEST-138`) | 5/5 Conc Int PASS | **Verified** |
| **NFR-14** | `F-08, F-12` (S2/S3) | `AC-66, 93` / `TEST-105, 106, 163` (`Clock` injection) | `unit/overdue.test.ts` (`2/2` PASS) & `unit/inventory-summary.test.ts` (`TEST-163` `1/1` PASS) deterministic boundary evaluation without `sleep` | 3/3 Unit PASS | **Verified** |
| **NFR-15** | `SYS-01` (S1–S3) | Deployed digest == Git tag == CI run == revision | Annotated Git tag `v3.0-final` (`846f105cae4434f694825c1c470d89b871f9c79c`) == Artifact Registry digest `asia-southeast1-docker.pkg.dev/cpe-se-course-2026/s9bc98308/s9bc98308@sha256:867b3ccbe24efbd56a6c4d7d44bbedd610b5597ab50eaad964b29100ba55ad29` == Cloud Run `s9bc98308` revision `s9bc98308-00013-qzf` (`100%` traffic) == GitHub Actions CD Run `#48548789718` (`deploy/smoke_test.py` `4/4` PASS) | Exact provenance parity verified | **Verified** |

---

## 4. Technical Debt Closure & Historical Contract Notes

| Gap / Defect ID | Scope | Original Gap (`v2.0-sprint2`) | Resolution on `v3.0-final` (`846f105`) | Status |
| --- | --- | --- | --- | --- |
| **G-12 / DEF-S1-02** | `F-03, F-04, F-13` | Add-Item form (`TEST-45`), Request button (`TEST-57`), and Retry error recovery (`TEST-168, 169`) lacked automated E2E specs | Implemented shared error/empty/loading/retry states and automated E2E specs in `frontend/e2e/f13-ui-states.spec.ts` (`S3-10`, PR `#134`) | **Resolved** |
| **G-13 / DEF-S1-01** | `F-03, SYS-01` | Automated Vitest seed repeatability (`TEST-40..42`) and backend restart persistence (`TEST-43, 44`) not automated | Added `backend/tests/integration/restart-persistence.test.ts` (`3/3 PASS`, real process restart + `PrismaClient` reconnect, `S3-11`, PR `#135`) + Cloud Run redeploy durability verified (`S3-18`) | **Resolved** |
| **G-14** | `F-11..F-13` | `FR-21` (categories), `NFR-09` (`< 500 ms` benchmark + pagination), `FR-16` (`F-12` summary), `NFR-11` (WCAG AA), `NFR-05` (`400`/`500` error audit), and post-S1 RBAC matrix were contract-specified only | Implemented & verified across `S3-04`..`S3-09`, `S3-12`, `S3-13` (PRs `#128`–`#133`, `#136`, `#137`) and validated on `v3.0-final` (Run `#48548789718`) | **Resolved** |
| **DEF-S1-03** | `package.json`, `README.md` | Root DB scripts and README lacked consolidated Sprint 3 operational & `F-01`–`F-14` documentation | Resolved in `README.md` (`S3-14`, PR `#138`) with full env/seed/Docker/test/role documentation | **Resolved** |
| **G-15** | `docs/sprints/sprint-2/F-07-item-return.md` | Pre-implementation Sprint 2 contract header cites `BR-13` for re-borrowability instead of `BR-14` | Non-blocking historical documentation variance in frozen pre-implementation contract; canonical `docs/srs.md` v2.1 and `docs/features.md` v2.1 enforce `BR-14` (`TEST-98` passes) | **Documented (Non-Blocking)** |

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
| 3.0 | 2026-12-10 | `S3-19` (#123) Final Delivery Part C traceability matrix for `v3.0-final` (`846f105`): updated 100% of `FR-01`–`FR-22`, `BR-01`–`BR-18`, and `NFR-01`–`NFR-15` rows to **Verified** with executed Vitest (`35/35` files, `170/170`), Playwright (`32/32`), deploy tests (`4/4`), NFR-09/NFR-11/NFR-05/NFR-03/NFR-15 evidence, CI Run `#48548789718`, Cloud Run revision `s9bc98308-00013-qzf`, and closure of `DEF-S1-01..03` | Baptiste |
