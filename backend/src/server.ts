import { assertRequiredEnv, env } from "./config/env";
import { AppDataSource } from "./config/data-source";
import { app } from "./app";
import { registerScheduledJobs } from "./jobs/scheduledJobs";

async function bootstrap() {
  assertRequiredEnv();

  try {
    await AppDataSource.initialize();
    console.log("✅ Database connection established");
  } catch (error) {
    console.error("❌ Failed to connect to the database:", error);
    process.exit(1);
  }

  registerScheduledJobs();

  const server = app.listen(env.port, () => {
    console.log(`🚀 API listening on http://localhost:${env.port}`);
  });

  // Graceful shutdown: let in-flight requests finish and close the DB
  // connection cleanly instead of dropping connections abruptly.
  const shutdown = async (signal: string) => {
    console.log(`\n${signal} received. Shutting down gracefully...`);
    server.close(async () => {
      await AppDataSource.destroy();
      console.log("Database connection closed. Bye!");
      process.exit(0);
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

bootstrap();
