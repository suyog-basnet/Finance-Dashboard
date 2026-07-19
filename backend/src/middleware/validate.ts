import { Request, Response, NextFunction } from "express";
import { ValidationChain, validationResult } from "express-validator";
import { ApiError } from "../utils/ApiError";

/** Runs a set of express-validator chains, then throws a 400 ApiError if any failed. */
export function validate(chains: ValidationChain[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    await Promise.all(chains.map((chain) => chain.run(req)));

    const result = validationResult(req);
    if (result.isEmpty()) return next();

    const details = result.array().map((e) => ({
      field: e.type === "field" ? e.path : undefined,
      message: e.msg,
    }));

    next(ApiError.badRequest("Validation failed", details));
  };
}
