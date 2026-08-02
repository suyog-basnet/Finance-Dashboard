import { ReactNode } from "react";
import { clsx } from "clsx";

export function Card({ children, className, onClick }: { children: ReactNode; className?: string, onClick?: () => void }) {
  return (
    <div onClick={onClick} className={clsx("rounded-lg border border-border bg-card p-5 shadow-sm", className)}>{children}</div>
  );
}

export function StatCard({
  label,
  value,
  icon: Icon,
  trend,
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  trend?: { value: string; positive: boolean };
}) {
  return (
    <Card className="flex items-center gap-4">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="truncate text-xl font-semibold">{value}</p>
        {trend && (
          <p className={clsx("text-xs font-medium", trend.positive ? "text-success" : "text-danger")}>
            {trend.positive ? "▲" : "▼"} {trend.value}
          </p>
        )}
      </div>
    </Card>
  );
}
