import { savingsGoalRepository } from "../repositories/savingsGoalRepository";
import { ApiError } from "../utils/ApiError";
import { GoalCategory } from "../entities/SavingsGoal";
import { notificationService } from "./notificationService";
import { NotificationType } from "../entities/Notification";

const MILESTONES = [25, 50, 75, 100];

interface CreateGoalInput {
  name: string;
  category?: GoalCategory;
  targetAmount: number;
  deadline?: string;
}

interface UpdateGoalInput {
  name?: string;
  targetAmount?: number;
  deadline?: string;
}

function withDerivedFields(goal: {
  targetAmount: string;
  savedAmount: string;
  createdAt: Date;
  deadline?: string | null;
}) {
  const target = Number(goal.targetAmount);
  const saved = Number(goal.savedAmount);
  const progressPercent = target > 0 ? Math.min((saved / target) * 100, 100) : 0;

  // Simple linear projection: average contribution rate since the goal was
  // created, extended forward to the target amount. Good enough without
  // needing a full contribution-history table.
  const daysSinceCreated = Math.max(
    (Date.now() - new Date(goal.createdAt).getTime()) / (1000 * 60 * 60 * 24),
    1
  );
  const dailyRate = saved / daysSinceCreated;

  let estimatedCompletionDate: string | null = null;
  if (dailyRate > 0 && saved < target) {
    const daysRemaining = (target - saved) / dailyRate;
    estimatedCompletionDate = new Date(Date.now() + daysRemaining * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
  } else if (saved >= target) {
    estimatedCompletionDate = "Goal reached";
  }

  return { ...goal, progressPercent: Math.round(progressPercent * 10) / 10, estimatedCompletionDate };
}

export const savingsGoalService = {
  async list(userId: string) {
    const goals = await savingsGoalRepository.find({ where: { userId }, order: { createdAt: "DESC" } });
    return goals.map(withDerivedFields);
  },

  async create(userId: string, input: CreateGoalInput) {
    const goal = savingsGoalRepository.create({
      userId,
      name: input.name,
      category: input.category,
      targetAmount: input.targetAmount.toFixed(2),
      deadline: input.deadline,
      savedAmount: "0",
    });
    const saved = await savingsGoalRepository.save(goal);
    return withDerivedFields(saved);
  },

  async update(userId: string, id: string, input: UpdateGoalInput) {
    const goal = await savingsGoalRepository.findOwnedByUser(id, userId);
    if (!goal) throw ApiError.notFound("Savings goal not found");

    await savingsGoalRepository.update(
      { id },
      {
        ...input,
        targetAmount: input.targetAmount !== undefined ? input.targetAmount.toFixed(2) : undefined,
      }
    );

    const updated = await savingsGoalRepository.findOwnedByUser(id, userId);
    return withDerivedFields(updated!);
  },

  async remove(userId: string, id: string) {
    const goal = await savingsGoalRepository.findOwnedByUser(id, userId);
    if (!goal) throw ApiError.notFound("Savings goal not found");
    await savingsGoalRepository.delete({ id });
  },

  async addContribution(userId: string, id: string, amount: number) {
    const goal = await savingsGoalRepository.findOwnedByUser(id, userId);
    if (!goal) throw ApiError.notFound("Savings goal not found");

    const beforePercent = Number(goal.targetAmount) > 0 ? (Number(goal.savedAmount) / Number(goal.targetAmount)) * 100 : 0;

    await savingsGoalRepository.increment({ id }, "savedAmount", amount);

    const updated = await savingsGoalRepository.findOwnedByUser(id, userId);
    const afterPercent =
      Number(updated!.targetAmount) > 0 ? (Number(updated!.savedAmount) / Number(updated!.targetAmount)) * 100 : 0;

    const crossedMilestone = MILESTONES.find((m) => beforePercent < m && afterPercent >= m);
    if (crossedMilestone) {
      await notificationService.create(
        userId,
        NotificationType.SAVINGS_MILESTONE,
        `${crossedMilestone}% milestone reached!`,
        `You've reached ${crossedMilestone}% of your "${goal.name}" savings goal.`
      );
    }

    return withDerivedFields(updated!);
  },
};
