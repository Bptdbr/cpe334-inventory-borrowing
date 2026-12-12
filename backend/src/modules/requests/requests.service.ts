import { ItemStatus, RequestStatus, Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";
import { AppError, notFound } from "../../lib/errors.js";

export const MAX_PENDING_REQUESTS_PER_BORROWER = 3;

export async function createRequest(itemId: string, borrowerId: string) {
  // 1. Check item exists
  const item = await prisma.item.findUnique({
    where: { id: itemId },
  });

  if (!item) {
    throw notFound();
  }

  // 2. Check item availability (BR-02)
  if (item.status !== ItemStatus.AVAILABLE) {
    throw new AppError(409, "ITEM_UNAVAILABLE", "This item is not available.");
  }

  // 3. Check for existing PENDING request by this borrower for this item (BR-06)
  const existingPending = await prisma.loanRequest.findFirst({
    where: {
      itemId,
      borrowerId,
      status: RequestStatus.PENDING,
    },
  });

  if (existingPending) {
    throw new AppError(409, "DUPLICATE_PENDING_REQUEST", "You already have a pending request for this item.");
  }

  // 4. Enforce max simultaneous PENDING requests per borrower (BR-06, CR-L7-01)
  const pendingCount = await prisma.loanRequest.count({
    where: {
      borrowerId,
      status: RequestStatus.PENDING,
    },
  });

  if (pendingCount >= MAX_PENDING_REQUESTS_PER_BORROWER) {
    throw new AppError(
      409,
      "REQUEST_LIMIT_REACHED",
      `You cannot have more than ${MAX_PENDING_REQUESTS_PER_BORROWER} pending requests at the same time.`,
    );
  }

  // 5. Insert new PENDING request
  try {
    return await prisma.loanRequest.create({
      data: {
        itemId,
        borrowerId,
        status: RequestStatus.PENDING,
      },
      select: {
        id: true,
        itemId: true,
        borrowerId: true,
        status: true,
        createdAt: true,
        fulfilledAt: true,
      },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new AppError(409, "DUPLICATE_PENDING_REQUEST", "You already have a pending request for this item.");
    }
    throw error;
  }
}

const requestDtoSelect = {
  id: true,
  itemId: true,
  borrowerId: true,
  status: true,
  createdAt: true,
  fulfilledAt: true,
  rejectReason: true,
  rejectedAt: true,
  cancelledAt: true,
} as const;

export async function rejectRequest(requestId: string, custodianId: string, reason: string) {
  return prisma.$transaction(async (tx) => {
    // Scope check: request must concern an item managed by the caller (BR-03, D-07)
    const existing = await tx.loanRequest.findFirst({
      where: { id: requestId, item: { managedBy: custodianId } },
      select: { id: true },
    });
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Request not found");
    }

    // Conditional transition: only PENDING requests can be rejected (BR-13, BR-18, NFR-13)
    const updated = await tx.loanRequest.updateMany({
      where: { id: requestId, status: RequestStatus.PENDING },
      data: {
        status: RequestStatus.REJECTED,
        rejectReason: reason,
        rejectedAt: new Date(),
      },
    });
    if (updated.count === 0) {
      throw new AppError(409, "REQUEST_NOT_PENDING", "This request is not pending");
    }

    return tx.loanRequest.findUniqueOrThrow({
      where: { id: requestId },
      select: requestDtoSelect,
    });
  });
}

export async function cancelRequest(requestId: string, borrowerId: string) {
  return prisma.$transaction(async (tx) => {
    // Scope check: request must belong to the calling borrower (BR-04, D-07)
    const existing = await tx.loanRequest.findFirst({
      where: { id: requestId, borrowerId },
      select: { id: true },
    });
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Request not found");
    }

    // Conditional transition: only PENDING requests can be cancelled (BR-11, NFR-13)
    const updated = await tx.loanRequest.updateMany({
      where: { id: requestId, status: RequestStatus.PENDING },
      data: {
        status: RequestStatus.CANCELLED,
        cancelledAt: new Date(),
      },
    });
    if (updated.count === 0) {
      throw new AppError(409, "REQUEST_NOT_PENDING", "This request is not pending");
    }

    return tx.loanRequest.findUniqueOrThrow({
      where: { id: requestId },
      select: requestDtoSelect,
    });
  });
}

export async function listMyRequests(borrowerId: string) {
  // Filter strictly by borrower_id (BR-04)
  return prisma.loanRequest.findMany({
    where: { borrowerId },
    select: {
      id: true,
      itemId: true,
      status: true,
      createdAt: true,
      fulfilledAt: true,
      rejectReason: true,
      rejectedAt: true,
      cancelledAt: true,
      item: {
        select: {
          id: true,
          assetTag: true,
          name: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}
