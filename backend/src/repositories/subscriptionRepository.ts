import { AppDataSource } from "../config/data-source";
import { Subscription } from "../entities/Subscription";

export const subscriptionRepository = AppDataSource.getRepository(Subscription).extend({
  findOwnedByUser(id: string, userId: string) {
    return this.findOne({ where: { id, userId } });
  },
});
