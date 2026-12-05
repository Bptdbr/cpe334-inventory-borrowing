import { z } from "zod";

export const checkoutSchema = z
  .object({
    dueDays: z.number().int().min(1).max(30).optional(),
  })
  .optional();
