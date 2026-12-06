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

afterEach(cleanupCheckoutData);
afterAll(async () => {
  await prisma.$disconnect();
});

async function seedLoan(params: {
  custodianId: string;
  borrowerId: string;
  itemName: string;
  assetTag: string;
  status: LoanStatus;
  dueAt: Date;
}) {
  const item = await prisma.item.create({
    data: {
      assetTag: params.assetTag,
      name: params.itemName,
      status: params.status === LoanStatus.ACTIVE ? ItemStatus.ON_LOAN : ItemStatus.AVAILABLE,
      managedBy: params.custodianId,
    },
  });
  const req = await createRequest(item.id, params.borrowerId, RequestStatus.FULFILLED);
  const loan = await prisma.loan.create({
    data: {
      itemId: item.id,
      borrowerId: params.borrowerId,
      requestId: req.id,
      custodianId: params.custodianId,
      status: params.status,
      dueAt: params.dueAt,
      ...(params.status === LoanStatus.RETURNED ? { returnedAt: new Date() } : {}),
    },
  });
  return { item, loan };
}

describe("F-11 Search and Filtering API (FR-15, FR-22, AC-85 to AC-88)", () => {
  it("TEST-144: GET /api/items?q=... performs case-insensitive search on name and assetTag (AC-85)", async () => {
    const custodian = await createUser(Role.CUSTODIAN);
    const borrower = await createUser(Role.BORROWER);
    const token = await tokenOf(borrower);

    const osc = await prisma.item.create({
      data: {
        assetTag: `EQ-F05-OSC-${randomUUID().slice(0, 4)}`,
        name: "Digital Oscilloscope 200MHz",
        status: ItemStatus.AVAILABLE,
        managedBy: custodian.id,
      },
    });
    const meterTag = `EQ-F05-MTR-${randomUUID().slice(0, 4)}`;
    const meter = await prisma.item.create({
      data: {
        assetTag: meterTag,
        name: "Bench Multimeter",
        status: ItemStatus.AVAILABLE,
        managedBy: custodian.id,
      },
    });

    const byName = await request(app).get("/api/items?q=oscilloscope").set(bearer(token));
    expect(byName.status).toBe(200);
    expect(byName.body.map((i: { id: string }) => i.id)).toContain(osc.id);
    expect(byName.body.map((i: { id: string }) => i.id)).not.toContain(meter.id);

    const byTag = await request(app)
      .get(`/api/items?q=${meterTag.toLowerCase()}`)
      .set(bearer(token));
    expect(byTag.status).toBe(200);
    expect(byTag.body.map((i: { id: string }) => i.id)).toEqual([meter.id]);
  });

  it("TEST-145: GET /api/items?status=MAINTENANCE returns only MAINTENANCE items without holder identity (AC-85, D-08)", async () => {
    const custodian = await createUser(Role.CUSTODIAN);
    const token = await tokenOf(custodian);

    const avail = await createItem(custodian.id, ItemStatus.AVAILABLE);
    const onLoan = await createItem(custodian.id, ItemStatus.ON_LOAN);
    const maint = await createItem(custodian.id, ItemStatus.MAINTENANCE);
    const retired = await createItem(custodian.id, ItemStatus.RETIRED);

    const res = await request(app).get("/api/items?status=MAINTENANCE").set(bearer(token));
    expect(res.status).toBe(200);
    const ids = res.body.map((i: { id: string }) => i.id);
    expect(ids).toContain(maint.id);
    expect(ids).not.toContain(avail.id);
    expect(ids).not.toContain(onLoan.id);
    expect(ids).not.toContain(retired.id);
    for (const item of res.body) {
      expect(item.status).toBe("MAINTENANCE");
      expect(item).not.toHaveProperty("borrower");
      expect(item).not.toHaveProperty("borrowerId");
    }
  });

  it("TEST-146: GET /api/items?status=INVALID returns 422 and unmatched query returns 200 [] (AC-86)", async () => {
    const borrower = await createUser(Role.BORROWER);
    const token = await tokenOf(borrower);

    const invalid = await request(app).get("/api/items?status=INVALID").set(bearer(token));
    expect(invalid.status).toBe(422);
    expect(invalid.body.error.code).toBe("VALIDATION_ERROR");

    const empty = await request(app).get("/api/items?q=no-such-item-xyz-999").set(bearer(token));
    expect(empty.status).toBe(200);
    expect(empty.body).toEqual([]);
  });

  it("TEST-147: GET /api/loans/mine filters own loans by overdue, status, and q without leaking others (AC-87, BR-04)", async () => {
    const custodian = await createUser(Role.CUSTODIAN);
    const borrower1 = await createUser(Role.BORROWER);
    const borrower2 = await createUser(Role.BORROWER);
    const b1Token = await tokenOf(borrower1);

    const past = new Date(Date.now() - 3 * 86_400_000);
    const future = new Date(Date.now() + 3 * 86_400_000);

    const b1Overdue = await seedLoan({
      custodianId: custodian.id,
      borrowerId: borrower1.id,
      itemName: "Thermal Camera Alpha",
      assetTag: `EQ-F05-A1-${randomUUID().slice(0, 4)}`,
      status: LoanStatus.ACTIVE,
      dueAt: past,
    });
    const b1OnTime = await seedLoan({
      custodianId: custodian.id,
      borrowerId: borrower1.id,
      itemName: "Logic Probe Beta",
      assetTag: `EQ-F05-B1-${randomUUID().slice(0, 4)}`,
      status: LoanStatus.ACTIVE,
      dueAt: future,
    });
    const b1Returned = await seedLoan({
      custodianId: custodian.id,
      borrowerId: borrower1.id,
      itemName: "Soldering Iron Gamma",
      assetTag: `EQ-F05-C1-${randomUUID().slice(0, 4)}`,
      status: LoanStatus.RETURNED,
      dueAt: past,
    });
    const b2Overdue = await seedLoan({
      custodianId: custodian.id,
      borrowerId: borrower2.id,
      itemName: "Thermal Camera Foreign",
      assetTag: `EQ-F05-D2-${randomUUID().slice(0, 4)}`,
      status: LoanStatus.ACTIVE,
      dueAt: past,
    });

    const overdueRes = await request(app).get("/api/loans/mine?overdue=true").set(bearer(b1Token));
    expect(overdueRes.status).toBe(200);
    expect(overdueRes.body.map((l: { id: string }) => l.id)).toEqual([b1Overdue.loan.id]);
    expect(overdueRes.body[0].overdue).toBe(true);

    const returnedRes = await request(app).get("/api/loans/mine?status=RETURNED").set(bearer(b1Token));
    expect(returnedRes.status).toBe(200);
    expect(returnedRes.body.map((l: { id: string }) => l.id)).toEqual([b1Returned.loan.id]);
    expect(returnedRes.body[0].overdue).toBe(false);

    const allSearchRes = await request(app)
      .get("/api/loans/mine?status=ALL&q=Thermal")
      .set(bearer(b1Token));
    expect(allSearchRes.status).toBe(200);
    const allIds = allSearchRes.body.map((l: { id: string }) => l.id);
    expect(allIds).toEqual([b1Overdue.loan.id]);
    expect(allIds).not.toContain(b2Overdue.loan.id);
    expect(allIds).not.toContain(b1OnTime.loan.id);
  });

  it("TEST-148: GET /api/loans filters strictly within custodian managed_by scope (AC-88, BR-03)", async () => {
    const custodian1 = await createUser(Role.CUSTODIAN);
    const custodian2 = await createUser(Role.CUSTODIAN);
    const borrower = await createUser(Role.BORROWER);
    const c1Token = await tokenOf(custodian1);

    const past = new Date(Date.now() - 2 * 86_400_000);
    const future = new Date(Date.now() + 2 * 86_400_000);

    const c1Overdue = await seedLoan({
      custodianId: custodian1.id,
      borrowerId: borrower.id,
      itemName: "Scope Meter One",
      assetTag: `EQ-F05-C1O-${randomUUID().slice(0, 4)}`,
      status: LoanStatus.ACTIVE,
      dueAt: past,
    });
    await seedLoan({
      custodianId: custodian1.id,
      borrowerId: borrower.id,
      itemName: "Scope Meter Two",
      assetTag: `EQ-F05-C1N-${randomUUID().slice(0, 4)}`,
      status: LoanStatus.ACTIVE,
      dueAt: future,
    });
    const c2Tag = `EQ-F05-C2F-${randomUUID().slice(0, 4)}`;
    await seedLoan({
      custodianId: custodian2.id,
      borrowerId: borrower.id,
      itemName: "Foreign Scope Item",
      assetTag: c2Tag,
      status: LoanStatus.ACTIVE,
      dueAt: past,
    });

    const foreignSearch = await request(app)
      .get(`/api/loans?status=ALL&q=${c2Tag}`)
      .set(bearer(c1Token));
    expect(foreignSearch.status).toBe(200);
    expect(foreignSearch.body).toEqual([]);

    const overdueRes = await request(app).get("/api/loans?overdue=true").set(bearer(c1Token));
    expect(overdueRes.status).toBe(200);
    expect(overdueRes.body.map((l: { id: string }) => l.id)).toEqual([c1Overdue.loan.id]);

    // Search by borrower displayName still respects custodian1 scope
    const byBorrower = await request(app)
      .get(`/api/loans?status=ALL&q=${encodeURIComponent(borrower.username)}`)
      .set(bearer(c1Token));
    expect(byBorrower.status).toBe(200);
    expect(byBorrower.body.length).toBe(2);
  });

  it("TEST-149: invalid query params on /api/loans and /api/loans/mine return 422 VALIDATION_ERROR (AC-87, AC-88)", async () => {
    const custodian = await createUser(Role.CUSTODIAN);
    const borrower = await createUser(Role.BORROWER);

    const r1 = await request(app)
      .get("/api/loans?overdue=maybe")
      .set(bearer(await tokenOf(custodian)));
    expect(r1.status).toBe(422);
    expect(r1.body.error.code).toBe("VALIDATION_ERROR");

    const r2 = await request(app)
      .get("/api/loans/mine?status=UNKNOWN")
      .set(bearer(await tokenOf(borrower)));
    expect(r2.status).toBe(422);
    expect(r2.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("TEST-150: unauthenticated requests get 401 and wrong roles get 403 on filtered routes (AC-87, AC-88, NFR-01)", async () => {
    const custodian = await createUser(Role.CUSTODIAN);
    const borrower = await createUser(Role.BORROWER);
    const cToken = await tokenOf(custodian);
    const bToken = await tokenOf(borrower);

    expect((await request(app).get("/api/items?q=a")).status).toBe(401);
    expect((await request(app).get("/api/loans?q=a")).status).toBe(401);
    expect((await request(app).get("/api/loans/mine?q=a")).status).toBe(401);

    expect((await request(app).get("/api/loans?q=a").set(bearer(bToken))).status).toBe(403);
    expect((await request(app).get("/api/loans/mine?q=a").set(bearer(cToken))).status).toBe(403);
  });
});
