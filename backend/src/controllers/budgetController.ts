import { Response } from "express";
import { asyncHandler } from "../middleware/errorHandler";
import { AuthenticatedRequest } from "../middleware/auth";
import { budgetService } from "../services/budgetService";
import { ApiError } from "../utils/ApiError";

export const budgetController = {
  list: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const budgets = await budgetService.list(req.user.id);
    res.json({ budgets });
  }),

  create: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const budget = await budgetService.create(req.user.id, req.body);
    res.status(201).json({ budget });
  }),

  getProgress: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const progress = await budgetService.getProgress(req.user.id, req.params.id);
    res.json({ progress });
  }),
};
