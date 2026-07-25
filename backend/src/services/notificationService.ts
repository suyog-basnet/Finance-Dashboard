import { notificationRepository } from "../repositories/notificationRepository";
import { NotificationType } from "../entities/Notification";
import { ApiError } from "../utils/ApiError";

export const notificationService = {
  async list(userId: string, unreadOnly: boolean) {
    return notificationRepository.find({
      where: unreadOnly ? { userId, isRead: false } : { userId },
      order: { createdAt: "DESC" },
      take: 50,
    });
  },

  async markRead(userId: string, id: string) {
    const notification = await notificationRepository.findOwnedByUser(id, userId);
    if (!notification) throw ApiError.notFound("Notification not found");
    await notificationRepository.update({ id }, { isRead: true });
  },

  async markAllRead(userId: string) {
    await notificationRepository.update({ userId, isRead: false }, { isRead: true });
  },

  // Called from other services (bills, budgets, savings goals, transactions)
  // rather than directly from a route — see the TODO note that used to be
  // here, now implemented as a plain helper other services can import.
  async create(userId: string, type: NotificationType, title: string, message: string) {
    const notification = notificationRepository.create({ userId, type, title, message });
    return notificationRepository.save(notification);
  },
};
