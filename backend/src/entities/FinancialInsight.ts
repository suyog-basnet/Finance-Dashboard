import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn, Index } from "typeorm";
import { User } from "./User";

export enum InsightType {
  SPENDING_ANALYSIS = "spending_analysis",
  SAVING_RECOMMENDATION = "saving_recommendation",
  BUDGET_SUGGESTION = "budget_suggestion",
  MONTHLY_SUMMARY = "monthly_summary",
  FINANCIAL_HEALTH_REPORT = "financial_health_report",
  INVESTMENT_SUGGESTION = "investment_suggestion",
  OVERSPENDING_ALERT = "overspending_alert",
  SUBSCRIPTION_WASTE = "subscription_waste",
  PERSONALIZED_TIP = "personalized_tip",
  SPENDING_FORECAST = "spending_forecast",
}

@Entity("financial_insights")
export class FinancialInsight {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Index()
  @Column()
  userId!: string;

  @ManyToOne(() => User, (user) => user.insights, { onDelete: "CASCADE" })
  @JoinColumn({ name: "userId" })
  user!: User;

  @Column({ type: "enum", enum: InsightType })
  type!: InsightType;

  @Column({ type: "text" })
  content!: string; // the AI-generated text shown to the user

  @Column({ type: "jsonb", nullable: true })
  metadata?: Record<string, unknown>; // e.g. figures used to generate the insight, for transparency

  @CreateDateColumn()
  createdAt!: Date;
}
