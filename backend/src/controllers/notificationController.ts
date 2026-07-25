import { Response } from "express";
import { asyncHandler } from "../middleware/errorHandler";
import { AuthenticatedRequest } from "../middleware/auth";
import { notificationService } from "../services/notificationService";
import { ApiError } from "../utils/ApiError";

export const notificationController = {
  list: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const notifications = await notificationService.list(req.user.id, req.query.unread === "true");
    res.json({ notifications });
  }),

  markRead: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    await notificationService.markRead(req.user.id, req.params.id);
    res.json({ success: true });
  }),

  markAllRead: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    await notificationService.markAllRead(req.user.id);
    res.json({ success: true });
  }),
};
