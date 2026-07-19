import { AppDataSource } from "../config/data-source";
import { ReportHistory } from "../entities/ReportHistory";

export const reportRepository = AppDataSource.getRepository(ReportHistory);
