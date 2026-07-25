import { AppDataSource } from "../config/data-source";
import { userRepository } from "../repositories/userRepository";
import { categoryRepository } from "../repositories/categoryRepository";
import { User, UserRole } from "../entities/User";
import { Transaction } from "../entities/Transaction";
import { Category, CategoryKind } from "../entities/Category";
import { ApiError } from "../utils/ApiError";

interface ListUsersInput {
  page: number;
  pageSize: number;
  search?: string;
}

export const adminService = {
  async listUsers({ page, pageSize, search }: ListUsersInput) {
    const qb = userRepository.createQueryBuilder("user").select([
      "user.id",
      "user.name",
      "user.email",
      "user.role",
      "user.isEmailVerified",
      "user.createdAt",
    ]); // explicitly exclude passwordHash

    if (search) {
      qb.where("user.name ILIKE :search OR user.email ILIKE :search", { search: `%${search}%` });
    }

    qb.orderBy("user.createdAt", "DESC")
      .skip((page - 1) * pageSize)
      .take(pageSize);

    const [users, total] = await qb.getManyAndCount();

    return { users, pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } };
  },

  async updateUserRole(userId: string, role: UserRole) {
    const user = await userRepository.findOneBy({ id: userId });
    if (!user) throw ApiError.notFound("User not found");

    await userRepository.update({ id: userId }, { role });
    return { id: userId, role };
  },

  async listCategories() {
    return categoryRepository.find({ where: { isDefault: true }, order: { kind: "ASC", name: "ASC" } });
  },

  async createCategory(name: string, kind: CategoryKind) {
    const category = categoryRepository.create({ name, kind, isDefault: true, userId: null });
    return categoryRepository.save(category);
  },

  async deleteCategory(id: string) {
    const category = await categoryRepository.findOneBy({ id });
    if (!category) throw ApiError.notFound("Category not found");
    await categoryRepository.delete({ id });
  },

  async getAnalytics() {
    const userRepo = AppDataSource.getRepository(User);
    const transactionRepo = AppDataSource.getRepository(Transaction);

    const totalUsers = await userRepo.count();

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const { count: activeUsers } = await transactionRepo
      .createQueryBuilder("t")
      .select("COUNT(DISTINCT t.userId)", "count")
      .where("t.date >= :date", { date: thirtyDaysAgo })
      .getRawOne();

    const totalTransactions = await transactionRepo.count();

    const mostUsedCategories = await transactionRepo
      .createQueryBuilder("t")
      .leftJoin("t.category", "category")
      .select("category.name", "categoryName")
      .addSelect("COUNT(*)", "count")
      .groupBy("category.name")
      .orderBy("count", "DESC")
      .limit(10)
      .getRawMany();

    const userGrowth = await userRepo
      .createQueryBuilder("u")
      .select("to_char(u.createdAt, 'YYYY-MM')", "month")
      .addSelect("COUNT(*)", "count")
      .where("u.createdAt >= :date", { date: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000) })
      .groupBy("month")
      .orderBy("month", "ASC")
      .getRawMany();

    // averageSavings = avg(income - expense) per user, computed in one pass.
    const { avgSavings } = await transactionRepo
      .createQueryBuilder("t")
      .select(
        `AVG(CASE WHEN t.type = 'income' THEN t.amount WHEN t.type = 'expense' THEN -t.amount ELSE 0 END)`,
        "avgSavings"
      )
      .getRawOne();

    return {
      totalUsers,
      activeUsers: Number(activeUsers),
      averageSavings: Number(avgSavings ?? 0).toFixed(2),
      totalTransactions,
      mostUsedCategories: mostUsedCategories.map((c) => ({
        category: c.categoryName ?? "Uncategorized",
        count: Number(c.count),
      })),
      userGrowth: userGrowth.map((u) => ({ month: u.month, count: Number(u.count) })),
    };
  },
};
