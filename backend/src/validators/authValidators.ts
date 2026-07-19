import { body } from "express-validator";

export const registerValidator = [
  body("name").trim().isLength({ min: 2 }).withMessage("Name must be at least 2 characters"),
  body("email").isEmail().withMessage("Invalid email address").normalizeEmail(),
  body("password")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters")
    .matches(/\d/)
    .withMessage("Password must contain at least one number"),
];

export const loginValidator = [
  body("email").isEmail().withMessage("Invalid email address").normalizeEmail(),
  body("password").notEmpty().withMessage("Password is required"),
];

export const verifyOtpValidator = [
  body("email").isEmail().withMessage("Invalid email address").normalizeEmail(),
  body("otp").isLength({ min: 6, max: 6 }).isNumeric().withMessage("OTP must be a 6-digit code"),
];

export const resendOtpValidator = [body("email").isEmail().withMessage("Invalid email address").normalizeEmail()];

export const forgotPasswordValidator = [
  body("email").isEmail().withMessage("Invalid email address").normalizeEmail(),
];

export const resetPasswordValidator = [
  body("email").isEmail().withMessage("Invalid email address").normalizeEmail(),
  body("otp").isLength({ min: 6, max: 6 }).isNumeric().withMessage("OTP must be a 6-digit code"),
  body("newPassword")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters")
    .matches(/\d/)
    .withMessage("Password must contain at least one number"),
];

export const refreshTokenValidator = [body("refreshToken").notEmpty().withMessage("Refresh token is required")];
