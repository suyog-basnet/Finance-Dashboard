import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { Repeat, Plus, Pencil, XCircle } from "lucide-react";
import { api } from "@/services/api";
import { Card, StatCard } from "@/components/Card";
import { Modal } from "@/components/Modal";
import { CardSkeleton, EmptyState } from "@/components/States";

interface Subscription {
  id: string;
  name: string;
  monthlyCost: string;
  annualCost: string;
  renewalDate: string;
  isActive: boolean;
}

const schema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  monthlyCost: z.coerce.number().gt(0, "Monthly cost must be greater than 0"),
  renewalDate: z.string().min(1, "Renewal date is required"),
});

type FormValues = z.infer<typeof schema>;

function formatMoney(amount: string | number) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" }).format(Number(amount));
}

function daysUntil(dateStr: string) {
  const diff = new Date(dateStr).getTime() - new Date().setHours(0, 0, 0, 0);
  return Math.round(diff / (1000 * 60 * 60 * 24));
}

export default function SubscriptionsPage() {
  const [subscriptions, setSubscriptions] = useState<Subscription[] | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Subscription | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", monthlyCost: undefined, renewalDate: new Date().toISOString().slice(0, 10) },
  });

  const loadSubscriptions = async () => {
    try {
      const { data } = await api.get("/subscriptions");
      setSubscriptions(data.subscriptions);
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Failed to load subscriptions");
    }
  };

  useEffect(() => {
    loadSubscriptions();
  }, []);

  const openCreate = () => {
    setEditing(null);
    reset({ name: "", monthlyCost: undefined, renewalDate: new Date().toISOString().slice(0, 10) });
    setModalOpen(true);
  };

  const openEdit = (sub: Subscription) => {
    setEditing(sub);
    reset({ name: sub.name, monthlyCost: Number(sub.monthlyCost), renewalDate: sub.renewalDate });
    setModalOpen(true);
  };

  const onSubmit = async (values: FormValues) => {
    setSubmitting(true);
    try {
      if (editing) {
        await api.patch(`/subscriptions/${editing.id}`, values);
        toast.success("Subscription updated");
      } else {
        await api.post("/subscriptions", values);
        toast.success("Subscription added");
      }
      setModalOpen(false);
      await loadSubscriptions();
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const cancelSubscription = async (sub: Subscription) => {
    if (!confirm(`Cancel "${sub.name}"? It will be removed from your active subscriptions.`)) return;
    try {
      await api.post(`/subscriptions/${sub.id}/cancel`);
      toast.success("Subscription cancelled");
      await loadSubscriptions();
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Failed to cancel subscription");
    }
  };

  const totalMonthly = subscriptions?.reduce((sum, s) => sum + Number(s.monthlyCost), 0) ?? 0;
  const totalAnnual = subscriptions?.reduce((sum, s) => sum + Number(s.annualCost), 0) ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Subscriptions</h1>
          <p className="text-sm text-muted-foreground">Track recurring subscriptions and their renewal dates.</p>
        </div>
        <button className="btn-primary flex items-center gap-2" onClick={openCreate}>
          <Plus className="h-4 w-4" /> Add Subscription
        </button>
      </div>

      {subscriptions === null && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      )}

      {subscriptions && subscriptions.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <StatCard label="Monthly total" value={formatMoney(totalMonthly)} icon={Repeat} />
          <StatCard label="Annual total" value={formatMoney(totalAnnual)} icon={Repeat} />
        </div>
      )}

      {subscriptions && subscriptions.length === 0 && (
        <EmptyState
          icon={Repeat}
          title="No subscriptions tracked"
          description="Add your recurring subscriptions to see how much they cost you each month."
          action={
            <button className="btn-primary" onClick={openCreate}>
              Add a subscription
            </button>
          }
        />
      )}

      {subscriptions && subscriptions.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subscriptions.map((sub) => {
            const days = daysUntil(sub.renewalDate);
            return (
              <Card key={sub.id} className="flex flex-col gap-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Repeat className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-medium">{sub.name}</p>
                      <p className="text-xs text-muted-foreground">
                        Renews {days <= 0 ? "today" : `in ${days} day${days === 1 ? "" : "s"}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button
                      className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary"
                      onClick={() => openEdit(sub)}
                      aria-label="Edit subscription"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary"
                      onClick={() => cancelSubscription(sub)}
                      aria-label="Cancel subscription"
                    >
                      <XCircle className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div className="flex items-baseline justify-between">
                  <p className="text-xl font-semibold">{formatMoney(sub.monthlyCost)}/mo</p>
                  <p className="text-sm text-muted-foreground">{formatMoney(sub.annualCost)}/yr</p>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <Modal title={editing ? "Edit Subscription" : "Add Subscription"} onClose={() => setModalOpen(false)}>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">Name</label>
              <input {...register("name")} className="input" placeholder="e.g. Netflix" />
              {errors.name && <p className="mt-1 text-xs text-danger">{errors.name.message}</p>}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Monthly cost</label>
              <input type="number" step="0.01" {...register("monthlyCost")} className="input" placeholder="0.00" />
              {errors.monthlyCost && <p className="mt-1 text-xs text-danger">{errors.monthlyCost.message}</p>}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Next renewal date</label>
              <input type="date" {...register("renewalDate")} className="input" />
              {errors.renewalDate && <p className="mt-1 text-xs text-danger">{errors.renewalDate.message}</p>}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? "Saving..." : editing ? "Save changes" : "Add subscription"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}