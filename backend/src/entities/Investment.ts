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

export enum InvestmentType {
  STOCK = "stock",
  ETF = "etf",
  MUTUAL_FUND = "mutual_fund",
  CRYPTO = "crypto",
  GOLD = "gold",
}

@Entity("investments")
export class Investment {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Index()
  @Column()
  userId!: string;

  @ManyToOne(() => User, (user) => user.investments, { onDelete: "CASCADE" })
  @JoinColumn({ name: "userId" })
  user!: User;

  @Column()
  name!: string; // e.g. "AAPL", "Bitcoin", "Vanguard S&P 500 ETF"

  @Column({ type: "enum", enum: InvestmentType })
  type!: InvestmentType;

  @Column({ type: "decimal", precision: 14, scale: 4 })
  quantity!: string;

  @Column({ type: "decimal", precision: 14, scale: 2 })
  purchasePrice!: string; // price per unit at purchase

  @Column({ type: "decimal", precision: 14, scale: 2, nullable: true })
  currentPrice?: string; // price per unit as of last update — see TODO below

  @Column({ type: "date" })
  purchaseDate!: string;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  // Profit/Loss and ROI are derived from (currentPrice - purchasePrice) * quantity,
  // computed in the service layer. currentPrice itself needs a price-fetching
  // integration (e.g. a market data API) — see TODO in services/investmentService.ts.
}
