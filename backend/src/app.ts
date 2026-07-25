import "reflect-metadata";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import morgan from "morgan";
import compression from "compression";
import { env } from "./config/env";
import { apiRateLimiter } from "./middleware/rateLimiter";
import { notFoundHandler, errorHandler } from "./middleware/errorHandler";

import authRoutes from "./routes/authRoutes";
import userRoutes from "./routes/userRoutes";
import categoryRoutes from "./routes/categoryRoutes";
import transactionRoutes from "./routes/transactionRoutes";
import accountRoutes from "./routes/accountRoutes";
import budgetRoutes from "./routes/budgetRoutes";
import savingsGoalRoutes from "./routes/savingsGoalRoutes";
import billRoutes from "./routes/billRoutes";
import subscriptionRoutes from "./routes/subscriptionRoutes";
import investmentRoutes from "./routes/investmentRoutes";
import insightRoutes from "./routes/insightRoutes";
import reportRoutes from "./routes/reportRoutes";
import notificationRoutes from "./routes/notificationRoutes";
import adminRoutes from "./routes/adminRoutes";

export const app = express();

// --- Security & core middleware ---
app.use(helmet());
app.use(
  cors({
    origin: env.frontendUrl,
    credentials: true,
  })
);
app.use(compression());
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

if (env.nodeEnv === "development") {
  app.use(morgan("dev"));
}

app.use(apiRateLimiter);

// --- Health check (useful for uptime monitors / load balancers) ---
app.get("/health", (req, res) => res.json({ status: "ok", timestamp: new Date().toISOString() }));

// --- Routes ---
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/accounts", accountRoutes);
app.use("/api/budgets", budgetRoutes);
app.use("/api/savings-goals", savingsGoalRoutes);
app.use("/api/bills", billRoutes);
app.use("/api/subscriptions", subscriptionRoutes);
app.use("/api/investments", investmentRoutes);
app.use("/api/insights", insightRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/admin", adminRoutes);

// --- Error handling (must be mounted last) ---
app.use(notFoundHandler);
app.use(errorHandler);
