import { AppDataSource } from "../config/data-source";
import { budgetRepository } from "../repositories/budgetRepository";
import { Budget, BudgetPeriod } from "../entities/Budget";
import { BudgetCategory } from "../entities/BudgetCategory";
import { Transaction, TransactionType } from "../entities/Transaction";
import { ApiError } from "../utils/ApiError";

interface CreateBudgetInput {
  period: BudgetPeriod;
  periodStart: string;
  totalLimit: number;
  categories: { categoryId: string; limit: number; alertThreshold?: number }[];
}

function periodEndDate(period: BudgetPeriod, periodStart: string): string {
  const start = new Date(periodStart);
  if (period === BudgetPeriod.MONTHLY) {
    return new Date(start.getFullYear(), start.getMonth() + 1, 0).toISOString().slice(0, 10);
  }
  return new Date(start.getFullYear(), 11, 31).toISOString().slice(0, 10);
}

export const budgetService = {
  async list(userId: string) {
    return budgetRepository.find({
      where: { userId },
      relations: { categories: { category: true } },
      order: { periodStart: "DESC" },
    });
  },

  async create(userId: string, input: CreateBudgetInput) {
    return AppDataSource.transaction(async (manager) => {
      const budget = manager.create(Budget, {
        userId,
        period: input.period,
        periodStart: input.periodStart,
        totalLimit: input.totalLimit.toFixed(2),
      });
      await manager.save(budget);

      const categoryRows = input.categories.map((c) =>
        manager.create(BudgetCategory, {
          budgetId: budget.id,
          categoryId: c.categoryId,
          limit: c.limit.toFixed(2),
          alertThreshold: (c.alertThreshold ?? 0.8).toFixed(2),
        })
      );
      await manager.save(categoryRows);

      return budgetRepository.findOwnedByUser(budget.id, userId);
    });
  },

  async getProgress(userId: string, budgetId: string) {
    const budget = await budgetRepository.findOwnedByUser(budgetId, userId);
    if (!budget) throw ApiError.notFound("Budget not found");

    const periodEnd = periodEndDate(budget.period, budget.periodStart);
    const transactionRepo = AppDataSource.getRepository(Transaction);

    const categoryProgress = await Promise.all(
      (budget.categories ?? []).map(async (bc) => {
        const { sum } = await transactionRepo
          .createQueryBuilder("t")
          .select("COALESCE(SUM(t.amount), 0)", "sum")
          .where("t.userId = :userId", { userId })
          .andWhere("t.categoryId = :categoryId", { categoryId: bc.categoryId })
          .andWhere("t.type = :type", { type: TransactionType.EXPENSE })
          .andWhere("t.date >= :start AND t.date <= :end", { start: budget.periodStart, end: periodEnd })
          .getRawOne();

        const spent = Number(sum);
        const limit = Number(bc.limit);
        const percentUsed = limit > 0 ? (spent / limit) * 100 : 0;

        return {
          categoryId: bc.categoryId,
          categoryName: bc.category?.name,
          limit,
          spent,
          remaining: Math.max(limit - spent, 0),
          percentUsed: Math.round(percentUsed * 10) / 10,
          isOverBudget: spent > limit,
          isNearLimit: percentUsed >= Number(bc.alertThreshold) * 100,
        };
      })
    );

    const totalSpent = categoryProgress.reduce((sum, c) => sum + c.spent, 0);
    const totalLimit = Number(budget.totalLimit);

    return {
      budgetId: budget.id,
      period: budget.period,
      periodStart: budget.periodStart,
      periodEnd,
      totalLimit,
      totalSpent,
      totalRemaining: Math.max(totalLimit - totalSpent, 0),
      percentUsed: totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 1000) / 10 : 0,
      overBudgetCategories: categoryProgress.filter((c) => c.isOverBudget),
      categories: categoryProgress,
    };
  },
};
