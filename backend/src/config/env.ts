import dotenv from "dotenv";

dotenv.config();

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 4000),
  frontendUrl: process.env.FRONTEND_URL ?? "http://localhost:5173",

  db: {
    host: process.env.DB_HOST ?? "localhost",
    port: Number(process.env.DB_PORT ?? 5432),
    username: process.env.DB_USERNAME ?? "postgres",
    password: process.env.DB_PASSWORD ?? "",
    database: process.env.DB_NAME ?? "finance_dashboard",
  },

  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET ?? "",
    refreshSecret: process.env.JWT_REFRESH_SECRET ?? "",
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? "15m",
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? "7d",
  },

  email: {
    host: process.env.EMAIL_SERVER_HOST ?? "",
    port: Number(process.env.EMAIL_SERVER_PORT ?? 587),
    user: process.env.EMAIL_SERVER_USER ?? "",
    password: process.env.EMAIL_SERVER_PASSWORD ?? "",
    from: process.env.EMAIL_FROM ?? "Personal Finance Dashboard <no-reply@financedashboard.app>",
  },

  ollama: {
    host: (process.env.OLLAMA_HOST ?? "http://127.0.0.1:11434").replace(/\/$/, ""),
    model: process.env.OLLAMA_MODEL ?? "llama3.2",
  },

  rateLimit: {
    windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS ?? 900000),
    max: Number(process.env.RATE_LIMIT_MAX ?? 100),
  },
};

/** Call this once at server startup so misconfiguration fails fast, not mid-request. */
export function assertRequiredEnv() {
  required("JWT_ACCESS_SECRET");
  required("JWT_REFRESH_SECRET");
  required("DB_NAME");
}
