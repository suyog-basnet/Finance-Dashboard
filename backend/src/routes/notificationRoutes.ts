import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { notificationController } from "../controllers/notificationController";

const router = Router();

router.get("/", requireAuth, notificationController.list);
router.post("/:id/read", requireAuth, notificationController.markRead);
router.post("/read-all", requireAuth, notificationController.markAllRead);

export default router;
