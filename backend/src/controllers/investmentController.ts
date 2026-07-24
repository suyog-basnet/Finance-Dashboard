import { Response } from "express";
import { asyncHandler } from "../middleware/errorHandler";
import { AuthenticatedRequest } from "../middleware/auth";
import { investmentService } from "../services/investmentService";
import { ApiError } from "../utils/ApiError";

export const investmentController = {
  list: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const investments = await investmentService.list(req.user.id);
    res.json({ investments });
  }),

  create: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const investment = await investmentService.create(req.user.id, req.body);
    res.status(201).json({ investment });
  }),

  update: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const investment = await investmentService.update(req.user.id, req.params.id, req.body);
    res.json({ investment });
  }),

  remove: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    await investmentService.remove(req.user.id, req.params.id);
    res.json({ success: true });
  }),

  getPortfolioSummary: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const summary = await investmentService.getPortfolioSummary(req.user.id);
    res.json({ summary });
  }),
};
