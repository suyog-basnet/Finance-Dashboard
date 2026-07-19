import { Entity, PrimaryGeneratedColumn, Column, OneToOne, JoinColumn, UpdateDateColumn } from "typeorm";
import { User } from "./User";

@Entity("user_settings")
export class UserSettings {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ unique: true })
  userId!: string;

  @OneToOne(() => User, (user) => user.settings, { onDelete: "CASCADE" })
  @JoinColumn({ name: "userId" })
  user!: User;

  @Column({ default: "USD" })
  preferredCurrency!: string;

  @Column({ default: "UTC" })
  timeZone!: string;

  @Column({ type: "jsonb", nullable: true })
  financialGoals?: Record<string, unknown>;

  @Column({ type: "jsonb", default: () => `'{"billReminders": true, "budgetAlerts": true, "monthlySummary": true}'` })
  notificationPreferences!: {
    billReminders: boolean;
    budgetAlerts: boolean;
    monthlySummary: boolean;
  };

  @UpdateDateColumn()
  updatedAt!: Date;
}
