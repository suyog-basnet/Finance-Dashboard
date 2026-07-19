import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from "typeorm";
import { User } from "./User";

export enum GoalCategory {
  EMERGENCY_FUND = "emergency_fund",
  VACATION = "vacation",
  NEW_CAR = "new_car",
  LAPTOP = "laptop",
  HOUSE = "house",
  CUSTOM = "custom",
}

@Entity("savings_goals")
export class SavingsGoal {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Index()
  @Column()
  userId!: string;

  @ManyToOne(() => User, (user) => user.savingsGoals, { onDelete: "CASCADE" })
  @JoinColumn({ name: "userId" })
  user!: User;

  @Column()
  name!: string;

  @Column({ type: "enum", enum: GoalCategory, default: GoalCategory.CUSTOM })
  category!: GoalCategory;

  @Column({ type: "decimal", precision: 14, scale: 2 })
  targetAmount!: string;

  @Column({ type: "decimal", precision: 14, scale: 2, default: 0 })
  savedAmount!: string;

  @Column({ type: "date", nullable: true })
  deadline?: string;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  // Progress % and estimated-completion-date are derived values, computed in
  // the service layer from savedAmount/targetAmount/deadline rather than
  // stored — see the TODO in services/savingsGoalService.ts.
}
