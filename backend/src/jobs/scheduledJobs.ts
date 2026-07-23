import cron from "node-cron";
import { billService } from "../services/billService";

/**
 * Registers all scheduled (cron) jobs. Called once from server.ts after
 * the database connection is established.
 */
export function registerScheduledJobs() {
  // Runs once a day at 08:00 server time — checks for bills due within the
  // next 3 days and creates reminder notifications for them.
  cron.schedule("0 8 * * *", async () => {
    try {
      const count = await billService.checkUpcomingReminders();
      if (count > 0) console.log(`[scheduled job] Created ${count} upcoming-bill reminder notifications.`);
    } catch (error) {
      console.error("[scheduled job] Failed to check upcoming bill reminders:", error);
    }
  });

  console.log("✅ Scheduled jobs registered (daily bill reminder check at 08:00)");
}
