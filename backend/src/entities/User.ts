import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  OneToOne,
  Index,
} from "typeorm";
import { Account } from "./Account";
import { Transaction } from "./Transaction";
import { Budget } from "./Budget";
import { SavingsGoal } from "./SavingsGoal";
import { Bill } from "./Bill";
import { Subscription } from "./Subscription";
import { Investment } from "./Investment";
import { FinancialInsight } from "./FinancialInsight";
import { Notification } from "./Notification";
import { ReportHistory } from "./ReportHistory";
import { UserSettings } from "./UserSettings";
import { OTPCode } from "./OTPCode";
import { RefreshToken } from "./RefreshToken";

export enum UserRole {
  USER = "user",
  ADMIN = "admin",
}

@Entity("users")
export class User {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column()
  name!: string;

  @Index({ unique: true })
  @Column()
  email!: string;

  @Column()
  passwordHash!: string;

  @Column({ nullable: true })
  profilePictureUrl?: string;

  @Column({ type: "enum", enum: UserRole, default: UserRole.USER })
  role!: UserRole;

  @Column({ default: false })
  isEmailVerified!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @OneToOne(() => UserSettings, (settings) => settings.user)
  settings?: UserSettings;

  @OneToMany(() => Account, (account) => account.user)
  accounts?: Account[];

  @OneToMany(() => Transaction, (transaction) => transaction.user)
  transactions?: Transaction[];

  @OneToMany(() => Budget, (budget) => budget.user)
  budgets?: Budget[];

  @OneToMany(() => SavingsGoal, (goal) => goal.user)
  savingsGoals?: SavingsGoal[];

  @OneToMany(() => Bill, (bill) => bill.user)
  bills?: Bill[];

  @OneToMany(() => Subscription, (subscription) => subscription.user)
  subscriptions?: Subscription[];

  @OneToMany(() => Investment, (investment) => investment.user)
  investments?: Investment[];

  @OneToMany(() => FinancialInsight, (insight) => insight.user)
  insights?: FinancialInsight[];

  @OneToMany(() => Notification, (notification) => notification.user)
  notifications?: Notification[];

  @OneToMany(() => ReportHistory, (report) => report.user)
  reports?: ReportHistory[];

  @OneToMany(() => OTPCode, (otp) => otp.user)
  otpCodes?: OTPCode[];

  @OneToMany(() => RefreshToken, (token) => token.user)
  refreshTokens?: RefreshToken[];
}
