import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { performance } from "perf_hooks";
import { ItemStatus, Role } from "@prisma/client";
import { app } from "../../src/app.js";
import { prisma } from "../../src/lib/prisma.js";
import { bearer, createUser, tokenOf } from "../helpers/checkout.js";

const PERF_PREFIX = "PERF-S305";
const ITEM_COUNT = 500;

let custodianId: string;
let borrowerId: string;
let borrowerToken: string;

describe("F-11 Catalog Performance, Indexes, and Pagination (NFR-09, AC-91, TEST-155, D-29, D-30)", () => {
  beforeAll(async () => {
    const custodian = await createUser(Role.CUSTODIAN);
    const borrower = await createUser(Role.BORROWER);
    custodianId = custodian.id;
    borrowerId = borrower.id;
    borrowerToken = await tokenOf(borrower);

    const statuses = [
      ItemStatus.AVAILABLE,
      ItemStatus.AVAILABLE,
      ItemStatus.ON_LOAN,
      ItemStatus.MAINTENANCE,
      ItemStatus.RETIRED,
    ];
    const categories = ["Oscilloscopes", "Multimeters", "Power Supplies", "Probes", null];
    const baseTime = Date.now() - 1_000_000;

    const batch = Array.from({ length: ITEM_COUNT }, (_, idx) => ({
      assetTag: `${PERF_PREFIX}-${String(idx + 1).padStart(4, "0")}`,
      name: `${PERF_PREFIX} Equipment ${String(idx + 1).padStart(4, "0")}`,
      description: `Benchmark item #${idx + 1}`,
      category: categories[idx % categories.length],
      status: statuses[idx % statuses.length],
      managedBy: custodianId,
      createdAt: new Date(baseTime + idx * 1000),
    }));

    await prisma.item.createMany({ data: batch });
  });

  afterAll(async () => {
    await prisma.item.deleteMany({
      where: { assetTag: { startsWith: `${PERF_PREFIX}-` } },
    });
    await prisma.user.deleteMany({
      where: { id: { in: [custodianId, borrowerId].filter(Boolean) } },
    });
    await prisma.$disconnect();
  });

  it("TEST-155 (indexes): PostgreSQL has non-unique indexes on items(name), items(status), and items(category) (D-30)", async () => {
    const indexes = await prisma.$queryRaw<Array<{ indexname: string; indexdef: string }>>`
      SELECT indexname, indexdef
      FROM pg_indexes
      WHERE schemaname = 'public' AND tablename = 'items'
    `;

    const defs = indexes.map((idx) => idx.indexdef.toLowerCase());
    expect(defs.some((d) => d.includes("(name)") || d.includes('("name")'))).toBe(true);
    expect(defs.some((d) => d.includes("(status)") || d.includes('("status")'))).toBe(true);
    expect(defs.some((d) => d.includes("(category)") || d.includes('("category")'))).toBe(true);
  });

  it("TEST-155 (benchmark & pagination): 500-item GET /api/items (unpaginated, filtered, paginated) completes in < 500 ms with valid bounds (AC-91, D-29, D-30)", async () => {
    // 1. Unpaginated GET /api/items -> plain array (NFR-12), < 500 ms
    const t0 = performance.now();
    const allRes = await request(app).get("/api/items").set(bearer(borrowerToken));
    const elapsedAll = performance.now() - t0;

    expect(allRes.status).toBe(200);
    expect(Array.isArray(allRes.body)).toBe(true);
    expect(allRes.body.length).toBeGreaterThanOrEqual(ITEM_COUNT);
    expect(elapsedAll).toBeLessThan(500);

    // 2. Filtered GET /api/items?q=...&status=AVAILABLE -> plain array, < 500 ms
    const t1 = performance.now();
    const filteredRes = await request(app)
      .get(`/api/items?q=${PERF_PREFIX}&status=AVAILABLE`)
      .set(bearer(borrowerToken));
    const elapsedFiltered = performance.now() - t1;

    expect(filteredRes.status).toBe(200);
    expect(Array.isArray(filteredRes.body)).toBe(true);
    expect(filteredRes.body.length).toBe(200);
    expect(elapsedFiltered).toBeLessThan(500);

    // 3. Paginated GET /api/items?q=PERF-S305&page=2&pageSize=20 -> envelope, < 500 ms
    const page1Res = await request(app)
      .get(`/api/items?q=${PERF_PREFIX}&page=1&pageSize=20`)
      .set(bearer(borrowerToken));
    expect(page1Res.status).toBe(200);
    expect(page1Res.body.items).toHaveLength(20);

    const t2 = performance.now();
    const page2Res = await request(app)
      .get(`/api/items?q=${PERF_PREFIX}&page=2&pageSize=20`)
      .set(bearer(borrowerToken));
    const elapsedPaginated = performance.now() - t2;

    expect(page2Res.status).toBe(200);
    expect(page2Res.body.total).toBe(ITEM_COUNT);
    expect(page2Res.body.page).toBe(2);
    expect(page2Res.body.pageSize).toBe(20);
    expect(page2Res.body.totalPages).toBe(25);
    expect(page2Res.body.items).toHaveLength(20);
    expect(elapsedPaginated).toBeLessThan(500);

    // Deterministic non-overlapping pages
    const page1Ids = new Set(page1Res.body.items.map((i: { id: string }) => i.id));
    for (const item of page2Res.body.items) {
      expect(page1Ids.has(item.id)).toBe(false);
    }

    // 4. Empty paginated result -> total: 0, totalPages: 0, items: []
    const emptyPage = await request(app)
      .get("/api/items?q=NO-MATCH-PERF-XYZ&page=1&pageSize=20")
      .set(bearer(borrowerToken));
    expect(emptyPage.status).toBe(200);
    expect(emptyPage.body).toEqual({
      items: [],
      total: 0,
      page: 1,
      pageSize: 20,
      totalPages: 0,
    });

    // 5. Invalid pagination params -> 422 VALIDATION_ERROR
    const invalidPage = await request(app)
      .get("/api/items?page=0")
      .set(bearer(borrowerToken));
    expect(invalidPage.status).toBe(422);
    expect(invalidPage.body.error.code).toBe("VALIDATION_ERROR");

    const invalidPageSize = await request(app)
      .get("/api/items?pageSize=101")
      .set(bearer(borrowerToken));
    expect(invalidPageSize.status).toBe(422);
    expect(invalidPageSize.body.error.code).toBe("VALIDATION_ERROR");
  });
});
