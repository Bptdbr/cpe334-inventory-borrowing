import { describe, it, expect } from "vitest";
import { rejectRequestSchema } from "../../src/modules/requests/requests.schema.js";

describe("rejectRequestSchema (F-09, AC-70)", () => {
  it("TEST-112: accepts 1-char and 500-char reasons, trims whitespace, and rejects empty/whitespace/501-char/missing", () => {
    // Valid boundary: 1 char
    const minValid = rejectRequestSchema.safeParse({ reason: "a" });
    expect(minValid.success).toBe(true);
    if (minValid.success) {
      expect(minValid.data.reason).toBe("a");
    }

    // Valid boundary: 500 chars
    const maxStr = "x".repeat(500);
    const maxValid = rejectRequestSchema.safeParse({ reason: maxStr });
    expect(maxValid.success).toBe(true);
    if (maxValid.success) {
      expect(maxValid.data.reason).toBe(maxStr);
    }

    // Trimming leading/trailing whitespace
    const trimmed = rejectRequestSchema.safeParse({ reason: "  Out for calibration  " });
    expect(trimmed.success).toBe(true);
    if (trimmed.success) {
      expect(trimmed.data.reason).toBe("Out for calibration");
    }

    // Invalid: empty string
    expect(rejectRequestSchema.safeParse({ reason: "" }).success).toBe(false);

    // Invalid: whitespace-only
    expect(rejectRequestSchema.safeParse({ reason: "   " }).success).toBe(false);

    // Invalid: 501 chars
    expect(rejectRequestSchema.safeParse({ reason: "x".repeat(501) }).success).toBe(false);

    // Invalid: missing field
    expect(rejectRequestSchema.safeParse({}).success).toBe(false);

    // Invalid: non-string
    expect(rejectRequestSchema.safeParse({ reason: 123 }).success).toBe(false);
  });
});
