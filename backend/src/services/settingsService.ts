import { AppDataSource } from "../config/data-source";
import { UserSettings } from "../entities/UserSettings";

export type FinancialGoals = Record<string, unknown> & {
  monthlySavingsTarget?: number;
  emergencyFundTarget?: number;
};

export interface NotificationPreferences {
  billReminders: boolean;
  budgetAlerts: boolean;
  monthlySummary: boolean;
}

export interface SettingsUpdate {
  preferredCurrency?: string;
  timeZone?: string;
  financialGoals?: FinancialGoals;
  notificationPreferences?: Partial<NotificationPreferences>;
}

const defaultNotificationPreferences: NotificationPreferences = {
  billReminders: true,
  budgetAlerts: true,
  monthlySummary: true,
};

const settingsRepository = AppDataSource.getRepository(UserSettings);

export const settingsService = {
  async getOrCreate(userId: string) {
    const existingSettings = await settingsRepository.findOneBy({ userId });
    if (existingSettings) return existingSettings;

    return settingsRepository.save(
      settingsRepository.create({
        userId,
        preferredCurrency: "USD",
        timeZone: "UTC",
        notificationPreferences: defaultNotificationPreferences,
      })
    );
  },

  async update(userId: string, updates: SettingsUpdate) {
    const settings = await this.getOrCreate(userId);

    if (updates.preferredCurrency !== undefined) {
      settings.preferredCurrency = updates.preferredCurrency.toUpperCase();
    }
    if (updates.timeZone !== undefined) settings.timeZone = updates.timeZone;
    if (updates.financialGoals !== undefined) {
      settings.financialGoals = {
        monthlySavingsTarget: updates.financialGoals.monthlySavingsTarget,
        emergencyFundTarget: updates.financialGoals.emergencyFundTarget,
      };
    }
    if (updates.notificationPreferences !== undefined) {
      settings.notificationPreferences = {
        ...defaultNotificationPreferences,
        ...settings.notificationPreferences,
        ...updates.notificationPreferences,
      };
    }

    return settingsRepository.save(settings);
  },
};
