import { body } from "express-validator";
import { GoalCategory } from "../entities/SavingsGoal";

export const createSavingsGoalValidator = [
  body("name").trim().isLength({ min: 1, max: 100 }).withMessage("Name is required"),
  body("category").optional().isIn(Object.values(GoalCategory)).withMessage("Invalid goal category"),
  body("targetAmount").isFloat({ gt: 0 }).withMessage("targetAmount must be a positive number"),
  body("deadline").optional().isISO8601().withMessage("deadline must be a valid date"),
];

export const updateSavingsGoalValidator = [
  body("name").optional().trim().isLength({ min: 1, max: 100 }),
  body("targetAmount").optional().isFloat({ gt: 0 }),
  body("deadline").optional().isISO8601(),
];

export const contributeValidator = [body("amount").isFloat({ gt: 0 }).withMessage("amount must be a positive number")];
