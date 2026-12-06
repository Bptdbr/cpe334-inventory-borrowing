import { ItemStatus, LoanStatus, Prisma, RequestStatus } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../lib/errors.js";
import { Clock, systemClock } from "../../lib/clock.js";
import { ListLoansFilter } from "./loans.schema.js";

const MS_PER_DAY = 86_400_000;

export function isLoanOverdue(
  loan: { status: LoanStatus; dueAt: Date },
  now: Date = systemClock.now(),
): boolean {
  return loan.status === LoanStatus.ACTIVE && now.getTime() > loan.dueAt.getTime();
}

export function filterLoansByOverdue<T extends { status: LoanStatus; dueAt: Date }>(
  loans: T[],
  overdue?: boolean,
  now: Date = systemClock.now(),
): Array<T & { overdue: boolean }> {
  const mapped = loans.map((loan) => ({
    ...loan,
    overdue: isLoanOverdue(loan, now),
  }));
  if (overdue === undefined) {
    return mapped;
  }
  return mapped.filter((loan) => loan.overdue === overdue);
}

export const requestNotFound = () => new AppError(404, "NOT_FOUND", "Request not found");
export const requestNotPending = () =>
  new AppError(409, "REQUEST_NOT_PENDING", "This request is not pending");
export const itemUnavailable = () => new AppError(409, "ITEM_UNAVAILABLE", "This item is not available");
export const activeLoanExists = () =>
  new AppError(409, "ACTIVE_LOAN_EXISTS", "An active loan already exists for this item");
export const loanNotFound = () => new AppError(404, "NOT_FOUND", "Loan not found");
export const loanNotActive = () =>
  new AppError(409, "LOAN_NOT_ACTIVE", "This loan is not active");
export const invalidItemTransition = () =>
  new AppError(409, "INVALID_TRANSITION", "This item is not currently on loan");

// Atomic checkout (SDS 6.1, F-08). Every failure throws, which rolls the transaction back.
export async function checkoutRequest(
  requestId: string,
  custodianId: string,
  dueDays = 7,
  clock: Clock = systemClock,
) {
  try {
    return await prisma.$transaction(async (tx) => {
      // Scope: the request must concern an item managed by the caller (BR-03, D-07).
      const request = await tx.loanRequest.findFirst({
        where: { id: requestId, item: { managedBy: custodianId } },
      });
      if (!request) throw requestNotFound();

      const checkedOutAt = clock.now();
      const dueAt = new Date(checkedOutAt.getTime() + dueDays * MS_PER_DAY);

      // Conditional updates: the status change itself is the check (BR-07, BR-02).
      const fulfilled = await tx.loanRequest.updateMany({
        where: { id: requestId, status: RequestStatus.PENDING },
        data: { status: RequestStatus.FULFILLED, fulfilledAt: checkedOutAt },
      });
      if (fulfilled.count === 0) throw requestNotPending();

      const onLoan = await tx.item.updateMany({
        where: { id: request.itemId, status: ItemStatus.AVAILABLE },
        data: { status: ItemStatus.ON_LOAN },
      });
      if (onLoan.count === 0) throw itemUnavailable();

      // item and borrower are copied from the request, never from the client.
      const loan = await tx.loan.create({
        data: {
          itemId: request.itemId,
          borrowerId: request.borrowerId,
          requestId: request.id,
          custodianId,
          status: LoanStatus.ACTIVE,
          checkedOutAt,
          dueAt,
        },
        select: {
          id: true,
          itemId: true,
          borrowerId: true,
          requestId: true,
          custodianId: true,
          status: true,
          checkedOutAt: true,
          dueAt: true,
          returnedAt: true,
        },
      });
      return {
        ...loan,
        overdue: false,
      };
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw activeLoanExists();
    }
    throw error;
  }
}
// Atomic item return (F-07, BR-09). Every failure throws, rolling back the transaction.
export async function returnLoan(loanId: string, custodianId: string) {
  return prisma.$transaction(async (tx) => {
    // Scope: the loan must concern an item managed by the caller (BR-03, D-07).
    const loan = await tx.loan.findFirst({
      where: { id: loanId, item: { managedBy: custodianId } },
      select: {
        id: true,
        itemId: true,
        borrowerId: true,
        requestId: true,
        custodianId: true,
        status: true,
        checkedOutAt: true,
        dueAt: true,
      },
    });
    if (!loan) throw loanNotFound();

    const returnedAt = new Date();
    // Conditional update: status = ACTIVE check under row lock protects concurrent returns.
    const closed = await tx.loan.updateMany({
      where: { id: loanId, status: LoanStatus.ACTIVE },
      data: { status: LoanStatus.RETURNED, returnedAt },
    });
    if (closed.count === 0) throw loanNotActive();

    const freed = await tx.item.updateMany({
      where: { id: loan.itemId, status: ItemStatus.ON_LOAN },
      data: { status: ItemStatus.AVAILABLE },
    });
    if (freed.count === 0) throw invalidItemTransition();

    return {
      ...loan,
      status: LoanStatus.RETURNED,
      returnedAt,
      overdue: false,
    };
  });
}

const itemSelect = { select: { id: true, assetTag: true, name: true } } as const;
const borrowerSelect = { select: { id: true, username: true, displayName: true } } as const;

// Borrower view: own loans within caller scope (FR-07, FR-22, BR-04, F-08, F-11).
export async function listMyLoans(
  borrowerId: string,
  filter: ListLoansFilter = { status: "ACTIVE" },
  clock: Clock = systemClock,
) {
  const now = clock.now();
  const where: Prisma.LoanWhereInput = { borrowerId };
  if (filter.status !== "ALL") {
    where.status = filter.status === "RETURNED" ? LoanStatus.RETURNED : LoanStatus.ACTIVE;
  }
  if (filter.q) {
    where.item = {
      OR: [
        { name: { contains: filter.q, mode: "insensitive" } },
        { assetTag: { contains: filter.q, mode: "insensitive" } },
      ],
    };
  }

  const loans = await prisma.loan.findMany({
    where,
    select: {
      id: true,
      itemId: true,
      requestId: true,
      custodianId: true,
      status: true,
      checkedOutAt: true,
      dueAt: true,
      returnedAt: true,
      item: itemSelect,
    },
    orderBy: { checkedOutAt: "desc" },
  });
  return filterLoansByOverdue(loans, filter.overdue, now);
}

// Custodian view: loans on managed items only (FR-17, FR-22, BR-03, F-08, F-11).
export async function listManagedLoans(
  custodianId: string,
  filter: ListLoansFilter = { status: "ACTIVE" },
  clock: Clock = systemClock,
) {
  const now = clock.now();
  const where: Prisma.LoanWhereInput = { item: { managedBy: custodianId } };
  if (filter.status !== "ALL") {
    where.status = filter.status === "RETURNED" ? LoanStatus.RETURNED : LoanStatus.ACTIVE;
  }
  if (filter.q) {
    where.AND = [
      {
        OR: [
          { item: { name: { contains: filter.q, mode: "insensitive" } } },
          { item: { assetTag: { contains: filter.q, mode: "insensitive" } } },
          { borrower: { username: { contains: filter.q, mode: "insensitive" } } },
          { borrower: { displayName: { contains: filter.q, mode: "insensitive" } } },
        ],
      },
    ];
  }

  const loans = await prisma.loan.findMany({
    where,
    select: {
      id: true,
      itemId: true,
      borrowerId: true,
      requestId: true,
      custodianId: true,
      status: true,
      checkedOutAt: true,
      dueAt: true,
      returnedAt: true,
      borrower: borrowerSelect,
      item: itemSelect,
    },
    orderBy: { checkedOutAt: "desc" },
  });
  return filterLoansByOverdue(loans, filter.overdue, now);
}

// Custodian view: requests on managed items only (FR-08, BR-03, F-09).
export function listManagedRequests(custodianId: string) {
  return prisma.loanRequest.findMany({
    where: { item: { managedBy: custodianId } },
    select: {
      id: true,
      itemId: true,
      borrowerId: true,
      status: true,
      createdAt: true,
      fulfilledAt: true,
      rejectReason: true,
      rejectedAt: true,
      cancelledAt: true,
      borrower: borrowerSelect,
      item: itemSelect,
    },
    orderBy: { createdAt: "desc" },
  });
}