import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { Wallet, Plus, Pencil, Archive, Landmark, CreditCard, PiggyBank, Smartphone } from "lucide-react";
import { api } from "@/services/api";
import { Card } from "@/components/Card";
import { Modal } from "@/components/Modal";
import { CardSkeleton, EmptyState } from "@/components/States";

type AccountType = "cash" | "bank" | "credit_card" | "savings" | "digital_wallet";

interface Account {
  id: string;
  name: string;
  type: AccountType;
  balance: string;
  currency: string;
  isArchived: boolean;
  createdAt: string;
}

const ACCOUNT_TYPES: { value: AccountType; label: string; icon: typeof Wallet }[] = [
  { value: "cash", label: "Cash", icon: Wallet },
  { value: "bank", label: "Bank", icon: Landmark },
  { value: "credit_card", label: "Credit Card", icon: CreditCard },
  { value: "savings", label: "Savings", icon: PiggyBank },
  { value: "digital_wallet", label: "Digital Wallet", icon: Smartphone },
];

const typeIcon = (type: AccountType) => ACCOUNT_TYPES.find((t) => t.value === type)?.icon ?? Wallet;
const typeLabel = (type: AccountType) => ACCOUNT_TYPES.find((t) => t.value === type)?.label ?? type;

const schema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  type: z.enum(["cash", "bank", "credit_card", "savings", "digital_wallet"]),
  currency: z
    .string()
    .trim()
    .length(3, "Use a 3-letter code, e.g. USD")
    .optional()
    .or(z.literal("")),
});

type FormValues = z.infer<typeof schema>;

function formatMoney(amount: string, currency: string) {
  const value = Number(amount);
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[] | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", type: "bank", currency: "USD" },
  });

  const loadAccounts = async () => {
    try {
      const { data } = await api.get("/accounts");
      setAccounts(data.accounts);
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Failed to load accounts");
    }
  };

  useEffect(() => {
    loadAccounts();
  }, []);

  const openCreate = () => {
    setEditing(null);
    reset({ name: "", type: "bank", currency: "USD" });
    setModalOpen(true);
  };

  const openEdit = (account: Account) => {
    setEditing(account);
    reset({ name: account.name, type: account.type, currency: account.currency });
    setModalOpen(true);
  };

  const onSubmit = async (values: FormValues) => {
    setSubmitting(true);
    try {
      if (editing) {
        await api.patch(`/accounts/${editing.id}`, { name: values.name, type: values.type });
        toast.success("Account updated");
      } else {
        await api.post("/accounts", {
          name: values.name,
          type: values.type,
          currency: values.currency || undefined,
        });
        toast.success("Account created");
      }
      setModalOpen(false);
      await loadAccounts();
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const archiveAccount = async (account: Account) => {
    if (!confirm(`Archive "${account.name}"? It will be hidden from your active accounts.`)) return;
    try {
      await api.post(`/accounts/${account.id}/archive`);
      toast.success("Account archived");
      await loadAccounts();
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Failed to archive account");
    }
  };

  const totalBalance = accounts?.reduce((sum, a) => sum + Number(a.balance), 0) ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Accounts</h1>
          <p className="text-sm text-muted-foreground">Manage your cash, bank, and card accounts.</p>
        </div>
        <button className="btn-primary flex items-center gap-2" onClick={openCreate}>
          <Plus className="h-4 w-4" /> New Account
        </button>
      </div>

      {accounts && accounts.length > 0 && (
        <Card className="flex items-center gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Total balance across accounts</p>
            <p className="text-xl font-semibold">{formatMoney(totalBalance.toFixed(2), accounts[0]?.currency ?? "USD")}</p>
          </div>
        </Card>
      )}

      {accounts === null && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      )}

      {accounts && accounts.length === 0 && (
        <EmptyState
          icon={Wallet}
          title="No accounts yet"
          description="Add your first account to start tracking balances and transactions."
          action={
            <button className="btn-primary" onClick={openCreate}>
              Add an account
            </button>
          }
        />
      )}

      {accounts && accounts.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {accounts.map((account) => {
            const Icon = typeIcon(account.type);
            return (
              <Card key={account.id} className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-medium">{account.name}</p>
                      <p className="text-xs text-muted-foreground">{typeLabel(account.type)}</p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button
                      className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary"
                      onClick={() => openEdit(account)}
                      aria-label="Edit account"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary"
                      onClick={() => archiveAccount(account)}
                      aria-label="Archive account"
                    >
                      <Archive className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <p
                  className={`text-2xl font-semibold ${Number(account.balance) < 0 ? "text-danger" : ""}`}
                >
                  {formatMoney(account.balance, account.currency)}
                </p>
              </Card>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <Modal title={editing ? "Edit Account" : "New Account"} onClose={() => setModalOpen(false)}>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">Account name</label>
              <input {...register("name")} className="input" placeholder="e.g. Chase Checking" />
              {errors.name && <p className="mt-1 text-xs text-danger">{errors.name.message}</p>}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Type</label>
              <select {...register("type")} className="input">
                {ACCOUNT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
              {errors.type && <p className="mt-1 text-xs text-danger">{errors.type.message}</p>}
            </div>
            {!editing && (
              <div>
                <label className="mb-1 block text-sm font-medium">Currency</label>
                <input {...register("currency")} className="input uppercase" placeholder="USD" maxLength={3} />
                {errors.currency && <p className="mt-1 text-xs text-danger">{errors.currency.message}</p>}
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? "Saving..." : editing ? "Save changes" : "Create account"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
