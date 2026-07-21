import { Response } from "express";
import { asyncHandler } from "../middleware/errorHandler";
import { AuthenticatedRequest } from "../middleware/auth";
import { categoryRepository } from "../repositories/categoryRepository";
import { ApiError } from "../utils/ApiError";

export const categoryController = {
  list: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const categories = await categoryRepository.findVisibleToUser(req.user.id);
    res.json({ categories });
  }),
};
