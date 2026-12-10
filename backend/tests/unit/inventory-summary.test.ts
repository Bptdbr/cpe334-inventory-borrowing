import { describe, it, expect } from "vitest";
import { ItemStatus, LoanStatus } from "@prisma/client";
import { fixedClock } from "../../src/lib/clock.js";
import { buildInventorySummary } from "../../src/modules/inventory/inventory.service.js";

describe("F-12 inventory summary unit tests (AC-92, AC-93, D-31)", () => {
  it("TEST-163: overdue count increments across dueAt boundary with injectable clock, excludes RETURNED, and sorts dueAt ASC then checkedOutAt ASC", () => {
    const items = [
      { status: ItemStatus.AVAILABLE },
      { status: ItemStatus.ON_LOAN },
      { status: ItemStatus.MAINTENANCE },
      { status: ItemStatus.RETIRED },
    ];

    const dueAt = new Date("2026-12-10T12:00:00.000Z");
    const earlierDue = new Date("2026-12-08T12:00:00.000Z");

    const loans = [
      {
        id: "loan-boundary",
        itemId: "item-1",
        status: LoanStatus.ACTIVE,
        dueAt,
        checkedOutAt: new Date("2026-12-03T12:00:00.000Z"),
        item: { id: "item-1", assetTag: "EQ-101", name: "Scope A" },
        borrower: { id: "b-1", username: "borrower1", displayName: "Alice" },
      },
      {
        id: "loan-returned-past",
        itemId: "item-2",
        status: LoanStatus.RETURNED,
        dueAt: earlierDue,
        checkedOutAt: new Date("2026-12-01T12:00:00.000Z"),
        item: { id: "item-2", assetTag: "EQ-102", name: "Scope B" },
        borrower: { id: "b-1", username: "borrower1", displayName: "Alice" },
      },
    ];

    // Before dueAt -> 0 overdue
    const beforeSummary = buildInventorySummary(
      items,
      loans,
      fixedClock(new Date("2026-12-10T11:59:59.000Z")),
    );
    expect(beforeSummary.counts).toEqual({
      totalItems: 4,
      available: 1,
      onLoan: 1,
      maintenance: 1,
      retired: 1,
      overdue: 0,
    });
    expect(beforeSummary.overdueLoans).toEqual([]);

    // Exactly at dueAt -> still not overdue (strictly now > dueAt)
    const exactSummary = buildInventorySummary(items, loans, fixedClock(dueAt));
    expect(exactSummary.counts.overdue).toBe(0);
    expect(exactSummary.overdueLoans).toEqual([]);

    // 1 ms after dueAt -> overdue increments from 0 to 1
    const afterSummary = buildInventorySummary(
      items,
      loans,
      fixedClock(new Date("2026-12-10T12:00:00.001Z")),
    );
    expect(afterSummary.counts.overdue).toBe(1);
    expect(afterSummary.overdueLoans.map((l) => l.id)).toEqual(["loan-boundary"]);

    // Tie-breaker ordering: dueAt ASC, then checkedOutAt ASC
    const multiLoans = [
      {
        id: "loan-later-due",
        itemId: "item-3",
        status: LoanStatus.ACTIVE,
        dueAt: new Date("2026-12-09T12:00:00.000Z"),
        checkedOutAt: new Date("2026-12-02T12:00:00.000Z"),
        item: { id: "item-3", assetTag: "EQ-103", name: "Meter C" },
        borrower: { id: "b-1", username: "borrower1", displayName: "Alice" },
      },
      {
        id: "loan-earliest-due-later-checkout",
        itemId: "item-4",
        status: LoanStatus.ACTIVE,
        dueAt: earlierDue,
        checkedOutAt: new Date("2026-12-02T10:00:00.000Z"),
        item: { id: "item-4", assetTag: "EQ-104", name: "Meter D" },
        borrower: { id: "b-1", username: "borrower1", displayName: "Alice" },
      },
      {
        id: "loan-earliest-due-earlier-checkout",
        itemId: "item-5",
        status: LoanStatus.ACTIVE,
        dueAt: earlierDue,
        checkedOutAt: new Date("2026-12-01T10:00:00.000Z"),
        item: { id: "item-5", assetTag: "EQ-105", name: "Meter E" },
        borrower: { id: "b-1", username: "borrower1", displayName: "Alice" },
      },
    ];

    const ordered = buildInventorySummary(
      items,
      multiLoans,
      fixedClock(new Date("2026-12-10T12:00:00.000Z")),
    );
    expect(ordered.counts.overdue).toBe(3);
    expect(ordered.overdueLoans.map((l) => l.id)).toEqual([
      "loan-earliest-due-earlier-checkout",
      "loan-earliest-due-later-checkout",
      "loan-later-due",
    ]);
  });
});
