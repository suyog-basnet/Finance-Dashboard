import { Router } from "express";
import { body } from "express-validator";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { insightController } from "../controllers/insightController";
import { InsightType } from "../entities/FinancialInsight";

const router = Router();

router.get("/", requireAuth, insightController.list);
router.post(
  "/generate",
  requireAuth,
  validate([body("type").isIn(Object.values(InsightType)).withMessage("Invalid insight type")]),
  insightController.generate
);

export default router;
