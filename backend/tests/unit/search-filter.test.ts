import { describe, it, expect } from "vitest";
import { ItemStatus, LoanStatus } from "@prisma/client";
import * as catalogSchema from "../../src/modules/catalog/catalog.schema.js";
import * as loansService from "../../src/modules/loans/loans.service.js";

describe("F-11 search and filter unit tests (AC-85, AC-87, AC-88)", () => {
  it("TEST-156: parseCatalogFilter trims q and omits undefined or empty filters", () => {
    const parseCatalogFilter = (catalogSchema as Record<string, unknown>).parseCatalogFilter as (
      q: unknown,
    ) => { q?: string; status?: ItemStatus };

    expect(parseCatalogFilter({ q: "  EQ-001  ", status: undefined })).toEqual({ q: "EQ-001" });
    expect(parseCatalogFilter({ q: "   ", status: "" })).toEqual({});
    expect(parseCatalogFilter({ q: "camera", status: "MAINTENANCE" })).toEqual({
      q: "camera",
      status: ItemStatus.MAINTENANCE,
    });
  });

  it("TEST-157: filterLoansByOverdue keeps only ACTIVE loans with now > dueAt when overdue is true", () => {
    const filterLoansByOverdue = (loansService as Record<string, unknown>).filterLoansByOverdue as (
      loans: Array<{ id: string; status: LoanStatus; dueAt: Date }>,
      overdue?: boolean,
      now?: Date,
    ) => Array<{ id: string; status: LoanStatus; dueAt: Date; overdue: boolean }>;

    const now = new Date("2026-12-10T12:00:00.000Z");
    const sample = [
      { id: "active-overdue", status: LoanStatus.ACTIVE, dueAt: new Date("2026-12-09T12:00:00.000Z") },
      { id: "active-ontime", status: LoanStatus.ACTIVE, dueAt: new Date("2026-12-12T12:00:00.000Z") },
      { id: "returned-past", status: LoanStatus.RETURNED, dueAt: new Date("2026-12-08T12:00:00.000Z") },
    ];

    const onlyOverdue = filterLoansByOverdue(sample, true, now);
    expect(onlyOverdue.map((l) => l.id)).toEqual(["active-overdue"]);
    expect(onlyOverdue[0].overdue).toBe(true);

    const onlyNotOverdue = filterLoansByOverdue(sample, false, now);
    expect(onlyNotOverdue.map((l) => l.id)).toEqual(["active-ontime", "returned-past"]);
  });
});
