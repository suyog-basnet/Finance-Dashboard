import { Entity, PrimaryGeneratedColumn, Column, Index } from "typeorm";

export enum CategoryKind {
  INCOME = "income",
  EXPENSE = "expense",
}

// Categories are mostly a fixed, seeded list (see database/seed.ts) with
// room for user-defined custom categories via the nullable userId column.
@Entity("categories")
export class Category {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column()
  name!: string;

  @Column({ type: "enum", enum: CategoryKind })
  kind!: CategoryKind;

  @Column({ nullable: true })
  icon?: string;

  @Index()
  @Column({ type:"varchar",nullable: true })
  userId?: string | null; // null = global/default category, set = user-defined custom category

  @Column({ default: false })
  isDefault!: boolean;
}
