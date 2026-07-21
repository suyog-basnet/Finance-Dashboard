import { accountRepository } from "../repositories/accountRepository";
import { ApiError } from "../utils/ApiError";
import { AccountType } from "../entities/Account";

interface CreateAccountInput {
  name: string;
  type: AccountType;
  currency?: string;
}

interface UpdateAccountInput {
  name?: string;
  type?: AccountType;
}

export const accountService = {
  async list(userId: string) {
    return accountRepository.findActiveForUser(userId);
  },

  async create(userId: string, input: CreateAccountInput) {
    const account = accountRepository.create({
      userId,
      name: input.name,
      type: input.type,
      currency: input.currency ?? "USD",
      balance: "0",
    });
    return accountRepository.save(account);
  },

  async update(userId: string, id: string, input: UpdateAccountInput) {
    const account = await accountRepository.findOwnedByUser(id, userId);
    if (!account) throw ApiError.notFound("Account not found");

    await accountRepository.update({ id }, input);
    return accountRepository.findOwnedByUser(id, userId);
  },

  async archive(userId: string, id: string) {
    const account = await accountRepository.findOwnedByUser(id, userId);
    if (!account) throw ApiError.notFound("Account not found");

    await accountRepository.update({ id }, { isArchived: true });
  },
};
