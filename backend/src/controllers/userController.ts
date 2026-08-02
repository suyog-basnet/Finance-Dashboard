import { Response } from "express";
import { userService } from "../services/userService";
import { settingsService } from "../services/settingsService";
import { asyncHandler } from "../middleware/errorHandler";
import { AuthenticatedRequest } from "../middleware/auth";
import { ApiError } from "../utils/ApiError";

export const userController = {
  getMe: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const user = await userService.getById(req.user.id);
    res.json({ user });
  }),

  updateProfile: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const { name, profilePictureUrl } = req.body;
    const user = await userService.updateProfile(req.user.id, { name, profilePictureUrl });
    res.json({ user });
  }),

  getSettings: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const settings = await settingsService.getOrCreate(req.user.id);
    res.json({ settings });
  }),

  updateSettings: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const settings = await settingsService.update(req.user.id, req.body);
    res.json({ settings });
  }),
};
