import { pgTable, serial, text, boolean, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

/**
 * Payment methods available for deposits.
 * Built-in slugs: syriatel_cash, sham_cash
 * Extendable — admin can add more from the dashboard.
 */
export const paymentMethodsTable = pgTable("payment_methods", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),       // e.g. syriatel_cash
  name: text("name").notNull(),                // e.g. سيريتل كاش
  accountNumber: text("account_number").notNull(), // رقم الحساب / الهاتف
  instructions: text("instructions").notNull(), // تعليمات التحويل
  currency: text("currency").notNull().default("SYP"), // USD | SYP
  isActive: boolean("is_active").notNull().default(true),
  supportsBothCurrencies: boolean("supports_both_currencies").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const insertPaymentMethodSchema = createInsertSchema(paymentMethodsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertPaymentMethod = z.infer<typeof insertPaymentMethodSchema>;
export type PaymentMethod = typeof paymentMethodsTable.$inferSelect;
