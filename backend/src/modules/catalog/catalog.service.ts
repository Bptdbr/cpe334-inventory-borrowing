import { ItemStatus, Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";
import { AppError, notFound } from "../../lib/errors.js";
import {
  CatalogFilterInput,
  CreateItemInput,
  UpdateItemInput,
  UpdateItemStatusInput,
} from "./catalog.schema.js";

const itemSelect = {
  id: true,
  assetTag: true,
  name: true,
  description: true,
  category: true,
  status: true,
  managedBy: true,
  createdAt: true,
} as const;

export async function listItems(filter: CatalogFilterInput = {}) {
  const where: Prisma.ItemWhereInput = {};
  if (filter.status) {
    where.status = filter.status;
  }
  if (filter.category) {
    where.category = { equals: filter.category, mode: "insensitive" };
  }
  if (filter.q) {
    where.OR = [
      { name: { contains: filter.q, mode: "insensitive" } },
      { assetTag: { contains: filter.q, mode: "insensitive" } },
    ];
  }

  const orderBy: Prisma.ItemOrderByWithRelationInput[] = [{ createdAt: "asc" }, { id: "asc" }];

  if (filter.page !== undefined || filter.pageSize !== undefined) {
    const page = filter.page ?? 1;
    const pageSize = filter.pageSize ?? 20;
    const [items, total] = await Promise.all([
      prisma.item.findMany({
        where,
        select: itemSelect,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.item.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: total === 0 ? 0 : Math.ceil(total / pageSize),
    };
  }

  return prisma.item.findMany({
    where,
    select: itemSelect,
    orderBy,
  });
}

export async function createItem(input: CreateItemInput, custodianId: string) {
  try {
    return await prisma.item.create({
      data: {
        assetTag: input.assetTag,
        name: input.name,
        description: input.description ?? "",
        category: input.category ?? null,
        status: ItemStatus.AVAILABLE,
        managedBy: custodianId,
      },
      select: itemSelect,
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new AppError(409, "DUPLICATE_ASSET_TAG", "An item with this asset tag already exists.");
    }
    throw error;
  }
}

export async function updateItem(itemId: string, input: UpdateItemInput, custodianId: string) {
  return prisma.$transaction(async (tx) => {
    // Scope check: item must be managed by the caller (BR-03, BR-08, D-07)
    const existing = await tx.item.findFirst({
      where: { id: itemId, managedBy: custodianId },
      select: { id: true, status: true },
    });
    if (!existing) {
      throw notFound();
    }

    // RETIRED items are terminal/archived and cannot be edited (Q-06, BR-17)
    if (existing.status === ItemStatus.RETIRED) {
      throw new AppError(409, "INVALID_TRANSITION", "Retired items cannot be edited.");
    }

    const data: { name?: string; description?: string; category?: string | null } = {};
    if (input.name !== undefined) data.name = input.name;
    if (input.description !== undefined) data.description = input.description;
    if (input.category !== undefined) data.category = input.category;

    const updated = await tx.item.updateMany({
      where: {
        id: itemId,
        managedBy: custodianId,
        status: { not: ItemStatus.RETIRED },
      },
      data,
    });
    if (updated.count === 0) {
      throw new AppError(409, "INVALID_TRANSITION", "Retired items cannot be edited.");
    }

    return tx.item.findUniqueOrThrow({
      where: { id: itemId },
      select: itemSelect,
    });
  });
}

export async function updateItemStatus(
  itemId: string,
  targetStatus: UpdateItemStatusInput["status"],
  custodianId: string,
) {
  return prisma.$transaction(async (tx) => {
    // Scope check: item must be managed by the caller (BR-03, BR-08, D-07)
    const existing = await tx.item.findFirst({
      where: { id: itemId, managedBy: custodianId },
      select: { id: true, status: true },
    });
    if (!existing) {
      throw notFound();
    }

    // ON_LOAN items cannot change status via /status (BR-12, BR-16)
    if (existing.status === ItemStatus.ON_LOAN) {
      throw new AppError(409, "ITEM_ON_LOAN", "An item on loan cannot change status.");
    }

    // RETIRED is terminal and no-op transitions are forbidden (Q-06, BR-17)
    if (existing.status === ItemStatus.RETIRED || existing.status === targetStatus) {
      throw new AppError(409, "INVALID_TRANSITION", "This status transition is not allowed.");
    }

    // Conditional update prevents racing with a concurrent checkout (AC-83)
    const updated = await tx.item.updateMany({
      where: { id: itemId, status: existing.status },
      data: { status: targetStatus },
    });

    if (updated.count === 0) {
      const current = await tx.item.findUnique({
        where: { id: itemId },
        select: { status: true },
      });
      if (current?.status === ItemStatus.ON_LOAN) {
        throw new AppError(409, "ITEM_ON_LOAN", "An item on loan cannot change status.");
      }
      throw new AppError(409, "INVALID_TRANSITION", "This status transition is not allowed.");
    }

    return tx.item.findUniqueOrThrow({
      where: { id: itemId },
      select: itemSelect,
    });
  });
}
