import { z } from "zod";

export const createRequestSchema = z.object({
  itemId: z.string({ required_error: "itemId is required" }).uuid("itemId must be a valid UUID"),
});

export type CreateRequestInput = z.infer<typeof createRequestSchema>;

export const rejectRequestSchema = z.object({
  reason: z
    .string({ required_error: "reason is required" })
    .trim()
    .min(1, "reason must be at least 1 character")
    .max(500, "reason must be at most 500 characters"),
});

export type RejectRequestInput = z.infer<typeof rejectRequestSchema>;
