import { body } from "express-validator";
import { InvestmentType } from "../entities/Investment";

export const createInvestmentValidator = [
  body("name").trim().isLength({ min: 1, max: 100 }).withMessage("Name is required"),
  body("type").isIn(Object.values(InvestmentType)).withMessage("Invalid investment type"),
  body("quantity").isFloat({ gt: 0 }).withMessage("quantity must be a positive number"),
  body("purchasePrice").isFloat({ gt: 0 }).withMessage("purchasePrice must be a positive number"),
  body("purchaseDate").isISO8601().withMessage("purchaseDate must be a valid date"),
  body("currentPrice").optional().isFloat({ gt: 0 }),
];

export const updateInvestmentValidator = [
  body("quantity").optional().isFloat({ gt: 0 }),
  body("currentPrice").optional().isFloat({ gt: 0 }),
];
