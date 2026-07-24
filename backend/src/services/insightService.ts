import { AppDataSource } from "../config/data-source";
import { insightRepository } from "../repositories/insightRepository";
import { Transaction, TransactionType } from "../entities/Transaction";
import { Subscription } from "../entities/Subscription";
import { InsightType } from "../entities/FinancialInsight";
import { env } from "../config/env";
import { ApiError } from "../utils/ApiError";

function startOfMonth(): string {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
}

/**
 * Gathers real, computed numbers from the user's data — this is what gets
 * sent to the AI, NOT raw transaction rows. Keeping the prompt to a small
 * set of pre-aggregated figures keeps costs low and avoids ever exposing
 * unnecessary transaction-level detail to a third-party API.
 */
async function buildFinancialSnapshot(userId: string) {
  const transactionRepo = AppDataSource.getRepository(Transaction);
  const monthStart = startOfMonth();

  const [{ totalIncome }, { totalExpense }] = await Promise.all([
    transactionRepo
      .createQueryBuilder("t")
      .select("COALESCE(SUM(t.amount), 0)", "totalIncome")
      .where("t.userId = :userId AND t.type = :type AND t.date >= :start", {
        userId,
        type: TransactionType.INCOME,
        start: monthStart,
      })
      .getRawOne(),
    transactionRepo
      .createQueryBuilder("t")
      .select("COALESCE(SUM(t.amount), 0)", "totalExpense")
      .where("t.userId = :userId AND t.type = :type AND t.date >= :start", {
        userId,
        type: TransactionType.EXPENSE,
        start: monthStart,
      })
      .getRawOne(),
  ]);

  const topCategories = await transactionRepo
    .createQueryBuilder("t")
    .leftJoin("t.category", "category")
    .select("category.name", "categoryName")
    .addSelect("SUM(t.amount)", "total")
    .where("t.userId = :userId AND t.type = :type AND t.date >= :start", {
      userId,
      type: TransactionType.EXPENSE,
      start: monthStart,
    })
    .groupBy("category.name")
    .orderBy("total", "DESC")
    .limit(5)
    .getRawMany();

  const subscriptionRepo = AppDataSource.getRepository(Subscription);
  const { totalSubscriptionCost } = await subscriptionRepo
    .createQueryBuilder("s")
    .select("COALESCE(SUM(s.monthlyCost), 0)", "totalSubscriptionCost")
    .where("s.userId = :userId AND s.isActive = true", { userId })
    .getRawOne();

  return {
    totalIncome: Number(totalIncome),
    totalExpense: Number(totalExpense),
    netSavings: Number(totalIncome) - Number(totalExpense),
    topCategories: topCategories.map((c) => ({ category: c.categoryName ?? "Uncategorized", total: Number(c.total) })),
    monthlySubscriptionCost: Number(totalSubscriptionCost),
  };
}

function buildPrompt(type: InsightType, snapshot: Awaited<ReturnType<typeof buildFinancialSnapshot>>): string {
  const base = `Here is this user's financial snapshot for the current month:
- Total income: $${snapshot.totalIncome.toFixed(2)}
- Total expenses: $${snapshot.totalExpense.toFixed(2)}
- Net savings: $${snapshot.netSavings.toFixed(2)}
- Top spending categories: ${snapshot.topCategories.map((c) => `${c.category} ($${c.total.toFixed(2)})`).join(", ") || "none recorded yet"}
- Active subscriptions cost: $${snapshot.monthlySubscriptionCost.toFixed(2)}/month`;

  const instructions: Record<InsightType, string> = {
    [InsightType.SPENDING_ANALYSIS]: "Analyze their spending patterns in 3-4 sentences. Be specific and reference the numbers above.",
    [InsightType.SAVING_RECOMMENDATION]: "Give 2-3 concrete, actionable saving recommendations based on this data.",
    [InsightType.BUDGET_SUGGESTION]: "Suggest a simple monthly budget allocation across their top categories.",
    [InsightType.MONTHLY_SUMMARY]: "Write a friendly 3-4 sentence summary of their month, as if for a monthly recap email.",
    [InsightType.FINANCIAL_HEALTH_REPORT]: "Give a short financial health assessment (savings rate, spending balance) and one thing to improve.",
    [InsightType.INVESTMENT_SUGGESTION]: "Suggest general, non-personalized investment considerations appropriate for someone with this savings rate. Include a disclaimer that this isn't financial advice.",
    [InsightType.OVERSPENDING_ALERT]: "If any category looks unusually high relative to income, call it out specifically. If nothing stands out, say so.",
    [InsightType.SUBSCRIPTION_WASTE]: "Comment on whether their subscription spend seems reasonable relative to income, and suggest a review if it's high.",
    [InsightType.PERSONALIZED_TIP]: "Give one specific, practical financial tip based on this data.",
    [InsightType.SPENDING_FORECAST]: "Project next month's likely expenses based on this month's total, in 2-3 sentences.",
  };

  return `${base}\n\n${instructions[type]} Keep the tone warm and non-judgmental. Do not repeat the raw numbers back verbatim; refer to them naturally.`;
}

interface OllamaChatResponse {
  message?: {
    content?: string;
  };
}

async function generateWithOllama(prompt: string): Promise<string> {
  let response: Response;

  try {
    response = await fetch(`${env.ollama.host}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: env.ollama.model,
        messages: [{ role: "user", content: prompt }],
        stream: false,
        options: { num_predict: 300 },
      }),
      signal: AbortSignal.timeout(60_000),
    });
  } catch (error) {
    const reason = error instanceof Error && error.name === "TimeoutError"
      ? "Ollama took too long to generate an insight."
      : "Could not reach Ollama.";
    throw new ApiError(503, `${reason} Start Ollama and confirm it is available at ${env.ollama.host}.`);
  }

  if (!response.ok) {
    const details = await response.text();
    const modelHint = response.status === 404
      ? ` Download the model with: ollama pull ${env.ollama.model}.`
      : "";
    console.error("Ollama insight request failed:", response.status, details);
    throw new ApiError(503, `Ollama could not generate an insight.${modelHint}`);
  }

  const result = await response.json() as OllamaChatResponse;
  return result.message?.content?.trim() || "No insight generated.";
}

export const insightService = {
  async list(userId: string) {
    return insightRepository.find({ where: { userId }, order: { createdAt: "DESC" }, take: 20 });
  },

  async generate(userId: string, type: InsightType) {
    const snapshot = await buildFinancialSnapshot(userId);
    const prompt = buildPrompt(type, snapshot);
    const content = await generateWithOllama(prompt);

    const insight = insightRepository.create({
      userId,
      type,
      content,
      metadata: snapshot,
    });

    return insightRepository.save(insight);
  },
};
