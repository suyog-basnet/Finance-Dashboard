import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { budgetController } from "../controllers/budgetController";
import { createBudgetValidator } from "../validators/budgetValidators";

const router = Router();

router.get("/", requireAuth, budgetController.list);
router.post("/", requireAuth, validate(createBudgetValidator), budgetController.create);
router.get("/:id/progress", requireAuth, budgetController.getProgress);

export default router;
