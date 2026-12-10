import { describe, it, expect } from "vitest";
import {
  createItemSchema,
  parseCatalogFilter,
  updateItemSchema,
} from "../../src/modules/catalog/catalog.schema.js";

describe("F-11 item category schema unit tests (FR-21, AC-90, D-28)", () => {
  it("parseCatalogFilter trims category, ignores blank values, and rejects > 50 chars", () => {
    expect(parseCatalogFilter({ category: "  Oscilloscopes  " })).toEqual({
      category: "Oscilloscopes",
    });
    expect(parseCatalogFilter({ category: "   " })).toEqual({});
    expect(parseCatalogFilter({ category: "" })).toEqual({});

    expect(() => parseCatalogFilter({ category: "x".repeat(51) })).toThrow();
  });

  it("createItemSchema trims optional category, normalizes blank/null to null, and rejects > 50 chars", () => {
    const withCat = createItemSchema.parse({
      assetTag: "EQ-CAT-01",
      name: "Rigol Scope",
      category: "  Oscilloscopes  ",
    });
    expect(withCat.category).toBe("Oscilloscopes");

    const omitted = createItemSchema.parse({
      assetTag: "EQ-CAT-02",
      name: "No Cat Item",
    });
    expect(omitted.category).toBeNull();

    const blank = createItemSchema.parse({
      assetTag: "EQ-CAT-03",
      name: "Blank Cat Item",
      category: "   ",
    });
    expect(blank.category).toBeNull();

    const explicitNull = createItemSchema.parse({
      assetTag: "EQ-CAT-04",
      name: "Null Cat Item",
      category: null,
    });
    expect(explicitNull.category).toBeNull();

    const tooLong = createItemSchema.safeParse({
      assetTag: "EQ-CAT-05",
      name: "Long Cat Item",
      category: "a".repeat(51),
    });
    expect(tooLong.success).toBe(false);
  });

  it("updateItemSchema accepts category-only patch, clears on null/blank, and rejects > 50 chars", () => {
    const catOnly = updateItemSchema.parse({ category: "  Multimeters  " });
    expect(catOnly).toEqual({ category: "Multimeters" });

    const clearNull = updateItemSchema.parse({ category: null });
    expect(clearNull).toEqual({ category: null });

    const clearBlank = updateItemSchema.parse({ category: "   " });
    expect(clearBlank).toEqual({ category: null });

    const emptyBody = updateItemSchema.safeParse({});
    expect(emptyBody.success).toBe(false);

    const tooLong = updateItemSchema.safeParse({ category: "b".repeat(51) });
    expect(tooLong.success).toBe(false);
  });
});
