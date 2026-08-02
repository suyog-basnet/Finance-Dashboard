import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Sparkles, PiggyBank, Wallet, Calendar, HeartPulse, TrendingUp, AlertTriangle, Repeat, Lightbulb, LineChart } from "lucide-react";
import { api } from "@/services/api";
import { Card } from "@/components/Card";
import { EmptyState, CardSkeleton } from "@/components/States";

type InsightType =
  | "spending_analysis"
  | "saving_recommendation"
  | "budget_suggestion"
  | "monthly_summary"
  | "financial_health_report"
  | "investment_suggestion"
  | "overspending_alert"
  | "subscription_waste"
  | "personalized_tip"
  | "spending_forecast";

interface Insight {
  id: string;
  type: InsightType;
  content: string;
  createdAt: string;
}

const INSIGHT_TYPES: { value: InsightType; label: string; icon: typeof Sparkles }[] = [
  { value: "spending_analysis", label: "Spending Analysis", icon: Wallet },
  { value: "saving_recommendation", label: "Saving Recommendations", icon: PiggyBank },
  { value: "budget_suggestion", label: "Budget Suggestion", icon: Calendar },
  { value: "monthly_summary", label: "Monthly Summary", icon: Calendar },
  { value: "financial_health_report", label: "Financial Health Report", icon: HeartPulse },
  { value: "investment_suggestion", label: "Investment Suggestion", icon: TrendingUp },
  { value: "overspending_alert", label: "Overspending Alert", icon: AlertTriangle },
  { value: "subscription_waste", label: "Subscription Review", icon: Repeat },
  { value: "personalized_tip", label: "Personalized Tip", icon: Lightbulb },
  { value: "spending_forecast", label: "Spending Forecast", icon: LineChart },
];

const typeMeta = (type: InsightType) => INSIGHT_TYPES.find((t) => t.value === type);

export default function InsightsPage() {
  const [insights, setInsights] = useState<Insight[] | null>(null);
  const [generating, setGenerating] = useState<InsightType | null>(null);

  const loadInsights = async () => {
    try {
      const { data } = await api.get("/insights");
      setInsights(data.insights);
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Failed to load insights");
    }
  };

  useEffect(() => {
    loadInsights();
  }, []);

  const generate = async (type: InsightType) => {
    setGenerating(type);
    try {
      await api.post("/insights/generate", { type });
      toast.success("Insight generated");
      await loadInsights();
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Failed to generate insight");
    } finally {
      setGenerating(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">AI Financial Insights</h1>
        <p className="text-sm text-muted-foreground">
          Generate AI-powered analysis of your spending, saving, and financial health.
        </p>
      </div>

      <Card>
        <h2 className="mb-3 font-semibold">Generate a new insight</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {INSIGHT_TYPES.map((t) => {
            const Icon = t.icon;
            const loading = generating === t.value;
            return (
              <button
                key={t.value}
                className="flex flex-col items-center gap-2 rounded-md border border-border p-3 text-center text-xs hover:bg-secondary disabled:opacity-60"
                onClick={() => generate(t.value)}
                disabled={generating !== null}
              >
                <Icon className="h-5 w-5 text-primary" />
                <span>{loading ? "Generating…" : t.label}</span>
              </button>
            );
          })}
        </div>
      </Card>

      {insights === null && (
        <div className="space-y-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      )}

      {insights && insights.length === 0 && (
        <EmptyState
          icon={Sparkles}
          title="No insights yet"
          description="Pick a category above to generate your first AI-powered insight."
        />
      )}

      {insights && insights.length > 0 && (
        <div className="space-y-4">
          {insights.map((insight) => {
            const meta = typeMeta(insight.type);
            const Icon = meta?.icon ?? Sparkles;
            return (
              <Card key={insight.id}>
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-primary" />
                    <p className="text-sm font-medium">{meta?.label ?? insight.type}</p>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {new Date(insight.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="whitespace-pre-line text-sm leading-relaxed">{insight.content}</p>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}