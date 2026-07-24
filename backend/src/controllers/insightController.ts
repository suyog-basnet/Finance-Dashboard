import { Response } from "express";
import { asyncHandler } from "../middleware/errorHandler";
import { AuthenticatedRequest } from "../middleware/auth";
import { insightService } from "../services/insightService";
import { ApiError } from "../utils/ApiError";
import { InsightType } from "../entities/FinancialInsight";

export const insightController = {
  list: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const insights = await insightService.list(req.user.id);
    res.json({ insights });
  }),

  generate: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const { type } = req.body;

    if (!Object.values(InsightType).includes(type)) {
      throw ApiError.badRequest("Invalid insight type");
    }

    const insight = await insightService.generate(req.user.id, type);
    res.status(201).json({ insight });
  }),
};
