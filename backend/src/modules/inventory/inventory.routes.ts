import { Router, Request, Response, NextFunction } from "express";
import { Role } from "@prisma/client";
import { authenticate } from "../../middleware/authenticate.js";
import { requireRole } from "../../middleware/requireRole.js";
import * as inventoryService from "./inventory.service.js";

export const inventoryRouter = Router();

// GET /api/inventory/summary - custodian only, managed items only (F-12, FR-16, BR-03)
inventoryRouter.get(
  "/summary",
  authenticate,
  requireRole(Role.CUSTODIAN),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const summary = await inventoryService.getInventorySummary(req.user!.id);
      res.status(200).json(summary);
    } catch (err) {
      next(err);
    }
  },
);
