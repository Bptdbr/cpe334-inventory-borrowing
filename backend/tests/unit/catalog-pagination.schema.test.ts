import { describe, it, expect } from "vitest";
import { parseCatalogFilter } from "../../src/modules/catalog/catalog.schema.js";

describe("F-11 catalog pagination schema unit tests (NFR-09, AC-91, D-29)", () => {
  it("omits pagination when neither page nor pageSize is supplied (NFR-12)", () => {
    expect(parseCatalogFilter({})).toEqual({});
    expect(parseCatalogFilter({ q: "scope" })).toEqual({ q: "scope" });
    expect(parseCatalogFilter({ page: "", pageSize: "" })).toEqual({});
  });

  it("defaults pageSize=20 when only page is given and page=1 when only pageSize is given", () => {
    expect(parseCatalogFilter({ page: "2" })).toEqual({ page: 2, pageSize: 20 });
    expect(parseCatalogFilter({ pageSize: "10" })).toEqual({ page: 1, pageSize: 10 });
    expect(parseCatalogFilter({ page: "3", pageSize: "50" })).toEqual({ page: 3, pageSize: 50 });
    expect(parseCatalogFilter({ page: "1", pageSize: "100" })).toEqual({ page: 1, pageSize: 100 });
  });

  it("rejects non-integer, <= 0, or pageSize > 100 pagination parameters", () => {
    expect(() => parseCatalogFilter({ page: "0" })).toThrow();
    expect(() => parseCatalogFilter({ page: "-1" })).toThrow();
    expect(() => parseCatalogFilter({ page: "1.5" })).toThrow();
    expect(() => parseCatalogFilter({ page: "abc" })).toThrow();
    expect(() => parseCatalogFilter({ pageSize: "0" })).toThrow();
    expect(() => parseCatalogFilter({ pageSize: "101" })).toThrow();
    expect(() => parseCatalogFilter({ pageSize: "20.5" })).toThrow();
  });
});
