import { Router } from "express";
import { authController } from "../controllers/authController";
import { validate } from "../middleware/validate";
import { authRateLimiter } from "../middleware/rateLimiter";
import {
  registerValidator,
  loginValidator,
  verifyOtpValidator,
  resendOtpValidator,
  forgotPasswordValidator,
  resetPasswordValidator,
  refreshTokenValidator,
} from "../validators/authValidators";

const router = Router();

router.post("/register", authRateLimiter, validate(registerValidator), authController.register);
router.post("/verify-otp", authRateLimiter, validate(verifyOtpValidator), authController.verifyOtp);
router.post("/resend-otp", authRateLimiter, validate(resendOtpValidator), authController.resendOtp);
router.post("/login", authRateLimiter, validate(loginValidator), authController.login);
router.post("/refresh", validate(refreshTokenValidator), authController.refresh);
router.post("/logout", validate(refreshTokenValidator), authController.logout);
router.post("/forgot-password", authRateLimiter, validate(forgotPasswordValidator), authController.forgotPassword);
router.post("/reset-password", authRateLimiter, validate(resetPasswordValidator), authController.resetPassword);

export default router;
