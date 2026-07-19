import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn, Index } from "typeorm";
import { User } from "./User";

export enum ReportPeriod {
  MONTHLY = "monthly",
  QUARTERLY = "quarterly",
  YEARLY = "yearly",
}

export enum ReportFormat {
  PDF = "pdf",
  CSV = "csv",
}

@Entity("report_history")
export class ReportHistory {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Index()
  @Column()
  userId!: string;

  @ManyToOne(() => User, (user) => user.reports, { onDelete: "CASCADE" })
  @JoinColumn({ name: "userId" })
  user!: User;

  @Column({ type: "enum", enum: ReportPeriod })
  period!: ReportPeriod;

  @Column({ type: "enum", enum: ReportFormat })
  format!: ReportFormat;

  @Column({ type: "date" })
  periodStart!: string;

  @Column({ type: "date" })
  periodEnd!: string;

  @Column({ nullable: true })
  fileUrl?: string;

  @CreateDateColumn()
  generatedAt!: Date;
}
