import { AppDataSource } from "../config/data-source";
import { Account } from "../entities/Account";

export const accountRepository = AppDataSource.getRepository(Account).extend({
  findActiveForUser(userId: string) {
    return this.find({ where: { userId, isArchived: false }, order: { createdAt: "ASC" } });
  },

  findOwnedByUser(id: string, userId: string) {
    return this.findOne({ where: { id, userId } });
  },
});
