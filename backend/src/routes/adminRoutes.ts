import { Router } from "express";
import { body } from "express-validator";
import { requireAuth, requireRole } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { UserRole } from "../entities/User";
import { CategoryKind } from "../entities/Category";
import { adminController } from "../controllers/adminController";

const router = Router();

// Every admin route requires both a valid access token AND the admin role.
router.use(requireAuth, requireRole(UserRole.ADMIN));

router.get("/users", adminController.listUsers);
router.patch(
  "/users/:id/role",
  validate([body("role").isIn(Object.values(UserRole)).withMessage("Invalid role")]),
  adminController.updateUserRole
);

router.get("/categories", adminController.listCategories);
router.post(
  "/categories",
  validate([
    body("name").trim().isLength({ min: 1, max: 60 }).withMessage("Name is required"),
    body("kind").isIn(Object.values(CategoryKind)).withMessage("Invalid category kind"),
  ]),
  adminController.createCategory
);
router.delete("/categories/:id", adminController.deleteCategory);

router.get("/analytics", adminController.getAnalytics);

export default router;
