import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { billController } from "../controllers/billController";
import { createBillValidator, updateBillValidator } from "../validators/billValidators";

const router = Router();

router.get("/", requireAuth, billController.list);
router.post("/", requireAuth, validate(createBillValidator), billController.create);
router.patch("/:id", requireAuth, validate(updateBillValidator), billController.update);
router.delete("/:id", requireAuth, billController.remove);
router.post("/:id/mark-paid", requireAuth, billController.markPaid);

export default router;
