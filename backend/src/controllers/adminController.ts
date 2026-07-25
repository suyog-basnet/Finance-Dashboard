import { Response } from "express";
import { asyncHandler } from "../middleware/errorHandler";
import { AuthenticatedRequest } from "../middleware/auth";
import { adminService } from "../services/adminService";
import { ApiError } from "../utils/ApiError";
import { UserRole } from "../entities/User";

export const adminController = {
  listUsers: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { page, pageSize, search } = req.query;
    const result = await adminService.listUsers({
      page: page ? Number(page) : 1,
      pageSize: pageSize ? Number(pageSize) : 20,
      search: search as string | undefined,
    });
    res.json(result);
  }),

  updateUserRole: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { role } = req.body;
    if (!Object.values(UserRole).includes(role)) throw ApiError.badRequest("Invalid role");
    const result = await adminService.updateUserRole(req.params.id, role);
    res.json(result);
  }),

  listCategories: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const categories = await adminService.listCategories();
    res.json({ categories });
  }),

  createCategory: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { name, kind } = req.body;
    const category = await adminService.createCategory(name, kind);
    res.status(201).json({ category });
  }),

  deleteCategory: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    await adminService.deleteCategory(req.params.id);
    res.json({ success: true });
  }),

  getAnalytics: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const analytics = await adminService.getAnalytics();
    res.json({ analytics });
  }),
};
