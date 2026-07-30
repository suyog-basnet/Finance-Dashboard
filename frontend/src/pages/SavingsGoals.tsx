import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { Target, Plus, Pencil, Trash2, PiggyBank, Umbrella, Car, Laptop, Home, Sparkles } from "lucide-react";
import { api } from "@/services/api";
import { Card } from "@/components/Card";
import { Modal } from "@/components/Modal";
import { CardSkeleton, EmptyState } from "@/components/States";

type GoalCategory = "emergency_fund" | "vacation" | "new_car" | "laptop" | "house" | "custom";

interface SavingsGoal {
  id: string;
  name: string;
  category: GoalCategory;
  targetAmount: string;
  savedAmount: string;
  deadline?: string;
  progressPercent: number;
  estimatedCompletionDate: string | null;
}

const CATEGORIES: { value: GoalCategory; label: string; icon: typeof Target }[] = [
  { value: "emergency_fund", label: "Emergency Fund", icon: Umbrella },
  { value: "vacation", label: "Vacation", icon: Sparkles },
  { value: "new_car", label: "New Car", icon: Car },
  { value: "laptop", label: "Laptop", icon: Laptop },
  { value: "house", label: "House", icon: Home },
  { value: "custom", label: "Custom", icon: PiggyBank },
];

const categoryIcon = (c: GoalCategory) => CATEGORIES.find((x) => x.value === c)?.icon ?? Target;
const categoryLabel = (c: GoalCategory) => CATEGORIES.find((x) => x.value === c)?.label ?? c;

const goalSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  category: z.enum(["emergency_fund", "vacation", "new_car", "laptop", "house", "custom"]),
  targetAmount: z.coerce.number().gt(0, "Target amount must be greater than 0"),
  deadline: z.string().optional(),
});

const contributeSchema = z.object({
  amount: z.coerce.number().gt(0, "Amount must be greater than 0"),
});

type GoalFormValues = z.infer<typeof goalSchema>;
type ContributeFormValues = z.infer<typeof contributeSchema>;

function formatMoney(amount: string | number) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" }).format(Number(amount));
}

export default function SavingsGoalsPage() {
  const [goals, setGoals] = useState<SavingsGoal[] | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SavingsGoal | null>(null);
  const [contributingTo, setContributingTo] = useState<SavingsGoal | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const goalForm = useForm<GoalFormValues>({
    resolver: zodResolver(goalSchema),
    defaultValues: { name: "", category: "custom", targetAmount: undefined, deadline: "" },
  });

  const contributeForm = useForm<ContributeFormValues>({
    resolver: zodResolver(contributeSchema),
    defaultValues: { amount: undefined },
  });

  const loadGoals = async () => {
    try {
      const { data } = await api.get("/savings-goals");
      setGoals(data.goals);
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Failed to load savings goals");
    }
  };

  useEffect(() => {
    loadGoals();
  }, []);

  const openCreate = () => {
    setEditing(null);
    goalForm.reset({ name: "", category: "custom", targetAmount: undefined, deadline: "" });
    setModalOpen(true);
  };

  const openEdit = (goal: SavingsGoal) => {
    setEditing(goal);
    goalForm.reset({
      name: goal.name,
      category: goal.category,
      targetAmount: Number(goal.targetAmount),
      deadline: goal.deadline ?? "",
    });
    setModalOpen(true);
  };

  const onGoalSubmit = async (values: GoalFormValues) => {
    setSubmitting(true);
    try {
      const payload = { ...values, deadline: values.deadline || undefined };
      if (editing) {
        const { category, ...updatePayload } = payload;
        await api.patch(`/savings-goals/${editing.id}`, updatePayload);
        toast.success("Goal updated");
      } else {
        await api.post("/savings-goals", payload);
        toast.success("Goal created");
      }
      setModalOpen(false);
      await loadGoals();
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const onContributeSubmit = async (values: ContributeFormValues) => {
    if (!contributingTo) return;
    setSubmitting(true);
    try {
      await api.post(`/savings-goals/${contributingTo.id}/contribute`, values);
      toast.success("Contribution added");
      setContributingTo(null);
      await loadGoals();
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Failed to add contribution");
    } finally {
      setSubmitting(false);
    }
  };

  const deleteGoal = async (goal: SavingsGoal) => {
    if (!confirm(`Delete "${goal.name}"? This can't be undone.`)) return;
    try {
      await api.delete(`/savings-goals/${goal.id}`);
      toast.success("Goal deleted");
      await loadGoals();
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Failed to delete goal");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Savings Goals</h1>
          <p className="text-sm text-muted-foreground">Set targets and track your progress toward them.</p>
        </div>
        <button className="btn-primary flex items-center gap-2" onClick={openCreate}>
          <Plus className="h-4 w-4" /> New Goal
        </button>
      </div>

      {goals === null && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      )}

      {goals && goals.length === 0 && (
        <EmptyState
          icon={Target}
          title="No savings goals yet"
          description="Create a goal to start tracking your progress toward it."
          action={
            <button className="btn-primary" onClick={openCreate}>
              Create a goal
            </button>
          }
        />
      )}

      {goals && goals.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {goals.map((goal) => {
            const Icon = categoryIcon(goal.category);
            const reached = Number(goal.savedAmount) >= Number(goal.targetAmount);
            return (
              <Card key={goal.id} className="flex flex-col gap-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-medium">{goal.name}</p>
                      <p className="text-xs text-muted-foreground">{categoryLabel(goal.category)}</p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button
                      className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary"
                      onClick={() => openEdit(goal)}
                      aria-label="Edit goal"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary"
                      onClick={() => deleteGoal(goal)}
                      aria-label="Delete goal"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="font-medium">{formatMoney(goal.savedAmount)}</span>
                    <span className="text-muted-foreground">of {formatMoney(goal.targetAmount)}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                    <div
                      className={`h-full rounded-full ${reached ? "bg-success" : "bg-primary"}`}
                      style={{ width: `${Math.min(goal.progressPercent, 100)}%` }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {goal.progressPercent}%
                    {goal.deadline && ` · Target: ${new Date(goal.deadline).toLocaleDateString()}`}
                  </p>
                  {goal.estimatedCompletionDate && (
                    <p className="text-xs text-muted-foreground">
                      {goal.estimatedCompletionDate === "Goal reached"
                        ? "🎉 Goal reached!"
                        : `Est. completion: ${new Date(goal.estimatedCompletionDate).toLocaleDateString()}`}
                    </p>
                  )}
                </div>

                <button
                  className="btn-secondary text-sm"
                  onClick={() => {
                    setContributingTo(goal);
                    contributeForm.reset({ amount: undefined });
                  }}
                >
                  Add contribution
                </button>
              </Card>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <Modal title={editing ? "Edit Goal" : "New Savings Goal"} onClose={() => setModalOpen(false)}>
          <form onSubmit={goalForm.handleSubmit(onGoalSubmit)} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">Goal name</label>
              <input {...goalForm.register("name")} className="input" placeholder="e.g. Emergency Fund" />
              {goalForm.formState.errors.name && (
                <p className="mt-1 text-xs text-danger">{goalForm.formState.errors.name.message}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Category</label>
              <select {...goalForm.register("category")} className="input" disabled={!!editing}>
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Target amount</label>
              <input type="number" step="0.01" {...goalForm.register("targetAmount")} className="input" placeholder="0.00" />
              {goalForm.formState.errors.targetAmount && (
                <p className="mt-1 text-xs text-danger">{goalForm.formState.errors.targetAmount.message}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Deadline (optional)</label>
              <input type="date" {...goalForm.register("deadline")} className="input" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? "Saving..." : editing ? "Save changes" : "Create goal"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {contributingTo && (
        <Modal title={`Contribute to ${contributingTo.name}`} onClose={() => setContributingTo(null)}>
          <form onSubmit={contributeForm.handleSubmit(onContributeSubmit)} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">Amount</label>
              <input type="number" step="0.01" {...contributeForm.register("amount")} className="input" placeholder="0.00" autoFocus />
              {contributeForm.formState.errors.amount && (
                <p className="mt-1 text-xs text-danger">{contributeForm.formState.errors.amount.message}</p>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setContributingTo(null)}>
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? "Saving..." : "Add contribution"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}