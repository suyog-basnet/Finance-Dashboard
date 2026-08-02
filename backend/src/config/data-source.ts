import "reflect-metadata";
import { DataSource } from "typeorm";
import { env } from "./env";
import {
  User,
  OTPCode,
  RefreshToken,
  UserSettings,
  Account,
  Category,
  Transaction,
  Receipt,
  Budget,
  BudgetCategory,
  SavingsGoal,
  Bill,
  Subscription,
  Investment,
  FinancialInsight,
  Notification,
  ReportHistory,
} from "../entities";

/**
 * synchronize is intentionally false (per project requirements) — schema
 * changes must go through migrations:
 *   npm run migration:generate -- src/migrations/SomeDescriptiveName
 *   npm run migration:run
 */
export const AppDataSource = new DataSource({
  type: "postgres",
  host: env.db.host,
  port: env.db.port,
  username: env.db.username,
  password: env.db.password,
  database: env.db.database,
  synchronize: false,
  logging: env.nodeEnv === "development",
  entities: [
    User,
    OTPCode,
    RefreshToken,
    UserSettings,
    Account,
    Category,
    Transaction,
    Receipt,
    Budget,
    BudgetCategory,
    SavingsGoal,
    Bill,
    Subscription,
    Investment,
    FinancialInsight,
    Notification,
    ReportHistory,
  ],
  migrations: ["src/migrations/*.ts"],
  subscribers: [],
});
