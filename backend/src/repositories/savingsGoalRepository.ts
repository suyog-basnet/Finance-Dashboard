import { AppDataSource } from "../config/data-source";
import { SavingsGoal } from "../entities/SavingsGoal";

export const savingsGoalRepository = AppDataSource.getRepository(SavingsGoal).extend({
  findOwnedByUser(id: string, userId: string) {
    return this.findOne({ where: { id, userId } });
  },
});
