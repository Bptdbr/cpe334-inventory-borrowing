import { describe, it, expect, vi, beforeEach } from "vitest";

const tx = {
  loan: { findFirst: vi.fn(), updateMany: vi.fn() },
  item: { updateMany: vi.fn() },
};

vi.mock("../../src/lib/prisma.js", () => ({
  prisma: { $transaction: vi.fn((fn: (t: typeof tx) => unknown) => fn(tx)) },
}));

import { returnLoan } from "../../src/modules/loans/loans.service.js";

const ACTIVE_LOAN = {
  id: "l1",
  itemId: "i1",
  borrowerId: "b1",
  requestId: "r1",
  custodianId: "c1",
  status: "ACTIVE",
  checkedOutAt: new Date("2026-12-01T10:00:00.000Z"),
  dueAt: new Date("2026-12-08T10:00:00.000Z"),
  returnedAt: null,
};

beforeEach(() => {
  vi.clearAllMocks();
  tx.loan.findFirst.mockResolvedValue(ACTIVE_LOAN);
  tx.loan.updateMany.mockResolvedValue({ count: 1 });
  tx.item.updateMany.mockResolvedValue({ count: 1 });
});

describe("returnLoan unit tests (F-07, AC-56)", () => {
  it("TEST-99: loan update affecting 0 rows throws LOAN_NOT_ACTIVE (409) and leaves item untouched", async () => {
    tx.loan.updateMany.mockResolvedValue({ count: 0 });

    await expect(returnLoan("l1", "c1")).rejects.toMatchObject({
      status: 409,
      code: "LOAN_NOT_ACTIVE",
    });
    expect(tx.item.updateMany).not.toHaveBeenCalled();
  });
});
