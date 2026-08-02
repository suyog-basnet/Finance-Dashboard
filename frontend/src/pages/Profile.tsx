import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { User } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { api } from "@/services/api";
import { Card } from "@/components/Card";

const schema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  profilePictureUrl: z.string().url("Must be a valid URL").optional().or(z.literal("")),
});

type FormValues = z.infer<typeof schema>;

const settingsSchema = z.object({
  preferredCurrency: z.string().trim().length(3, "Use a 3-letter currency code, e.g. USD"),
  timeZone: z.string().trim().min(1, "Time zone is required"),
  monthlySavingsTarget: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.coerce.number().min(0, "Cannot be negative").optional()
  ),
  emergencyFundTarget: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.coerce.number().min(0, "Cannot be negative").optional()
  ),
  billReminders: z.boolean(),
  budgetAlerts: z.boolean(),
  monthlySummary: z.boolean(),
});

type SettingsFormValues = z.infer<typeof settingsSchema>;

interface UserSettings {
  preferredCurrency: string;
  timeZone: string;
  financialGoals?: {
    monthlySavingsTarget?: number;
    emergencyFundTarget?: number;
  };
  notificationPreferences: {
    billReminders: boolean;
    budgetAlerts: boolean;
    monthlySummary: boolean;
  };
}

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: user?.name ?? "", profilePictureUrl: user?.profilePictureUrl ?? "" },
  });

  const {
    register: registerSettings,
    handleSubmit: handleSettingsSubmit,
    reset: resetSettings,
    formState: { errors: settingsErrors },
  } = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      preferredCurrency: "USD",
      timeZone: "UTC",
      billReminders: true,
      budgetAlerts: true,
      monthlySummary: true,
    },
  });

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const { data } = await api.get<{ settings: UserSettings }>("/users/me/settings");
        const { settings } = data;
        resetSettings({
          preferredCurrency: settings.preferredCurrency,
          timeZone: settings.timeZone,
          monthlySavingsTarget: settings.financialGoals?.monthlySavingsTarget,
          emergencyFundTarget: settings.financialGoals?.emergencyFundTarget,
          billReminders: settings.notificationPreferences.billReminders,
          budgetAlerts: settings.notificationPreferences.budgetAlerts,
          monthlySummary: settings.notificationPreferences.monthlySummary,
        });
      } catch (err: any) {
        toast.error(err.response?.data?.error ?? "Failed to load settings");
      } finally {
        setSettingsLoading(false);
      }
    };

    loadSettings();
  }, [resetSettings]);

  const onSubmit = async (values: FormValues) => {
    setLoading(true);
    try {
      await api.patch("/users/me", values);
      await refreshUser();
      toast.success("Profile updated");
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  const onSettingsSubmit = async (values: SettingsFormValues) => {
    setSavingSettings(true);
    try {
      await api.patch("/users/me/settings", {
        preferredCurrency: values.preferredCurrency.toUpperCase(),
        timeZone: values.timeZone,
        financialGoals: {
          monthlySavingsTarget: values.monthlySavingsTarget,
          emergencyFundTarget: values.emergencyFundTarget,
        },
        notificationPreferences: {
          billReminders: values.billReminders,
          budgetAlerts: values.budgetAlerts,
          monthlySummary: values.monthlySummary,
        },
      });
      toast.success("Settings updated");
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Failed to update settings");
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="max-w-lg space-y-6">
      <h1 className="text-2xl font-bold">Profile & Settings</h1>

      <Card>
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary">
            <User className="h-6 w-6 text-muted-foreground" />
          </div>
          <div>
            <p className="font-medium">{user?.email}</p>
            <p className="text-xs text-muted-foreground">
              Member since {user && new Date(user.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "long" })}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Name</label>
            <input {...register("name")} className="input" />
            {errors.name && <p className="mt-1 text-xs text-danger">{errors.name.message}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Profile picture URL</label>
            <input {...register("profilePictureUrl")} className="input" placeholder="https://..." />
            {errors.profilePictureUrl && (
              <p className="mt-1 text-xs text-danger">{errors.profilePictureUrl.message}</p>
            )}
          </div>
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? "Saving..." : "Save changes"}
          </button>
        </form>
      </Card>

      <Card>
        <div className="mb-4">
          <h2 className="font-semibold">More settings</h2>
          <p className="text-sm text-muted-foreground">Manage your preferences, targets, and notifications.</p>
        </div>

        {settingsLoading ? (
          <p className="text-sm text-muted-foreground">Loading settings...</p>
        ) : (
          <form onSubmit={handleSettingsSubmit(onSettingsSubmit)} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium">Preferred currency</label>
                <input {...registerSettings("preferredCurrency")} className="input" maxLength={3} placeholder="USD" />
                {settingsErrors.preferredCurrency && <p className="mt-1 text-xs text-danger">{settingsErrors.preferredCurrency.message}</p>}
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Time zone</label>
                <input {...registerSettings("timeZone")} className="input" list="time-zones" placeholder="America/New_York" />
                <datalist id="time-zones">
                  {["UTC", "America/New_York", "America/Los_Angeles", "Europe/London", "Europe/Paris", "Asia/Kathmandu", "Asia/Tokyo", "Australia/Sydney"].map((timeZone) => (
                    <option key={timeZone} value={timeZone} />
                  ))}
                </datalist>
                {settingsErrors.timeZone && <p className="mt-1 text-xs text-danger">{settingsErrors.timeZone.message}</p>}
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium">Financial goals</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-muted-foreground">Monthly savings target</label>
                  <input {...registerSettings("monthlySavingsTarget")} type="number" min="0" step="0.01" className="input" placeholder="0.00" />
                  {settingsErrors.monthlySavingsTarget && <p className="mt-1 text-xs text-danger">{settingsErrors.monthlySavingsTarget.message}</p>}
                </div>
                <div>
                  <label className="mb-1 block text-xs text-muted-foreground">Emergency fund target</label>
                  <input {...registerSettings("emergencyFundTarget")} type="number" min="0" step="0.01" className="input" placeholder="0.00" />
                  {settingsErrors.emergencyFundTarget && <p className="mt-1 text-xs text-danger">{settingsErrors.emergencyFundTarget.message}</p>}
                </div>
              </div>
            </div>

            <fieldset>
              <legend className="mb-2 text-sm font-medium">Notification preferences</legend>
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm"><input {...registerSettings("billReminders")} type="checkbox" className="h-4 w-4" /> Bill reminders</label>
                <label className="flex items-center gap-2 text-sm"><input {...registerSettings("budgetAlerts")} type="checkbox" className="h-4 w-4" /> Budget alerts</label>
                <label className="flex items-center gap-2 text-sm"><input {...registerSettings("monthlySummary")} type="checkbox" className="h-4 w-4" /> Monthly summary</label>
              </div>
            </fieldset>

            <button type="submit" disabled={savingSettings} className="btn-primary">
              {savingSettings ? "Saving..." : "Save settings"}
            </button>
          </form>
        )}
      </Card>
    </div>
  );
}
