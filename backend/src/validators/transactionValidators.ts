import { body, query } from "express-validator";
import { TransactionType, PaymentMethod } from "../entities/Transaction";

export const createTransactionValidator = [
  body("accountId").isUUID().withMessage("A valid accountId is required"),
  body("categoryId").optional().isUUID().withMessage("categoryId must be a valid id"),
  body("type").isIn(Object.values(TransactionType)).withMessage("Invalid transaction type"),
  body("amount").isFloat({ gt: 0 }).withMessage("Amount must be a positive number"),
  body("date").isISO8601().withMessage("Date must be a valid date (YYYY-MM-DD)"),
  body("description").optional().isLength({ max: 255 }),
  body("notes").optional().isLength({ max: 2000 }),
  body("paymentMethod").optional().isIn(Object.values(PaymentMethod)).withMessage("Invalid payment method"),
];

export const updateTransactionValidator = [
  body("categoryId").optional().isUUID(),
  body("type").optional().isIn(Object.values(TransactionType)),
  body("amount").optional().isFloat({ gt: 0 }).withMessage("Amount must be a positive number"),
  body("date").optional().isISO8601(),
  body("description").optional().isLength({ max: 255 }),
  body("notes").optional().isLength({ max: 2000 }),
  body("paymentMethod").optional().isIn(Object.values(PaymentMethod)),
];

export const listTransactionsValidator = [
  query("page").optional().isInt({ min: 1 }),
  query("pageSize").optional().isInt({ min: 1, max: 100 }),
  query("type").optional().isIn(Object.values(TransactionType)),
  query("accountId").optional().isUUID(),
  query("categoryId").optional().isUUID(),
  query("from").optional().isISO8601(),
  query("to").optional().isISO8601(),
];
