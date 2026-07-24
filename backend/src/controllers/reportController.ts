import { Response } from "express";
import { asyncHandler } from "../middleware/errorHandler";
import { AuthenticatedRequest } from "../middleware/auth";
import { reportService } from "../services/reportService";
import { ApiError } from "../utils/ApiError";
import { ReportFormat } from "../entities/ReportHistory";

export const reportController = {
  generate: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const { period, periodStart } = req.body;
    const result = await reportService.generate(req.user.id, period, periodStart);
    res.status(201).json(result);
  }),

  export: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();

    const format = (req.query.format as string) ?? "csv";
    const reportId = req.query.reportId as string;
    if (!reportId) throw ApiError.badRequest("reportId query param is required");

    const report = await reportService.getReportById(req.user.id, reportId);
    const summary = await reportService.buildSummary(req.user.id, report.period, report.periodStart);

    if (format === ReportFormat.PDF) {
      const buffer = await reportService.exportPdf(summary);
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="report-${reportId}.pdf"`);
      res.send(buffer);
      return;
    }

    const csv = reportService.exportCsv(summary);
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename="report-${reportId}.csv"`);
    res.send(csv);
  }),

  history: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const reports = await reportService.history(req.user.id);
    res.json({ reports });
  }),
};
