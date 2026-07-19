import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from "typeorm";
import { User } from "./User";
import { BudgetCategory } from "./BudgetCategory";

export enum BudgetPeriod {
  MONTHLY = "monthly",
  YEARLY = "yearly",
}

@Entity("budgets")
export class Budget {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Index()
  @Column()
  userId!: string;

  @ManyToOne(() => User, (user) => user.budgets, { onDelete: "CASCADE" })
  @JoinColumn({ name: "userId" })
  user!: User;

  @Column({ type: "enum", enum: BudgetPeriod })
  period!: BudgetPeriod;

  // First day of the month or year this budget applies to, e.g. 2026-08-01.
  @Column({ type: "date" })
  periodStart!: string;

  @Column({ type: "decimal", precision: 14, scale: 2 })
  totalLimit!: string;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @OneToMany(() => BudgetCategory, (bc) => bc.budget)
  categories?: BudgetCategory[];
}
