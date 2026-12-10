import { ItemStatus, LoanStatus } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";
import { Clock, systemClock } from "../../lib/clock.js";
import { isLoanOverdue } from "../loans/loans.service.js";

export interface SummaryLoanRecord {
  id: string;
  itemId: string;
  status: LoanStatus;
  dueAt: Date;
  checkedOutAt: Date;
  item: {
    id: string;
    assetTag: string;
    name: string;
  };
  borrower: {
    id: string;
    username: string;
    displayName: string;
  };
}

export interface InventorySummaryCounts {
  totalItems: number;
  available: number;
  onLoan: number;
  maintenance: number;
  retired: number;
  overdue: number;
}

export interface OverdueLoanSummary {
  id: string;
  itemId: string;
  dueAt: Date;
  checkedOutAt: Date;
  item: {
    id: string;
    assetTag: string;
    name: string;
  };
  borrower: {
    id: string;
    username: string;
    displayName: string;
  };
}

export interface InventorySummary {
  counts: InventorySummaryCounts;
  overdueLoans: OverdueLoanSummary[];
}

export function buildInventorySummary(
  items: Array<{ status: ItemStatus }>,
  loans: SummaryLoanRecord[],
  clock: Clock = systemClock,
): InventorySummary {
  const now = clock.now();

  let available = 0;
  let onLoan = 0;
  let maintenance = 0;
  let retired = 0;

  for (const item of items) {
    switch (item.status) {
      case ItemStatus.AVAILABLE:
        available += 1;
        break;
      case ItemStatus.ON_LOAN:
        onLoan += 1;
        break;
      case ItemStatus.MAINTENANCE:
        maintenance += 1;
        break;
      case ItemStatus.RETIRED:
        retired += 1;
        break;
    }
  }

  const overdueLoans: OverdueLoanSummary[] = loans
    .filter((loan) => isLoanOverdue(loan, now))
    .sort((a, b) => {
      const dueDiff = a.dueAt.getTime() - b.dueAt.getTime();
      if (dueDiff !== 0) return dueDiff;
      return a.checkedOutAt.getTime() - b.checkedOutAt.getTime();
    })
    .map((loan) => ({
      id: loan.id,
      itemId: loan.itemId,
      dueAt: loan.dueAt,
      checkedOutAt: loan.checkedOutAt,
      item: loan.item,
      borrower: loan.borrower,
    }));

  return {
    counts: {
      totalItems: available + onLoan + maintenance + retired,
      available,
      onLoan,
      maintenance,
      retired,
      overdue: overdueLoans.length,
    },
    overdueLoans,
  };
}

export async function getInventorySummary(
  custodianId: string,
  clock: Clock = systemClock,
): Promise<InventorySummary> {
  const [items, activeLoans] = await Promise.all([
    prisma.item.findMany({
      where: { managedBy: custodianId },
      select: { status: true },
    }),
    prisma.loan.findMany({
      where: {
        status: LoanStatus.ACTIVE,
        item: { managedBy: custodianId },
      },
      select: {
        id: true,
        itemId: true,
        status: true,
        dueAt: true,
        checkedOutAt: true,
        item: {
          select: {
            id: true,
            assetTag: true,
            name: true,
          },
        },
        borrower: {
          select: {
            id: true,
            username: true,
            displayName: true,
          },
        },
      },
    }),
  ]);

  return buildInventorySummary(items, activeLoans, clock);
}
