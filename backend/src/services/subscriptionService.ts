import { subscriptionRepository } from "../repositories/subscriptionRepository";
import { ApiError } from "../utils/ApiError";

interface CreateSubscriptionInput {
  name: string;
  monthlyCost: number;
  renewalDate: string;
}

interface UpdateSubscriptionInput {
  name?: string;
  monthlyCost?: number;
  renewalDate?: string;
}

function withAnnualCost(sub: { monthlyCost: string }) {
  return { ...sub, annualCost: (Number(sub.monthlyCost) * 12).toFixed(2) };
}

export const subscriptionService = {
  async list(userId: string) {
    const subs = await subscriptionRepository.find({
      where: { userId, isActive: true },
      order: { renewalDate: "ASC" },
    });
    return subs.map(withAnnualCost);
  },

  async create(userId: string, input: CreateSubscriptionInput) {
    const sub = subscriptionRepository.create({
      userId,
      name: input.name,
      monthlyCost: input.monthlyCost.toFixed(2),
      renewalDate: input.renewalDate,
    });
    const saved = await subscriptionRepository.save(sub);
    return withAnnualCost(saved);
  },

  async update(userId: string, id: string, input: UpdateSubscriptionInput) {
    const sub = await subscriptionRepository.findOwnedByUser(id, userId);
    if (!sub) throw ApiError.notFound("Subscription not found");

    await subscriptionRepository.update(
      { id },
      { ...input, monthlyCost: input.monthlyCost !== undefined ? input.monthlyCost.toFixed(2) : undefined }
    );

    const updated = await subscriptionRepository.findOwnedByUser(id, userId);
    return withAnnualCost(updated!);
  },

  async cancel(userId: string, id: string) {
    const sub = await subscriptionRepository.findOwnedByUser(id, userId);
    if (!sub) throw ApiError.notFound("Subscription not found");
    await subscriptionRepository.update({ id }, { isActive: false });
  },
};
