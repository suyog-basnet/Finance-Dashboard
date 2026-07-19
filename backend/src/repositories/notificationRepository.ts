import { AppDataSource } from "../config/data-source";
import { Notification } from "../entities/Notification";

export const notificationRepository = AppDataSource.getRepository(Notification).extend({
  findOwnedByUser(id: string, userId: string) {
    return this.findOne({ where: { id, userId } });
  },
});
