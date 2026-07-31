import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { Plus, Receipt, Check, Trash2 } from "lucide-react";
import { api } from "@/services/api";
import { Card } from "@/components/Card";
import { CardSkeleton, EmptyState } from "@/components/States";
import { Modal } from "@/components/Modal";
import { Badge } from "@/components/Badge";
import { formatMoney, formatDate, titleCase } from "@/lib/format";

const BILL_CATEGORIES = ["electricity", "internet", "phone", "insurance", "rent", "subscription", "loan", "other"] as const;

interface Bill {
  id: string;
  name: string;
  category: (typeof BILL_CATEGORIES)[number];
  amount: string;
  dueDate: string;
  isPaid: boolean;
  isRecurring: boolean;
  reminderEnabled: boolean;
}

const schema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  category: z.enum(BILL_CATEGORIES),
  amount: z.coerce.number().positive("Must be positive"),
  dueDate: z.string().min(1, "Due date is required"),
  isRecurring: z.boolean().optional(),
  reminderEnabled: z.boolean().optional(),
});
type FormValues = z.infer<typeof schema>;

export default function BillsPage() {
  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUpcomingOnly, setShowUpcomingOnly] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { category: "other", isRecurring: true, reminderEnabled: true },
  });

  const fetchBills = async (upcoming: boolean) => {
    setLoading(true);
    try {
      const { data } = await api.get<{ bills: Bill[] }>("/bills", { params: upcoming ? { upcoming: "true" } : {} });
      setBills(data.bills);
    } catch {
      toast.error("Failed to load bills");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBills(showUpcomingOnly);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showUpcomingOnly]);

  const openCreate = () => {
    reset({ category: "other", isRecurring: true, reminderEnabled: true, dueDate: new Date().toISOString().slice(0, 10) });
    setModalOpen(true);
  };

  const onSubmit = async (values: FormValues) => {
    setSubmitting(true);
    try {
      await api.post("/bills", values);
      toast.success("Bill added");
      setModalOpen(false);
      fetchBills(showUpcomingOnly);
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Failed to add bill");
    } finally {
      setSubmitting(false);
    }
  };

  const markPaid = async (id: string) => {
    try {
      await api.post(`/bills/${id}/mark-paid`);
      toast.success("Marked as paid");
      fetchBills(showUpcomingOnly);
    } catch {
      toast.error("Failed to update bill");
    }
  };

  const deleteBill = async (id: string) => {
    if (!confirm("Delete this bill?")) return;
    try {
      await api.delete(`/bills/${id}`);
      toast.success("Bill deleted");
      fetchBills(showUpcomingOnly);
    } catch {
      toast.error("Failed to delete bill");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Bills</h1>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={showUpcomingOnly} onChange={(e) => setShowUpcomingOnly(e.target.checked)} className="h-4 w-4" />
            Upcoming only
          </label>
          <button onClick={openCreate} className="btn-primary flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Add bill
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : bills.length === 0 ? (
        <EmptyState icon={Receipt} title="No bills found" description="Add a recurring bill to track due dates and get reminders." />
      ) : (
        <div className="space-y-3">
          {bills.map((bill) => (
            <Card key={bill.id} className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="mb-1 flex items-center gap-2">
                  <p className="font-medium">{bill.name}</p>
                  <Badge variant={bill.isPaid ? "success" : "default"}>{bill.isPaid ? "Paid" : "Unpaid"}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {titleCase(bill.category)} · Due {formatDate(bill.dueDate)} {bill.isRecurring && "· Recurring"}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <p className="font-semibold">{formatMoney(bill.amount)}</p>
                {!bill.isPaid && (
                  <button onClick={() => markPaid(bill.id)} className="btn-secondary flex items-center gap-1.5 text-xs">
                    <Check className="h-3.5 w-3.5" />
                    Mark paid
                  </button>
                )}
                <button onClick={() => deleteBill(bill.id)} className="rounded-md p-1.5 hover:bg-secondary" aria-label="Delete">
                  <Trash2 className="h-4 w-4 text-muted-foreground" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {modalOpen && (
        <Modal onClose={() => setModalOpen(false)} title="Add bill">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Name</label>
            <input {...register("name")} className="input" placeholder="e.g. Electricity" />
            {errors.name && <p className="mt-1 text-xs text-danger">{errors.name.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-sm font-medium">Category</label>
              <select {...register("category")} className="input">
                {BILL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {titleCase(c)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Amount</label>
              <input {...register("amount")} type="number" step="0.01" className="input" />
              {errors.amount && <p className="mt-1 text-xs text-danger">{errors.amount.message}</p>}
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Due date</label>
            <input {...register("dueDate")} type="date" className="input" />
            {errors.dueDate && <p className="mt-1 text-xs text-danger">{errors.dueDate.message}</p>}
          </div>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" {...register("isRecurring")} className="h-4 w-4" />
              Recurring monthly
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" {...register("reminderEnabled")} className="h-4 w-4" />
              Remind me
            </label>
          </div>
          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting ? "Adding..." : "Add bill"}
          </button>
          </form>
        </Modal>
      )}
    </div>
  );
}
