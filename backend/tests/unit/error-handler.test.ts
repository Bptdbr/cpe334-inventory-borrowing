import { describe, it, expect, vi, afterEach } from "vitest";
import type { NextFunction, Request, Response } from "express";
import { errorHandler } from "../../src/middleware/errorHandler.js";
import { AppError } from "../../src/lib/errors.js";

function createMockResponse() {
  const res = {
    statusCode: 200,
    body: undefined as unknown,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.body = payload;
      return this;
    },
  };
  return res as unknown as Response & { statusCode: number; body: unknown };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("errorHandler middleware unit tests (F-13, AC-97, NFR-05, D-32)", () => {
  it("TEST-167 (unit): maps body-parser SyntaxError to uniform 400 INVALID_JSON without parser details", () => {
    const syntaxErr = Object.assign(new SyntaxError("Unexpected token b in JSON at position 2"), {
      status: 400,
      statusCode: 400,
      type: "entity.parse.failed",
      body: "{ bad",
    });

    const res = createMockResponse();
    const next = vi.fn() as NextFunction;

    errorHandler(syntaxErr, {} as Request, res, next);

    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({
      error: {
        code: "INVALID_JSON",
        message: "Malformed JSON request body.",
      },
    });
    expect(JSON.stringify(res.body)).not.toMatch(/SyntaxError|Unexpected token|position|stack/i);
  });

  it("TEST-167 (unit): maps unexpected Error with SQL/path/stack to uniform 500 INTERNAL_ERROR", () => {
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const rawErr = new Error(
      "Invalid `prisma.item.findMany()` SELECT * FROM items at C:\\app\\backend\\src\\service.ts:42",
    );

    const res = createMockResponse();
    errorHandler(rawErr, {} as Request, res, vi.fn() as NextFunction);
    errSpy.mockRestore();

    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({
      error: {
        code: "INTERNAL_ERROR",
        message: "Something went wrong, please try again.",
      },
    });
    expect(JSON.stringify(res.body)).not.toMatch(/SELECT|prisma|\.ts|stack|C:\\/i);
  });

  it("TEST-167 (unit): maps non-Error thrown values to uniform 500 INTERNAL_ERROR without leakage", () => {
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = createMockResponse();

    errorHandler({ code: "P2002", sql: "INSERT INTO items..." }, {} as Request, res, vi.fn() as NextFunction);
    errSpy.mockRestore();

    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({
      error: {
        code: "INTERNAL_ERROR",
        message: "Something went wrong, please try again.",
      },
    });
    expect(JSON.stringify(res.body)).not.toMatch(/P2002|INSERT|sql/i);
  });

  it("preserves AppError envelope including optional validation details", () => {
    const appErr = new AppError(422, "VALIDATION_ERROR", "Invalid input.", [{ field: "name" }]);
    const res = createMockResponse();

    errorHandler(appErr, {} as Request, res, vi.fn() as NextFunction);

    expect(res.statusCode).toBe(422);
    expect(res.body).toEqual({
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid input.",
        details: [{ field: "name" }],
      },
    });
  });
});
