import {
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  PiggyBank,
  Target,
  Receipt,
  Repeat,
  TrendingUp,
  Sparkles,
  FileBarChart,
  Bell,
  Settings,
  ShieldCheck,
} from "lucide-react";

export const navLinks = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/transactions", label: "Transactions", icon: ArrowLeftRight },
  { to: "/accounts", label: "Accounts", icon: Wallet },
  { to: "/budgets", label: "Budgets", icon: PiggyBank },
  { to: "/savings-goals", label: "Savings Goals", icon: Target },
  { to: "/bills", label: "Bills", icon: Receipt },
  { to: "/subscriptions", label: "Subscriptions", icon: Repeat },
  { to: "/investments", label: "Investments", icon: TrendingUp },
  { to: "/insights", label: "AI Insights", icon: Sparkles },
  { to: "/reports", label: "Reports", icon: FileBarChart },
  { to: "/notifications", label: "Notifications", icon: Bell },
  { to: "/profile", label: "Profile & Settings", icon: Settings },
];

export const adminNavLink = { to: "/admin", label: "Admin", icon: ShieldCheck };
