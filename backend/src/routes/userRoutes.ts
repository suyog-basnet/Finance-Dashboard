import { Router } from "express";
import { body } from "express-validator";
import { userController } from "../controllers/userController";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";

const router = Router();

router.get("/me", requireAuth, userController.getMe);

router.patch(
  "/me",
  requireAuth,
  validate([
    body("name").optional().trim().isLength({ min: 2 }),
    body("profilePictureUrl").optional().isURL(),
  ]),
  userController.updateProfile
);

router.get("/me/settings", requireAuth, userController.getSettings);

router.patch(
  "/me/settings",
  requireAuth,
  validate([
    body("preferredCurrency").optional().isString().trim().isLength({ min: 3, max: 3 }).toUpperCase(),
    body("timeZone")
      .optional()
      .isString()
      .trim()
      .custom((timeZone: string) => {
        try {
          Intl.DateTimeFormat(undefined, { timeZone });
          return true;
        } catch {
          throw new Error("Must be a valid IANA time zone");
        }
      }),
    body("financialGoals").optional().isObject(),
    body("financialGoals.monthlySavingsTarget").optional().isFloat({ min: 0 }).toFloat(),
    body("financialGoals.emergencyFundTarget").optional().isFloat({ min: 0 }).toFloat(),
    body("notificationPreferences").optional().isObject(),
    body("notificationPreferences.billReminders").optional().isBoolean().toBoolean(),
    body("notificationPreferences.budgetAlerts").optional().isBoolean().toBoolean(),
    body("notificationPreferences.monthlySummary").optional().isBoolean().toBoolean(),
  ]),
  userController.updateSettings
);

export default router;
