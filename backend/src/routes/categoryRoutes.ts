import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { categoryController } from "../controllers/categoryController";

const router = Router();

router.get("/", requireAuth, categoryController.list);

export default router;
