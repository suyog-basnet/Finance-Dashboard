import { Response } from "express";
import { asyncHandler } from "../middleware/errorHandler";
import { AuthenticatedRequest } from "../middleware/auth";
import { accountService } from "../services/accountService";
import { ApiError } from "../utils/ApiError";

export const accountController = {
  list: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const accounts = await accountService.list(req.user.id);
    res.json({ accounts });
  }),

  create: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const account = await accountService.create(req.user.id, req.body);
    res.status(201).json({ account });
  }),

  update: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const account = await accountService.update(req.user.id, req.params.id, req.body);
    res.json({ account });
  }),

  archive: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    await accountService.archive(req.user.id, req.params.id);
    res.json({ success: true });
  }),
};
