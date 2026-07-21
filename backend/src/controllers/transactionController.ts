import { Response } from "express";
import { asyncHandler } from "../middleware/errorHandler";
import { AuthenticatedRequest } from "../middleware/auth";
import { transactionService } from "../services/transactionService";
import { ApiError } from "../utils/ApiError";

export const transactionController = {
  list: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();

    const { page, pageSize, type, accountId, categoryId, search, from, to } = req.query;

    const result = await transactionService.list(req.user.id, {
      page: page ? Number(page) : 1,
      pageSize: pageSize ? Number(pageSize) : 20,
      type: type as any,
      accountId: accountId as string | undefined,
      categoryId: categoryId as string | undefined,
      search: search as string | undefined,
      from: from as string | undefined,
      to: to as string | undefined,
    });

    res.json(result);
  }),

  create: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const transaction = await transactionService.create(req.user.id, req.body);
    res.status(201).json({ transaction });
  }),

  update: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const transaction = await transactionService.update(req.user.id, req.params.id, req.body);
    res.json({ transaction });
  }),

  remove: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    await transactionService.remove(req.user.id, req.params.id);
    res.json({ success: true });
  }),
};
