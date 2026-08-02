import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { FileBarChart, Download, FileText, FileSpreadsheet } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { api } from "@/services/api";
import { Card, StatCard } from "@/components/Card";
import { EmptyState, CardSkeleton } from "@/components/States";

type ReportPeriod = "monthly" | "quarterly" | "yearly";

interface ReportSummary {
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

interface ReportHistoryItem {
  id: string;
  period: ReportPeriod;
  format: string;
  periodStart: string;
  periodEnd: string;
  generatedAt: string;
}

const schema = z.object({
  period: z.enum(["monthly", "quarterly", "yearly"]),
  periodStart: z.string().min(1, "Start date is required"),
});

type FormValues = z.infer<typeof schema>;

function formatMoney(amount: string | number) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" }).format(Number(amount));
}

async function downloadExport(reportId: string, format: "csv" | "pdf") {
  const { data } = await api.get("/reports/export", {
    params: { reportId, format },
    responseType: "blob",
  });
  const url = window.URL.createObjectURL(new Blob([data]));
  const link = document.createElement("a");
  link.href = url;
  link.download = `report-${reportId}.${format}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export default function ReportsPage() {
  const [history, setHistory] = useState<ReportHistoryItem[] | null>(null);
  const [currentReportId, setCurrentReportId] = useState<string | null>(null);
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [generating, setGenerating] = useState(false);
  const [exporting, setExporting] = useState<"csv" | "pdf" | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      period: "monthly",
      periodStart: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10),
    },
  });

  const loadHistory = async () => {
    try {
      const { data } = await api.get("/reports/history");
      setHistory(data.reports);
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Failed to load report history");
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const onSubmit = async (values: FormValues) => {
    setGenerating(true);
    try {
      const { data } = await api.post("/reports/generate", values);
      setCurrentReportId(data.reportId);
      setSummary(data.summary);
      toast.success("Report generated");
      await loadHistory();
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Failed to generate report");
    } finally {
      setGenerating(false);
    }
  };

  const handleExport = async (format: "csv" | "pdf") => {
    if (!currentReportId) return;
    setExporting(format);
    try {
      await downloadExport(currentReportId, format);
    } catch (err: any) {
      toast.error("Failed to export report");
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Reports</h1>
        <p className="text-sm text-muted-foreground">Generate a financial summary for any period and export it.</p>
      </div>

      <Card>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-wrap items-end gap-3">
          <div>
            <label className="mb-1 block text-sm font-medium">Period</label>
            <select {...register("period")} className="input">
              <option value="monthly">Monthly</option>
              <option value="quarterly">Quarterly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Start date</label>
            <input type="date" {...register("periodStart")} className="input" />
            {errors.periodStart && <p className="mt-1 text-xs text-danger">{errors.periodStart.message}</p>}
          </div>
          <button type="submit" disabled={generating} className="btn-primary">
            {generating ? "Generating..." : "Generate report"}
          </button>
        </form>
      </Card>

      {summary && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              {new Date(summary.periodStart).toLocaleDateString()} – {new Date(summary.periodEnd).toLocaleDateString()}
            </p>
            <div className="flex gap-2">
              <button className="btn-secondary flex items-center gap-2" onClick={() => handleExport("csv")} disabled={exporting !== null}>
                <FileSpreadsheet className="h-4 w-4" /> {exporting === "csv" ? "Exporting..." : "Export CSV"}
              </button>
              <button className="btn-secondary flex items-center gap-2" onClick={() => handleExport("pdf")} disabled={exporting !== null}>
                <FileText className="h-4 w-4" /> {exporting === "pdf" ? "Exporting..." : "Export PDF"}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard label="Total Income" value={formatMoney(summary.totalIncome)} icon={FileBarChart} />
            <StatCard label="Total Expenses" value={formatMoney(summary.totalExpense)} icon={FileBarChart} />
            <StatCard label="Net Cash Flow" value={formatMoney(summary.netCashFlow)} icon={FileBarChart} />
          </div>

          {summary.monthlyTrend.length > 0 && (
            <Card>
              <h2 className="mb-4 font-semibold">Monthly Trend</h2>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={summary.monthlyTrend}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="month" className="text-xs" stroke="currentColor" />
                  <YAxis className="text-xs" stroke="currentColor" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "0.5rem",
                    }}
                  />
                  <Bar dataKey="income" fill="hsl(var(--success))" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expense" fill="hsl(var(--danger))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Card>
          )}

          <Card>
            <h2 className="mb-3 font-semibold">Category Breakdown</h2>
            {summary.categoryBreakdown.length === 0 ? (
              <p className="text-sm text-muted-foreground">No expenses recorded in this period.</p>
            ) : (
              <ul className="divide-y divide-border">
                {summary.categoryBreakdown.map((c) => (
                  <li key={c.category} className="flex items-center justify-between py-2 text-sm">
                    <span>{c.category}</span>
                    <span className="font-medium">{formatMoney(c.total)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <h2 className="mb-3 font-semibold">Investment Summary</h2>
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Market Value</p>
                <p className="font-medium">{formatMoney(summary.investmentSummary.totalMarketValue)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Profit / Loss</p>
                <p className={`font-medium ${Number(summary.investmentSummary.totalProfitLoss) >= 0 ? "text-success" : "text-danger"}`}>
                  {formatMoney(summary.investmentSummary.totalProfitLoss)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">ROI</p>
                <p className="font-medium">{summary.investmentSummary.totalRoiPercent}%</p>
              </div>
            </div>
          </Card>
        </div>
      )}

      <div>
        <h2 className="mb-3 font-semibold">Report History</h2>
        {history === null && (
          <div className="space-y-2">
            {Array.from({ length: 2 }).map((_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        )}
        {history && history.length === 0 && (
          <EmptyState icon={FileBarChart} title="No reports yet" description="Generate your first report above." />
        )}
        {history && history.length > 0 && (
          <div className="overflow-x-auto rounded-lg border border-border bg-card">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th className="p-3 font-medium">Period</th>
                  <th className="p-3 font-medium">Range</th>
                  <th className="p-3 font-medium">Generated</th>
                  <th className="p-3 text-right font-medium">Export</th>
                </tr>
              </thead>
              <tbody>
                {history.map((r) => (
                  <tr key={r.id} className="border-b border-border last:border-0 hover:bg-secondary/50">
                    <td className="p-3 capitalize">{r.period}</td>
                    <td className="p-3 text-muted-foreground">
                      {new Date(r.periodStart).toLocaleDateString()} – {new Date(r.periodEnd).toLocaleDateString()}
                    </td>
                    <td className="p-3 text-muted-foreground">{new Date(r.generatedAt).toLocaleString()}</td>
                    <td className="p-3">
                      <div className="flex justify-end gap-1">
                        <button
                          className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary"
                          onClick={() => downloadExport(r.id, "csv").catch(() => toast.error("Failed to export"))}
                          aria-label="Export CSV"
                        >
                          <FileSpreadsheet className="h-4 w-4" />
                        </button>
                        <button
                          className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary"
                          onClick={() => downloadExport(r.id, "pdf").catch(() => toast.error("Failed to export"))}
                          aria-label="Export PDF"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}