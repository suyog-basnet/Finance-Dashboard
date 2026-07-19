import { AppDataSource } from "../config/data-source";
import { Category } from "../entities/Category";

export const categoryRepository = AppDataSource.getRepository(Category).extend({
  findVisibleToUser(userId: string) {
    // Global default categories (userId IS NULL) plus this user's own custom ones.
    return this.createQueryBuilder("category")
      .where("category.userId IS NULL OR category.userId = :userId", { userId })
      .orderBy("category.kind", "ASC")
      .addOrderBy("category.name", "ASC")
      .getMany();
  },
});
