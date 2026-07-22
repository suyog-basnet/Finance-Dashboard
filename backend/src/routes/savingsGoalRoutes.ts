import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { savingsGoalController } from "../controllers/savingsGoalController";
import {
  createSavingsGoalValidator,
  updateSavingsGoalValidator,
  contributeValidator,
} from "../validators/savingsGoalValidators";

const router = Router();

router.get("/", requireAuth, savingsGoalController.list);
router.post("/", requireAuth, validate(createSavingsGoalValidator), savingsGoalController.create);
router.patch("/:id", requireAuth, validate(updateSavingsGoalValidator), savingsGoalController.update);
router.delete("/:id", requireAuth, savingsGoalController.remove);
router.post("/:id/contribute", requireAuth, validate(contributeValidator), savingsGoalController.addContribution);

export default router;
