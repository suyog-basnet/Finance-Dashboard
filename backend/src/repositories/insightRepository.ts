import { AppDataSource } from "../config/data-source";
import { FinancialInsight } from "../entities/FinancialInsight";

export const insightRepository = AppDataSource.getRepository(FinancialInsight);
