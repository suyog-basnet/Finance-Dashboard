import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Bell, Receipt, PiggyBank, Target, TrendingDown, CalendarCheck, CheckCheck } from "lucide-react";
import { api } from "@/services/api";
import { Card } from "@/components/Card";
import { EmptyState, CardSkeleton } from "@/components/States";

type NotificationType = "upcoming_bill" | "budget_limit" | "savings_milestone" | "large_expense" | "monthly_summary";

interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

const typeMeta: Record<NotificationType, { icon: typeof Bell; className: string }> = {
  upcoming_bill: { icon: Receipt, className: "text-primary" },
  budget_limit: { icon: PiggyBank, className: "text-danger" },
  savings_milestone: { icon: Target, className: "text-success" },
  large_expense: { icon: TrendingDown, className: "text-danger" },
  monthly_summary: { icon: CalendarCheck, className: "text-primary" },
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[] | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = async () => {
    try {
      const { data } = await api.get("/notifications");
      setNotifications(data.notifications);
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Failed to load notifications");
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const markRead = async (notification: Notification) => {
    if (notification.isRead) return;
    setNotifications((prev) => prev?.map((n) => (n.id === notification.id ? { ...n, isRead: true } : n)) ?? prev);
    try {
      await api.post(`/notifications/${notification.id}/read`);
    } catch (err: any) {
      toast.error("Failed to mark notification read");
      await loadNotifications();
    }
  };

  const markAllRead = async () => {
    setMarkingAll(true);
    try {
      await api.post("/notifications/read-all");
      setNotifications((prev) => prev?.map((n) => ({ ...n, isRead: true })) ?? prev);
      toast.success("All notifications marked read");
    } catch (err: any) {
      toast.error("Failed to mark all as read");
    } finally {
      setMarkingAll(false);
    }
  };

  const unreadCount = notifications?.filter((n) => !n.isRead).length ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Notifications</h1>
          <p className="text-sm text-muted-foreground">
            {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}` : "You're all caught up."}
          </p>
        </div>
        {unreadCount > 0 && (
          <button className="btn-secondary flex items-center gap-2" onClick={markAllRead} disabled={markingAll}>
            <CheckCheck className="h-4 w-4" /> {markingAll ? "Marking..." : "Mark all read"}
          </button>
        )}
      </div>

      {notifications === null && (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      )}

      {notifications && notifications.length === 0 && (
        <EmptyState icon={Bell} title="No notifications" description="You'll see budget alerts, bill reminders, and milestones here." />
      )}

      {notifications && notifications.length > 0 && (
        <div className="space-y-2">
          {notifications.map((n) => {
            const meta = typeMeta[n.type];
            const Icon = meta.icon;
            return (
              <Card
                key={n.id}
                className={`flex cursor-pointer items-start gap-3 transition-colors ${!n.isRead ? "border-primary/40 bg-primary/5" : ""}`}
                onClick={() => markRead(n)}
              >
                <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 ${meta.className}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-medium">{n.title}</p>
                    {!n.isRead && <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />}
                  </div>
                  <p className="text-sm text-muted-foreground">{n.message}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{new Date(n.createdAt).toLocaleString()}</p>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}