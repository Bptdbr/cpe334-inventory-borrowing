import { Router, Request, Response, NextFunction } from "express";
import { Role } from "@prisma/client";
import { authenticate } from "../../middleware/authenticate.js";
import { requireRole } from "../../middleware/requireRole.js";
import { validateUuidParam } from "../../middleware/validateUuidParam.js";
import { validationError } from "../../lib/errors.js";
import {
  createItemSchema,
  listItemsQuerySchema,
  updateItemSchema,
  updateItemStatusSchema,
} from "./catalog.schema.js";
import * as catalogService from "./catalog.service.js";

export const catalogRouter = Router();

// GET /api/items - open to all authenticated users (Borrowers and Custodians, D-08, F-11)
catalogRouter.get("/", authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = listItemsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw validationError(parsed.error.errors);
    }

    const items = await catalogService.listItems(parsed.data);
    res.status(200).json(items);
  } catch (err) {
    next(err);
  }
});

// POST /api/items - custodian only (BR-08)
catalogRouter.post(
  "/",
  authenticate,
  requireRole(Role.CUSTODIAN),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = createItemSchema.safeParse(req.body);
      if (!parsed.success) {
        throw validationError(parsed.error.errors);
      }

      // managedBy is always taken from authenticated user (AC-15, NFR-01)
      const item = await catalogService.createItem(parsed.data, req.user!.id);
      res.status(201).json(item);
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/items/:id - custodian only, managed items (FR-11, BR-03, BR-08)
catalogRouter.patch(
  "/:id",
  authenticate,
  requireRole(Role.CUSTODIAN),
  validateUuidParam("id"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = updateItemSchema.safeParse(req.body);
      if (!parsed.success) {
        throw validationError(parsed.error.errors);
      }

      const item = await catalogService.updateItem(req.params.id, parsed.data, req.user!.id);
      res.status(200).json(item);
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/items/:id/status - custodian only, managed items (FR-20, BR-12, BR-16, BR-17)
catalogRouter.post(
  "/:id/status",
  authenticate,
  requireRole(Role.CUSTODIAN),
  validateUuidParam("id"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = updateItemStatusSchema.safeParse(req.body);
      if (!parsed.success) {
        throw validationError(parsed.error.errors);
      }

      const item = await catalogService.updateItemStatus(
        req.params.id,
        parsed.data.status,
        req.user!.id,
      );
      res.status(200).json(item);
    } catch (err) {
      next(err);
    }
  }
);
