import { describe, it, expect, afterEach, afterAll } from "vitest";
import request from "supertest";
import { randomUUID } from "crypto";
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

const rejectReq = (id: string, body?: unknown, token?: string) => {
  const r = request(app).post(`/api/requests/${id}/reject`);
  if (token) r.set(bearer(token));
  if (body !== undefined) r.send(body);
  return r;
};

const cancelReq = (id: string, token?: string) => {
  const r = request(app).post(`/api/requests/${id}/cancel`);
  if (token) r.set(bearer(token));
  return r;
};

const checkoutReq = (id: string, token?: string) => {
  const r = request(app).post(`/api/requests/${id}/checkout`);
  if (token) r.set(bearer(token));
  return r;
};

async function setupPendingRequest() {
  const custodian = await createUser(Role.CUSTODIAN);
  const borrower = await createUser(Role.BORROWER);
  const item = await createItem(custodian.id, ItemStatus.AVAILABLE);
  const loanRequest = await createRequest(item.id, borrower.id, RequestStatus.PENDING);

  return {
    custodian,
    borrower,
    item,
    loanRequest,
    custodianToken: await tokenOf(custodian),
    borrowerToken: await tokenOf(borrower),
  };
}

afterEach(cleanupCheckoutData);
afterAll(async () => {
  await prisma.$disconnect();
});

describe("POST /api/requests/:id/reject & /cancel (F-09)", () => {
  it("TEST-111: managing custodian rejects PENDING request with trimmed reason; item stays AVAILABLE; exposed in /mine and /requests (AC-69)", async () => {
    const s = await setupPendingRequest();

    const res = await rejectReq(
      s.loanRequest.id,
      { reason: "  Out for calibration  " },
      s.custodianToken,
    );

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: s.loanRequest.id,
      itemId: s.item.id,
      borrowerId: s.borrower.id,
      status: RequestStatus.REJECTED,
      fulfilledAt: null,
      rejectReason: "Out for calibration",
      cancelledAt: null,
    });
    expect(res.body.rejectedAt).toBeTruthy();

    // Item status unchanged (AVAILABLE)
    const dbItem = await prisma.item.findUnique({ where: { id: s.item.id } });
    expect(dbItem?.status).toBe(ItemStatus.AVAILABLE);

    // Borrower consultation exposes rejectReason, rejectedAt, cancelledAt
    const mineRes = await request(app)
      .get("/api/requests/mine")
      .set(bearer(s.borrowerToken));
    expect(mineRes.status).toBe(200);
    const mineItem = mineRes.body.find((r: { id: string }) => r.id === s.loanRequest.id);
    expect(mineItem).toMatchObject({
      id: s.loanRequest.id,
      status: RequestStatus.REJECTED,
      rejectReason: "Out for calibration",
      cancelledAt: null,
    });
    expect(mineItem.rejectedAt).toBeTruthy();

    // Custodian consultation exposes rejectReason, rejectedAt, cancelledAt
    const managedRes = await request(app)
      .get("/api/requests")
      .set(bearer(s.custodianToken));
    expect(managedRes.status).toBe(200);
    const managedItem = managedRes.body.find((r: { id: string }) => r.id === s.loanRequest.id);
    expect(managedItem).toMatchObject({
      id: s.loanRequest.id,
      status: RequestStatus.REJECTED,
      rejectReason: "Out for calibration",
      cancelledAt: null,
    });
    expect(managedItem.rejectedAt).toBeTruthy();
  });

  it("TEST-113: /reject returns 422 VALIDATION_ERROR for blank reason, >500 chars, missing reason, or malformed UUID (AC-70)", async () => {
    const s = await setupPendingRequest();

    const blankRes = await rejectReq(s.loanRequest.id, { reason: "   " }, s.custodianToken);
    expect(blankRes.status).toBe(422);
    expect(blankRes.body.error.code).toBe("VALIDATION_ERROR");

    const tooLongRes = await rejectReq(
      s.loanRequest.id,
      { reason: "x".repeat(501) },
      s.custodianToken,
    );
    expect(tooLongRes.status).toBe(422);
    expect(tooLongRes.body.error.code).toBe("VALIDATION_ERROR");

    const missingRes = await rejectReq(s.loanRequest.id, {}, s.custodianToken);
    expect(missingRes.status).toBe(422);
    expect(missingRes.body.error.code).toBe("VALIDATION_ERROR");

    const badIdRes = await rejectReq("bad-id", { reason: "Valid reason" }, s.custodianToken);
    expect(badIdRes.status).toBe(422);
    expect(badIdRes.body.error.code).toBe("VALIDATION_ERROR");

    // Request remains PENDING
    const dbReq = await prisma.loanRequest.findUnique({ where: { id: s.loanRequest.id } });
    expect(dbReq?.status).toBe(RequestStatus.PENDING);
  });

  it("TEST-114: /reject on FULFILLED, REJECTED, or CANCELLED request returns 409 REQUEST_NOT_PENDING (AC-71)", async () => {
    const custodian = await createUser(Role.CUSTODIAN);
    const borrower = await createUser(Role.BORROWER);
    const custodianToken = await tokenOf(custodian);
    const item1 = await createItem(custodian.id, ItemStatus.AVAILABLE);
    const item2 = await createItem(custodian.id, ItemStatus.AVAILABLE);
    const item3 = await createItem(custodian.id, ItemStatus.AVAILABLE);

    const rFulfilled = await createRequest(item1.id, borrower.id, RequestStatus.FULFILLED);
    const rRejected = await prisma.loanRequest.create({
      data: {
        itemId: item2.id,
        borrowerId: borrower.id,
        status: RequestStatus.REJECTED,
        rejectReason: "Initial reason",
        rejectedAt: new Date(),
      },
    });
    const rCancelled = await prisma.loanRequest.create({
      data: {
        itemId: item3.id,
        borrowerId: borrower.id,
        status: RequestStatus.CANCELLED,
        cancelledAt: new Date(),
      },
    });

    for (const reqRow of [rFulfilled, rRejected, rCancelled]) {
      const res = await rejectReq(reqRow.id, { reason: "Too late" }, custodianToken);
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe("REQUEST_NOT_PENDING");
    }

    // Verify original rejectReason was not overwritten
    const unchangedRejected = await prisma.loanRequest.findUnique({ where: { id: rRejected.id } });
    expect(unchangedRejected?.rejectReason).toBe("Initial reason");
  });

  it("TEST-115: checkout on REJECTED or CANCELLED request returns 409 REQUEST_NOT_PENDING and creates no loan (AC-71)", async () => {
    const custodian = await createUser(Role.CUSTODIAN);
    const borrower = await createUser(Role.BORROWER);
    const custodianToken = await tokenOf(custodian);
    const item1 = await createItem(custodian.id, ItemStatus.AVAILABLE);
    const item2 = await createItem(custodian.id, ItemStatus.AVAILABLE);

    const rRejected = await createRequest(item1.id, borrower.id, RequestStatus.REJECTED);
    const rCancelled = await createRequest(item2.id, borrower.id, RequestStatus.CANCELLED);

    const res1 = await checkoutReq(rRejected.id, custodianToken);
    expect(res1.status).toBe(409);
    expect(res1.body.error.code).toBe("REQUEST_NOT_PENDING");

    const res2 = await checkoutReq(rCancelled.id, custodianToken);
    expect(res2.status).toBe(409);
    expect(res2.body.error.code).toBe("REQUEST_NOT_PENDING");

    const loans = await prisma.loan.findMany({
      where: { requestId: { in: [rRejected.id, rCancelled.id] } },
    });
    expect(loans).toHaveLength(0);
  });

  it("TEST-116: /reject returns 404 NOT_FOUND for another custodian's item or unknown UUID (AC-72)", async () => {
    const s = await setupPendingRequest();
    const otherCustodian = await createUser(Role.CUSTODIAN);
    const otherCustodianToken = await tokenOf(otherCustodian);

    const outOfScopeRes = await rejectReq(
      s.loanRequest.id,
      { reason: "Not my item" },
      otherCustodianToken,
    );
    expect(outOfScopeRes.status).toBe(404);
    expect(outOfScopeRes.body.error.code).toBe("NOT_FOUND");

    const unknownRes = await rejectReq(randomUUID(), { reason: "Unknown" }, s.custodianToken);
    expect(unknownRes.status).toBe(404);
    expect(unknownRes.body.error.code).toBe("NOT_FOUND");

    const dbReq = await prisma.loanRequest.findUnique({ where: { id: s.loanRequest.id } });
    expect(dbReq?.status).toBe(RequestStatus.PENDING);
  });

  it("TEST-117: /reject returns 401 unauthenticated and 403 for BORROWER role (AC-72)", async () => {
    const s = await setupPendingRequest();

    const unauthRes = await rejectReq(s.loanRequest.id, { reason: "No token" });
    expect(unauthRes.status).toBe(401);
    expect(unauthRes.body.error.code).toBe("UNAUTHENTICATED");

    const forbiddenRes = await rejectReq(
      s.loanRequest.id,
      { reason: "Borrower trying to reject" },
      s.borrowerToken,
    );
    expect(forbiddenRes.status).toBe(403);
    expect(forbiddenRes.body.error.code).toBe("FORBIDDEN_ROLE");

    const dbReq = await prisma.loanRequest.findUnique({ where: { id: s.loanRequest.id } });
    expect(dbReq?.status).toBe(RequestStatus.PENDING);
  });

  it("TEST-118: owning borrower cancels own PENDING request: 200 CANCELLED, cancelledAt set, item stays AVAILABLE (AC-73)", async () => {
    const s = await setupPendingRequest();

    const res = await cancelReq(s.loanRequest.id, s.borrowerToken);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: s.loanRequest.id,
      itemId: s.item.id,
      borrowerId: s.borrower.id,
      status: RequestStatus.CANCELLED,
      fulfilledAt: null,
      rejectReason: null,
      rejectedAt: null,
    });
    expect(res.body.cancelledAt).toBeTruthy();

    const dbItem = await prisma.item.findUnique({ where: { id: s.item.id } });
    expect(dbItem?.status).toBe(ItemStatus.AVAILABLE);

    const mineRes = await request(app)
      .get("/api/requests/mine")
      .set(bearer(s.borrowerToken));
    expect(mineRes.status).toBe(200);
    const mineItem = mineRes.body.find((r: { id: string }) => r.id === s.loanRequest.id);
    expect(mineItem.status).toBe(RequestStatus.CANCELLED);
    expect(mineItem.cancelledAt).toBeTruthy();
  });

  it("TEST-119: borrower can submit a new PENDING request on AVAILABLE item after previous CANCELLED and REJECTED requests (AC-73)", async () => {
    const s = await setupPendingRequest();

    // Cancel first request
    const cancelRes = await cancelReq(s.loanRequest.id, s.borrowerToken);
    expect(cancelRes.status).toBe(200);

    // Re-request after cancel
    const req2Res = await request(app)
      .post("/api/requests")
      .set(bearer(s.borrowerToken))
      .send({ itemId: s.item.id });
    expect(req2Res.status).toBe(201);
    expect(req2Res.body.status).toBe(RequestStatus.PENDING);

    // Reject second request
    const rejectRes = await rejectReq(
      req2Res.body.id,
      { reason: "Try again later" },
      s.custodianToken,
    );
    expect(rejectRes.status).toBe(200);

    // Re-request after reject
    const req3Res = await request(app)
      .post("/api/requests")
      .set(bearer(s.borrowerToken))
      .send({ itemId: s.item.id });
    expect(req3Res.status).toBe(201);
    expect(req3Res.body.status).toBe(RequestStatus.PENDING);
  });

  it("TEST-120: /cancel on FULFILLED, REJECTED, or CANCELLED request returns 409 REQUEST_NOT_PENDING (AC-74)", async () => {
    const custodian = await createUser(Role.CUSTODIAN);
    const borrower = await createUser(Role.BORROWER);
    const borrowerToken = await tokenOf(borrower);
    const item1 = await createItem(custodian.id, ItemStatus.AVAILABLE);
    const item2 = await createItem(custodian.id, ItemStatus.AVAILABLE);
    const item3 = await createItem(custodian.id, ItemStatus.AVAILABLE);

    const rFulfilled = await createRequest(item1.id, borrower.id, RequestStatus.FULFILLED);
    const rRejected = await createRequest(item2.id, borrower.id, RequestStatus.REJECTED);
    const rCancelled = await createRequest(item3.id, borrower.id, RequestStatus.CANCELLED);

    for (const reqRow of [rFulfilled, rRejected, rCancelled]) {
      const res = await cancelReq(reqRow.id, borrowerToken);
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe("REQUEST_NOT_PENDING");
    }
  });

  it("TEST-121: /cancel returns 404 for another borrower's request or unknown UUID, and 422 for malformed UUID (AC-75)", async () => {
    const s = await setupPendingRequest();
    const otherBorrower = await createUser(Role.BORROWER);
    const otherBorrowerToken = await tokenOf(otherBorrower);

    const otherRes = await cancelReq(s.loanRequest.id, otherBorrowerToken);
    expect(otherRes.status).toBe(404);
    expect(otherRes.body.error.code).toBe("NOT_FOUND");

    const unknownRes = await cancelReq(randomUUID(), s.borrowerToken);
    expect(unknownRes.status).toBe(404);
    expect(unknownRes.body.error.code).toBe("NOT_FOUND");

    const badIdRes = await cancelReq("bad-id", s.borrowerToken);
    expect(badIdRes.status).toBe(422);
    expect(badIdRes.body.error.code).toBe("VALIDATION_ERROR");

    const dbReq = await prisma.loanRequest.findUnique({ where: { id: s.loanRequest.id } });
    expect(dbReq?.status).toBe(RequestStatus.PENDING);
  });

  it("TEST-122: /cancel returns 401 unauthenticated and 403 for CUSTODIAN role (AC-75)", async () => {
    const s = await setupPendingRequest();

    const unauthRes = await cancelReq(s.loanRequest.id);
    expect(unauthRes.status).toBe(401);
    expect(unauthRes.body.error.code).toBe("UNAUTHENTICATED");

    const forbiddenRes = await cancelReq(s.loanRequest.id, s.custodianToken);
    expect(forbiddenRes.status).toBe(403);
    expect(forbiddenRes.body.error.code).toBe("FORBIDDEN_ROLE");

    const dbReq = await prisma.loanRequest.findUnique({ where: { id: s.loanRequest.id } });
    expect(dbReq?.status).toBe(RequestStatus.PENDING);
  });

  it("TEST-123: concurrent checkout vs cancel on same PENDING request allows exactly one winner and 409 for the loser (AC-75, NFR-13)", async () => {
    const s = await setupPendingRequest();

    const [checkoutRes, cancelRes] = await Promise.all([
      checkoutReq(s.loanRequest.id, s.custodianToken),
      cancelReq(s.loanRequest.id, s.borrowerToken),
    ]);

    const statuses = [checkoutRes.status, cancelRes.status];
    const checkoutWon = checkoutRes.status === 201 && cancelRes.status === 409;
    const cancelWon = checkoutRes.status === 409 && cancelRes.status === 200;

    expect(
      checkoutWon || cancelWon,
      `Expected (201, 409) or (409, 200), got (${statuses.join(", ")})`,
    ).toBe(true);

    const dbReq = await prisma.loanRequest.findUnique({ where: { id: s.loanRequest.id } });
    const dbItem = await prisma.item.findUnique({ where: { id: s.item.id } });
    const loans = await prisma.loan.findMany({ where: { requestId: s.loanRequest.id } });

    if (checkoutWon) {
      expect(cancelRes.body.error.code).toBe("REQUEST_NOT_PENDING");
      expect(dbReq?.status).toBe(RequestStatus.FULFILLED);
      expect(dbItem?.status).toBe(ItemStatus.ON_LOAN);
      expect(loans).toHaveLength(1);
      expect(loans[0].status).toBe(LoanStatus.ACTIVE);
    } else {
      expect(checkoutRes.body.error.code).toBe("REQUEST_NOT_PENDING");
      expect(dbReq?.status).toBe(RequestStatus.CANCELLED);
      expect(dbItem?.status).toBe(ItemStatus.AVAILABLE);
      expect(loans).toHaveLength(0);
    }
  });
});
