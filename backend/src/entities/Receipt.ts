import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToOne, JoinColumn } from "typeorm";
import { Transaction } from "./Transaction";

@Entity("receipts")
export class Receipt {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ unique: true })
  transactionId!: string;

  @OneToOne(() => Transaction, (transaction) => transaction.receipt, { onDelete: "CASCADE" })
  @JoinColumn({ name: "transactionId" })
  transaction!: Transaction;

  @Column()
  fileUrl!: string;

  @Column({ nullable: true })
  fileName?: string;

  @Column({ nullable: true })
  mimeType?: string;

  @CreateDateColumn()
  uploadedAt!: Date;
}
