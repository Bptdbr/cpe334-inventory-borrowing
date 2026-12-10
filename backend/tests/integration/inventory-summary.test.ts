import { describe, it, expect, afterEach, afterAll } from "vitest";
import request from "supertest";
import { ItemStatus, LoanStatus, RequestStatus, Role } from "@prisma/client";
import { app } from "../../src/app.js";
import { prisma } from "../../src/lib/prisma.js";
import {
  bearer,
  cleanupCheckoutData,
  createItem,
  createRequest,
  createUser,
  tokenOf,
} from "../helpers/checkout.js";

afterEach(cleanupCheckoutData);
afterAll(async () => {
  await prisma.$disconnect();
});

async function seedLoanForItem(params: {
  custodianId: string;
  borrowerId: string;
  itemId: string;
  status: LoanStatus;
  checkedOutAt: Date;
  dueAt: Date;
}) {
  const req = await createRequest(params.itemId, params.borrowerId, RequestStatus.FULFILLED);
  return prisma.loan.create({
    data: {
      itemId: params.itemId,
      borrowerId: params.borrowerId,
      requestId: req.id,
      custodianId: params.custodianId,
      status: params.status,
      checkedOutAt: params.checkedOutAt,
      dueAt: params.dueAt,
      ...(params.status === LoanStatus.RETURNED ? { returnedAt: new Date() } : {}),
    },
  });
}

describe("F-12 Inventory Summary API - GET /api/inventory/summary (FR-16, AC-92 to AC-94)", () => {
  it("TEST-158: custodian receives accurate counts for managed items only; another custodian's items are excluded (AC-92, BR-03)", async () => {
    const custodian1 = await createUser(Role.CUSTODIAN);
    const custodian2 = await createUser(Role.CUSTODIAN);
    const tokenC1 = await tokenOf(custodian1);

    // custodian1: 2 AVAILABLE, 1 ON_LOAN, 1 MAINTENANCE, 0 RETIRED => totalItems = 4
    await createItem(custodian1.id, ItemStatus.AVAILABLE);
    await createItem(custodian1.id, ItemStatus.AVAILABLE);
    await createItem(custodian1.id, ItemStatus.ON_LOAN);
    await createItem(custodian1.id, ItemStatus.MAINTENANCE);

    // custodian2: 4 items across all statuses (must NOT be counted for custodian1)
    await createItem(custodian2.id, ItemStatus.AVAILABLE);
    await createItem(custodian2.id, ItemStatus.ON_LOAN);
    await createItem(custodian2.id, ItemStatus.MAINTENANCE);
    await createItem(custodian2.id, ItemStatus.RETIRED);

    const res = await request(app).get("/api/inventory/summary").set(bearer(tokenC1));
    expect(res.status).toBe(200);
    expect(res.body.counts).toEqual({
      totalItems: 4,
      available: 2,
      onLoan: 1,
      maintenance: 1,
      retired: 0,
      overdue: 0,
    });
    expect(res.body.overdueLoans).toEqual([]);
  });

  it("TEST-159: overdueLoans contains only custodian's ACTIVE overdue loans ordered by dueAt ASC; RETURNED and foreign loans excluded (AC-93, BR-10, D-31)", async () => {
    const custodian1 = await createUser(Role.CUSTODIAN);
    const custodian2 = await createUser(Role.CUSTODIAN);
    const borrower = await createUser(Role.BORROWER);
    const tokenC1 = await tokenOf(custodian1);

    const now = Date.now();
    const day = 86_400_000;

    // 2 overdue ACTIVE loans for custodian1 (created out of order to verify sorting)
    const itemNewerOverdue = await createItem(custodian1.id, ItemStatus.ON_LOAN);
    const loanNewerOverdue = await seedLoanForItem({
      custodianId: custodian1.id,
      borrowerId: borrower.id,
      itemId: itemNewerOverdue.id,
      status: LoanStatus.ACTIVE,
      checkedOutAt: new Date(now - 9 * day),
      dueAt: new Date(now - 2 * day),
    });

    const itemOldestOverdue = await createItem(custodian1.id, ItemStatus.ON_LOAN);
    const loanOldestOverdue = await seedLoanForItem({
      custodianId: custodian1.id,
      borrowerId: borrower.id,
      itemId: itemOldestOverdue.id,
      status: LoanStatus.ACTIVE,
      checkedOutAt: new Date(now - 12 * day),
      dueAt: new Date(now - 5 * day),
    });

    // 1 non-overdue ACTIVE loan for custodian1
    const itemOnTime = await createItem(custodian1.id, ItemStatus.ON_LOAN);
    await seedLoanForItem({
      custodianId: custodian1.id,
      borrowerId: borrower.id,
      itemId: itemOnTime.id,
      status: LoanStatus.ACTIVE,
      checkedOutAt: new Date(now - 1 * day),
      dueAt: new Date(now + 6 * day),
    });

    // 1 past-due RETURNED loan for custodian1 (must be excluded)
    const itemReturned = await createItem(custodian1.id, ItemStatus.AVAILABLE);
    await seedLoanForItem({
      custodianId: custodian1.id,
      borrowerId: borrower.id,
      itemId: itemReturned.id,
      status: LoanStatus.RETURNED,
      checkedOutAt: new Date(now - 15 * day),
      dueAt: new Date(now - 8 * day),
    });

    // 1 overdue ACTIVE loan for custodian2 (must be excluded)
    const itemForeign = await createItem(custodian2.id, ItemStatus.ON_LOAN);
    await seedLoanForItem({
      custodianId: custodian2.id,
      borrowerId: borrower.id,
      itemId: itemForeign.id,
      status: LoanStatus.ACTIVE,
      checkedOutAt: new Date(now - 10 * day),
      dueAt: new Date(now - 4 * day),
    });

    const res = await request(app).get("/api/inventory/summary").set(bearer(tokenC1));
    expect(res.status).toBe(200);
    expect(res.body.counts.overdue).toBe(2);
    expect(res.body.overdueLoans).toHaveLength(2);
    expect(res.body.overdueLoans.map((l: { id: string }) => l.id)).toEqual([
      loanOldestOverdue.id,
      loanNewerOverdue.id,
    ]);

    const first = res.body.overdueLoans[0];
    expect(first.itemId).toBe(itemOldestOverdue.id);
    expect(first.item).toEqual({
      id: itemOldestOverdue.id,
      assetTag: itemOldestOverdue.assetTag,
      name: itemOldestOverdue.name,
    });
    expect(first.borrower).toEqual({
      id: borrower.id,
      username: borrower.username,
      displayName: borrower.displayName,
    });
    expect(typeof first.dueAt).toBe("string");
    expect(typeof first.checkedOutAt).toBe("string");
  });

  it("TEST-160: custodian managing 0 items receives all zero counts and empty overdueLoans (AC-92)", async () => {
    const emptyCustodian = await createUser(Role.CUSTODIAN);
    const token = await tokenOf(emptyCustodian);

    const res = await request(app).get("/api/inventory/summary").set(bearer(token));
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      counts: {
        totalItems: 0,
        available: 0,
        onLoan: 0,
        maintenance: 0,
        retired: 0,
        overdue: 0,
      },
      overdueLoans: [],
    });
  });

  it("TEST-161: borrower calling GET /api/inventory/summary receives 403 FORBIDDEN_ROLE (AC-94, NFR-01)", async () => {
    const borrower = await createUser(Role.BORROWER);
    const token = await tokenOf(borrower);

    const res = await request(app).get("/api/inventory/summary").set(bearer(token));
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN_ROLE");
  });

  it("TEST-162: unauthenticated caller receives 401 UNAUTHENTICATED (AC-94, NFR-01)", async () => {
    const res = await request(app).get("/api/inventory/summary");
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHENTICATED");
  });
});
