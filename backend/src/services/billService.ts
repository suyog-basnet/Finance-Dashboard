import { billRepository } from "../repositories/billRepository";
import { ApiError } from "../utils/ApiError";
import { BillCategory } from "../entities/Bill";
import { notificationService } from "./notificationService";
import { NotificationType } from "../entities/Notification";

interface CreateBillInput {
  name: string;
  category: BillCategory;
  amount: number;
  dueDate: string;
  isRecurring?: boolean;
  reminderEnabled?: boolean;
}

interface UpdateBillInput {
  name?: string;
  amount?: number;
  dueDate?: string;
  reminderEnabled?: boolean;
}

function addOneMonth(dateStr: string): string {
  const d = new Date(dateStr);
  d.setMonth(d.getMonth() + 1);
  return d.toISOString().slice(0, 10);
}

export const billService = {
  async list(userId: string, upcomingOnly: boolean) {
    if (upcomingOnly) {
      const today = new Date().toISOString().slice(0, 10);
      return billRepository
        .createQueryBuilder("bill")
        .where("bill.userId = :userId", { userId })
        .andWhere("bill.isPaid = false")
        .andWhere("bill.dueDate >= :today", { today })
        .orderBy("bill.dueDate", "ASC")
        .getMany();
    }

    return billRepository.find({ where: { userId }, order: { dueDate: "ASC" } });
  },

  async create(userId: string, input: CreateBillInput) {
    const bill = billRepository.create({
      userId,
      name: input.name,
      category: input.category,
      amount: input.amount.toFixed(2),
      dueDate: input.dueDate,
      isRecurring: input.isRecurring ?? true,
      reminderEnabled: input.reminderEnabled ?? false,
    });
    return billRepository.save(bill);
  },

  async update(userId: string, id: string, input: UpdateBillInput) {
    const bill = await billRepository.findOwnedByUser(id, userId);
    if (!bill) throw ApiError.notFound("Bill not found");

    await billRepository.update(
      { id },
      { ...input, amount: input.amount !== undefined ? input.amount.toFixed(2) : undefined }
    );
    return billRepository.findOwnedByUser(id, userId);
  },

  async remove(userId: string, id: string) {
    const bill = await billRepository.findOwnedByUser(id, userId);
    if (!bill) throw ApiError.notFound("Bill not found");
    await billRepository.delete({ id });
  },

  async markPaid(userId: string, id: string) {
    const bill = await billRepository.findOwnedByUser(id, userId);
    if (!bill) throw ApiError.notFound("Bill not found");

    await billRepository.update({ id }, { isPaid: true });

    // If recurring, create next month's bill automatically so it keeps
    // showing up in "upcoming bills" without the user re-entering it.
    if (bill.isRecurring) {
      const nextBill = billRepository.create({
        userId,
        name: bill.name,
        category: bill.category,
        amount: bill.amount,
        dueDate: addOneMonth(bill.dueDate),
        isPaid: false,
        isRecurring: true,
        reminderEnabled: bill.reminderEnabled,
      });
      await billRepository.save(nextBill);
    }

    return billRepository.findOwnedByUser(id, userId);
  },

  /**
   * Intended to be called once a day by a scheduled job (see
   * src/jobs/scheduledJobs.ts), not from an HTTP route. Finds unpaid bills
   * due within the next 3 days with reminders enabled and creates a
   * notification for each.
   */
  async checkUpcomingReminders() {
    const today = new Date();
    const threeDaysOut = new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const todayStr = today.toISOString().slice(0, 10);

    const dueSoon = await billRepository
      .createQueryBuilder("bill")
      .where("bill.isPaid = false")
      .andWhere("bill.reminderEnabled = true")
      .andWhere("bill.dueDate BETWEEN :today AND :threeDaysOut", { today: todayStr, threeDaysOut })
      .getMany();

    for (const bill of dueSoon) {
      await notificationService.create(
        bill.userId,
        NotificationType.UPCOMING_BILL,
        `${bill.name} is due soon`,
        `Your ${bill.name} bill of $${Number(bill.amount).toFixed(2)} is due on ${bill.dueDate}.`
      );
    }

    return dueSoon.length;
  },
};
