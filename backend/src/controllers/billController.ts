import { Response } from "express";
import { asyncHandler } from "../middleware/errorHandler";
import { AuthenticatedRequest } from "../middleware/auth";
import { billService } from "../services/billService";
import { ApiError } from "../utils/ApiError";

export const billController = {
  list: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const bills = await billService.list(req.user.id, req.query.upcoming === "true");
    res.json({ bills });
  }),

  create: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const bill = await billService.create(req.user.id, req.body);
    res.status(201).json({ bill });
  }),

  update: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const bill = await billService.update(req.user.id, req.params.id, req.body);
    res.json({ bill });
  }),

  remove: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    await billService.remove(req.user.id, req.params.id);
    res.json({ success: true });
  }),

  markPaid: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const bill = await billService.markPaid(req.user.id, req.params.id);
    res.json({ bill });
  }),
};
