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

const positiveIntParam = (fieldName: string, max?: number) => {
  const numSchema = max
    ? z
        .number()
        .int(`${fieldName} must be an integer`)
        .min(1, `${fieldName} must be at least 1`)
        .max(max, `${fieldName} cannot exceed ${max}`)
    : z.number().int(`${fieldName} must be an integer`).min(1, `${fieldName} must be at least 1`);

  return z.preprocess(
    emptyToUndefined,
    z
      .union([
        z.number(),
        z
          .string()
          .trim()
          .regex(/^\d+$/, `${fieldName} must be a positive integer`)
          .transform((s) => Number(s)),
      ])
      .pipe(numSchema)
      .optional(),
  );
};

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
  page: positiveIntParam("page"),
  pageSize: positiveIntParam("pageSize", 100),
});

export interface CatalogFilterInput {
  q?: string;
  status?: ItemStatus;
  category?: string;
  page?: number;
  pageSize?: number;
}

export function parseCatalogFilter(query: unknown): CatalogFilterInput {
  const parsed = listItemsQuerySchema.parse(query);
  const filter: CatalogFilterInput = {};
  if (parsed.q !== undefined) filter.q = parsed.q;
  if (parsed.status !== undefined) filter.status = parsed.status as ItemStatus;
  if (parsed.category !== undefined) filter.category = parsed.category;
  if (parsed.page !== undefined || parsed.pageSize !== undefined) {
    filter.page = parsed.page ?? 1;
    filter.pageSize = parsed.pageSize ?? 20;
  }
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
