import { AppDataSource } from "../config/data-source";
import { Investment } from "../entities/Investment";

export const investmentRepository = AppDataSource.getRepository(Investment).extend({
  findOwnedByUser(id: string, userId: string) {
    return this.findOne({ where: { id, userId } });
  },
});
