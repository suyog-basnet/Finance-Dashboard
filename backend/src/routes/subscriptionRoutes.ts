import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { subscriptionController } from "../controllers/subscriptionController";
import { createSubscriptionValidator, updateSubscriptionValidator } from "../validators/subscriptionValidators";

const router = Router();

router.get("/", requireAuth, subscriptionController.list);
router.post("/", requireAuth, validate(createSubscriptionValidator), subscriptionController.create);
router.patch("/:id", requireAuth, validate(updateSubscriptionValidator), subscriptionController.update);
router.post("/:id/cancel", requireAuth, subscriptionController.cancel);

export default router;
