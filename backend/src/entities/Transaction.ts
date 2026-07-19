import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToOne,
  JoinColumn,
  Index,
} from "typeorm";
import { User } from "./User";
import { Account } from "./Account";
import { Category } from "./Category";
import { Receipt } from "./Receipt";

export enum TransactionType {
  INCOME = "income",
  EXPENSE = "expense",
  TRANSFER = "transfer",
}

export enum PaymentMethod {
  CASH = "cash",
  CARD = "card",
  BANK_TRANSFER = "bank_transfer",
  DIGITAL_WALLET = "digital_wallet",
  OTHER = "other",
}

@Entity("transactions")
@Index(["userId", "date"]) // supports the common "list my transactions by date" query
export class Transaction {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Index()
  @Column()
  userId!: string;

  @ManyToOne(() => User, (user) => user.transactions, { onDelete: "CASCADE" })
  @JoinColumn({ name: "userId" })
  user!: User;

  @Index()
  @Column()
  accountId!: string;

  @ManyToOne(() => Account, (account) => account.transactions, { onDelete: "CASCADE" })
  @JoinColumn({ name: "accountId" })
  account!: Account;

  @Index()
  @Column({ nullable: true })
  categoryId?: string;

  @ManyToOne(() => Category, { onDelete: "SET NULL", nullable: true })
  @JoinColumn({ name: "categoryId" })
  category?: Category;

  @Column({ type: "enum", enum: TransactionType })
  type!: TransactionType;

  @Column({ type: "decimal", precision: 14, scale: 2 })
  amount!: string;

  @Index()
  @Column({ type: "date" })
  date!: string;

  @Column({ nullable: true })
  description?: string;

  @Column({ type: "text", nullable: true })
  notes?: string;

  @Column({ type: "enum", enum: PaymentMethod, default: PaymentMethod.OTHER })
  paymentMethod!: PaymentMethod;

  @OneToOne(() => Receipt, (receipt) => receipt.transaction)
  receipt?: Receipt;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
