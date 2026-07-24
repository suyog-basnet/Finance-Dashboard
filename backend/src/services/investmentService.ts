import { investmentRepository } from "../repositories/investmentRepository";
import { ApiError } from "../utils/ApiError";
import { InvestmentType } from "../entities/Investment";

interface CreateInvestmentInput {
  name: string;
  type: InvestmentType;
  quantity: number;
  purchasePrice: number;
  purchaseDate: string;
  currentPrice?: number;
}

interface UpdateInvestmentInput {
  quantity?: number;
  currentPrice?: number;
}

function withDerivedFields<T extends { quantity: string; purchasePrice: string; currentPrice?: string | null }>(
  inv: T
) {
  const quantity = Number(inv.quantity);
  const purchasePrice = Number(inv.purchasePrice);
  // Fall back to purchasePrice if currentPrice hasn't been set yet, so the
  // math doesn't break — flagged via `priceIsStale` for the UI to show a
  // "price not yet updated" indicator.
  const currentPrice = inv.currentPrice != null ? Number(inv.currentPrice) : purchasePrice;

  const costBasis = purchasePrice * quantity;
  const marketValue = currentPrice * quantity;
  const profitLoss = marketValue - costBasis;
  const roiPercent = costBasis > 0 ? (profitLoss / costBasis) * 100 : 0;

  return {
    ...inv,
    costBasis: costBasis.toFixed(2),
    marketValue: marketValue.toFixed(2),
    profitLoss: profitLoss.toFixed(2),
    roiPercent: Math.round(roiPercent * 100) / 100,
    priceIsStale: inv.currentPrice == null,
  };
}

export const investmentService = {
  async list(userId: string) {
    const investments = await investmentRepository.find({ where: { userId }, order: { purchaseDate: "DESC" } });
    return investments.map(withDerivedFields);
  },

  async create(userId: string, input: CreateInvestmentInput) {
    const investment = investmentRepository.create({
      userId,
      name: input.name,
      type: input.type,
      quantity: input.quantity.toFixed(4),
      purchasePrice: input.purchasePrice.toFixed(2),
      purchaseDate: input.purchaseDate,
      currentPrice: input.currentPrice?.toFixed(2),
    });
    const saved = await investmentRepository.save(investment);
    return withDerivedFields(saved);
  },

  async update(userId: string, id: string, input: UpdateInvestmentInput) {
    const investment = await investmentRepository.findOwnedByUser(id, userId);
    if (!investment) throw ApiError.notFound("Investment not found");

    await investmentRepository.update(
      { id },
      {
        quantity: input.quantity !== undefined ? input.quantity.toFixed(4) : undefined,
        currentPrice: input.currentPrice !== undefined ? input.currentPrice.toFixed(2) : undefined,
      }
    );

    const updated = await investmentRepository.findOwnedByUser(id, userId);
    return withDerivedFields(updated!);
  },

  async remove(userId: string, id: string) {
    const investment = await investmentRepository.findOwnedByUser(id, userId);
    if (!investment) throw ApiError.notFound("Investment not found");
    await investmentRepository.delete({ id });
  },

  async getPortfolioSummary(userId: string) {
    const investments = await this.list(userId);

    const totalCostBasis = investments.reduce((sum, i) => sum + Number(i.costBasis), 0);
    const totalMarketValue = investments.reduce((sum, i) => sum + Number(i.marketValue), 0);
    const totalProfitLoss = totalMarketValue - totalCostBasis;

    const allocationByType: Record<string, number> = {};
    for (const inv of investments) {
      allocationByType[inv.type] = (allocationByType[inv.type] ?? 0) + Number(inv.marketValue);
    }

    return {
      totalCostBasis: totalCostBasis.toFixed(2),
      totalMarketValue: totalMarketValue.toFixed(2),
      totalProfitLoss: totalProfitLoss.toFixed(2),
      totalRoiPercent: totalCostBasis > 0 ? Math.round((totalProfitLoss / totalCostBasis) * 10000) / 100 : 0,
      allocationByType,
      holdingsCount: investments.length,
    };
  },
};
