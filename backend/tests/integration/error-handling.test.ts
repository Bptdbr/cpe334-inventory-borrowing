import { describe, it, expect, afterEach, afterAll, vi } from "vitest";
import request from "supertest";
import { randomUUID } from "crypto";
import { Role } from "@prisma/client";
import { app } from "../../src/app.js";
import { prisma } from "../../src/lib/prisma.js";
import {
  bearer,
  cleanupCheckoutData,
  createItem,
  createUser,
  tokenOf,
} from "../helpers/checkout.js";

const LEAK_PATTERN = /SyntaxError|Unexpected token|JSON\.parse|SELECT|INSERT|UPDATE|DELETE|prisma|P20\d{2}|stack|\.ts|\.js|C:\\|\/app\//i;

function assertUniformError(
  body: unknown,
  expectedCode: string,
  expectedMessage?: string,
) {
  expect(body).toEqual(
    expect.objectContaining({
      error: expect.objectContaining({
        code: expectedCode,
        message: expectedMessage ?? expect.any(String),
      }),
    }),
  );
  const errorObj = (body as { error: Record<string, unknown> }).error;
  expect(Object.keys(errorObj).sort()).toEqual(["code", "message"]);
  expect(JSON.stringify(body)).not.toMatch(LEAK_PATTERN);
}

afterEach(async () => {
  vi.restoreAllMocks();
  await cleanupCheckoutData();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("F-13 Uniform Error Handling without Stack Traces (AC-97, NFR-05, D-32)", () => {
  it("TEST-167: malformed JSON body returns uniform 400 INVALID_JSON across JSON endpoints without leakage", async () => {
    const custodian = await createUser(Role.CUSTODIAN);
    const borrower = await createUser(Role.BORROWER);
    const custodianToken = await tokenOf(custodian);
    const borrowerToken = await tokenOf(borrower);
    const item = await createItem(custodian.id);
    const id = randomUUID();

    const targets: Array<{
      method: "post" | "patch";
      path: string;
      token?: string;
    }> = [
      { method: "post", path: "/api/auth/login" },
      { method: "post", path: "/api/items", token: custodianToken },
      { method: "patch", path: `/api/items/${item.id}`, token: custodianToken },
      { method: "post", path: `/api/items/${item.id}/status`, token: custodianToken },
      { method: "post", path: "/api/requests", token: borrowerToken },
      { method: "post", path: `/api/requests/${id}/checkout`, token: custodianToken },
      { method: "post", path: `/api/requests/${id}/reject`, token: custodianToken },
    ];

    for (const target of targets) {
      const req = request(app)
        [target.method](target.path)
        .set("Content-Type", "application/json");
      if (target.token) {
        req.set(bearer(target.token));
      }
      const res = await req.send("{ bad");

      expect(res.status, `${target.method.toUpperCase()} ${target.path}`).toBe(400);
      assertUniformError(res.body, "INVALID_JSON", "Malformed JSON request body.");
    }
  });

  it("TEST-167: unexpected internal errors across Sprint 1-3 endpoints return 500 INTERNAL_ERROR with zero stack/SQL/path leak", async () => {
    const custodian = await createUser(Role.CUSTODIAN);
    const borrower = await createUser(Role.BORROWER);
    const custodianToken = await tokenOf(custodian);
    const borrowerToken = await tokenOf(borrower);
    const item = await createItem(custodian.id);
    const uuid = randomUUID();

    vi.spyOn(console, "error").mockImplementation(() => {});
    const leakedError = () =>
      new Error(
        "PrismaClientKnownRequestError P2025: SELECT * FROM items WHERE managed_by = 'secret' at C:\\repo\\backend\\src\\service.ts:99",
      );

    const endpoints: Array<{
      label: string;
      stub: () => { mockRestore: () => void };
      call: () => Promise<request.Response>;
    }> = [
      {
        label: "POST /api/auth/login",
        stub: () => vi.spyOn(prisma.user, "findUnique").mockRejectedValueOnce(leakedError()),
        call: () => request(app).post("/api/auth/login").send({ username: custodian.username, password: "x" }),
      },
      {
        label: "GET /api/auth/me (auth DB failure)",
        stub: () => vi.spyOn(prisma.revokedToken, "findUnique").mockRejectedValueOnce(leakedError()),
        call: () => request(app).get("/api/auth/me").set(bearer(custodianToken)),
      },
      {
        label: "POST /api/auth/logout",
        stub: () => vi.spyOn(prisma.revokedToken, "upsert").mockRejectedValueOnce(leakedError()),
        call: () => request(app).post("/api/auth/logout").set(bearer(custodianToken)),
      },
      {
        label: "GET /api/items",
        stub: () => vi.spyOn(prisma.item, "findMany").mockRejectedValueOnce(leakedError()),
        call: () => request(app).get("/api/items").set(bearer(borrowerToken)),
      },
      {
        label: "POST /api/items",
        stub: () => vi.spyOn(prisma.item, "create").mockRejectedValueOnce(leakedError()),
        call: () =>
          request(app)
            .post("/api/items")
            .set(bearer(custodianToken))
            .send({ assetTag: "EQ-ERR-01", name: "Probe Item" }),
      },
      {
        label: "PATCH /api/items/:id",
        stub: () => vi.spyOn(prisma, "$transaction").mockRejectedValueOnce(leakedError()),
        call: () =>
          request(app)
            .patch(`/api/items/${item.id}`)
            .set(bearer(custodianToken))
            .send({ name: "Updated Name" }),
      },
      {
        label: "POST /api/items/:id/status",
        stub: () => vi.spyOn(prisma, "$transaction").mockRejectedValueOnce(leakedError()),
        call: () =>
          request(app)
            .post(`/api/items/${item.id}/status`)
            .set(bearer(custodianToken))
            .send({ status: "MAINTENANCE" }),
      },
      {
        label: "GET /api/requests/mine",
        stub: () => vi.spyOn(prisma.loanRequest, "findMany").mockRejectedValueOnce(leakedError()),
        call: () => request(app).get("/api/requests/mine").set(bearer(borrowerToken)),
      },
      {
        label: "POST /api/requests",
        stub: () => vi.spyOn(prisma, "$transaction").mockRejectedValueOnce(leakedError()),
        call: () =>
          request(app)
            .post("/api/requests")
            .set(bearer(borrowerToken))
            .send({ itemId: item.id }),
      },
      {
        label: "GET /api/requests",
        stub: () => vi.spyOn(prisma.loanRequest, "findMany").mockRejectedValueOnce(leakedError()),
        call: () => request(app).get("/api/requests").set(bearer(custodianToken)),
      },
      {
        label: "POST /api/requests/:id/checkout",
        stub: () => vi.spyOn(prisma, "$transaction").mockRejectedValueOnce(leakedError()),
        call: () =>
          request(app)
            .post(`/api/requests/${uuid}/checkout`)
            .set(bearer(custodianToken))
            .send({}),
      },
      {
        label: "POST /api/requests/:id/reject",
        stub: () => vi.spyOn(prisma, "$transaction").mockRejectedValueOnce(leakedError()),
        call: () =>
          request(app)
            .post(`/api/requests/${uuid}/reject`)
            .set(bearer(custodianToken))
            .send({ reason: "Unavailable" }),
      },
      {
        label: "POST /api/requests/:id/cancel",
        stub: () => vi.spyOn(prisma, "$transaction").mockRejectedValueOnce(leakedError()),
        call: () =>
          request(app)
            .post(`/api/requests/${uuid}/cancel`)
            .set(bearer(borrowerToken)),
      },
      {
        label: "GET /api/loans/mine",
        stub: () => vi.spyOn(prisma.loan, "findMany").mockRejectedValueOnce(leakedError()),
        call: () => request(app).get("/api/loans/mine").set(bearer(borrowerToken)),
      },
      {
        label: "GET /api/loans",
        stub: () => vi.spyOn(prisma.loan, "findMany").mockRejectedValueOnce(leakedError()),
        call: () => request(app).get("/api/loans").set(bearer(custodianToken)),
      },
      {
        label: "POST /api/loans/:id/return",
        stub: () => vi.spyOn(prisma, "$transaction").mockRejectedValueOnce(leakedError()),
        call: () =>
          request(app)
            .post(`/api/loans/${uuid}/return`)
            .set(bearer(custodianToken)),
      },
      {
        label: "GET /api/inventory/summary",
        stub: () => vi.spyOn(prisma.item, "findMany").mockRejectedValueOnce(leakedError()),
        call: () => request(app).get("/api/inventory/summary").set(bearer(custodianToken)),
      },
    ];

    for (const ep of endpoints) {
      const spy = ep.stub();
      try {
        const res = await ep.call();
        expect(res.status, ep.label).toBe(500);
        assertUniformError(res.body, "INTERNAL_ERROR", "Something went wrong, please try again.");
      } finally {
        spy.mockRestore();
      }
    }
  });

  it("TEST-167: unknown API routes return uniform 404 NOT_FOUND and /api/ready failure leaks nothing", async () => {
    const notFoundRes = await request(app).get("/api/non-existent-endpoint");
    expect(notFoundRes.status).toBe(404);
    assertUniformError(notFoundRes.body, "NOT_FOUND", "This record was not found.");

    vi.spyOn(prisma, "$queryRaw").mockRejectedValueOnce(
      new Error("ECONNREFUSED postgresql://user:secret@localhost:5432/db at /app/src/app.ts:29"),
    );
    const readyRes = await request(app).get("/api/ready");
    expect(readyRes.status).toBe(503);
    expect(readyRes.body).toEqual({ status: "unready" });
    expect(JSON.stringify(readyRes.body)).not.toMatch(/ECONNREFUSED|postgresql|secret|5432|app\.ts/i);
  });
});
