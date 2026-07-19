import "reflect-metadata";
import { AppDataSource } from "../config/data-source";
import { Category, CategoryKind } from "../entities/Category";

const incomeCategories = ["Salary", "Freelance", "Business", "Investments", "Gifts", "Other"];

const expenseCategories = [
  "Food",
  "Rent",
  "Utilities",
  "Entertainment",
  "Shopping",
  "Healthcare",
  "Education",
  "Transportation",
  "Travel",
  "Insurance",
  "Taxes",
  "Other",
];

async function seed() {
  await AppDataSource.initialize();
  const categoryRepository = AppDataSource.getRepository(Category);

  console.log("Seeding default categories...");

  for (const name of incomeCategories) {
    const existing = await categoryRepository.findOne({ where: { name, kind: CategoryKind.INCOME, isDefault: true } });
    if (!existing) {
      await categoryRepository.save(
        categoryRepository.create({ name, kind: CategoryKind.INCOME, isDefault: true, userId: null })
      );
    }
  }

  for (const name of expenseCategories) {
    const existing = await categoryRepository.findOne({ where: { name, kind: CategoryKind.EXPENSE, isDefault: true } });
    if (!existing) {
      await categoryRepository.save(
        categoryRepository.create({ name, kind: CategoryKind.EXPENSE, isDefault: true, userId: null })
      );
    }
  }

  console.log(
    `Seeded ${incomeCategories.length} income categories and ${expenseCategories.length} expense categories.`
  );

  await AppDataSource.destroy();
}

seed().catch((error) => {
  console.error("Seed failed:", error);
  process.exit(1);
});
