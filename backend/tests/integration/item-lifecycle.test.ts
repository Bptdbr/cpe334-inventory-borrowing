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

const patchItem = (id: string, body?: unknown, token?: string) => {
  const r = request(app).patch(`/api/items/${id}`);
  if (token) r.set(bearer(token));
  if (body !== undefined) r.send(body);
  return r;
};

const postStatus = (id: string, body?: unknown, token?: string) => {
  const r = request(app).post(`/api/items/${id}/status`);
  if (token) r.set(bearer(token));
  if (body !== undefined) r.send(body);
  return r;
};

const postCheckout = (requestId: string, token: string) =>
  request(app).post(`/api/requests/${requestId}/checkout`).set(bearer(token));

async function setupItem(status: ItemStatus = ItemStatus.AVAILABLE) {
  const custodian = await createUser(Role.CUSTODIAN);
  const borrower = await createUser(Role.BORROWER);
  const item = await createItem(custodian.id, status);
  return {
    custodian,
    borrower,
    item,
    custodianToken: await tokenOf(custodian),
    borrowerToken: await tokenOf(borrower),
  };
}

afterEach(cleanupCheckoutData);
afterAll(async () => {
  await prisma.$disconnect();
});

describe("PATCH /api/items/:id & POST /api/items/:id/status (F-10)", () => {
  it("TEST-127: managing custodian updates name and description, then partial name; assetTag and managedBy unchanged (AC-77)", async () => {
    const s = await setupItem(ItemStatus.AVAILABLE);

    const res1 = await patchItem(
      s.item.id,
      { name: "Oscilloscope Pro", description: "Calibrated" },
      s.custodianToken,
    );
    expect(res1.status).toBe(200);
    expect(res1.body).toMatchObject({
      id: s.item.id,
      assetTag: s.item.assetTag,
      name: "Oscilloscope Pro",
      description: "Calibrated",
      status: ItemStatus.AVAILABLE,
      managedBy: s.custodian.id,
    });

    const res2 = await patchItem(s.item.id, { name: "Oscilloscope v2" }, s.custodianToken);
    expect(res2.status).toBe(200);
    expect(res2.body).toMatchObject({
      id: s.item.id,
      assetTag: s.item.assetTag,
      name: "Oscilloscope v2",
      description: "Calibrated",
      managedBy: s.custodian.id,
    });

    const dbItem = await prisma.item.findUnique({ where: { id: s.item.id } });
    expect(dbItem?.name).toBe("Oscilloscope v2");
    expect(dbItem?.description).toBe("Calibrated");
    expect(dbItem?.assetTag).toBe(s.item.assetTag);
    expect(dbItem?.managedBy).toBe(s.custodian.id);
  });

  it("TEST-128: PATCH validates boundaries (422 for empty/blank/101/1001/bad-id, 200 for 1 & 100 chars) and ignores immutable fields (AC-77)", async () => {
    const s = await setupItem(ItemStatus.AVAILABLE);

    for (const invalidBody of [
      {},
      { name: "   " },
      { name: "x".repeat(101) },
      { description: "x".repeat(1001) },
    ]) {
      const res = await patchItem(s.item.id, invalidBody, s.custodianToken);
      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    }

    const badIdRes = await patchItem("bad-id", { name: "Valid" }, s.custodianToken);
    expect(badIdRes.status).toBe(422);
    expect(badIdRes.body.error.code).toBe("VALIDATION_ERROR");

    const minRes = await patchItem(s.item.id, { name: "a" }, s.custodianToken);
    expect(minRes.status).toBe(200);
    expect(minRes.body.name).toBe("a");

    const maxName = "x".repeat(100);
    const maxRes = await patchItem(
      s.item.id,
      {
        name: maxName,
        assetTag: "HACKED-TAG",
        managedBy: randomUUID(),
        status: ItemStatus.RETIRED,
      },
      s.custodianToken,
    );
    expect(maxRes.status).toBe(200);
    expect(maxRes.body.name).toBe(maxName);
    expect(maxRes.body.assetTag).toBe(s.item.assetTag);
    expect(maxRes.body.managedBy).toBe(s.custodian.id);
    expect(maxRes.body.status).toBe(ItemStatus.AVAILABLE);
  });

  it("TEST-129: another custodian gets 404 NOT_FOUND on PATCH and /status; unknown UUID gets 404 (AC-78)", async () => {
    const s = await setupItem(ItemStatus.AVAILABLE);
    const otherCustodian = await createUser(Role.CUSTODIAN);
    const otherToken = await tokenOf(otherCustodian);

    const patchOther = await patchItem(s.item.id, { name: "Hijack" }, otherToken);
    expect(patchOther.status).toBe(404);
    expect(patchOther.body.error.code).toBe("NOT_FOUND");

    const statusOther = await postStatus(
      s.item.id,
      { status: ItemStatus.MAINTENANCE },
      otherToken,
    );
    expect(statusOther.status).toBe(404);
    expect(statusOther.body.error.code).toBe("NOT_FOUND");

    const patchUnknown = await patchItem(randomUUID(), { name: "Ghost" }, s.custodianToken);
    expect(patchUnknown.status).toBe(404);

    const statusUnknown = await postStatus(
      randomUUID(),
      { status: ItemStatus.MAINTENANCE },
      s.custodianToken,
    );
    expect(statusUnknown.status).toBe(404);

    const dbItem = await prisma.item.findUnique({ where: { id: s.item.id } });
    expect(dbItem?.name).toBe(s.item.name);
    expect(dbItem?.status).toBe(ItemStatus.AVAILABLE);
  });

  it("TEST-130: unauthenticated returns 401 and BORROWER returns 403 on PATCH and /status (AC-78)", async () => {
    const s = await setupItem(ItemStatus.AVAILABLE);

    const unauthPatch = await patchItem(s.item.id, { name: "NoAuth" });
    expect(unauthPatch.status).toBe(401);
    expect(unauthPatch.body.error.code).toBe("UNAUTHENTICATED");

    const unauthStatus = await postStatus(s.item.id, { status: ItemStatus.MAINTENANCE });
    expect(unauthStatus.status).toBe(401);
    expect(unauthStatus.body.error.code).toBe("UNAUTHENTICATED");

    const borrowerPatch = await patchItem(s.item.id, { name: "BorrowerEdit" }, s.borrowerToken);
    expect(borrowerPatch.status).toBe(403);
    expect(borrowerPatch.body.error.code).toBe("FORBIDDEN_ROLE");

    const borrowerStatus = await postStatus(
      s.item.id,
      { status: ItemStatus.MAINTENANCE },
      s.borrowerToken,
    );
    expect(borrowerStatus.status).toBe(403);
    expect(borrowerStatus.body.error.code).toBe("FORBIDDEN_ROLE");

    const dbItem = await prisma.item.findUnique({ where: { id: s.item.id } });
    expect(dbItem?.name).toBe(s.item.name);
    expect(dbItem?.status).toBe(ItemStatus.AVAILABLE);
  });

  it("TEST-131: managing custodian transitions item AVAILABLE -> MAINTENANCE -> AVAILABLE (AC-79)", async () => {
    const s = await setupItem(ItemStatus.AVAILABLE);

    const toMaint = await postStatus(
      s.item.id,
      { status: ItemStatus.MAINTENANCE },
      s.custodianToken,
    );
    expect(toMaint.status).toBe(200);
    expect(toMaint.body.status).toBe(ItemStatus.MAINTENANCE);

    const dbMaint = await prisma.item.findUnique({ where: { id: s.item.id } });
    expect(dbMaint?.status).toBe(ItemStatus.MAINTENANCE);

    const toAvail = await postStatus(
      s.item.id,
      { status: ItemStatus.AVAILABLE },
      s.custodianToken,
    );
    expect(toAvail.status).toBe(200);
    expect(toAvail.body.status).toBe(ItemStatus.AVAILABLE);

    const dbAvail = await prisma.item.findUnique({ where: { id: s.item.id } });
    expect(dbAvail?.status).toBe(ItemStatus.AVAILABLE);
  });

  it("TEST-132: managing custodian retires AVAILABLE and MAINTENANCE items to RETIRED (AC-80)", async () => {
    const custodian = await createUser(Role.CUSTODIAN);
    const token = await tokenOf(custodian);
    const availItem = await createItem(custodian.id, ItemStatus.AVAILABLE);
    const maintItem = await createItem(custodian.id, ItemStatus.MAINTENANCE);

    const res1 = await postStatus(availItem.id, { status: ItemStatus.RETIRED }, token);
    expect(res1.status).toBe(200);
    expect(res1.body.status).toBe(ItemStatus.RETIRED);

    const res2 = await postStatus(maintItem.id, { status: ItemStatus.RETIRED }, token);
    expect(res2.status).toBe(200);
    expect(res2.body.status).toBe(ItemStatus.RETIRED);

    const [db1, db2] = await Promise.all([
      prisma.item.findUnique({ where: { id: availItem.id } }),
      prisma.item.findUnique({ where: { id: maintItem.id } }),
    ]);
    expect(db1?.status).toBe(ItemStatus.RETIRED);
    expect(db2?.status).toBe(ItemStatus.RETIRED);
  });

  it("TEST-133: RETIRED item rejects all status transitions and PATCH edits with 409 INVALID_TRANSITION (AC-80)", async () => {
    const s = await setupItem(ItemStatus.RETIRED);

    for (const target of [ItemStatus.AVAILABLE, ItemStatus.MAINTENANCE, ItemStatus.RETIRED]) {
      const res = await postStatus(s.item.id, { status: target }, s.custodianToken);
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe("INVALID_TRANSITION");
    }

    const patchRes = await patchItem(s.item.id, { name: "New" }, s.custodianToken);
    expect(patchRes.status).toBe(409);
    expect(patchRes.body.error.code).toBe("INVALID_TRANSITION");

    const dbItem = await prisma.item.findUnique({ where: { id: s.item.id } });
    expect(dbItem?.status).toBe(ItemStatus.RETIRED);
    expect(dbItem?.name).toBe(s.item.name);
  });

  it("TEST-134: ON_LOAN item rejects MAINTENANCE/RETIRED/AVAILABLE status changes with 409 ITEM_ON_LOAN (AC-81)", async () => {
    const s = await setupItem(ItemStatus.ON_LOAN);

    for (const target of [ItemStatus.MAINTENANCE, ItemStatus.RETIRED, ItemStatus.AVAILABLE]) {
      const res = await postStatus(s.item.id, { status: target }, s.custodianToken);
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe("ITEM_ON_LOAN");
    }

    const dbItem = await prisma.item.findUnique({ where: { id: s.item.id } });
    expect(dbItem?.status).toBe(ItemStatus.ON_LOAN);
  });

  it("TEST-135: /status rejects ON_LOAN, UNKNOWN, empty body, bad UUID with 422; same-status transition returns 409 INVALID_TRANSITION (AC-81)", async () => {
    const s = await setupItem(ItemStatus.AVAILABLE);

    for (const body of [{ status: "ON_LOAN" }, { status: "UNKNOWN" }, {}]) {
      const res = await postStatus(s.item.id, body, s.custodianToken);
      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    }

    const badIdRes = await postStatus(
      "bad-id",
      { status: ItemStatus.MAINTENANCE },
      s.custodianToken,
    );
    expect(badIdRes.status).toBe(422);
    expect(badIdRes.body.error.code).toBe("VALIDATION_ERROR");

    const noopAvail = await postStatus(
      s.item.id,
      { status: ItemStatus.AVAILABLE },
      s.custodianToken,
    );
    expect(noopAvail.status).toBe(409);
    expect(noopAvail.body.error.code).toBe("INVALID_TRANSITION");

    // Also test MAINTENANCE -> MAINTENANCE no-op
    await postStatus(s.item.id, { status: ItemStatus.MAINTENANCE }, s.custodianToken);
    const noopMaint = await postStatus(
      s.item.id,
      { status: ItemStatus.MAINTENANCE },
      s.custodianToken,
    );
    expect(noopMaint.status).toBe(409);
    expect(noopMaint.body.error.code).toBe("INVALID_TRANSITION");
  });

  it("TEST-136: borrower cannot request MAINTENANCE or RETIRED item: 409 ITEM_UNAVAILABLE (AC-82)", async () => {
    const custodian = await createUser(Role.CUSTODIAN);
    const borrower = await createUser(Role.BORROWER);
    const borrowerToken = await tokenOf(borrower);
    const maintItem = await createItem(custodian.id, ItemStatus.MAINTENANCE);
    const retiredItem = await createItem(custodian.id, ItemStatus.RETIRED);

    const res1 = await request(app)
      .post("/api/requests")
      .set(bearer(borrowerToken))
      .send({ itemId: maintItem.id });
    expect(res1.status).toBe(409);
    expect(res1.body.error.code).toBe("ITEM_UNAVAILABLE");

    const res2 = await request(app)
      .post("/api/requests")
      .set(bearer(borrowerToken))
      .send({ itemId: retiredItem.id });
    expect(res2.status).toBe(409);
    expect(res2.body.error.code).toBe("ITEM_UNAVAILABLE");

    const created = await prisma.loanRequest.findMany({
      where: { itemId: { in: [maintItem.id, retiredItem.id] } },
    });
    expect(created).toHaveLength(0);
  });

  it("TEST-137: existing PENDING request stays PENDING when item moves to MAINTENANCE or RETIRED, and checkout returns 409 ITEM_UNAVAILABLE (AC-82, Q-04)", async () => {
    const s = await setupItem(ItemStatus.AVAILABLE);
    const req1 = await createRequest(s.item.id, s.borrower.id, RequestStatus.PENDING);

    // Move to MAINTENANCE
    const toMaint = await postStatus(
      s.item.id,
      { status: ItemStatus.MAINTENANCE },
      s.custodianToken,
    );
    expect(toMaint.status).toBe(200);

    const coMaint = await postCheckout(req1.id, s.custodianToken);
    expect(coMaint.status).toBe(409);
    expect(coMaint.body.error.code).toBe("ITEM_UNAVAILABLE");

    const dbReqAfterMaint = await prisma.loanRequest.findUnique({ where: { id: req1.id } });
    expect(dbReqAfterMaint?.status).toBe(RequestStatus.PENDING);

    // Move to RETIRED
    const toRetired = await postStatus(
      s.item.id,
      { status: ItemStatus.RETIRED },
      s.custodianToken,
    );
    expect(toRetired.status).toBe(200);

    const coRetired = await postCheckout(req1.id, s.custodianToken);
    expect(coRetired.status).toBe(409);
    expect(coRetired.body.error.code).toBe("ITEM_UNAVAILABLE");

    const dbReqAfterRetired = await prisma.loanRequest.findUnique({ where: { id: req1.id } });
    expect(dbReqAfterRetired?.status).toBe(RequestStatus.PENDING);
  });

  it("TEST-138: concurrent checkout vs MAINTENANCE transition on AVAILABLE item allows exactly one winner (AC-83)", async () => {
    const s = await setupItem(ItemStatus.AVAILABLE);
    const req1 = await createRequest(s.item.id, s.borrower.id, RequestStatus.PENDING);

    const [checkoutRes, statusRes] = await Promise.all([
      postCheckout(req1.id, s.custodianToken),
      postStatus(s.item.id, { status: ItemStatus.MAINTENANCE }, s.custodianToken),
    ]);

    const checkoutWon = checkoutRes.status === 201 && statusRes.status === 409;
    const statusWon = checkoutRes.status === 409 && statusRes.status === 200;

    expect(
      checkoutWon || statusWon,
      `Expected (201, 409) or (409, 200), got (${checkoutRes.status}, ${statusRes.status})`,
    ).toBe(true);

    const dbItem = await prisma.item.findUnique({ where: { id: s.item.id } });
    const dbReq = await prisma.loanRequest.findUnique({ where: { id: req1.id } });
    const loans = await prisma.loan.findMany({ where: { itemId: s.item.id } });

    if (checkoutWon) {
      expect(statusRes.body.error.code).toBe("ITEM_ON_LOAN");
      expect(dbItem?.status).toBe(ItemStatus.ON_LOAN);
      expect(dbReq?.status).toBe(RequestStatus.FULFILLED);
      expect(loans).toHaveLength(1);
      expect(loans[0].status).toBe(LoanStatus.ACTIVE);
    } else {
      expect(checkoutRes.body.error.code).toBe("ITEM_UNAVAILABLE");
      expect(dbItem?.status).toBe(ItemStatus.MAINTENANCE);
      expect(dbReq?.status).toBe(RequestStatus.PENDING);
      expect(loans).toHaveLength(0);
    }
  });
});
