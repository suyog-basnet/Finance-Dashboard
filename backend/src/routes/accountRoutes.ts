import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { accountController } from "../controllers/accountController";
import { createAccountValidator, updateAccountValidator } from "../validators/accountValidators";

const router = Router();

router.get("/", requireAuth, accountController.list);
router.post("/", requireAuth, validate(createAccountValidator), accountController.create);
router.patch("/:id", requireAuth, validate(updateAccountValidator), accountController.update);
router.post("/:id/archive", requireAuth, accountController.archive);

export default router;
