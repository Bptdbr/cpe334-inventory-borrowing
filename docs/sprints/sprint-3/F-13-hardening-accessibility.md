# Feature Contract F-13: Hardening, Error Handling, and Accessibility

**Product:** Equipment Inventory and Borrowing System (Theme 2), CPE 334, Semester 1/2026  
**Related Issue:** S2-06, S3-03 (#107)  
**Feature:** F-13 Hardening and accessibility  
**Requirements:** NFR-05, NFR-07, NFR-11, NFR-12 (supports NFR-01, NFR-08)  
**Decisions:** D-07, D-21, D-27, D-32  
**Version:** 1.1 (reviewed in `S3-03` before `S3-08` / `S3-09` / `S3-10` implementation)  
**Last updated:** 2026-12-10  
**Author:** Léo (ID 69540460045)  

This contract defines the acceptance criteria (`AC-96` to `AC-99`) and software test specification (`TEST-165` to `TEST-170`) for **F-13: Hardening and accessibility**, scheduled for completion by final Sprint 3 delivery (13 Dec).

---

## 1. Objective and scope

Feature F-13 hardens the full-stack application for production readiness and usability: consistent plain-language error handling, complete loading/empty/error UI coverage, WCAG 2.1 AA contrast compliance, and full automated regression verification across Sprint 1, Sprint 2, and Sprint 3 journeys.

| In scope (Sprint 3 — due 13 Dec) | Out of scope |
|---|---|
| WCAG 2.1 AA contrast audit (`>= 4.5:1` normal text, `>= 3:1` large text/UI controls) (`NFR-11`) | Complete visual redesign |
| Automated error-handling and no-leakage audit across all S1/S2/S3 endpoints (`NFR-05`) | Load/stress testing beyond `NFR-09` |
| Missing E2E state coverage from Sprint 1 (`DEF-S1-02`: Add item form, Request button, loading/empty states) (`NFR-07`) | Third-party screen-reader certification |
| Full regression suite verification (`NFR-12`) | |

**Dependencies:** All features `F-01` through `F-12`.

---

## 2. Workflow and verification approach

1. **Contrast & accessibility pass (`NFR-11`, `S3-08`, `D-32`):** Audit CSS palette tokens in `frontend/src/index.css` (primary/secondary/danger buttons, muted text, navbar links, badges `AVAILABLE`, `ON_LOAN`, `MAINTENANCE`, `RETIRED`, `PENDING`, `FULFILLED`, `REJECTED`, `CANCELLED`, `ACTIVE`, `RETURNED`, `OVERDUE`, and error/success/warning banners) with an automated WCAG 2.1 AA contrast check (`>= 4.5:1` normal text, `>= 3:1` UI borders/large text); ensure every form field has an explicit `<label>` and status badges never rely on color alone.
2. **Error & boundary hardening (`NFR-05`, `NFR-07`, `S3-09`, `D-32`):** Map malformed JSON payloads (`express.json()` `SyntaxError`) to uniform `400 INVALID_JSON`, keep unexpected internal errors at `500 INTERNAL_ERROR` with zero stack/SQL/file-path leakage across all Sprint 1–3 endpoints, and verify Retry recovery in UI components.
3. **Regression & E2E gap closure (`DEF-S1-02`, `NFR-12`, `S3-10`, `S3-17`):** Automate `TEST-45` (custodian Add Item form E2E), `TEST-57` (borrower Request button E2E), and explicit loading/empty/error + Retry state assertions.

---

## 3. Business rules, validation and boundaries

| Rule | Detail |
|---|---|
| No internal error leakage (`NFR-05`, `D-32`) | Malformed JSON bodies return uniform `400 INVALID_JSON`; invalid UUIDs return `422 VALIDATION_ERROR`; forced server errors return `500 INTERNAL_ERROR`. Responses never include stack traces, Prisma error codes, SQL fragments, or file paths. |
| Contrast compliance (`NFR-11`) | Text and interactive controls meet WCAG 2.1 AA (`>= 4.5:1` contrast ratio for normal text). |
| Non-color indicators (SDS §11.5) | All status and overdue badges include explicit uppercase text labels. |

---

## 4. Data model

No database schema changes.

---

## 5. API specification

No new domain endpoints. Verifies uniform error format `{ "error": { "code", "message" } }` across all Sprint 1–3 routes, including `express.json()` `SyntaxError` mapped to `400 INVALID_JSON` in `errorHandler` (`D-32`).

---

## 6. UI behavior

- Every screen (`/login`, `/items`, `/my`, `/manage/requests`, `/manage/loans`, `/manage/summary`) renders distinct `LoadingState`, `EmptyState`, and `ErrorState` with a working **Retry** button on read failures (`NFR-07`).
- All form inputs have visible `<label>` associations and keyboard-accessible focus styles.

---

## 7. Permissions

No permission changes; regression check verifies `401` and `403` across all Sprint 1, 2, and 3 endpoints.

---

## 8. Acceptance criteria (AC)

| AC | Requirement | Expected observable outcome |
|---|---|---|
| **AC-96** | NFR-11, D-32 | Primary text, muted text, buttons, status/overdue badges, and error/warning/success banners in `frontend/src/index.css` meet WCAG 2.1 AA contrast (`>= 4.5:1` for normal text, `>= 3:1` UI borders) and have visible labels. |
| **AC-97** | NFR-05, D-32 | Sending malformed JSON returns `400 INVALID_JSON`, and triggering an unexpected service error on any Sprint 1–3 endpoint returns `500 INTERNAL_ERROR` in uniform `{ error: { code, message } }` JSON with no stack trace, SQL, or file path. |
| **AC-98** | NFR-07, DEF-S1-02 | E2E tests verify the Add Item form, Request button, and distinct loading/empty/error states with retry recovery. |
| **AC-99** | NFR-12 | Full Vitest + Playwright regression suite passes 100% with 0 failed and 0 skipped tests on the final release candidate. |

---

## 9. Software Test Specification (STS)

| Test | AC | Level | Precondition / input | Action | Expected result |
|---|---|---|---|---|---|
| **TEST-165** | AC-96 | Automated check / E2E | Built frontend palette and rendered pages | Run contrast check on defined foreground/background color pairs | All primary text and badge pairs meet `>= 4.5:1` |
| **TEST-166** | AC-96 | E2E (Playwright) | All domain screens | Inspect form controls and status badges | Every input has an associated label; every badge displays text |
| **TEST-167** | AC-97 | Integration (API) | Authenticated user | Send malformed JSON body `{ bad` to `POST /api/items` and trigger unexpected 500 failure across endpoints | Uniform JSON `400 INVALID_JSON` on malformed JSON and `500 INTERNAL_ERROR` on internal failure, with zero stack trace, SQL, or path leakage |
| **TEST-168** | AC-98 | E2E (Playwright) | Seeded DB | Custodian adds item via `/items` form (`TEST-45`); borrower requests item (`TEST-57`) | Item created & visible; duplicate request handled cleanly |
| **TEST-169** | AC-98 | E2E (Playwright) | Intercepted `/api/items` returning `500`, then `200` | Open `/items`, observe error state, click **Retry** | Error banner shown; retry recovers and renders catalog |
| **TEST-170** | AC-99 | System / CI | Full integrated `main` release candidate | Run `npm test` + `npm run test:e2e` + `docker build` | 100% passed, 0 failed, 0 skipped |

Every AC (`AC-96` to `AC-99`) is covered by at least one test.

---

## 10. Definition of Done for F-13

- [ ] Implemented and verified in Sprint 3 (before 13 Dec).
- [ ] Remaining work tracked in `docs/remaining-work.md` (`S2-16`).

---

## 11. Assumptions and open points

- Accessibility contrast targets the defined CSS stylesheet tokens used across all domain screens.

---

## 12. Version history

| Version | Date | Change | Author |
|---|---|---|---|
| 1.0 | 2026-12-05 | Initial contract for F-13 (Hardening and accessibility) (Issue S2-06) | Léo |
| 1.1 | 2026-12-10 | Issue S3-03 (#107): pinned malformed JSON handling (`400 INVALID_JSON`) and full WCAG 2.1 AA token/badge audit scope (`D-32`) ahead of `S3-08`–`S3-10` | Baptiste |
