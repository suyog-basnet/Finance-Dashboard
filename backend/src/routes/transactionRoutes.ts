import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { transactionController } from "../controllers/transactionController";
import {
  createTransactionValidator,
  updateTransactionValidator,
  listTransactionsValidator,
} from "../validators/transactionValidators";

const router = Router();

router.get("/", requireAuth, validate(listTransactionsValidator), transactionController.list);
router.post("/", requireAuth, validate(createTransactionValidator), transactionController.create);
router.patch("/:id", requireAuth, validate(updateTransactionValidator), transactionController.update);
router.delete("/:id", requireAuth, transactionController.remove);

export default router;
