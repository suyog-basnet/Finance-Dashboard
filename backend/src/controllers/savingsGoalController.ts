import { Response } from "express";
import { asyncHandler } from "../middleware/errorHandler";
import { AuthenticatedRequest } from "../middleware/auth";
import { savingsGoalService } from "../services/savingsGoalService";
import { ApiError } from "../utils/ApiError";

export const savingsGoalController = {
  list: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const goals = await savingsGoalService.list(req.user.id);
    res.json({ goals });
  }),

  create: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const goal = await savingsGoalService.create(req.user.id, req.body);
    res.status(201).json({ goal });
  }),

  update: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const goal = await savingsGoalService.update(req.user.id, req.params.id, req.body);
    res.json({ goal });
  }),

  remove: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    await savingsGoalService.remove(req.user.id, req.params.id);
    res.json({ success: true });
  }),

  addContribution: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const goal = await savingsGoalService.addContribution(req.user.id, req.params.id, Number(req.body.amount));
    res.json({ goal });
  }),
};
