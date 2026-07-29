import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { ArrowLeftRight, Plus, Pencil, Trash2, Search, ArrowUpCircle, ArrowDownCircle, ArrowRightLeft } from "lucide-react";
import { api } from "@/services/api";
import { Modal } from "@/components/Modal";
import { EmptyState, TableRowSkeleton } from "@/components/States";

type TransactionType = "income" | "expense" | "transfer";
type PaymentMethod = "cash" | "card" | "bank_transfer" | "digital_wallet" | "other";

interface Account {
  id: string;
  name: string;
  currency: string;
}

interface Category {
  id: string;
  name: string;
  kind: "income" | "expense";
}

interface Transaction {
  id: string;
  accountId: string;
  categoryId?: string;
  type: TransactionType;
  amount: string;
  date: string;
  description?: string;
  notes?: string;
  paymentMethod: PaymentMethod;
  account?: Account;
  category?: Category;
}

const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: "cash", label: "Cash" },
  { value: "card", label: "Card" },
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "digital_wallet", label: "Digital Wallet" },
  { value: "other", label: "Other" },
];

const schema = z.object({
  accountId: z.string().uuid("Choose an account"),
  categoryId: z.string().optional(),
  type: z.enum(["income", "expense", "transfer"]),
  amount: z.coerce.number().gt(0, "Amount must be greater than 0"),
  date: z.string().min(1, "Date is required"),
  description: z.string().max(255).optional(),
  notes: z.string().max(2000).optional(),
  paymentMethod: z.enum(["cash", "card", "bank_transfer", "digital_wallet", "other"]),
});

type FormValues = z.infer<typeof schema>;

function formatMoney(amount: string, currency = "USD") {
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(Number(amount));
  } catch {
    return `${Number(amount).toFixed(2)} ${currency}`;
  }
}

const typeMeta: Record<TransactionType, { label: string; icon: typeof ArrowUpCircle; className: string }> = {
  income: { label: "Income", icon: ArrowUpCircle, className: "text-success" },
  expense: { label: "Expense", icon: ArrowDownCircle, className: "text-danger" },
  transfer: { label: "Transfer", icon: ArrowRightLeft, className: "text-muted-foreground" },
};

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[] | null>(null);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 20, total: 0, totalPages: 1 });
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [filterType, setFilterType] = useState<"" | TransactionType>("");
  const [filterAccount, setFilterAccount] = useState("");
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      accountId: "",
      categoryId: "",
      type: "expense",
      amount: undefined,
      date: new Date().toISOString().slice(0, 10),
      description: "",
      notes: "",
      paymentMethod: "card",
    },
  });

  const watchedType = watch("type");

  const loadReferenceData = async () => {
    try {
      const [accountsRes, categoriesRes] = await Promise.all([api.get("/accounts"), api.get("/categories")]);
      setAccounts(accountsRes.data.accounts);
      setCategories(categoriesRes.data.categories);
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Failed to load accounts/categories");
    }
  };

  const loadTransactions = async (page = pagination.page) => {
    setLoading(true);
    try {
      const { data } = await api.get("/transactions", {
        params: {
          page,
          pageSize: pagination.pageSize,
          type: filterType || undefined,
          accountId: filterAccount || undefined,
          search: search || undefined,
        },
      });
      setTransactions(data.transactions);
      setPagination(data.pagination);
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Failed to load transactions");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReferenceData();
  }, []);

  useEffect(() => {
    loadTransactions(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterType, filterAccount, search]);

  const accountName = (id: string) => accounts.find((a) => a.id === id)?.name ?? "Unknown account";
  const accountCurrency = (id: string) => accounts.find((a) => a.id === id)?.currency ?? "USD";

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.kind === (watchedType === "income" ? "income" : "expense")),
    [categories, watchedType]
  );

  const openCreate = () => {
    setEditing(null);
    reset({
      accountId: accounts[0]?.id ?? "",
      categoryId: "",
      type: "expense",
      amount: undefined,
      date: new Date().toISOString().slice(0, 10),
      description: "",
      notes: "",
      paymentMethod: "card",
    });
    setModalOpen(true);
  };

  const openEdit = (tx: Transaction) => {
    setEditing(tx);
    reset({
      accountId: tx.accountId,
      categoryId: tx.categoryId ?? "",
      type: tx.type,
      amount: Number(tx.amount),
      date: tx.date,
      description: tx.description ?? "",
      notes: tx.notes ?? "",
      paymentMethod: tx.paymentMethod,
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: FormValues) => {
    setSubmitting(true);
    try {
      const payload = {
        ...values,
        categoryId: values.categoryId || undefined,
        description: values.description || undefined,
        notes: values.notes || undefined,
      };
      if (editing) {
        // accountId can't be changed after creation (balances are tied to the original account)
        const { accountId, ...updatePayload } = payload;
        await api.patch(`/transactions/${editing.id}`, updatePayload);
        toast.success("Transaction updated");
      } else {
        await api.post("/transactions", payload);
        toast.success("Transaction added");
      }
      setModalOpen(false);
      await loadTransactions(editing ? pagination.page : 1);
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const deleteTransaction = async (tx: Transaction) => {
    if (!confirm("Delete this transaction? This will also reverse its effect on the account balance.")) return;
    try {
      await api.delete(`/transactions/${tx.id}`);
      toast.success("Transaction deleted");
      await loadTransactions();
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Failed to delete transaction");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Transactions</h1>
          <p className="text-sm text-muted-foreground">Track income, expenses, and transfers.</p>
        </div>
        <button className="btn-primary flex items-center gap-2" onClick={openCreate} disabled={accounts.length === 0}>
          <Plus className="h-4 w-4" /> Add Transaction
        </button>
      </div>

      {accounts.length === 0 && !loading && (
        <EmptyState
          icon={ArrowLeftRight}
          title="Add an account first"
          description="You need at least one account before you can record transactions."
        />
      )}

      {accounts.length > 0 && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                className="input w-56 pl-9"
                placeholder="Search description or notes"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") setSearch(searchInput);
                }}
                onBlur={() => setSearch(searchInput)}
              />
            </div>
            <select className="input w-40" value={filterType} onChange={(e) => setFilterType(e.target.value as any)}>
              <option value="">All types</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
              <option value="transfer">Transfer</option>
            </select>
            <select className="input w-48" value={filterAccount} onChange={(e) => setFilterAccount(e.target.value)}>
              <option value="">All accounts</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto rounded-lg border border-border bg-card">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th className="p-3 font-medium">Date</th>
                  <th className="p-3 font-medium">Description</th>
                  <th className="p-3 font-medium">Category</th>
                  <th className="p-3 font-medium">Account</th>
                  <th className="p-3 font-medium">Method</th>
                  <th className="p-3 text-right font-medium">Amount</th>
                  <th className="p-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading &&
                  Array.from({ length: 5 }).map((_, i) => <TableRowSkeleton key={i} columns={7} />)}

                {!loading && transactions && transactions.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-8">
                      <EmptyState
                        icon={ArrowLeftRight}
                        title="No transactions found"
                        description="Try adjusting your filters, or add your first transaction."
                      />
                    </td>
                  </tr>
                )}

                {!loading &&
                  transactions?.map((tx) => {
                    const meta = typeMeta[tx.type];
                    const Icon = meta.icon;
                    return (
                      <tr key={tx.id} className="border-b border-border last:border-0 hover:bg-secondary/50">
                        <td className="whitespace-nowrap p-3">{new Date(tx.date).toLocaleDateString()}</td>
                        <td className="p-3">
                          <div className="flex items-center gap-2">
                            <Icon className={`h-4 w-4 shrink-0 ${meta.className}`} />
                            <span>{tx.description || meta.label}</span>
                          </div>
                        </td>
                        <td className="p-3 text-muted-foreground">{tx.category?.name ?? "—"}</td>
                        <td className="p-3 text-muted-foreground">{tx.account?.name ?? accountName(tx.accountId)}</td>
                        <td className="p-3 text-muted-foreground">
                          {PAYMENT_METHODS.find((p) => p.value === tx.paymentMethod)?.label}
                        </td>
                        <td className={`whitespace-nowrap p-3 text-right font-medium ${meta.className}`}>
                          {tx.type === "expense" ? "-" : tx.type === "income" ? "+" : ""}
                          {formatMoney(tx.amount, tx.account?.currency ?? accountCurrency(tx.accountId))}
                        </td>
                        <td className="p-3">
                          <div className="flex justify-end gap-1">
                            <button
                              className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary"
                              onClick={() => openEdit(tx)}
                              aria-label="Edit transaction"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary"
                              onClick={() => deleteTransaction(tx)}
                              aria-label="Delete transaction"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>

          {!loading && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <p>
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
              </p>
              <div className="flex gap-2">
                <button
                  className="btn-secondary"
                  disabled={pagination.page <= 1}
                  onClick={() => loadTransactions(pagination.page - 1)}
                >
                  Previous
                </button>
                <button
                  className="btn-secondary"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => loadTransactions(pagination.page + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {modalOpen && (
        <Modal title={editing ? "Edit Transaction" : "Add Transaction"} onClose={() => setModalOpen(false)}>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              {(["expense", "income", "transfer"] as TransactionType[]).map((t) => (
                <label
                  key={t}
                  className="flex cursor-pointer items-center justify-center rounded-md border border-border py-2 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/10 has-[:checked]:text-primary"
                >
                  <input type="radio" value={t} {...register("type")} className="sr-only" />
                  {typeMeta[t].label}
                </label>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm font-medium">Amount</label>
                <input
                  type="number"
                  step="0.01"
                  {...register("amount")}
                  className="input"
                  placeholder="0.00"
                />
                {errors.amount && <p className="mt-1 text-xs text-danger">{errors.amount.message}</p>}
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Date</label>
                <input type="date" {...register("date")} className="input" />
                {errors.date && <p className="mt-1 text-xs text-danger">{errors.date.message}</p>}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Account</label>
              <select {...register("accountId")} className="input" disabled={!!editing}>
                <option value="">Select an account</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
              {errors.accountId && <p className="mt-1 text-xs text-danger">{errors.accountId.message}</p>}
              {editing && <p className="mt-1 text-xs text-muted-foreground">Account can't be changed after creation.</p>}
            </div>

            {watchedType !== "transfer" && (
              <div>
                <label className="mb-1 block text-sm font-medium">Category</label>
                <select {...register("categoryId")} className="input">
                  <option value="">No category</option>
                  {filteredCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="mb-1 block text-sm font-medium">Payment method</label>
              <select {...register("paymentMethod")} className="input">
                {PAYMENT_METHODS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Description</label>
              <input {...register("description")} className="input" placeholder="e.g. Groceries at Trader Joe's" />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Notes (optional)</label>
              <textarea {...register("notes")} className="input" rows={2} />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? "Saving..." : editing ? "Save changes" : "Add transaction"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
