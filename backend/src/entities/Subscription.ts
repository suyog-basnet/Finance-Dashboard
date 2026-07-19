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

@Entity("subscriptions")
export class Subscription {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Index()
  @Column()
  userId!: string;

  @ManyToOne(() => User, (user) => user.subscriptions, { onDelete: "CASCADE" })
  @JoinColumn({ name: "userId" })
  user!: User;

  @Column()
  name!: string; // e.g. "Netflix", "Spotify", or a custom name

  @Column({ type: "decimal", precision: 10, scale: 2 })
  monthlyCost!: string;

  @Index()
  @Column({ type: "date" })
  renewalDate!: string;

  @Column({ default: true })
  isActive!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  // annualCost is derived (monthlyCost * 12) rather than stored — compute it
  // in the service layer so it never drifts out of sync with monthlyCost.
}
