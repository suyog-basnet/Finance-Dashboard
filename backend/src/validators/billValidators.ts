import { body } from "express-validator";
import { BillCategory } from "../entities/Bill";

export const createBillValidator = [
  body("name").trim().isLength({ min: 1, max: 100 }).withMessage("Name is required"),
  body("category").isIn(Object.values(BillCategory)).withMessage("Invalid bill category"),
  body("amount").isFloat({ gt: 0 }).withMessage("amount must be a positive number"),
  body("dueDate").isISO8601().withMessage("dueDate must be a valid date"),
  body("isRecurring").optional().isBoolean(),
  body("reminderEnabled").optional().isBoolean(),
];

export const updateBillValidator = [
  body("name").optional().trim().isLength({ min: 1, max: 100 }),
  body("amount").optional().isFloat({ gt: 0 }),
  body("dueDate").optional().isISO8601(),
];
