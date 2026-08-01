import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { TrendingUp, TrendingDown, Plus, Pencil, Trash2, PieChart } from "lucide-react";
import { api } from "@/services/api";
import { Card, StatCard } from "@/components/Card";
import { Modal } from "@/components/Modal";
import { CardSkeleton, EmptyState, TableRowSkeleton } from "@/components/States";

type InvestmentType = "stock" | "etf" | "mutual_fund" | "crypto" | "gold";

interface Investment {
  id: string;
  name: string;
  type: InvestmentType;
  quantity: string;
  purchasePrice: string;
  currentPrice?: string;
  purchaseDate: string;
  costBasis: string;
  marketValue: string;
  profitLoss: string;
  roiPercent: number;
  priceIsStale: boolean;
}

interface PortfolioSummary {
  totalCostBasis: string;
  totalMarketValue: string;
  totalProfitLoss: string;
  totalRoiPercent: number;
  allocationByType: Record<string, number>;
  holdingsCount: number;
}

const TYPES: { value: InvestmentType; label: string }[] = [
  { value: "stock", label: "Stock" },
  { value: "etf", label: "ETF" },
  { value: "mutual_fund", label: "Mutual Fund" },
  { value: "crypto", label: "Crypto" },
  { value: "gold", label: "Gold" },
];

const createSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  type: z.enum(["stock", "etf", "mutual_fund", "crypto", "gold"]),
  quantity: z.coerce.number().gt(0, "Quantity must be greater than 0"),
  purchasePrice: z.coerce.number().gt(0, "Purchase price must be greater than 0"),
  purchaseDate: z.string().min(1, "Purchase date is required"),
  currentPrice: z.union([z.coerce.number().gt(0), z.literal("")]).optional(),
});

const updateSchema = z.object({
  quantity: z.coerce.number().gt(0, "Quantity must be greater than 0"),
  currentPrice: z.union([z.coerce.number().gt(0), z.literal("")]).optional(),
});

type CreateFormValues = z.infer<typeof createSchema>;
type UpdateFormValues = z.infer<typeof updateSchema>;

function formatMoney(amount: string | number) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" }).format(Number(amount));
}

export default function InvestmentsPage() {
  const [investments, setInvestments] = useState<Investment[] | null>(null);
  const [summary, setSummary] = useState<PortfolioSummary | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Investment | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const createForm = useForm<CreateFormValues>({
    resolver: zodResolver(createSchema),
    defaultValues: {
      name: "",
      type: "stock",
      quantity: undefined,
      purchasePrice: undefined,
      purchaseDate: new Date().toISOString().slice(0, 10),
      currentPrice: "",
    },
  });

  const updateForm = useForm<UpdateFormValues>({
    resolver: zodResolver(updateSchema),
    defaultValues: { quantity: undefined, currentPrice: "" },
  });

  const loadData = async () => {
    try {
      const [investmentsRes, summaryRes] = await Promise.all([
        api.get("/investments"),
        api.get("/investments/portfolio-summary"),
      ]);
      setInvestments(investmentsRes.data.investments);
      setSummary(summaryRes.data.summary);
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Failed to load investments");
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreate = () => {
    setEditing(null);
    createForm.reset({
      name: "",
      type: "stock",
      quantity: undefined,
      purchasePrice: undefined,
      purchaseDate: new Date().toISOString().slice(0, 10),
      currentPrice: "",
    });
    setModalOpen(true);
  };

  const openEdit = (inv: Investment) => {
    setEditing(inv);
    updateForm.reset({
      quantity: Number(inv.quantity),
      currentPrice: inv.currentPrice ? Number(inv.currentPrice) : "",
    });
    setModalOpen(true);
  };

  const onCreateSubmit = async (values: CreateFormValues) => {
    setSubmitting(true);
    try {
      await api.post("/investments", {
        ...values,
        currentPrice: values.currentPrice === "" ? undefined : values.currentPrice,
      });
      toast.success("Investment added");
      setModalOpen(false);
      await loadData();
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const onUpdateSubmit = async (values: UpdateFormValues) => {
    if (!editing) return;
    setSubmitting(true);
    try {
      await api.patch(`/investments/${editing.id}`, {
        quantity: values.quantity,
        currentPrice: values.currentPrice === "" ? undefined : values.currentPrice,
      });
      toast.success("Investment updated");
      setModalOpen(false);
      await loadData();
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const deleteInvestment = async (inv: Investment) => {
    if (!confirm(`Remove "${inv.name}" from your portfolio?`)) return;
    try {
      await api.delete(`/investments/${inv.id}`);
      toast.success("Investment removed");
      await loadData();
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Failed to remove investment");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Investments</h1>
          <p className="text-sm text-muted-foreground">Track your portfolio's value and performance.</p>
        </div>
        <button className="btn-primary flex items-center gap-2" onClick={openCreate}>
          <Plus className="h-4 w-4" /> Add Investment
        </button>
      </div>

      {summary === null ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Market Value" value={formatMoney(summary.totalMarketValue)} icon={PieChart} />
          <StatCard label="Cost Basis" value={formatMoney(summary.totalCostBasis)} icon={PieChart} />
          <StatCard
            label="Profit / Loss"
            value={formatMoney(summary.totalProfitLoss)}
            icon={Number(summary.totalProfitLoss) >= 0 ? TrendingUp : TrendingDown}
            trend={{ value: `${summary.totalRoiPercent}% ROI`, positive: Number(summary.totalProfitLoss) >= 0 }}
          />
          <StatCard label="Holdings" value={String(summary.holdingsCount)} icon={PieChart} />
        </div>
      )}

      {investments && investments.length === 0 && (
        <EmptyState
          icon={TrendingUp}
          title="No investments yet"
          description="Add your holdings to track market value, profit/loss, and ROI."
          action={
            <button className="btn-primary" onClick={openCreate}>
              Add an investment
            </button>
          }
        />
      )}

      {(investments === null || investments.length > 0) && (
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted-foreground">
                <th className="p-3 font-medium">Name</th>
                <th className="p-3 font-medium">Type</th>
                <th className="p-3 text-right font-medium">Quantity</th>
                <th className="p-3 text-right font-medium">Avg. Cost</th>
                <th className="p-3 text-right font-medium">Current Price</th>
                <th className="p-3 text-right font-medium">Market Value</th>
                <th className="p-3 text-right font-medium">P/L (ROI)</th>
                <th className="p-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {investments === null &&
                Array.from({ length: 4 }).map((_, i) => <TableRowSkeleton key={i} columns={8} />)}

              {investments?.map((inv) => (
                <tr key={inv.id} className="border-b border-border last:border-0 hover:bg-secondary/50">
                  <td className="p-3 font-medium">{inv.name}</td>
                  <td className="p-3 text-muted-foreground">{TYPES.find((t) => t.value === inv.type)?.label}</td>
                  <td className="p-3 text-right">{Number(inv.quantity)}</td>
                  <td className="p-3 text-right">{formatMoney(inv.purchasePrice)}</td>
                  <td className="p-3 text-right">
                    {formatMoney(inv.currentPrice ?? inv.purchasePrice)}
                    {inv.priceIsStale && <span className="ml-1 text-xs text-muted-foreground">(est.)</span>}
                  </td>
                  <td className="p-3 text-right">{formatMoney(inv.marketValue)}</td>
                  <td className={`p-3 text-right font-medium ${Number(inv.profitLoss) >= 0 ? "text-success" : "text-danger"}`}>
                    {Number(inv.profitLoss) >= 0 ? "+" : ""}
                    {formatMoney(inv.profitLoss)} ({inv.roiPercent}%)
                  </td>
                  <td className="p-3">
                    <div className="flex justify-end gap-1">
                      <button
                        className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary"
                        onClick={() => openEdit(inv)}
                        aria-label="Edit investment"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary"
                        onClick={() => deleteInvestment(inv)}
                        aria-label="Remove investment"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && !editing && (
        <Modal title="Add Investment" onClose={() => setModalOpen(false)}>
          <form onSubmit={createForm.handleSubmit(onCreateSubmit)} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">Name</label>
              <input {...createForm.register("name")} className="input" placeholder="e.g. AAPL, Bitcoin" />
              {createForm.formState.errors.name && (
                <p className="mt-1 text-xs text-danger">{createForm.formState.errors.name.message}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Type</label>
              <select {...createForm.register("type")} className="input">
                {TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm font-medium">Quantity</label>
                <input type="number" step="0.0001" {...createForm.register("quantity")} className="input" />
                {createForm.formState.errors.quantity && (
                  <p className="mt-1 text-xs text-danger">{createForm.formState.errors.quantity.message}</p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Purchase price / unit</label>
                <input type="number" step="0.01" {...createForm.register("purchasePrice")} className="input" />
                {createForm.formState.errors.purchasePrice && (
                  <p className="mt-1 text-xs text-danger">{createForm.formState.errors.purchasePrice.message}</p>
                )}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm font-medium">Purchase date</label>
                <input type="date" {...createForm.register("purchaseDate")} className="input" />
                {createForm.formState.errors.purchaseDate && (
                  <p className="mt-1 text-xs text-danger">{createForm.formState.errors.purchaseDate.message}</p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Current price (optional)</label>
                <input type="number" step="0.01" {...createForm.register("currentPrice")} className="input" placeholder="Defaults to purchase price" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? "Saving..." : "Add investment"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {modalOpen && editing && (
        <Modal title={`Edit ${editing.name}`} onClose={() => setModalOpen(false)}>
          <form onSubmit={updateForm.handleSubmit(onUpdateSubmit)} className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Name, type, and purchase details are locked after creation — only quantity and current price can be updated.
            </p>
            <div>
              <label className="mb-1 block text-sm font-medium">Quantity</label>
              <input type="number" step="0.0001" {...updateForm.register("quantity")} className="input" />
              {updateForm.formState.errors.quantity && (
                <p className="mt-1 text-xs text-danger">{updateForm.formState.errors.quantity.message}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Current price / unit</label>
              <input type="number" step="0.01" {...updateForm.register("currentPrice")} className="input" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? "Saving..." : "Save changes"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}