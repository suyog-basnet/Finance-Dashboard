import { AppDataSource } from "../config/data-source";
import { BudgetCategory } from "../entities/BudgetCategory";

export const budgetCategoryRepository = AppDataSource.getRepository(BudgetCategory);
