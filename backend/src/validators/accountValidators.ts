import { body } from "express-validator";
import { AccountType } from "../entities/Account";

export const createAccountValidator = [
  body("name").trim().isLength({ min: 1, max: 100 }).withMessage("Name is required"),
  body("type").isIn(Object.values(AccountType)).withMessage("Invalid account type"),
  body("currency").optional().isLength({ min: 3, max: 3 }).withMessage("Currency must be a 3-letter code"),
];

export const updateAccountValidator = [
  body("name").optional().trim().isLength({ min: 1, max: 100 }),
  body("type").optional().isIn(Object.values(AccountType)).withMessage("Invalid account type"),
];
