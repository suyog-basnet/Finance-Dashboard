import { body } from "express-validator";

export const createSubscriptionValidator = [
  body("name").trim().isLength({ min: 1, max: 100 }).withMessage("Name is required"),
  body("monthlyCost").isFloat({ gt: 0 }).withMessage("monthlyCost must be a positive number"),
  body("renewalDate").isISO8601().withMessage("renewalDate must be a valid date"),
];

export const updateSubscriptionValidator = [
  body("name").optional().trim().isLength({ min: 1, max: 100 }),
  body("monthlyCost").optional().isFloat({ gt: 0 }),
  body("renewalDate").optional().isISO8601(),
];
