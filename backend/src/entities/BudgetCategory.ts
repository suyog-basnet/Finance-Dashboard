import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, Index } from "typeorm";
import { Budget } from "./Budget";
import { Category } from "./Category";

@Entity("budget_categories")
export class BudgetCategory {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Index()
  @Column()
  budgetId!: string;

  @ManyToOne(() => Budget, (budget) => budget.categories, { onDelete: "CASCADE" })
  @JoinColumn({ name: "budgetId" })
  budget!: Budget;

  @Column()
  categoryId!: string;

  @ManyToOne(() => Category, { onDelete: "CASCADE" })
  @JoinColumn({ name: "categoryId" })
  category!: Category;

  @Column({ type: "decimal", precision: 14, scale: 2 })
  limit!: string;

  // Alert threshold as a fraction of `limit`, e.g. 0.8 = alert at 80% spent.
  @Column({ type: "decimal", precision: 3, scale: 2, default: 0.8 })
  alertThreshold!: string;
}
