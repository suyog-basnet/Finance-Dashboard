import { useEffect, useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { PiggyBank, Plus, Trash2, ChevronDown, ChevronUp, AlertTriangle } from "lucide-react";
import { api } from "@/services/api";
import { Card } from "@/components/Card";
import { Modal } from "@/components/Modal";
import { CardSkeleton, EmptyState } from "@/components/States";

type BudgetPeriod = "monthly" | "yearly";

interface Category {
  id: string;
  name: string;
  kind: "income" | "expense";
}

interface BudgetCategory {
  id: string;
  categoryId: string;
  limit: string;
  alertThreshold: string;
  category?: Category;
}

interface Budget {
  id: string;
  period: BudgetPeriod;
  periodStart: string;
  totalLimit: string;
  categories: BudgetCategory[];
}

interface CategoryProgress {
  categoryId: string;
  categoryName?: string;
  limit: number;
  spent: number;
  remaining: number;
  percentUsed: number;
  isOverBudget: boolean;
  isNearLimit: boolean;
}

interface BudgetProgress {
  budgetId: string;
  period: BudgetPeriod;
  periodStart: string;
  periodEnd: string;
  totalLimit: number;
  totalSpent: number;
  totalRemaining: number;
  percentUsed: number;
  overBudgetCategories: CategoryProgress[];
  categories: CategoryProgress[];
}

const schema = z.object({
  period: z.enum(["monthly", "yearly"]),
  periodStart: z.string().min(1, "Start date is required"),
  totalLimit: z.coerce.number().gt(0, "Total limit must be greater than 0"),
  categories: z
    .array(
      z.object({
        categoryId: z.string().uuid("Choose a category"),
        limit: z.coerce.number().gt(0, "Limit must be greater than 0"),
      })
    )
    .min(1, "Add at least one category limit"),
});

type FormValues = z.infer<typeof schema>;

function formatMoney(amount: number) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" }).format(amount);
}

function ProgressBar({ percent, danger }: { percent: number; danger: boolean }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
      <div
        className={`h-full rounded-full ${danger ? "bg-danger" : "bg-primary"}`}
        style={{ width: `${Math.min(percent, 100)}%` }}
      />
    </div>
  );
}

export default function BudgetsPage() {
  const [budgets, setBudgets] = useState<Budget[] | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [progressCache, setProgressCache] = useState<Record<string, BudgetProgress>>({});
  const [progressLoading, setProgressLoading] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      period: "monthly",
      periodStart: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10),
      totalLimit: undefined,
      categories: [{ categoryId: "", limit: undefined as any }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "categories" });

  const loadBudgets = async () => {
    try {
      const { data } = await api.get("/budgets");
      setBudgets(data.budgets);
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Failed to load budgets");
    }
  };

  const loadCategories = async () => {
    try {
      const { data } = await api.get("/categories");
      setCategories(data.categories.filter((c: Category) => c.kind === "expense"));
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Failed to load categories");
    }
  };

  useEffect(() => {
    loadBudgets();
    loadCategories();
  }, []);

  const openCreate = () => {
    reset({
      period: "monthly",
      periodStart: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10),
      totalLimit: undefined,
      categories: [{ categoryId: "", limit: undefined as any }],
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: FormValues) => {
    setSubmitting(true);
    try {
      await api.post("/budgets", values);
      toast.success("Budget created");
      setModalOpen(false);
      await loadBudgets();
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const toggleExpand = async (budget: Budget) => {
    if (expandedId === budget.id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(budget.id);
    if (!progressCache[budget.id]) {
      setProgressLoading(budget.id);
      try {
        const { data } = await api.get(`/budgets/${budget.id}/progress`);
        setProgressCache((prev) => ({ ...prev, [budget.id]: data.progress }));
      } catch (err: any) {
        toast.error(err.response?.data?.error ?? "Failed to load budget progress");
      } finally {
        setProgressLoading(null);
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Budgets</h1>
          <p className="text-sm text-muted-foreground">Set spending limits by category and track your progress.</p>
        </div>
        <button className="btn-primary flex items-center gap-2" onClick={openCreate} disabled={categories.length === 0}>
          <Plus className="h-4 w-4" /> New Budget
        </button>
      </div>

      {budgets === null && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      )}

      {budgets && budgets.length === 0 && (
        <EmptyState
          icon={PiggyBank}
          title="No budgets yet"
          description="Create a budget to set spending limits by category and get alerts when you're close to going over."
          action={
            <button className="btn-primary" onClick={openCreate}>
              Create a budget
            </button>
          }
        />
      )}

      {budgets && budgets.length > 0 && (
        <div className="space-y-4">
          {budgets.map((budget) => {
            const progress = progressCache[budget.id];
            const isExpanded = expandedId === budget.id;
            return (
              <Card key={budget.id}>
                <button
                  className="flex w-full items-center justify-between gap-4 text-left"
                  onClick={() => toggleExpand(budget)}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <PiggyBank className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-medium capitalize">
                        {budget.period} budget — {new Date(budget.periodStart).toLocaleDateString(undefined, { year: "numeric", month: "long" })}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {budget.categories.length} categor{budget.categories.length === 1 ? "y" : "ies"} · Limit{" "}
                        {formatMoney(Number(budget.totalLimit))}
                      </p>
                    </div>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="h-5 w-5 shrink-0 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="h-5 w-5 shrink-0 text-muted-foreground" />
                  )}
                </button>

                {isExpanded && (
                  <div className="mt-4 space-y-4 border-t border-border pt-4">
                    {progressLoading === budget.id && <p className="text-sm text-muted-foreground">Loading progress…</p>}

                    {progress && (
                      <>
                        <div>
                          <div className="mb-1 flex items-center justify-between text-sm">
                            <span className="font-medium">Overall</span>
                            <span className={progress.totalSpent > progress.totalLimit ? "text-danger" : "text-muted-foreground"}>
                              {formatMoney(progress.totalSpent)} of {formatMoney(progress.totalLimit)} ({progress.percentUsed}%)
                            </span>
                          </div>
                          <ProgressBar percent={progress.percentUsed} danger={progress.totalSpent > progress.totalLimit} />
                        </div>

                        {progress.overBudgetCategories.length > 0 && (
                          <div className="flex items-start gap-2 rounded-md bg-danger/10 p-3 text-sm text-danger">
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                            <span>
                              Over budget in: {progress.overBudgetCategories.map((c) => c.categoryName).join(", ")}
                            </span>
                          </div>
                        )}

                        <div className="space-y-3">
                          {progress.categories.map((c) => (
                            <div key={c.categoryId}>
                              <div className="mb-1 flex items-center justify-between text-sm">
                                <span>{c.categoryName}</span>
                                <span className={c.isOverBudget ? "text-danger" : "text-muted-foreground"}>
                                  {formatMoney(c.spent)} / {formatMoney(c.limit)}
                                </span>
                              </div>
                              <ProgressBar percent={c.percentUsed} danger={c.isOverBudget} />
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <Modal title="New Budget" onClose={() => setModalOpen(false)}>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm font-medium">Period</label>
                <select {...register("period")} className="input">
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Start date</label>
                <input type="date" {...register("periodStart")} className="input" />
                {errors.periodStart && <p className="mt-1 text-xs text-danger">{errors.periodStart.message}</p>}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Total limit</label>
              <input type="number" step="0.01" {...register("totalLimit")} className="input" placeholder="0.00" />
              {errors.totalLimit && <p className="mt-1 text-xs text-danger">{errors.totalLimit.message}</p>}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">Category limits</label>
              <div className="space-y-2">
                {fields.map((field, index) => (
                  <div key={field.id} className="flex items-start gap-2">
                    <select {...register(`categories.${index}.categoryId`)} className="input">
                      <option value="">Select category</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      step="0.01"
                      {...register(`categories.${index}.limit`)}
                      className="input w-32"
                      placeholder="Limit"
                    />
                    <button
                      type="button"
                      className="rounded-md p-2 text-muted-foreground hover:bg-secondary disabled:opacity-40"
                      onClick={() => remove(index)}
                      disabled={fields.length === 1}
                      aria-label="Remove category"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
              {errors.categories && !Array.isArray(errors.categories) && (
                <p className="mt-1 text-xs text-danger">{errors.categories.message}</p>
              )}
              <button
                type="button"
                className="btn-secondary mt-2 flex items-center gap-1 text-xs"
                onClick={() => append({ categoryId: "", limit: undefined as any })}
              >
                <Plus className="h-3.5 w-3.5" /> Add category
              </button>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? "Saving..." : "Create budget"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
