import { z } from "zod";

const emptyToUndefined = (val: unknown) =>
  typeof val === "string" && val.trim() === "" ? undefined : val;

export const checkoutSchema = z
  .object({
    dueDays: z.number().int().min(1).max(30).optional(),
  })
  .optional();

export const listLoansQuerySchema = z.object({
  status: z.preprocess(
    emptyToUndefined,
    z.enum(["ACTIVE", "RETURNED", "ALL"]).optional().default("ACTIVE"),
  ),
  overdue: z.preprocess(
    emptyToUndefined,
    z
      .enum(["true", "false"])
      .optional()
      .transform((val) => (val === undefined ? undefined : val === "true")),
  ),
  q: z.preprocess(
    emptyToUndefined,
    z.string().trim().max(100, "q cannot exceed 100 characters").optional(),
  ),
});

export type ListLoansFilter = z.infer<typeof listLoansQuerySchema>;
