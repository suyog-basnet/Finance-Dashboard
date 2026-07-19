import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from "typeorm";
import { User } from "./User";

export enum BillCategory {
  ELECTRICITY = "electricity",
  INTERNET = "internet",
  PHONE = "phone",
  INSURANCE = "insurance",
  RENT = "rent",
  SUBSCRIPTION = "subscription",
  LOAN = "loan",
  OTHER = "other",
}

@Entity("bills")
export class Bill {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Index()
  @Column()
  userId!: string;

  @ManyToOne(() => User, (user) => user.bills, { onDelete: "CASCADE" })
  @JoinColumn({ name: "userId" })
  user!: User;

  @Column()
  name!: string;

  @Column({ type: "enum", enum: BillCategory })
  category!: BillCategory;

  @Column({ type: "decimal", precision: 14, scale: 2 })
  amount!: string;

  @Index()
  @Column({ type: "date" })
  dueDate!: string;

  @Column({ default: false })
  isPaid!: boolean;

  @Column({ default: true })
  isRecurring!: boolean;

  @Column({ default: false })
  reminderEnabled!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
