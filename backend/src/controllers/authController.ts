import { Request, Response } from "express";
import { authService } from "../services/authService";
import { asyncHandler } from "../middleware/errorHandler";
import { OTPPurpose } from "../entities/OTPCode";

export const authController = {
  register: asyncHandler(async (req: Request, res: Response) => {
    const { name, email, password } = req.body;
    const user = await authService.register({ name, email, password });
    res.status(201).json({
      user,
      message: "Registered. Check your email for a verification code.",
    });
  }),

  verifyOtp: asyncHandler(async (req: Request, res: Response) => {
    const { email, otp } = req.body;
    await authService.verifyEmailOtp(email, otp);
    res.json({ message: "Email verified. You can now log in." });
  }),

  resendOtp: asyncHandler(async (req: Request, res: Response) => {
    const { email } = req.body;
    await authService.resendOtp(email, OTPPurpose.EMAIL_VERIFICATION);
    // Always return a generic success message — don't reveal whether the email exists.
    res.json({ message: "If that email needs verification, a new code has been sent." });
  }),

  login: asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body;
    const tokens = await authService.login(email, password);
    res.json(tokens);
  }),

  refresh: asyncHandler(async (req: Request, res: Response) => {
    const { refreshToken } = req.body;
    const tokens = await authService.refresh(refreshToken);
    res.json(tokens);
  }),

  logout: asyncHandler(async (req: Request, res: Response) => {
    const { refreshToken } = req.body;
    await authService.logout(refreshToken);
    res.json({ message: "Logged out." });
  }),

  forgotPassword: asyncHandler(async (req: Request, res: Response) => {
    const { email } = req.body;
    await authService.forgotPassword(email);
    res.json({ message: "If that email exists, a password reset code has been sent." });
  }),

  resetPassword: asyncHandler(async (req: Request, res: Response) => {
    const { email, otp, newPassword } = req.body;
    await authService.resetPassword(email, otp, newPassword);
    res.json({ message: "Password reset. You can now log in with your new password." });
  }),
};
