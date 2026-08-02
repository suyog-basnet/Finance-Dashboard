import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { ShieldCheck, Users, Tag, BarChart3, Trash2, Plus, Search } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { api } from "@/services/api";
import { Card, StatCard } from "@/components/Card";
import { EmptyState, CardSkeleton, TableRowSkeleton } from "@/components/States";

type UserRole = "user" | "admin";
type CategoryKind = "income" | "expense";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isEmailVerified: boolean;
  createdAt: string;
}

interface AdminCategory {
  id: string;
  name: string;
  kind: CategoryKind;
  isDefault: boolean;
}

interface Analytics {
  totalUsers: number;
  activeUsers: number;
  averageSavings: string;
  totalTransactions: number;
  mostUsedCategories: { category: string; count: number }[];
  userGrowth: { month: string; count: number }[];
}

const categorySchema = z.object({
  name: z.string().min(1, "Name is required").max(60),
  kind: z.enum(["income", "expense"]),
});

type CategoryFormValues = z.infer<typeof categorySchema>;

const TABS = [
  { key: "users", label: "Users", icon: Users },
  { key: "categories", label: "Categories", icon: Tag },
  { key: "analytics", label: "Analytics", icon: BarChart3 },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export default function AdminPage() {
  const [tab, setTab] = useState<TabKey>("users");

  // Users
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 20, total: 0, totalPages: 1 });
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");

  // Categories
  const [categories, setCategories] = useState<AdminCategory[] | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: "", kind: "expense" },
  });
  const [submittingCategory, setSubmittingCategory] = useState(false);

  // Analytics
  const [analytics, setAnalytics] = useState<Analytics | null>(null);

  const loadUsers = async (page = 1) => {
    try {
      const { data } = await api.get("/admin/users", { params: { page, search: search || undefined } });
      setUsers(data.users);
      setPagination(data.pagination);
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Failed to load users");
    }
  };

  const loadCategories = async () => {
    try {
      const { data } = await api.get("/admin/categories");
      setCategories(data.categories);
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Failed to load categories");
    }
  };

  const loadAnalytics = async () => {
    try {
      const { data } = await api.get("/admin/analytics");
      setAnalytics(data);
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Failed to load analytics");
    }
  };

  useEffect(() => {
    if (tab === "users") loadUsers(1);
    if (tab === "categories" && categories === null) loadCategories();
    if (tab === "analytics" && analytics === null) loadAnalytics();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  useEffect(() => {
    if (tab === "users") loadUsers(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const updateRole = async (user: AdminUser, role: UserRole) => {
    try {
      await api.patch(`/admin/users/${user.id}/role`, { role });
      toast.success(`${user.name} is now ${role}`);
      setUsers((prev) => prev?.map((u) => (u.id === user.id ? { ...u, role } : u)) ?? prev);
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Failed to update role");
    }
  };

  const onCreateCategory = async (values: CategoryFormValues) => {
    setSubmittingCategory(true);
    try {
      await api.post("/admin/categories", values);
      toast.success("Category created");
      reset({ name: "", kind: "expense" });
      await loadCategories();
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Failed to create category");
    } finally {
      setSubmittingCategory(false);
    }
  };

  const deleteCategory = async (category: AdminCategory) => {
    if (!confirm(`Delete category "${category.name}"?`)) return;
    try {
      await api.delete(`/admin/categories/${category.id}`);
      toast.success("Category deleted");
      await loadCategories();
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Failed to delete category");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Admin</h1>
          <p className="text-sm text-muted-foreground">Manage users, categories, and view platform analytics.</p>
        </div>
      </div>

      <div className="flex gap-2 border-b border-border">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              className={`flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium ${
                tab === t.key ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
              onClick={() => setTab(t.key)}
            >
              <Icon className="h-4 w-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === "users" && (
        <div className="space-y-4">
          <div className="relative w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              className="input pl-9"
              placeholder="Search by name or email"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") setSearch(searchInput);
              }}
              onBlur={() => setSearch(searchInput)}
            />
          </div>

          <div className="overflow-x-auto rounded-lg border border-border bg-card">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th className="p-3 font-medium">Name</th>
                  <th className="p-3 font-medium">Email</th>
                  <th className="p-3 font-medium">Verified</th>
                  <th className="p-3 font-medium">Joined</th>
                  <th className="p-3 font-medium">Role</th>
                </tr>
              </thead>
              <tbody>
                {users === null && Array.from({ length: 5 }).map((_, i) => <TableRowSkeleton key={i} columns={5} />)}
                {users && users.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-8">
                      <EmptyState icon={Users} title="No users found" description="Try a different search." />
                    </td>
                  </tr>
                )}
                {users?.map((u) => (
                  <tr key={u.id} className="border-b border-border last:border-0 hover:bg-secondary/50">
                    <td className="p-3 font-medium">{u.name}</td>
                    <td className="p-3 text-muted-foreground">{u.email}</td>
                    <td className="p-3">{u.isEmailVerified ? "✓" : "—"}</td>
                    <td className="p-3 text-muted-foreground">{new Date(u.createdAt).toLocaleDateString()}</td>
                    <td className="p-3">
                      <select
                        className="input w-32 !py-1"
                        value={u.role}
                        onChange={(e) => updateRole(u, e.target.value as UserRole)}
                      >
                        <option value="user">User</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {users && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <p>
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
              </p>
              <div className="flex gap-2">
                <button className="btn-secondary" disabled={pagination.page <= 1} onClick={() => loadUsers(pagination.page - 1)}>
                  Previous
                </button>
                <button
                  className="btn-secondary"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => loadUsers(pagination.page + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "categories" && (
        <div className="space-y-4">
          <Card>
            <h2 className="mb-3 font-semibold">Add default category</h2>
            <form onSubmit={handleSubmit(onCreateCategory)} className="flex flex-wrap items-end gap-3">
              <div>
                <label className="mb-1 block text-sm font-medium">Name</label>
                <input {...register("name")} className="input w-56" placeholder="e.g. Pet Care" />
                {errors.name && <p className="mt-1 text-xs text-danger">{errors.name.message}</p>}
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Kind</label>
                <select {...register("kind")} className="input w-36">
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </select>
              </div>
              <button type="submit" disabled={submittingCategory} className="btn-primary flex items-center gap-2">
                <Plus className="h-4 w-4" /> {submittingCategory ? "Adding..." : "Add category"}
              </button>
            </form>
          </Card>

          {categories === null && (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <CardSkeleton key={i} />
              ))}
            </div>
          )}

          {categories && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {(["income", "expense"] as CategoryKind[]).map((kind) => (
                <Card key={kind}>
                  <h3 className="mb-2 font-medium capitalize">{kind} categories</h3>
                  <ul className="divide-y divide-border">
                    {categories
                      .filter((c) => c.kind === kind)
                      .map((c) => (
                        <li key={c.id} className="flex items-center justify-between py-2 text-sm">
                          <span>{c.name}</span>
                          <button
                            className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary"
                            onClick={() => deleteCategory(c)}
                            aria-label="Delete category"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </li>
                      ))}
                  </ul>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "analytics" && (
        <div className="space-y-4">
          {analytics === null ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <CardSkeleton key={i} />
              ))}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard label="Total Users" value={String(analytics.totalUsers)} icon={Users} />
                <StatCard label="Active Users (30d)" value={String(analytics.activeUsers)} icon={Users} />
                <StatCard label="Total Transactions" value={String(analytics.totalTransactions)} icon={BarChart3} />
                <StatCard
                  label="Avg. Savings / Transaction"
                  value={new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" }).format(
                    Number(analytics.averageSavings)
                  )}
                  icon={BarChart3}
                />
              </div>

              <Card>
                <h2 className="mb-4 font-semibold">User Growth (last 12 months)</h2>
                {analytics.userGrowth.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Not enough data yet.</p>
                ) : (
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={analytics.userGrowth}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                      <XAxis dataKey="month" className="text-xs" stroke="currentColor" />
                      <YAxis className="text-xs" stroke="currentColor" allowDecimals={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "0.5rem",
                        }}
                      />
                      <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </Card>

              <Card>
                <h2 className="mb-3 font-semibold">Most Used Categories</h2>
                {analytics.mostUsedCategories.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No transaction data yet.</p>
                ) : (
                  <ul className="divide-y divide-border">
                    {analytics.mostUsedCategories.map((c) => (
                      <li key={c.category} className="flex items-center justify-between py-2 text-sm">
                        <span>{c.category}</span>
                        <span className="font-medium">{c.count} transactions</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </>
          )}
        </div>
      )}
    </div>
  );
}