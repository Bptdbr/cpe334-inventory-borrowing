import { ItemStatus } from "@prisma/client";
import { z } from "zod";

const emptyToUndefined = (val: unknown) =>
  typeof val === "string" && val.trim() === "" ? undefined : val;

const blankToNull = (val: unknown) =>
  typeof val === "string" && val.trim() === "" ? null : val;

const nullableCategorySchema = z.preprocess(
  blankToNull,
  z
    .string()
    .trim()
    .min(1, "category cannot be empty")
    .max(50, "category cannot exceed 50 characters")
    .nullable()
    .optional(),
);

export const listItemsQuerySchema = z.object({
  q: z.preprocess(
    emptyToUndefined,
    z.string().trim().max(100, "q cannot exceed 100 characters").optional(),
  ),
  status: z.preprocess(
    emptyToUndefined,
    z.enum(["AVAILABLE", "ON_LOAN", "MAINTENANCE", "RETIRED"]).optional(),
  ),
  category: z.preprocess(
    emptyToUndefined,
    z.string().trim().max(50, "category cannot exceed 50 characters").optional(),
  ),
});

export interface CatalogFilterInput {
  q?: string;
  status?: ItemStatus;
  category?: string;
}

export function parseCatalogFilter(query: unknown): CatalogFilterInput {
  const parsed = listItemsQuerySchema.parse(query);
  const filter: CatalogFilterInput = {};
  if (parsed.q !== undefined) filter.q = parsed.q;
  if (parsed.status !== undefined) filter.status = parsed.status as ItemStatus;
  if (parsed.category !== undefined) filter.category = parsed.category;
  return filter;
}

export const createItemSchema = z.object({
  assetTag: z
    .string({ required_error: "assetTag is required" })
    .trim()
    .min(1, "assetTag cannot be empty")
    .max(30, "assetTag cannot exceed 30 characters"),
  name: z
    .string({ required_error: "name is required" })
    .trim()
    .min(1, "name cannot be empty")
    .max(100, "name cannot exceed 100 characters"),
  description: z.string().max(1000, "description cannot exceed 1000 characters").optional().default(""),
  category: nullableCategorySchema.transform((val) => val ?? null),
});

export type CreateItemInput = z.infer<typeof createItemSchema>;

export const updateItemSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "name cannot be empty")
      .max(100, "name cannot exceed 100 characters")
      .optional(),
    description: z
      .string()
      .max(1000, "description cannot exceed 1000 characters")
      .optional(),
    category: nullableCategorySchema,
  })
  .refine(
    (data) =>
      data.name !== undefined || data.description !== undefined || data.category !== undefined,
    {
      message: "At least one of name, description, or category must be provided",
    },
  );

export type UpdateItemInput = z.infer<typeof updateItemSchema>;

export const updateItemStatusSchema = z.object({
  status: z.enum(["AVAILABLE", "MAINTENANCE", "RETIRED"]),
});

export type UpdateItemStatusInput = z.infer<typeof updateItemStatusSchema>;
