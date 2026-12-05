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
  createLoan,
  createRequest,
  createUser,
  tokenOf,
} from "../helpers/checkout.js";

const returnLoanReq = (id: string, token?: string) => {
  const r = request(app).post(`/api/loans/${id}/return`);
  return token ? r.set(bearer(token)) : r;
};

async function setupActiveLoan(dueAt?: Date) {
  const custodian = await createUser(Role.CUSTODIAN);
  const borrower = await createUser(Role.BORROWER);
  const item = await createItem(custodian.id, ItemStatus.ON_LOAN);
  const fulfilledReq = await createRequest(item.id, borrower.id, RequestStatus.FULFILLED);
  const loan = await prisma.loan.create({
    data: {
      itemId: item.id,
      borrowerId: borrower.id,
      requestId: fulfilledReq.id,
      custodianId: custodian.id,
      status: LoanStatus.ACTIVE,
      ...(dueAt ? { dueAt } : {}),
    },
  });
  return {
    custodian,
    borrower,
    item,
    fulfilledReq,
    loan,
    custodianToken: await tokenOf(custodian),
    borrowerToken: await tokenOf(borrower),
  };
}

afterEach(cleanupCheckoutData);
afterAll(async () => {
  await prisma.$disconnect();
});

describe("POST /api/loans/:id/return (F-07)", () => {
  it("TEST-91: managing custodian returns an ACTIVE loan: 200, RETURNED, returnedAt set, item AVAILABLE (AC-56)", async () => {
    const s = await setupActiveLoan();
    const res = await returnLoanReq(s.loan.id, s.custodianToken);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: s.loan.id,
      itemId: s.item.id,
      borrowerId: s.borrower.id,
      requestId: s.fulfilledReq.id,
      custodianId: s.custodian.id,
      status: "RETURNED",
      overdue: false,
    });
    expect(res.body.returnedAt).toBeTruthy();
    expect(res.body.dueAt).toBeTruthy();

    const dbLoan = await prisma.loan.findUnique({ where: { id: s.loan.id } });
    const dbItem = await prisma.item.findUnique({ where: { id: s.item.id } });
    expect(dbLoan?.status).toBe(LoanStatus.RETURNED);
    expect(dbLoan?.returnedAt).not.toBeNull();
    expect(dbItem?.status).toBe(ItemStatus.AVAILABLE);
  });

  it("TEST-92: returning an already RETURNED loan returns 409 LOAN_NOT_ACTIVE and changes nothing (AC-57)", async () => {
    const s = await setupActiveLoan();
    const first = await returnLoanReq(s.loan.id, s.custodianToken);
    expect(first.status).toBe(200);

    const second = await returnLoanReq(s.loan.id, s.custodianToken);
    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe("LOAN_NOT_ACTIVE");
    expect((await prisma.loan.findUnique({ where: { id: s.loan.id } }))?.status).toBe(LoanStatus.RETURNED);
    expect((await prisma.item.findUnique({ where: { id: s.item.id } }))?.status).toBe(ItemStatus.AVAILABLE);
  });

  it("TEST-93: another custodian gets 404 NOT_FOUND and nothing changes (AC-58)", async () => {
    const s = await setupActiveLoan();
    const otherCustodian = await createUser(Role.CUSTODIAN);
    const res = await returnLoanReq(s.loan.id, await tokenOf(otherCustodian));

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
    expect((await prisma.loan.findUnique({ where: { id: s.loan.id } }))?.status).toBe(LoanStatus.ACTIVE);
    expect((await prisma.item.findUnique({ where: { id: s.item.id } }))?.status).toBe(ItemStatus.ON_LOAN);
  });

  it("TEST-94: a borrower gets 403 FORBIDDEN_ROLE and loan stays ACTIVE (AC-59)", async () => {
    const s = await setupActiveLoan();
    const res = await returnLoanReq(s.loan.id, s.borrowerToken);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN_ROLE");
    expect((await prisma.loan.findUnique({ where: { id: s.loan.id } }))?.status).toBe(LoanStatus.ACTIVE);
  });

  it("TEST-95: no token returns 401 UNAUTHENTICATED (AC-59)", async () => {
    const s = await setupActiveLoan();
    const res = await returnLoanReq(s.loan.id);

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHENTICATED");
  });

  it("TEST-96: malformed UUID returns 422 VALIDATION_ERROR and random UUID returns 404 NOT_FOUND (AC-56, boundary)", async () => {
    const custodian = await createUser(Role.CUSTODIAN);
    const token = await tokenOf(custodian);

    const bad = await returnLoanReq("not-a-uuid", token);
    expect(bad.status).toBe(422);
    expect(bad.body.error.code).toBe("VALIDATION_ERROR");

    const missing = await returnLoanReq(randomUUID(), token);
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe("NOT_FOUND");
  });

  it("TEST-97: two concurrent returns on the same ACTIVE loan: one 200, one 409 LOAN_NOT_ACTIVE (AC-60)", async () => {
    const s = await setupActiveLoan();
    const results = await Promise.all([
      returnLoanReq(s.loan.id, s.custodianToken),
      returnLoanReq(s.loan.id, s.custodianToken),
    ]);

    const statuses = results.map((r) => r.status).sort();
    expect(statuses).toEqual([200, 409]);
    const loser = results.find((r) => r.status === 409)!;
    expect(loser.body.error.code).toBe("LOAN_NOT_ACTIVE");
    expect((await prisma.item.findUnique({ where: { id: s.item.id } }))?.status).toBe(ItemStatus.AVAILABLE);
    expect(await prisma.loan.count({ where: { itemId: s.item.id, status: LoanStatus.ACTIVE } })).toBe(0);
  });

  it("TEST-98: after return, another borrower can request and custodian can check out the item again (AC-61, BR-14)", async () => {
    const s = await setupActiveLoan();
    const ret = await returnLoanReq(s.loan.id, s.custodianToken);
    expect(ret.status).toBe(200);

    const borrower2 = await createUser(Role.BORROWER);
    const borrower2Token = await tokenOf(borrower2);

    const reqRes = await request(app)
      .post("/api/requests")
      .set(bearer(borrower2Token))
      .send({ itemId: s.item.id });
    expect(reqRes.status).toBe(201);

    const checkoutRes = await request(app)
      .post(`/api/requests/${reqRes.body.id}/checkout`)
      .set(bearer(s.custodianToken));
    expect(checkoutRes.status).toBe(201);
    expect(checkoutRes.body.status).toBe("ACTIVE");

    expect(await prisma.loan.count({ where: { itemId: s.item.id } })).toBe(2);
    expect(await prisma.loan.count({ where: { itemId: s.item.id, status: LoanStatus.ACTIVE } })).toBe(1);
    expect(await prisma.loan.count({ where: { itemId: s.item.id, status: LoanStatus.RETURNED } })).toBe(1);
    expect((await prisma.item.findUnique({ where: { id: s.item.id } }))?.status).toBe(ItemStatus.ON_LOAN);
  });

  it("TEST-100: returning an overdue ACTIVE loan succeeds with 200 RETURNED and overdue: false (AC-56, Q-07)", async () => {
    const pastDue = new Date(Date.now() - 2 * 86_400_000);
    const s = await setupActiveLoan(pastDue);
    const res = await returnLoanReq(s.loan.id, s.custodianToken);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("RETURNED");
    expect(res.body.overdue).toBe(false);
    expect(new Date(res.body.returnedAt).getTime()).toBeGreaterThan(new Date(res.body.dueAt).getTime());
  });
});
