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

afterEach(cleanupCheckoutData);

afterAll(async () => {
  await prisma.$disconnect();
});

describe("S3-13 Post-Sprint 1 Access Matrix (NFR-01, BR-03, BR-04)", () => {
  it("401 UNAUTHENTICATED: missing or revoked token is rejected on every Sprint 2 & Sprint 3 endpoint", async () => {
    const id = randomUUID();
    const user = await createUser(Role.CUSTODIAN);
    const revokedToken = await tokenOf(user);
    const logoutRes = await request(app).post("/api/auth/logout").set(bearer(revokedToken));
    expect(logoutRes.status).toBe(204);

    const targets: Array<{ method: "get" | "post" | "patch"; path: string; body?: object }> = [
      { method: "post", path: `/api/loans/${id}/return` },
      { method: "post", path: `/api/requests/${id}/reject`, body: { reason: "Unavailable" } },
      { method: "post", path: `/api/requests/${id}/cancel` },
      { method: "patch", path: `/api/items/${id}`, body: { name: "Updated", category: "Scopes" } },
      { method: "post", path: `/api/items/${id}/status`, body: { status: ItemStatus.MAINTENANCE } },
      { method: "get", path: "/api/items?q=EQ&status=AVAILABLE&category=Scopes&page=1&pageSize=10" },
      { method: "get", path: "/api/loans/mine?status=ALL&overdue=true&q=EQ" },
      { method: "get", path: "/api/loans?status=ALL&overdue=true&q=EQ" },
      { method: "get", path: "/api/inventory/summary" },
    ];

    for (const target of targets) {
      const noAuth = await request(app)[target.method](target.path).send(target.body);
      expect(noAuth.status, `no token ${target.method.toUpperCase()} ${target.path}`).toBe(401);
      expect(noAuth.body).toEqual({
        error: { code: "UNAUTHENTICATED", message: "Authentication is required." },
      });

      const revokedRes = await request(app)
        [target.method](target.path)
        .set(bearer(revokedToken))
        .send(target.body);
      expect(revokedRes.status, `revoked ${target.method.toUpperCase()} ${target.path}`).toBe(401);
      expect(revokedRes.body).toEqual({
        error: { code: "UNAUTHENTICATED", message: "Authentication is required." },
      });
    }
  });

  it("403 FORBIDDEN_ROLE: borrower cannot invoke custodian post-Sprint 1 endpoints and mutates nothing", async () => {
    const custodian = await createUser(Role.CUSTODIAN);
    const borrower = await createUser(Role.BORROWER);
    const borrowerToken = await tokenOf(borrower);

    const availItem = await createItem(custodian.id, ItemStatus.AVAILABLE);
    const pendingReq = await createRequest(availItem.id, borrower.id, RequestStatus.PENDING);

    const loanedItem = await createItem(custodian.id, ItemStatus.ON_LOAN);
    const fulfilledReq = await createRequest(loanedItem.id, borrower.id, RequestStatus.FULFILLED);
    const activeLoan = await createLoan(loanedItem.id, borrower.id, fulfilledReq.id, custodian.id);

    const custodianOnlyTargets: Array<{ method: "get" | "post" | "patch"; path: string; body?: object }> = [
      { method: "post", path: `/api/loans/${activeLoan.id}/return` },
      { method: "post", path: `/api/requests/${pendingReq.id}/reject`, body: { reason: "No access" } },
      { method: "patch", path: `/api/items/${availItem.id}`, body: { name: "Hijacked", category: "Hacked" } },
      { method: "post", path: `/api/items/${availItem.id}/status`, body: { status: ItemStatus.RETIRED } },
      { method: "get", path: "/api/loans?status=ALL&overdue=false&q=F05" },
      { method: "get", path: "/api/inventory/summary" },
    ];

    for (const target of custodianOnlyTargets) {
      const res = await request(app)
        [target.method](target.path)
        .set(bearer(borrowerToken))
        .send(target.body);
      expect(res.status, `${target.method.toUpperCase()} ${target.path}`).toBe(403);
      expect(res.body.error.code, `${target.method.toUpperCase()} ${target.path}`).toBe("FORBIDDEN_ROLE");
    }

    // Confirm zero side effects in DB
    expect((await prisma.loan.findUnique({ where: { id: activeLoan.id } }))?.status).toBe(LoanStatus.ACTIVE);
    expect((await prisma.loanRequest.findUnique({ where: { id: pendingReq.id } }))?.status).toBe(
      RequestStatus.PENDING,
    );
    const unchangedItem = await prisma.item.findUnique({ where: { id: availItem.id } });
    expect(unchangedItem?.status).toBe(ItemStatus.AVAILABLE);
    expect(unchangedItem?.name).toBe("F05 test item");
    expect(unchangedItem?.category).toBeNull();
  });

  it("403 FORBIDDEN_ROLE: custodian cannot invoke borrower post-Sprint 1 endpoints and mutates nothing", async () => {
    const custodian = await createUser(Role.CUSTODIAN);
    const borrower = await createUser(Role.BORROWER);
    const custodianToken = await tokenOf(custodian);

    const item = await createItem(custodian.id, ItemStatus.AVAILABLE);
    const pendingReq = await createRequest(item.id, borrower.id, RequestStatus.PENDING);

    const borrowerOnlyTargets: Array<{ method: "get" | "post"; path: string }> = [
      { method: "post", path: `/api/requests/${pendingReq.id}/cancel` },
      { method: "get", path: "/api/loans/mine?status=ALL&overdue=false&q=F05" },
    ];

    for (const target of borrowerOnlyTargets) {
      const res = await request(app)[target.method](target.path).set(bearer(custodianToken));
      expect(res.status, `${target.method.toUpperCase()} ${target.path}`).toBe(403);
      expect(res.body.error.code, `${target.method.toUpperCase()} ${target.path}`).toBe("FORBIDDEN_ROLE");
    }

    expect((await prisma.loanRequest.findUnique({ where: { id: pendingReq.id } }))?.status).toBe(
      RequestStatus.PENDING,
    );
  });

  it("BR-03 non-owner custodian isolation: acting on another custodian's item, request, or loan returns 404 identical to missing ID", async () => {
    const owner = await createUser(Role.CUSTODIAN);
    const intruder = await createUser(Role.CUSTODIAN);
    const borrower = await createUser(Role.BORROWER);
    const intruderToken = await tokenOf(intruder);

    const availItem = await createItem(owner.id, ItemStatus.AVAILABLE);
    const pendingReq = await createRequest(availItem.id, borrower.id, RequestStatus.PENDING);

    const loanedItem = await createItem(owner.id, ItemStatus.ON_LOAN);
    const fulfilledReq = await createRequest(loanedItem.id, borrower.id, RequestStatus.FULFILLED);
    const activeLoan = await createLoan(loanedItem.id, borrower.id, fulfilledReq.id, owner.id);

    const missingId = randomUUID();

    const probes: Array<{
      label: string;
      method: "post" | "patch";
      foreignPath: string;
      missingPath: string;
      body?: object;
    }> = [
      {
        label: "POST /api/loans/:id/return",
        method: "post",
        foreignPath: `/api/loans/${activeLoan.id}/return`,
        missingPath: `/api/loans/${missingId}/return`,
      },
      {
        label: "POST /api/requests/:id/reject",
        method: "post",
        foreignPath: `/api/requests/${pendingReq.id}/reject`,
        missingPath: `/api/requests/${missingId}/reject`,
        body: { reason: "Unauthorized attempt" },
      },
      {
        label: "PATCH /api/items/:id (details + category + spoofed managedBy)",
        method: "patch",
        foreignPath: `/api/items/${availItem.id}`,
        missingPath: `/api/items/${missingId}`,
        body: { name: "Tampered", category: "TamperedCat", managedBy: intruder.id },
      },
      {
        label: "POST /api/items/:id/status",
        method: "post",
        foreignPath: `/api/items/${availItem.id}/status`,
        missingPath: `/api/items/${missingId}/status`,
        body: { status: ItemStatus.MAINTENANCE },
      },
    ];

    for (const probe of probes) {
      const foreignRes = await request(app)
        [probe.method](probe.foreignPath)
        .set(bearer(intruderToken))
        .send(probe.body);
      const missingRes = await request(app)
        [probe.method](probe.missingPath)
        .set(bearer(intruderToken))
        .send(probe.body);

      expect(foreignRes.status, probe.label).toBe(404);
      expect(foreignRes.body, probe.label).toEqual(missingRes.body);
      expect(foreignRes.body, probe.label).toEqual({
        error: { code: "NOT_FOUND", message: expect.any(String) },
      });
    }

    // Verify owner's records are completely untouched
    expect((await prisma.loan.findUnique({ where: { id: activeLoan.id } }))?.status).toBe(LoanStatus.ACTIVE);
    expect((await prisma.loanRequest.findUnique({ where: { id: pendingReq.id } }))?.status).toBe(
      RequestStatus.PENDING,
    );
    const untouchedItem = await prisma.item.findUnique({ where: { id: availItem.id } });
    expect(untouchedItem?.managedBy).toBe(owner.id);
    expect(untouchedItem?.status).toBe(ItemStatus.AVAILABLE);
    expect(untouchedItem?.name).toBe("F05 test item");
    expect(untouchedItem?.category).toBeNull();
  });

  it("BR-04 non-owner borrower isolation: cancelling another borrower's request returns 404 identical to missing ID", async () => {
    const custodian = await createUser(Role.CUSTODIAN);
    const ownerBorrower = await createUser(Role.BORROWER);
    const intruderBorrower = await createUser(Role.BORROWER);
    const intruderToken = await tokenOf(intruderBorrower);

    const item = await createItem(custodian.id, ItemStatus.AVAILABLE);
    const foreignReq = await createRequest(item.id, ownerBorrower.id, RequestStatus.PENDING);

    const foreignRes = await request(app)
      .post(`/api/requests/${foreignReq.id}/cancel`)
      .set(bearer(intruderToken));
    const missingRes = await request(app)
      .post(`/api/requests/${randomUUID()}/cancel`)
      .set(bearer(intruderToken));

    expect(foreignRes.status).toBe(404);
    expect(foreignRes.body).toEqual(missingRes.body);
    expect((await prisma.loanRequest.findUnique({ where: { id: foreignReq.id } }))?.status).toBe(
      RequestStatus.PENDING,
    );
  });

  it("BR-03, BR-04, BR-08, D-08 read & ownership isolation across filtered loans, summary, and catalog queries", async () => {
    const custodian1 = await createUser(Role.CUSTODIAN);
    const custodian2 = await createUser(Role.CUSTODIAN);
    const borrower1 = await createUser(Role.BORROWER);
    const borrower2 = await createUser(Role.BORROWER);

    const c1Token = await tokenOf(custodian1);
    const b2Token = await tokenOf(borrower2);

    // Custodian2 owns a MAINTENANCE item, a RETIRED item, and an overdue ACTIVE loan for borrower1
    const c2Maint = await createItem(custodian2.id, ItemStatus.MAINTENANCE);
    const c2Retired = await createItem(custodian2.id, ItemStatus.RETIRED);
    const c2Loaned = await prisma.item.create({
      data: {
        assetTag: `EQ-F05-PRIV-${randomUUID().slice(0, 6)}`,
        name: "Private Overdue Scope",
        category: "Oscilloscopes",
        status: ItemStatus.ON_LOAN,
        managedBy: custodian2.id,
      },
    });
    const c2Req = await createRequest(c2Loaned.id, borrower1.id, RequestStatus.FULFILLED);
    const pastDue = new Date(Date.now() - 5 * 86_400_000);
    await prisma.loan.create({
      data: {
        itemId: c2Loaned.id,
        borrowerId: borrower1.id,
        requestId: c2Req.id,
        custodianId: custodian2.id,
        status: LoanStatus.ACTIVE,
        dueAt: pastDue,
      },
    });

    // 1. Custodian1 summary stays completely isolated from Custodian2 (counts = 0, overdueLoans = [])
    const summaryRes = await request(app).get("/api/inventory/summary").set(bearer(c1Token));
    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body).toEqual({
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

    // 2. Custodian1 filtered loans search targeting custodian2's item or borrower1 returns []
    const c1LoansByTag = await request(app)
      .get(`/api/loans?status=ALL&overdue=true&q=${encodeURIComponent(c2Loaned.assetTag)}`)
      .set(bearer(c1Token));
    expect(c1LoansByTag.status).toBe(200);
    expect(c1LoansByTag.body).toEqual([]);

    const c1LoansByBorrower = await request(app)
      .get(`/api/loans?status=ALL&q=${encodeURIComponent(borrower1.username)}`)
      .set(bearer(c1Token));
    expect(c1LoansByBorrower.status).toBe(200);
    expect(c1LoansByBorrower.body).toEqual([]);

    // 3. Borrower2 filtered loans search targeting borrower1's loaned item returns []
    const b2Loans = await request(app)
      .get(`/api/loans/mine?status=ALL&overdue=true&q=${encodeURIComponent(c2Loaned.assetTag)}`)
      .set(bearer(b2Token));
    expect(b2Loans.status).toBe(200);
    expect(b2Loans.body).toEqual([]);

    // 4. Filtered/paginated GET /api/items exposes ON_LOAN status without leaking borrower identity (D-08)
    const catalogRes = await request(app)
      .get(`/api/items?category=oscilloscopes&q=${encodeURIComponent(c2Loaned.assetTag)}&page=1&pageSize=10`)
      .set(bearer(b2Token));
    expect(catalogRes.status).toBe(200);
    expect(catalogRes.body.items).toHaveLength(1);
    const catalogJson = JSON.stringify(catalogRes.body.items[0]);
    expect(catalogJson).not.toContain(borrower1.id);
    expect(catalogJson).not.toContain(borrower1.username);
    expect(catalogJson).not.toContain("borrower");

    // 5. Client-supplied managedBy in POST /api/items is ignored (BR-08)
    const spoofCreate = await request(app)
      .post("/api/items")
      .set(bearer(c1Token))
      .send({
        assetTag: `EQ-F05-OWN-${randomUUID().slice(0, 6)}`,
        name: "Ownership Test",
        category: "Meters",
        managedBy: custodian2.id,
      });
    expect(spoofCreate.status).toBe(201);
    expect(spoofCreate.body.managedBy).toBe(custodian1.id);
    expect(c2Maint.id).toBeTruthy();
    expect(c2Retired.id).toBeTruthy();
  });
});
