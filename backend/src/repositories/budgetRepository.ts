import { AppDataSource } from "../config/data-source";
import { Budget } from "../entities/Budget";

export const budgetRepository = AppDataSource.getRepository(Budget).extend({
  findOwnedByUser(id: string, userId: string) {
    return this.findOne({ where: { id, userId }, relations: { categories: { category: true } } });
  },
});
