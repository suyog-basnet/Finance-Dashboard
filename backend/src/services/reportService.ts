import PDFDocument from "pdfkit";
import { AppDataSource } from "../config/data-source";
import { reportRepository } from "../repositories/reportRepository";
import { Transaction, TransactionType } from "../entities/Transaction";
import { investmentService } from "./investmentService";
import { ReportPeriod, ReportFormat } from "../entities/ReportHistory";
import { ApiError } from "../utils/ApiError";

interface Summary {
  period: ReportPeriod;
  periodStart: string;
  periodEnd: string;
  totalIncome: number;
  totalExpense: number;
  netCashFlow: number;
  categoryBreakdown: { category: string; total: number }[];
  monthlyTrend: { month: string; income: number; expense: number }[];
  investmentSummary: { totalMarketValue: string; totalProfitLoss: string; totalRoiPercent: number };
}

function computePeriodRange(period: ReportPeriod, periodStart: string): string {
  const start = new Date(periodStart);
  if (period === ReportPeriod.MONTHLY) {
    return new Date(start.getFullYear(), start.getMonth() + 1, 0).toISOString().slice(0, 10);
  }
  if (period === ReportPeriod.QUARTERLY) {
    return new Date(start.getFullYear(), start.getMonth() + 3, 0).toISOString().slice(0, 10);
  }
  return new Date(start.getFullYear(), 11, 31).toISOString().slice(0, 10);
}

export const reportService = {
  async buildSummary(userId: string, period: ReportPeriod, periodStart: string): Promise<Summary> {
    const periodEnd = computePeriodRange(period, periodStart);
    const transactionRepo = AppDataSource.getRepository(Transaction);

    const [{ totalIncome }, { totalExpense }] = await Promise.all([
      transactionRepo
        .createQueryBuilder("t")
        .select("COALESCE(SUM(t.amount), 0)", "totalIncome")
        .where("t.userId = :userId AND t.type = :type AND t.date BETWEEN :start AND :end", {
          userId,
          type: TransactionType.INCOME,
          start: periodStart,
          end: periodEnd,
        })
        .getRawOne(),
      transactionRepo
        .createQueryBuilder("t")
        .select("COALESCE(SUM(t.amount), 0)", "totalExpense")
        .where("t.userId = :userId AND t.type = :type AND t.date BETWEEN :start AND :end", {
          userId,
          type: TransactionType.EXPENSE,
          start: periodStart,
          end: periodEnd,
        })
        .getRawOne(),
    ]);

    const categoryRows = await transactionRepo
      .createQueryBuilder("t")
      .leftJoin("t.category", "category")
      .select("category.name", "categoryName")
      .addSelect("SUM(t.amount)", "total")
      .where("t.userId = :userId AND t.type = :type AND t.date BETWEEN :start AND :end", {
        userId,
        type: TransactionType.EXPENSE,
        start: periodStart,
        end: periodEnd,
      })
      .groupBy("category.name")
      .orderBy("total", "DESC")
      .getRawMany();

    const monthlyRows = await transactionRepo
      .createQueryBuilder("t")
      .select("to_char(t.date, 'YYYY-MM')", "month")
      .addSelect("t.type", "type")
      .addSelect("SUM(t.amount)", "total")
      .where("t.userId = :userId AND t.date BETWEEN :start AND :end", { userId, start: periodStart, end: periodEnd })
      .groupBy("month, t.type")
      .orderBy("month", "ASC")
      .getRawMany();

    const monthlyMap = new Map<string, { income: number; expense: number }>();
    for (const row of monthlyRows) {
      const entry = monthlyMap.get(row.month) ?? { income: 0, expense: 0 };
      if (row.type === TransactionType.INCOME) entry.income = Number(row.total);
      if (row.type === TransactionType.EXPENSE) entry.expense = Number(row.total);
      monthlyMap.set(row.month, entry);
    }

    const investmentSummary = await investmentService.getPortfolioSummary(userId);

    return {
      period,
      periodStart,
      periodEnd,
      totalIncome: Number(totalIncome),
      totalExpense: Number(totalExpense),
      netCashFlow: Number(totalIncome) - Number(totalExpense),
      categoryBreakdown: categoryRows.map((r) => ({ category: r.categoryName ?? "Uncategorized", total: Number(r.total) })),
      monthlyTrend: Array.from(monthlyMap.entries()).map(([month, v]) => ({ month, ...v })),
      investmentSummary: {
        totalMarketValue: investmentSummary.totalMarketValue,
        totalProfitLoss: investmentSummary.totalProfitLoss,
        totalRoiPercent: investmentSummary.totalRoiPercent,
      },
    };
  },

  async generate(userId: string, period: ReportPeriod, periodStart: string) {
    const summary = await this.buildSummary(userId, period, periodStart);

    // fileUrl is left null: reports are regenerated on demand from the
    // stored period range at export time, rather than persisting a static
    // file to disk/S3 — simpler, and always reflects the latest data.
    const record = reportRepository.create({
      userId,
      period,
      format: ReportFormat.CSV,
      periodStart: summary.periodStart,
      periodEnd: summary.periodEnd,
    });
    await reportRepository.save(record);

    return { reportId: record.id, summary };
  },

  exportCsv(summary: Summary): string {
    const lines: string[] = [];
    lines.push(`Report period,${summary.periodStart} to ${summary.periodEnd}`);
    lines.push("");
    lines.push("Metric,Amount");
    lines.push(`Total Income,${summary.totalIncome.toFixed(2)}`);
    lines.push(`Total Expense,${summary.totalExpense.toFixed(2)}`);
    lines.push(`Net Cash Flow,${summary.netCashFlow.toFixed(2)}`);
    lines.push("");
    lines.push("Category,Total Spent");
    for (const c of summary.categoryBreakdown) {
      lines.push(`${c.category},${c.total.toFixed(2)}`);
    }
    lines.push("");
    lines.push("Month,Income,Expense");
    for (const m of summary.monthlyTrend) {
      lines.push(`${m.month},${m.income.toFixed(2)},${m.expense.toFixed(2)}`);
    }
    return lines.join("\n");
  },

  exportPdf(summary: Summary): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50 });
      const chunks: Buffer[] = [];
      doc.on("data", (chunk) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      doc.fontSize(18).text("Financial Report", { align: "center" });
      doc.moveDown();
      doc.fontSize(10).fillColor("gray").text(`${summary.periodStart} to ${summary.periodEnd}`, { align: "center" });
      doc.moveDown(2);

      doc.fillColor("black").fontSize(12);
      doc.text(`Total Income: $${summary.totalIncome.toFixed(2)}`);
      doc.text(`Total Expense: $${summary.totalExpense.toFixed(2)}`);
      doc.text(`Net Cash Flow: $${summary.netCashFlow.toFixed(2)}`);
      doc.moveDown();

      doc.fontSize(14).text("Category Breakdown");
      doc.fontSize(11);
      for (const c of summary.categoryBreakdown) {
        doc.text(`${c.category}: $${c.total.toFixed(2)}`);
      }
      doc.moveDown();

      doc.fontSize(14).text("Investment Summary");
      doc.fontSize(11);
      doc.text(`Market Value: $${summary.investmentSummary.totalMarketValue}`);
      doc.text(`Profit/Loss: $${summary.investmentSummary.totalProfitLoss}`);
      doc.text(`ROI: ${summary.investmentSummary.totalRoiPercent}%`);

      doc.end();
    });
  },

  async history(userId: string) {
    return reportRepository.find({ where: { userId }, order: { generatedAt: "DESC" } });
  },

  async getReportById(userId: string, id: string) {
    const report = await reportRepository.findOne({ where: { id, userId } });
    if (!report) throw ApiError.notFound("Report not found");
    return report;
  },
};
