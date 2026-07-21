import { AppDataSource } from "../config/data-source";
import { transactionRepository } from "../repositories/transactionRepository";
import { accountRepository } from "../repositories/accountRepository";
import { Transaction, TransactionType, PaymentMethod } from "../entities/Transaction";
import { Account } from "../entities/Account";
import { BudgetCategory } from "../entities/BudgetCategory";
import { ApiError } from "../utils/ApiError";
import { notificationService } from "./notificationService";
import { NotificationType } from "../entities/Notification";

// Expenses at or above this amount trigger a "large expense" notification.
// A fixed threshold is simple and predictable; a nicer version might scale
// this relative to the user's average monthly income instead.
const LARGE_EXPENSE_THRESHOLD = 500;

interface ListFilters {
  page: number;
  pageSize: number;
  type?: TransactionType;
  accountId?: string;
  categoryId?: string;
  search?: string;
  from?: string;
  to?: string;
}

interface CreateTransactionInput {
  accountId: string;
  categoryId?: string;
  type: TransactionType;
  amount: number;
  date: string;
  description?: string;
  notes?: string;
  paymentMethod?: PaymentMethod;
}

interface UpdateTransactionInput {
  categoryId?: string;
  type?: TransactionType;
  amount?: number;
  date?: string;
  description?: string;
  notes?: string;
  paymentMethod?: PaymentMethod;
}

// Income increases the account balance; expense decreases it; a transfer
// is modeled as a same-account-neutral entry for simplicity (a "transfer
// between two accounts" would need a linked pair of rows — see the note
// in the account balance delta helper below).
function balanceDelta(type: TransactionType, amount: number): number {
  if (type === TransactionType.INCOME) return amount;
  if (type === TransactionType.EXPENSE) return -amount;
  return 0; // TRANSFER: no net effect on a single account in this simplified model
}

export const transactionService = {
  async list(userId: string, filters: ListFilters) {
    const qb = transactionRepository
      .createQueryBuilder("transaction")
      .where("transaction.userId = :userId", { userId });

    if (filters.type) qb.andWhere("transaction.type = :type", { type: filters.type });
    if (filters.accountId) qb.andWhere("transaction.accountId = :accountId", { accountId: filters.accountId });
    if (filters.categoryId) qb.andWhere("transaction.categoryId = :categoryId", { categoryId: filters.categoryId });
    if (filters.from) qb.andWhere("transaction.date >= :from", { from: filters.from });
    if (filters.to) qb.andWhere("transaction.date <= :to", { to: filters.to });
    if (filters.search) {
      qb.andWhere("(transaction.description ILIKE :search OR transaction.notes ILIKE :search)", {
        search: `%${filters.search}%`,
      });
    }

    qb.orderBy("transaction.date", "DESC")
      .addOrderBy("transaction.createdAt", "DESC")
      .skip((filters.page - 1) * filters.pageSize)
      .take(filters.pageSize)
      .leftJoinAndSelect("transaction.category", "category")
      .leftJoinAndSelect("transaction.account", "account");

    const [transactions, total] = await qb.getManyAndCount();

    return {
      transactions,
      pagination: {
        page: filters.page,
        pageSize: filters.pageSize,
        total,
        totalPages: Math.ceil(total / filters.pageSize),
      },
    };
  },

  async create(userId: string, input: CreateTransactionInput) {
    const account = await accountRepository.findOwnedByUser(input.accountId, userId);
    if (!account) throw ApiError.badRequest("Account not found or doesn't belong to you");

    const transaction = await AppDataSource.transaction(async (manager) => {
      const tx = manager.create(Transaction, {
        userId,
        accountId: input.accountId,
        categoryId: input.categoryId,
        type: input.type,
        amount: input.amount.toFixed(2),
        date: input.date,
        description: input.description,
        notes: input.notes,
        paymentMethod: input.paymentMethod,
      });
      await manager.save(tx);

      const delta = balanceDelta(input.type, input.amount);
      if (delta !== 0) {
        await manager.increment(Account, { id: input.accountId }, "balance", delta);
      }

      return tx;
    });

    // Notification side-effects run after the transaction commits, so a
    // failure here (e.g. can't reach the notification table for some
    // reason) never rolls back the actual financial record.
    if (input.type === TransactionType.EXPENSE) {
      if (input.amount >= LARGE_EXPENSE_THRESHOLD) {
        await notificationService.create(
          userId,
          NotificationType.LARGE_EXPENSE,
          "Large expense recorded",
          `A ${input.amount.toFixed(2)} expense was recorded${input.description ? ` for "${input.description}"` : ""}.`
        );
      }

      if (input.categoryId) {
        await this.checkBudgetAlert(userId, input.categoryId, input.date);
      }
    }

    return transaction;
  },

  /** Checks whether this category's spending has crossed its budget alert threshold, and notifies if so. */
  async checkBudgetAlert(userId: string, categoryId: string, date: string) {
    const budgetCategoryRepo = AppDataSource.getRepository(BudgetCategory);

    const budgetCategory = await budgetCategoryRepo
      .createQueryBuilder("bc")
      .innerJoinAndSelect("bc.budget", "budget")
      .innerJoinAndSelect("bc.category", "category")
      .where("bc.categoryId = :categoryId", { categoryId })
      .andWhere("budget.userId = :userId", { userId })
      .andWhere("budget.periodStart <= :date", { date })
      .getMany();

    for (const bc of budgetCategory) {
      const { sum } = await transactionRepository
        .createQueryBuilder("t")
        .select("COALESCE(SUM(t.amount), 0)", "sum")
        .where("t.userId = :userId AND t.categoryId = :categoryId AND t.type = :type", {
          userId,
          categoryId,
          type: TransactionType.EXPENSE,
        })
        .andWhere("t.date >= :periodStart", { periodStart: bc.budget.periodStart })
        .getRawOne();

      const spent = Number(sum);
      const limit = Number(bc.limit);
      const threshold = Number(bc.alertThreshold) * limit;

      if (spent >= threshold) {
        await notificationService.create(
          userId,
          NotificationType.BUDGET_LIMIT,
          spent > limit ? "Over budget" : "Approaching budget limit",
          `You've spent $${spent.toFixed(2)} of your $${limit.toFixed(2)} ${bc.category.name} budget.`
        );
      }
    }
  },

  async update(userId: string, id: string, input: UpdateTransactionInput) {
    const existing = await transactionRepository.findOwnedByUser(id, userId);
    if (!existing) throw ApiError.notFound("Transaction not found");

    return AppDataSource.transaction(async (manager) => {
      // Reverse the old balance effect, apply the new one — this way an
      // edit to either the amount or the type keeps the account balance correct.
      const oldDelta = balanceDelta(existing.type, Number(existing.amount));
      await manager.increment(Account, { id: existing.accountId }, "balance", -oldDelta);

      const nextType = input.type ?? existing.type;
      const nextAmount = input.amount ?? Number(existing.amount);
      const newDelta = balanceDelta(nextType, nextAmount);
      await manager.increment(Account, { id: existing.accountId }, "balance", newDelta);

      await manager.update(Transaction, { id }, {
        ...input,
        amount: input.amount !== undefined ? input.amount.toFixed(2) : undefined,
      });

      return manager.findOne(Transaction, { where: { id }, relations: { category: true, account: true } });
    });
  },

  async remove(userId: string, id: string) {
    const existing = await transactionRepository.findOwnedByUser(id, userId);
    if (!existing) throw ApiError.notFound("Transaction not found");

    return AppDataSource.transaction(async (manager) => {
      const delta = balanceDelta(existing.type, Number(existing.amount));
      await manager.increment(Account, { id: existing.accountId }, "balance", -delta);
      await manager.delete(Transaction, { id });
    });
  },
};
