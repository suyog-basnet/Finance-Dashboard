import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn, Index } from "typeorm";
import { User } from "./User";

export enum OTPPurpose {
  EMAIL_VERIFICATION = "email_verification",
  PASSWORD_RESET = "password_reset",
}

@Entity("otp_codes")
export class OTPCode {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Index()
  @Column()
  userId!: string;

  @ManyToOne(() => User, (user) => user.otpCodes, { onDelete: "CASCADE" })
  @JoinColumn({ name: "userId" })
  user!: User;

  @Column()
  codeHash!: string;

  @Column({ type: "enum", enum: OTPPurpose })
  purpose!: OTPPurpose;

  @Column({ type: "timestamptz" })
  expiresAt!: Date; // OTP expires 5 minutes after creation, per spec

  @Column({ type: "timestamptz", nullable: true })
  consumedAt?: Date | null;

  @Column({ default: 0 })
  attempts!: number;

  @CreateDateColumn()
  createdAt!: Date;
}
