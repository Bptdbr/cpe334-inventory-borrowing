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

const checkoutWithBody = (id: string, token: string, body?: unknown) => {
  const req = request(app).post(`/api/requests/${id}/checkout`).set(bearer(token));
  return body !== undefined ? req.send(body) : req.send();
};

async function setupPending() {
  const custodian = await createUser(Role.CUSTODIAN);
  const borrower = await createUser(Role.BORROWER);
  const item = await createItem(custodian.id, ItemStatus.AVAILABLE);
  const pending = await createRequest(item.id, borrower.id, RequestStatus.PENDING);
  return {
    custodian,
    borrower,
    item,
    pending,
    custodianToken: await tokenOf(custodian),
    borrowerToken: await tokenOf(borrower),
  };
}

afterEach(cleanupCheckoutData);
afterAll(async () => {
  await prisma.$disconnect();
});

describe("Due date at checkout and read-time overdue status (F-08)", () => {
  it("TEST-102: checkout without dueDays sets dueAt = checkedOutAt + 7 days, returnedAt: null, overdue: false (AC-63)", async () => {
    const s = await setupPending();
    const res = await checkoutWithBody(s.pending.id, s.custodianToken);

    expect(res.status).toBe(201);
    expect(res.body.returnedAt).toBeNull();
    expect(res.body.overdue).toBe(false);
    expect(res.body.dueAt).toBeTruthy();

    const diffMs = new Date(res.body.dueAt).getTime() - new Date(res.body.checkedOutAt).getTime();
    expect(diffMs).toBe(7 * 86_400_000);
  });

  it("TEST-103: checkout with valid boundary dueDays (1 and 30) sets exact dueAt (AC-64, boundary)", async () => {
    const s1 = await setupPending();
    const res1 = await checkoutWithBody(s1.pending.id, s1.custodianToken, { dueDays: 1 });
    expect(res1.status).toBe(201);
    expect(new Date(res1.body.dueAt).getTime() - new Date(res1.body.checkedOutAt).getTime()).toBe(1 * 86_400_000);

    const s2 = await setupPending();
    const res30 = await checkoutWithBody(s2.pending.id, s2.custodianToken, { dueDays: 30 });
    expect(res30.status).toBe(201);
    expect(new Date(res30.body.dueAt).getTime() - new Date(res30.body.checkedOutAt).getTime()).toBe(30 * 86_400_000);
  });

  it("TEST-104: checkout with invalid dueDays (0, 31, 3.5, '7') returns 422 VALIDATION_ERROR and leaves request PENDING (AC-65, boundary)", async () => {
    const s = await setupPending();
    for (const badBody of [{ dueDays: 0 }, { dueDays: 31 }, { dueDays: 3.5 }, { dueDays: "7" }]) {
      const res = await checkoutWithBody(s.pending.id, s.custodianToken, badBody);
      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    }
    expect((await prisma.loanRequest.findUnique({ where: { id: s.pending.id } }))?.status).toBe(RequestStatus.PENDING);
    expect(await prisma.loan.count({ where: { itemId: s.item.id } })).toBe(0);
  });

  it("TEST-107: GET /api/loans/mine and GET /api/loans return dueAt, returnedAt: null, and overdue: true when past dueAt (AC-67)", async () => {
    const custodian = await createUser(Role.CUSTODIAN);
    const borrower = await createUser(Role.BORROWER);
    const item = await createItem(custodian.id, ItemStatus.ON_LOAN);
    const req = await createRequest(item.id, borrower.id, RequestStatus.FULFILLED);
    const pastDue = new Date(Date.now() - 2 * 86_400_000);
    const loan = await prisma.loan.create({
      data: {
        itemId: item.id,
        borrowerId: borrower.id,
        requestId: req.id,
        custodianId: custodian.id,
        status: LoanStatus.ACTIVE,
        dueAt: pastDue,
      },
    });

    const bRes = await request(app).get("/api/loans/mine").set(bearer(await tokenOf(borrower)));
    expect(bRes.status).toBe(200);
    expect(bRes.body).toHaveLength(1);
    expect(bRes.body[0]).toMatchObject({
      id: loan.id,
      returnedAt: null,
      overdue: true,
    });
    expect(bRes.body[0].dueAt).toBe(pastDue.toISOString());

    const cRes = await request(app).get("/api/loans").set(bearer(await tokenOf(custodian)));
    expect(cRes.status).toBe(200);
    expect(cRes.body).toHaveLength(1);
    expect(cRes.body[0]).toMatchObject({
      id: loan.id,
      returnedAt: null,
      overdue: true,
    });
    expect(cRes.body[0].dueAt).toBe(pastDue.toISOString());
  });

  it("TEST-108: access control on /api/loans and /api/loans/mine preserves 401, 403, and ownership isolation (AC-67)", async () => {
    const custodian1 = await createUser(Role.CUSTODIAN);
    const custodian2 = await createUser(Role.CUSTODIAN);
    const borrower1 = await createUser(Role.BORROWER);
    const borrower2 = await createUser(Role.BORROWER);
    const item = await createItem(custodian1.id, ItemStatus.ON_LOAN);
    const req = await createRequest(item.id, borrower1.id, RequestStatus.FULFILLED);
    await prisma.loan.create({
      data: {
        itemId: item.id,
        borrowerId: borrower1.id,
        requestId: req.id,
        custodianId: custodian1.id,
        status: LoanStatus.ACTIVE,
        dueAt: new Date(Date.now() - 86_400_000),
      },
    });

    expect((await request(app).get("/api/loans")).status).toBe(401);
    expect((await request(app).get("/api/loans/mine")).status).toBe(401);

    const b2Token = await tokenOf(borrower2);
    const c2Token = await tokenOf(custodian2);
    expect((await request(app).get("/api/loans").set(bearer(b2Token))).status).toBe(403);
    expect((await request(app).get("/api/loans/mine").set(bearer(c2Token))).status).toBe(403);

    const b2Loans = await request(app).get("/api/loans/mine").set(bearer(b2Token));
    expect(b2Loans.status).toBe(200);
    expect(b2Loans.body).toEqual([]);

    const c2Loans = await request(app).get("/api/loans").set(bearer(c2Token));
    expect(c2Loans.status).toBe(200);
    expect(c2Loans.body).toEqual([]);
  });
});
