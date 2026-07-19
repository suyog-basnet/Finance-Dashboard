import { AppDataSource } from "../config/data-source";
import { Bill } from "../entities/Bill";

export const billRepository = AppDataSource.getRepository(Bill).extend({
  findOwnedByUser(id: string, userId: string) {
    return this.findOne({ where: { id, userId } });
  },
});
