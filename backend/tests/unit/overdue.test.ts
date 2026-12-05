import { describe, it, expect } from "vitest";
import { LoanStatus } from "@prisma/client";
import { isLoanOverdue } from "../../src/modules/loans/loans.service.js";

describe("isLoanOverdue unit tests with injectable clock (F-08, AC-66, NFR-14)", () => {
  const dueAt = new Date("2026-12-10T12:00:00.000Z");

  it("TEST-105: ACTIVE loan is false at now === dueAt (boundary) and true at now === dueAt + 1ms", () => {
    const activeLoan = { status: LoanStatus.ACTIVE, dueAt };

    expect(isLoanOverdue(activeLoan, new Date("2026-12-10T12:00:00.000Z"))).toBe(false);
    expect(isLoanOverdue(activeLoan, new Date("2026-12-10T12:00:00.001Z"))).toBe(true);
  });

  it("TEST-106: RETURNED loan is never overdue even when now > dueAt", () => {
    const returnedLoan = { status: LoanStatus.RETURNED, dueAt };

    expect(isLoanOverdue(returnedLoan, new Date("2026-12-11T12:00:00.000Z"))).toBe(false);
  });
});
