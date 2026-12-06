import { describe, it, expect } from "vitest";
import {
  updateItemSchema,
  updateItemStatusSchema,
} from "../../src/modules/catalog/catalog.schema.js";

describe("F-10 catalog schemas (AC-77, AC-81)", () => {
  it("TEST-128 (unit): updateItemSchema validates boundaries and requires at least one field", () => {
    expect(updateItemSchema.safeParse({ name: "a" }).success).toBe(true);
    expect(updateItemSchema.safeParse({ name: "x".repeat(100) }).success).toBe(true);
    expect(updateItemSchema.safeParse({ description: "" }).success).toBe(true);
    expect(updateItemSchema.safeParse({ description: "x".repeat(1000) }).success).toBe(true);

    const trimmed = updateItemSchema.safeParse({ name: "  Oscilloscope  ", description: "Lab" });
    expect(trimmed.success).toBe(true);
    if (trimmed.success) {
      expect(trimmed.data.name).toBe("Oscilloscope");
      expect(trimmed.data.description).toBe("Lab");
    }

    // Invalid cases
    expect(updateItemSchema.safeParse({}).success).toBe(false);
    expect(updateItemSchema.safeParse({ name: "" }).success).toBe(false);
    expect(updateItemSchema.safeParse({ name: "   " }).success).toBe(false);
    expect(updateItemSchema.safeParse({ name: "x".repeat(101) }).success).toBe(false);
    expect(updateItemSchema.safeParse({ description: "x".repeat(1001) }).success).toBe(false);
  });

  it("TEST-135 (unit): updateItemStatusSchema allows AVAILABLE/MAINTENANCE/RETIRED and rejects ON_LOAN/unknown", () => {
    expect(updateItemStatusSchema.safeParse({ status: "AVAILABLE" }).success).toBe(true);
    expect(updateItemStatusSchema.safeParse({ status: "MAINTENANCE" }).success).toBe(true);
    expect(updateItemStatusSchema.safeParse({ status: "RETIRED" }).success).toBe(true);

    expect(updateItemStatusSchema.safeParse({ status: "ON_LOAN" }).success).toBe(false);
    expect(updateItemStatusSchema.safeParse({ status: "UNKNOWN" }).success).toBe(false);
    expect(updateItemStatusSchema.safeParse({}).success).toBe(false);
  });
});
