import { useEffect, useMemo, useState } from "react";
import { Wallet, TrendingUp, TrendingDown, PiggyBank, ArrowUpCircle, ArrowDownCircle, ArrowRightLeft } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import toast from "react-hot-toast";
import { StatCard, Card } from "@/components/Card";
import { EmptyState, CardSkeleton } from "@/components/States";
import { useAuth } from "@/contexts/AuthContext";
import { api } from "@/services/api";

interface Account {
  id: string;
  balance: string;
  currency: string;
}

interface Transaction {
  id: string;
  type: "income" | "expense" | "transfer";
  amount: string;
  date: string;
  description?: string;
  category?: { name: string };
  account?: { name: string; currency: string };
}

interface Bill {
  id: string;
  name: string;
  amount: string;
  dueDate: string;
  isPaid: boolean;
}

interface BudgetProgress {
  totalLimit: number;
  totalSpent: number;
  percentUsed: number;
}

function formatMoney(amount: number, currency = "USD") {
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(amount);
  } catch {
    return `$${amount.toFixed(2)}`;
  }
}

const typeMeta = {
  income: { icon: ArrowUpCircle, className: "text-success" },
  expense: { icon: ArrowDownCircle, className: "text-danger" },
  transfer: { icon: ArrowRightLeft, className: "text-muted-foreground" },
};

export default function DashboardPage() {
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [budgetProgress, setBudgetProgress] = useState<BudgetProgress | null>(null);

  useEffect(() => {
    async function loadDashboard() {
      setLoading(true);
      try {
        const [accountsRes, transactionsRes, billsRes, budgetsRes] = await Promise.all([
          api.get("/accounts"),
          api.get("/transactions", { params: { pageSize: 100 } }),
          api.get("/bills", { params: { upcoming: true } }),
          api.get("/budgets"),
        ]);

        setAccounts(accountsRes.data.accounts);
        setTransactions(transactionsRes.data.transactions);
        setBills(billsRes.data.bills);

        const latestBudget = budgetsRes.data.budgets?.[0];
        if (latestBudget) {
          const progressRes = await api.get(`/budgets/${latestBudget.id}/progress`);
          setBudgetProgress(progressRes.data.progress);
        }
      } catch (err: any) {
        toast.error(err.response?.data?.error ?? "Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  const currency = accounts[0]?.currency ?? "USD";
  const currentBalance = accounts.reduce((sum, a) => sum + Number(a.balance), 0);

  const { monthlyIncome, monthlyExpenses, cashFlow } = useMemo(() => {
    const now = new Date();
    const currentMonthKey = `${now.getFullYear()}-${now.getMonth()}`;

    const byMonth = new Map<string, { label: string; income: number; expense: number; sortKey: number }>();

    for (const tx of transactions) {
      const d = new Date(tx.date);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      const label = d.toLocaleDateString(undefined, { month: "short" });
      if (!byMonth.has(key)) {
        byMonth.set(key, { label, income: 0, expense: 0, sortKey: d.getFullYear() * 12 + d.getMonth() });
      }
      const entry = byMonth.get(key)!;
      if (tx.type === "income") entry.income += Number(tx.amount);
      if (tx.type === "expense") entry.expense += Number(tx.amount);
    }

    const sorted = Array.from(byMonth.values()).sort((a, b) => a.sortKey - b.sortKey).slice(-6);
    const current = byMonth.get(currentMonthKey);

    return {
      monthlyIncome: current?.income ?? 0,
      monthlyExpenses: current?.expense ?? 0,
      cashFlow: sorted,
    };
  }, [transactions]);

  const recentTransactions = transactions.slice(0, 5);
  const upcomingBills = bills.filter((b) => !b.isPaid).slice(0, 5);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Welcome back, {user?.name?.split(" ")[0]}</h1>
        <p className="text-sm text-muted-foreground">Here's your financial overview.</p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Current Balance" value={formatMoney(currentBalance, currency)} icon={Wallet} />
          <StatCard label="Monthly Income" value={formatMoney(monthlyIncome, currency)} icon={TrendingUp} />
          <StatCard label="Monthly Expenses" value={formatMoney(monthlyExpenses, currency)} icon={TrendingDown} />
          <StatCard
            label="Net Savings"
            value={formatMoney(monthlyIncome - monthlyExpenses, currency)}
            icon={PiggyBank}
          />
        </div>
      )}

      <Card>
        <h2 className="mb-4 font-semibold">Cash Flow</h2>
        {loading ? (
          <div className="skeleton h-[280px] w-full rounded" />
        ) : cashFlow.length === 0 ? (
          <EmptyState
            title="No transaction history yet"
            description="Add some transactions to see your cash flow trend here."
          />
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={cashFlow}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="label" className="text-xs" stroke="currentColor" />
              <YAxis className="text-xs" stroke="currentColor" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "0.5rem",
                }}
              />
              <Line type="monotone" dataKey="income" stroke="hsl(var(--success))" strokeWidth={2} />
              <Line type="monotone" dataKey="expense" stroke="hsl(var(--danger))" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </Card>

      {budgetProgress && (
        <Card>
          <h2 className="mb-3 font-semibold">Budget Progress</h2>
          <div className="mb-1 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              {formatMoney(budgetProgress.totalSpent, currency)} of {formatMoney(budgetProgress.totalLimit, currency)}
            </span>
            <span className={budgetProgress.totalSpent > budgetProgress.totalLimit ? "text-danger" : "text-muted-foreground"}>
              {budgetProgress.percentUsed}%
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
            <div
              className={`h-full rounded-full ${budgetProgress.totalSpent > budgetProgress.totalLimit ? "bg-danger" : "bg-primary"}`}
              style={{ width: `${Math.min(budgetProgress.percentUsed, 100)}%` }}
            />
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-semibold">Recent Transactions</h2>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="skeleton h-10 w-full rounded" />
              ))}
            </div>
          ) : recentTransactions.length === 0 ? (
            <EmptyState
              title="No recent transactions"
              description="Once you add transactions, your latest activity will show up here."
            />
          ) : (
            <ul className="divide-y divide-border">
              {recentTransactions.map((tx) => {
                const meta = typeMeta[tx.type];
                const Icon = meta.icon;
                return (
                  <li key={tx.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="flex min-w-0 items-center gap-2">
                      <Icon className={`h-4 w-4 shrink-0 ${meta.className}`} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{tx.description || tx.category?.name || "Transaction"}</p>
                        <p className="text-xs text-muted-foreground">{new Date(tx.date).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <span className={`shrink-0 text-sm font-medium ${meta.className}`}>
                      {tx.type === "expense" ? "-" : tx.type === "income" ? "+" : ""}
                      {formatMoney(Number(tx.amount), tx.account?.currency ?? currency)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card>
          <h2 className="mb-3 font-semibold">Upcoming Bills</h2>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="skeleton h-10 w-full rounded" />
              ))}
            </div>
          ) : upcomingBills.length === 0 ? (
            <EmptyState title="No upcoming bills" description="Bills due soon will show up here." />
          ) : (
            <ul className="divide-y divide-border">
              {upcomingBills.map((bill) => (
                <li key={bill.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div>
                    <p className="text-sm font-medium">{bill.name}</p>
                    <p className="text-xs text-muted-foreground">Due {new Date(bill.dueDate).toLocaleDateString()}</p>
                  </div>
                  <span className="text-sm font-medium">{formatMoney(Number(bill.amount), currency)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
