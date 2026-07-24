import { Router } from "express";
import { body, query } from "express-validator";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { reportController } from "../controllers/reportController";
import { ReportPeriod, ReportFormat } from "../entities/ReportHistory";

const router = Router();

router.post(
  "/generate",
  requireAuth,
  validate([
    body("period").isIn(Object.values(ReportPeriod)).withMessage("Invalid report period"),
    body("periodStart").isISO8601().withMessage("periodStart must be a valid date"),
  ]),
  reportController.generate
);

router.get(
  "/export",
  requireAuth,
  validate([
    query("reportId").isUUID().withMessage("reportId must be a valid id"),
    query("format").optional().isIn(Object.values(ReportFormat)),
  ]),
  reportController.export
);

router.get("/history", requireAuth, reportController.history);

export default router;
