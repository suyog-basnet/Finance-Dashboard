import { Response } from "express";
import { asyncHandler } from "../middleware/errorHandler";
import { AuthenticatedRequest } from "../middleware/auth";
import { subscriptionService } from "../services/subscriptionService";
import { ApiError } from "../utils/ApiError";

export const subscriptionController = {
  list: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const subscriptions = await subscriptionService.list(req.user.id);
    res.json({ subscriptions });
  }),

  create: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const subscription = await subscriptionService.create(req.user.id, req.body);
    res.status(201).json({ subscription });
  }),

  update: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const subscription = await subscriptionService.update(req.user.id, req.params.id, req.body);
    res.json({ subscription });
  }),

  cancel: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    await subscriptionService.cancel(req.user.id, req.params.id);
    res.json({ success: true });
  }),
};
