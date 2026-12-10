import { describe, it, expect, afterAll } from "vitest";
import { spawn, type ChildProcess } from "child_process";
import net from "net";
import path from "path";
import { fileURLToPath } from "url";
import { randomUUID } from "crypto";
import { ItemStatus, LoanStatus, PrismaClient, RequestStatus, Role } from "@prisma/client";
import { seed } from "../../prisma/seed.js";
import { prisma } from "../../src/lib/prisma.js";
import { TEST_PASSWORD, createUser } from "../helpers/checkout.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKEND_DIR = path.resolve(__dirname, "../..");
const TSX_CLI = path.resolve(BACKEND_DIR, "../node_modules/tsx/dist/cli.mjs");

const TAG_PREFIX = `EQ-S311-${randomUUID().slice(0, 6)}`;
const createdUserIds: string[] = [];
const activeChildren = new Set<ChildProcess>();

function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const address = srv.address();
      if (!address || typeof address === "string") {
        srv.close(() => reject(new Error("Failed to resolve ephemeral port")));
        return;
      }
      const { port } = address;
      srv.close((err) => (err ? reject(err) : resolve(port)));
    });
  });
}

async function startBackendServer(port: number): Promise<ChildProcess> {
  const child = spawn(process.execPath, [TSX_CLI, "src/server.ts"], {
    cwd: BACKEND_DIR,
    env: {
      ...process.env,
      NODE_ENV: "test",
      PORT: String(port),
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  activeChildren.add(child);

  let logs = "";
  child.stdout?.on("data", (chunk) => {
    logs += chunk.toString();
  });
  child.stderr?.on("data", (chunk) => {
    logs += chunk.toString();
  });

  const deadline = Date.now() + 15_000;
  const readyUrl = `http://127.0.0.1:${port}/api/ready`;

  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      activeChildren.delete(child);
      throw new Error(`Backend child exited early with code ${child.exitCode}:\n${logs}`);
    }
    try {
      const res = await fetch(readyUrl);
      if (res.status === 200) {
        const body = (await res.json()) as { status?: string };
        if (body.status === "ready") {
          return child;
        }
      }
    } catch {
      // Server still starting up.
    }
    await new Promise((r) => setTimeout(r, 150));
  }

  await stopBackendServer(child);
  throw new Error(`Timed out waiting for backend readiness on port ${port}:\n${logs}`);
}

async function stopBackendServer(child: ChildProcess): Promise<void> {
  if (child.exitCode !== null || child.signalCode !== null) {
    activeChildren.delete(child);
    return;
  }

  const exitPromise = new Promise<void>((resolve) => {
    child.once("exit", () => resolve());
  });

  child.kill("SIGTERM");
  const timeout = new Promise<void>((resolve) => setTimeout(resolve, 4_000));
  await Promise.race([exitPromise, timeout]);

  if (child.exitCode === null && child.signalCode === null) {
    child.kill("SIGKILL");
    await exitPromise;
  }

  activeChildren.delete(child);
}

async function apiJson<T = unknown>(
  baseUrl: string,
  route: string,
  options: { method?: string; token?: string; body?: unknown } = {},
): Promise<{ status: number; body: T }> {
  const headers: Record<string, string> = {};
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(`${baseUrl}${route}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const text = await res.text();
  const body = (text ? JSON.parse(text) : undefined) as T;
  return { status: res.status, body };
}

afterAll(async () => {
  for (const child of Array.from(activeChildren)) {
    await stopBackendServer(child);
  }

  if (createdUserIds.length > 0) {
    const managed = { item: { managedBy: { in: createdUserIds } } };
    await prisma.loan.deleteMany({
      where: { OR: [{ borrowerId: { in: createdUserIds } }, { custodianId: { in: createdUserIds } }, managed] },
    });
    await prisma.loanRequest.deleteMany({
      where: { OR: [{ borrowerId: { in: createdUserIds } }, managed] },
    });
    await prisma.item.deleteMany({
      where: { OR: [{ managedBy: { in: createdUserIds } }, { assetTag: { startsWith: TAG_PREFIX } }] },
    });
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
  } else {
    await prisma.item.deleteMany({ where: { assetTag: { startsWith: TAG_PREFIX } } });
  }

  await prisma.$disconnect();
});

describe("DEF-S1-01 Restart Persistence & Seed Repeatability (FR-18, NFR-03, AC-25 to AC-27)", () => {
  it("TEST-40, TEST-41, TEST-42: seed creates baseline accounts/items/loan and second consecutive run is idempotent", async () => {
    const seedUsernames = ["borrower1", "borrower2", "custodian1", "custodian2"];
    const seedAssetTags = ["EQ-001", "EQ-002", "EQ-003", "EQ-004", "EQ-005", "EQ-006", "EQ-007", "EQ-008"];

    await expect(seed()).resolves.toBeUndefined();

    const usersAfterFirst = await prisma.user.findMany({
      where: { username: { in: seedUsernames } },
      select: { id: true, username: true, role: true },
    });
    expect(usersAfterFirst).toHaveLength(4);
    expect(usersAfterFirst.filter((u) => u.role === Role.BORROWER)).toHaveLength(2);
    expect(usersAfterFirst.filter((u) => u.role === Role.CUSTODIAN)).toHaveLength(2);

    const custodian1 = usersAfterFirst.find((u) => u.username === "custodian1")!;
    const custodian2 = usersAfterFirst.find((u) => u.username === "custodian2")!;

    const itemsAfterFirst = await prisma.item.findMany({
      where: { assetTag: { in: seedAssetTags } },
      select: { id: true, assetTag: true, status: true, managedBy: true },
    });
    expect(itemsAfterFirst).toHaveLength(8);
    expect(itemsAfterFirst.filter((i) => i.managedBy === custodian1.id)).toHaveLength(4);
    expect(itemsAfterFirst.filter((i) => i.managedBy === custodian2.id)).toHaveLength(4);

    const eq001 = itemsAfterFirst.find((i) => i.assetTag === "EQ-001")!;
    expect(eq001.status).toBe(ItemStatus.ON_LOAN);

    const activeLoansFirst = await prisma.loan.count({
      where: { itemId: eq001.id, status: LoanStatus.ACTIVE },
    });
    expect(activeLoansFirst).toBe(1);

    const requestsCountFirst = await prisma.loanRequest.count({
      where: { itemId: { in: itemsAfterFirst.map((i) => i.id) } },
    });
    const loansCountFirst = await prisma.loan.count({
      where: { itemId: { in: itemsAfterFirst.map((i) => i.id) } },
    });

    // Second consecutive execution must not throw or create duplicate records (AC-26, TEST-41, TEST-42).
    await expect(seed()).resolves.toBeUndefined();

    const usersCountSecond = await prisma.user.count({ where: { username: { in: seedUsernames } } });
    const itemsCountSecond = await prisma.item.count({ where: { assetTag: { in: seedAssetTags } } });
    const requestsCountSecond = await prisma.loanRequest.count({
      where: { itemId: { in: itemsAfterFirst.map((i) => i.id) } },
    });
    const loansCountSecond = await prisma.loan.count({
      where: { itemId: { in: itemsAfterFirst.map((i) => i.id) } },
    });

    expect(usersCountSecond).toBe(4);
    expect(itemsCountSecond).toBe(8);
    expect(requestsCountSecond).toBe(requestsCountFirst);
    expect(loansCountSecond).toBe(loansCountFirst);
  });

  it("TEST-43: created and mutated items, requests, loans, and revoked tokens persist across real backend process stop and restart", async () => {
    const custodian = await createUser(Role.CUSTODIAN);
    const borrower = await createUser(Role.BORROWER);
    createdUserIds.push(custodian.id, borrower.id);

    const port1 = await getFreePort();
    const baseUrl1 = `http://127.0.0.1:${port1}`;
    const proc1 = await startBackendServer(port1);

    let custodianToken1: string;
    let borrowerToken1: string;
    let revokedToken: string;
    let itemAId: string;
    let itemBId: string;
    let requestAId: string;
    let loanAId: string;
    let savedDueAt: string;

    try {
      const custLogin = await apiJson<{ token: string }>(baseUrl1, "/api/auth/login", {
        method: "POST",
        body: { username: custodian.username, password: TEST_PASSWORD },
      });
      expect(custLogin.status).toBe(200);
      custodianToken1 = custLogin.body.token;

      const borLogin = await apiJson<{ token: string }>(baseUrl1, "/api/auth/login", {
        method: "POST",
        body: { username: borrower.username, password: TEST_PASSWORD },
      });
      expect(borLogin.status).toBe(200);
      borrowerToken1 = borLogin.body.token;

      // Revoke a token before restart to verify logout persistence across server restarts.
      const extraLogin = await apiJson<{ token: string }>(baseUrl1, "/api/auth/login", {
        method: "POST",
        body: { username: borrower.username, password: TEST_PASSWORD },
      });
      revokedToken = extraLogin.body.token;
      const logoutRes = await apiJson(baseUrl1, "/api/auth/logout", {
        method: "POST",
        token: revokedToken,
      });
      expect(logoutRes.status).toBe(204);

      const createA = await apiJson<{ id: string; assetTag: string; status: string }>(
        baseUrl1,
        "/api/items",
        {
          method: "POST",
          token: custodianToken1,
          body: {
            assetTag: `${TAG_PREFIX}-A`,
            name: "Persistence Bench Scope",
            description: "Initial description",
            category: "Electronics",
          },
        },
      );
      expect(createA.status).toBe(201);
      itemAId = createA.body.id;

      const patchA = await apiJson<{
        id: string;
        name: string;
        description: string;
        category: string;
      }>(baseUrl1, `/api/items/${itemAId}`, {
        method: "PATCH",
        token: custodianToken1,
        body: {
          name: "Persistence Bench Scope v2",
          description: "Calibrated before restart",
          category: "Oscilloscopes",
        },
      });
      expect(patchA.status).toBe(200);

      const reqA = await apiJson<{ id: string; status: string }>(baseUrl1, "/api/requests", {
        method: "POST",
        token: borrowerToken1,
        body: { itemId: itemAId },
      });
      expect(reqA.status).toBe(201);
      requestAId = reqA.body.id;

      const checkoutA = await apiJson<{ id: string; status: string; dueAt: string }>(
        baseUrl1,
        `/api/requests/${requestAId}/checkout`,
        {
          method: "POST",
          token: custodianToken1,
          body: { dueDays: 5 },
        },
      );
      expect(checkoutA.status).toBe(201);
      loanAId = checkoutA.body.id;
      savedDueAt = checkoutA.body.dueAt;

      const createB = await apiJson<{ id: string }>(baseUrl1, "/api/items", {
        method: "POST",
        token: custodianToken1,
        body: {
          assetTag: `${TAG_PREFIX}-B`,
          name: "Persistence Maintenance Unit",
          category: "Probes",
        },
      });
      expect(createB.status).toBe(201);
      itemBId = createB.body.id;

      const maintB = await apiJson<{ id: string; status: string }>(
        baseUrl1,
        `/api/items/${itemBId}/status`,
        {
          method: "POST",
          token: custodianToken1,
          body: { status: ItemStatus.MAINTENANCE },
        },
      );
      expect(maintB.status).toBe(200);
    } finally {
      await stopBackendServer(proc1);
    }

    // Confirm old backend process is unreachable before launching fresh instance.
    await expect(fetch(`${baseUrl1}/health`)).rejects.toThrow();

    const port2 = await getFreePort();
    const baseUrl2 = `http://127.0.0.1:${port2}`;
    const proc2 = await startBackendServer(port2);

    try {
      const meActive = await apiJson<{ id: string }>(baseUrl2, "/api/auth/me", {
        token: custodianToken1,
      });
      expect(meActive.status).toBe(200);
      expect(meActive.body.id).toBe(custodian.id);

      const meRevoked = await apiJson<{ error: { code: string } }>(baseUrl2, "/api/auth/me", {
        token: revokedToken,
      });
      expect(meRevoked.status).toBe(401);
      expect(meRevoked.body.error.code).toBe("UNAUTHENTICATED");

      const relogin = await apiJson<{ token: string }>(baseUrl2, "/api/auth/login", {
        method: "POST",
        body: { username: borrower.username, password: TEST_PASSWORD },
      });
      expect(relogin.status).toBe(200);
      const freshBorrowerToken = relogin.body.token;

      const itemsRes = await apiJson<
        Array<{
          id: string;
          assetTag: string;
          name: string;
          description: string;
          category: string | null;
          status: string;
          managedBy: string;
        }>
      >(baseUrl2, `/api/items?q=${encodeURIComponent(TAG_PREFIX)}`, {
        token: freshBorrowerToken,
      });
      expect(itemsRes.status).toBe(200);
      expect(itemsRes.body).toHaveLength(2);

      const persistedA = itemsRes.body.find((i) => i.id === itemAId)!;
      expect(persistedA).toMatchObject({
        id: itemAId,
        assetTag: `${TAG_PREFIX}-A`,
        name: "Persistence Bench Scope v2",
        description: "Calibrated before restart",
        category: "Oscilloscopes",
        status: ItemStatus.ON_LOAN,
        managedBy: custodian.id,
      });

      const persistedB = itemsRes.body.find((i) => i.id === itemBId)!;
      expect(persistedB).toMatchObject({
        id: itemBId,
        assetTag: `${TAG_PREFIX}-B`,
        name: "Persistence Maintenance Unit",
        category: "Probes",
        status: ItemStatus.MAINTENANCE,
        managedBy: custodian.id,
      });

      const requestsRes = await apiJson<Array<{ id: string; itemId: string; status: string }>>(
        baseUrl2,
        "/api/requests",
        { token: custodianToken1 },
      );
      expect(requestsRes.status).toBe(200);
      expect(requestsRes.body.find((r) => r.id === requestAId)).toMatchObject({
        id: requestAId,
        itemId: itemAId,
        status: RequestStatus.FULFILLED,
      });

      const loansRes = await apiJson<
        Array<{ id: string; itemId: string; status: string; dueAt: string; overdue: boolean }>
      >(baseUrl2, "/api/loans/mine", {
        token: freshBorrowerToken,
      });
      expect(loansRes.status).toBe(200);
      const persistedLoan = loansRes.body.find((l) => l.id === loanAId);
      expect(persistedLoan).toMatchObject({
        id: loanAId,
        itemId: itemAId,
        status: LoanStatus.ACTIVE,
        dueAt: savedDueAt,
        overdue: false,
      });

      const summaryRes = await apiJson<{
        counts: { totalItems: number; onLoan: number; maintenance: number };
      }>(baseUrl2, "/api/inventory/summary", {
        token: custodianToken1,
      });
      expect(summaryRes.status).toBe(200);
      expect(summaryRes.body.counts).toMatchObject({
        totalItems: 2,
        onLoan: 1,
        maintenance: 1,
      });

      // Continue lifecycle mutation after restart to confirm DB write continuity.
      const returnRes = await apiJson<{ id: string; status: string }>(
        baseUrl2,
        `/api/loans/${loanAId}/return`,
        {
          method: "POST",
          token: custodianToken1,
        },
      );
      expect(returnRes.status).toBe(200);
      expect(returnRes.body.status).toBe(LoanStatus.RETURNED);

      const afterReturnItems = await apiJson<Array<{ id: string; status: string }>>(
        baseUrl2,
        `/api/items?q=${encodeURIComponent(`${TAG_PREFIX}-A`)}`,
        { token: freshBorrowerToken },
      );
      expect(afterReturnItems.status).toBe(200);
      expect(afterReturnItems.body.find((i) => i.id === itemAId)?.status).toBe(ItemStatus.AVAILABLE);
    } finally {
      await stopBackendServer(proc2);
    }
  }, 45_000);

  it("TEST-44: records inserted via one PrismaClient instance persist across disconnect and fresh PrismaClient connection", async () => {
    const custodian = await createUser(Role.CUSTODIAN);
    const borrower = await createUser(Role.BORROWER);
    createdUserIds.push(custodian.id, borrower.id);

    const client1 = new PrismaClient();
    const itemTag = `${TAG_PREFIX}-DB`;
    let createdItemId: string;
    let createdRequestId: string;

    try {
      const item = await client1.item.create({
        data: {
          assetTag: itemTag,
          name: "Direct DB Persistence Probe",
          description: "Verified across Prisma reconnect",
          category: "Meters",
          status: ItemStatus.AVAILABLE,
          managedBy: custodian.id,
        },
      });
      createdItemId = item.id;

      const req = await client1.loanRequest.create({
        data: {
          itemId: createdItemId,
          borrowerId: borrower.id,
          status: RequestStatus.PENDING,
        },
      });
      createdRequestId = req.id;
    } finally {
      await client1.$disconnect();
    }

    const client2 = new PrismaClient();
    try {
      const persistedItem = await client2.item.findUnique({ where: { id: createdItemId } });
      expect(persistedItem).toMatchObject({
        id: createdItemId,
        assetTag: itemTag,
        name: "Direct DB Persistence Probe",
        description: "Verified across Prisma reconnect",
        category: "Meters",
        status: ItemStatus.AVAILABLE,
        managedBy: custodian.id,
      });

      const persistedRequest = await client2.loanRequest.findUnique({ where: { id: createdRequestId } });
      expect(persistedRequest).toMatchObject({
        id: createdRequestId,
        itemId: createdItemId,
        borrowerId: borrower.id,
        status: RequestStatus.PENDING,
      });
    } finally {
      await client2.$disconnect();
    }
  });
});
