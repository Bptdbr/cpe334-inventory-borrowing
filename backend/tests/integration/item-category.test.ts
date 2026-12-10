import { describe, it, expect, afterEach, afterAll } from "vitest";
import request from "supertest";
import { randomUUID } from "crypto";
import { ItemStatus, Role } from "@prisma/client";
import { app } from "../../src/app.js";
import { prisma } from "../../src/lib/prisma.js";
import {
  bearer,
  cleanupCheckoutData,
  createItem,
  createUser,
  tokenOf,
} from "../helpers/checkout.js";

afterEach(cleanupCheckoutData);
afterAll(async () => {
  await prisma.$disconnect();
});

describe("F-11 Item Categories API (FR-21, BR-08, AC-90, D-28)", () => {
  it("TEST-153: custodian assigns, filters (case-insensitive exact), clears, and validates item category", async () => {
    const custodian = await createUser(Role.CUSTODIAN);
    const borrower = await createUser(Role.BORROWER);
    const custodianToken = await tokenOf(custodian);
    const borrowerToken = await tokenOf(borrower);

    // 1. POST /api/items with padded category -> trimmed
    const tagOsc = `EQ-F05-CAT-${randomUUID().slice(0, 6)}`;
    const createOsc = await request(app)
      .post("/api/items")
      .set(bearer(custodianToken))
      .send({
        assetTag: tagOsc,
        name: "Digital Scope 200MHz",
        description: "Lab scope",
        category: "  Oscilloscopes  ",
      });
    expect(createOsc.status).toBe(201);
    expect(createOsc.body.category).toBe("Oscilloscopes");

    // 2. POST /api/items with omitted category -> null
    const tagUncat = `EQ-F05-CAT-${randomUUID().slice(0, 6)}`;
    const createUncat = await request(app)
      .post("/api/items")
      .set(bearer(custodianToken))
      .send({
        assetTag: tagUncat,
        name: "Uncategorized Probe",
      });
    expect(createUncat.status).toBe(201);
    expect(createUncat.body.category).toBeNull();

    // 3. POST /api/items with another similar-prefix category to verify exact match (not substring)
    const tagPartial = `EQ-F05-CAT-${randomUUID().slice(0, 6)}`;
    const createPartial = await request(app)
      .post("/api/items")
      .set(bearer(custodianToken))
      .send({
        assetTag: tagPartial,
        name: "Oscilloscope Accessories",
        category: "Oscilloscopes Pro",
      });
    expect(createPartial.status).toBe(201);
    expect(createPartial.body.category).toBe("Oscilloscopes Pro");

    // 4. GET /api/items?category=oscilloscopes -> case-insensitive exact match, no holder identity
    const filtered = await request(app)
      .get("/api/items?category=oscilloscopes")
      .set(bearer(borrowerToken));
    expect(filtered.status).toBe(200);
    expect(Array.isArray(filtered.body)).toBe(true);
    const filteredIds = filtered.body.map((i: { id: string }) => i.id);
    expect(filteredIds).toContain(createOsc.body.id);
    expect(filteredIds).not.toContain(createUncat.body.id);
    expect(filteredIds).not.toContain(createPartial.body.id);
    for (const item of filtered.body) {
      expect(item).not.toHaveProperty("borrower");
      expect(item).not.toHaveProperty("borrowerId");
      expect(item).toHaveProperty("category");
    }

    // 5. Blank category query param is ignored (backward compatibility NFR-12)
    const blankFilter = await request(app)
      .get("/api/items?category=%20%20%20")
      .set(bearer(borrowerToken));
    expect(blankFilter.status).toBe(200);
    const blankIds = blankFilter.body.map((i: { id: string }) => i.id);
    expect(blankIds).toContain(createOsc.body.id);
    expect(blankIds).toContain(createUncat.body.id);

    // 6. PATCH /api/items/:id sets category (category-only payload)
    const patchedSet = await request(app)
      .patch(`/api/items/${createUncat.body.id}`)
      .set(bearer(custodianToken))
      .send({ category: "  Probes  " });
    expect(patchedSet.status).toBe(200);
    expect(patchedSet.body.category).toBe("Probes");

    // 7. PATCH /api/items/:id clears category with null and blank string
    const patchedNull = await request(app)
      .patch(`/api/items/${createUncat.body.id}`)
      .set(bearer(custodianToken))
      .send({ category: null });
    expect(patchedNull.status).toBe(200);
    expect(patchedNull.body.category).toBeNull();

    const patchedBlank = await request(app)
      .patch(`/api/items/${createOsc.body.id}`)
      .set(bearer(custodianToken))
      .send({ category: "   " });
    expect(patchedBlank.status).toBe(200);
    expect(patchedBlank.body.category).toBeNull();

    // 8. 51-character category rejected with 422 VALIDATION_ERROR on POST, PATCH, and GET
    const over50 = "c".repeat(51);
    const postTooLong = await request(app)
      .post("/api/items")
      .set(bearer(custodianToken))
      .send({
        assetTag: `EQ-F05-CAT-${randomUUID().slice(0, 6)}`,
        name: "Too Long Cat",
        category: over50,
      });
    expect(postTooLong.status).toBe(422);
    expect(postTooLong.body.error.code).toBe("VALIDATION_ERROR");

    const patchTooLong = await request(app)
      .patch(`/api/items/${createOsc.body.id}`)
      .set(bearer(custodianToken))
      .send({ category: over50 });
    expect(patchTooLong.status).toBe(422);
    expect(patchTooLong.body.error.code).toBe("VALIDATION_ERROR");

    const getTooLong = await request(app)
      .get(`/api/items?category=${over50}`)
      .set(bearer(borrowerToken));
    expect(getTooLong.status).toBe(422);
    expect(getTooLong.body.error.code).toBe("VALIDATION_ERROR");

    // 9. PATCH category on RETIRED item -> 409 INVALID_TRANSITION
    const retired = await createItem(custodian.id, ItemStatus.RETIRED);
    const patchRetired = await request(app)
      .patch(`/api/items/${retired.id}`)
      .set(bearer(custodianToken))
      .send({ category: "Archived" });
    expect(patchRetired.status).toBe(409);
    expect(patchRetired.body.error.code).toBe("INVALID_TRANSITION");
  });

  it("TEST-154: foreign custodian gets 404, borrower gets 403, anonymous gets 401 when setting category", async () => {
    const custodian1 = await createUser(Role.CUSTODIAN);
    const custodian2 = await createUser(Role.CUSTODIAN);
    const borrower = await createUser(Role.BORROWER);

    const tokenC1 = await tokenOf(custodian1);
    const tokenBorrower = await tokenOf(borrower);

    const itemOfC2 = await createItem(custodian2.id, ItemStatus.AVAILABLE);

    // Foreign custodian -> 404 NOT_FOUND
    const foreignPatch = await request(app)
      .patch(`/api/items/${itemOfC2.id}`)
      .set(bearer(tokenC1))
      .send({ category: "Hijacked" });
    expect(foreignPatch.status).toBe(404);
    expect(foreignPatch.body.error.code).toBe("NOT_FOUND");

    // Borrower -> 403 FORBIDDEN_ROLE on PATCH and POST
    const borrowerPatch = await request(app)
      .patch(`/api/items/${itemOfC2.id}`)
      .set(bearer(tokenBorrower))
      .send({ category: "BorrowerCat" });
    expect(borrowerPatch.status).toBe(403);
    expect(borrowerPatch.body.error.code).toBe("FORBIDDEN_ROLE");

    const borrowerPost = await request(app)
      .post("/api/items")
      .set(bearer(tokenBorrower))
      .send({
        assetTag: `EQ-F05-CAT-${randomUUID().slice(0, 6)}`,
        name: "Unauthorized Item",
        category: "Cameras",
      });
    expect(borrowerPost.status).toBe(403);
    expect(borrowerPost.body.error.code).toBe("FORBIDDEN_ROLE");

    // Anonymous -> 401 UNAUTHENTICATED
    const anonPatch = await request(app)
      .patch(`/api/items/${itemOfC2.id}`)
      .send({ category: "AnonCat" });
    expect(anonPatch.status).toBe(401);
    expect(anonPatch.body.error.code).toBe("UNAUTHENTICATED");

    const anonGet = await request(app).get("/api/items?category=Oscilloscopes");
    expect(anonGet.status).toBe(401);
    expect(anonGet.body.error.code).toBe("UNAUTHENTICATED");
  });
});
