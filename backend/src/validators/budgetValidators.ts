import { body } from "express-validator";
import { BudgetPeriod } from "../entities/Budget";

export const createBudgetValidator = [
  body("period").isIn(Object.values(BudgetPeriod)).withMessage("Invalid budget period"),
  body("periodStart").isISO8601().withMessage("periodStart must be a valid date"),
  body("totalLimit").isFloat({ gt: 0 }).withMessage("totalLimit must be a positive number"),
  body("categories").isArray({ min: 1 }).withMessage("At least one category limit is required"),
  body("categories.*.categoryId").isUUID().withMessage("Each category needs a valid categoryId"),
  body("categories.*.limit").isFloat({ gt: 0 }).withMessage("Each category limit must be a positive number"),
  body("categories.*.alertThreshold")
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage("alertThreshold must be between 0 and 1"),
];
