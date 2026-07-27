import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

/**
 * Key-value settings store.
 * Known keys:
 *   exchange_rate        — number of SYP per 1 USD (e.g. "14500")
 *   min_deposit_usd      — minimum deposit amount in USD (e.g. "5")
 *   min_deposit_syp      — minimum deposit amount in SYP (e.g. "70000")
 *   contact_phone        — platform support phone
 *   contact_email        — platform support email
 *   contact_address      — platform address / social links (free text)
 */
export const settingsTable = pgTable("settings", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const insertSettingSchema = createInsertSchema(settingsTable).omit({
  id: true,
  updatedAt: true,
});
export type InsertSetting = z.infer<typeof insertSettingSchema>;
export type Setting = typeof settingsTable.$inferSelect;
