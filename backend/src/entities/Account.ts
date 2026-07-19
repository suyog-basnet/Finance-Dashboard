import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from "typeorm";
import { User } from "./User";
import { Transaction } from "./Transaction";

export enum AccountType {
  CASH = "cash",
  BANK = "bank",
  CREDIT_CARD = "credit_card",
  SAVINGS = "savings",
  DIGITAL_WALLET = "digital_wallet",
}

@Entity("accounts")
export class Account {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Index()
  @Column()
  userId!: string;

  @ManyToOne(() => User, (user) => user.accounts, { onDelete: "CASCADE" })
  @JoinColumn({ name: "userId" })
  user!: User;

  @Column()
  name!: string;

  @Column({ type: "enum", enum: AccountType })
  type!: AccountType;

  @Column({ type: "decimal", precision: 14, scale: 2, default: 0 })
  balance!: string;

  @Column({ default: "USD" })
  currency!: string;

  @Column({ default: false })
  isArchived!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @OneToMany(() => Transaction, (transaction) => transaction.account)
  transactions?: Transaction[];
}
