import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { investmentController } from "../controllers/investmentController";
import { createInvestmentValidator, updateInvestmentValidator } from "../validators/investmentValidators";

const router = Router();

router.get("/portfolio-summary", requireAuth, investmentController.getPortfolioSummary);
router.get("/", requireAuth, investmentController.list);
router.post("/", requireAuth, validate(createInvestmentValidator), investmentController.create);
router.patch("/:id", requireAuth, validate(updateInvestmentValidator), investmentController.update);
router.delete("/:id", requireAuth, investmentController.remove);

export default router;
