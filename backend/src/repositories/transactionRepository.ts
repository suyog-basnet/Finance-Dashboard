import { AppDataSource } from "../config/data-source";
import { Transaction } from "../entities/Transaction";

export const transactionRepository = AppDataSource.getRepository(Transaction).extend({
  findOwnedByUser(id: string, userId: string) {
    return this.findOne({ where: { id, userId } });
  },
});
