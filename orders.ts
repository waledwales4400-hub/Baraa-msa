import { pgTable, serial, integer, text, numeric, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { gamesTable } from "./games";
import { packagesTable } from "./packages";
import { productsTable } from "./products";

export const ordersTable = pgTable("orders", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  gameId: integer("game_id").notNull().references(() => gamesTable.id),
  packageId: integer("package_id").references(() => packagesTable.id),
  productId: integer("product_id").references(() => productsTable.id),
  playerId: text("player_id").notNull(),
  serverId: text("server_id"),
  playerName: text("player_name"),
  // snapshot at order time
  gameName: text("game_name").notNull(),
  packageName: text("package_name").notNull(),
  productName: text("product_name"),
  productData: jsonb("product_data").$type<Record<string, string> | null>(),
  amount: text("amount").notNull(),
  totalPrice: numeric("total_price", { precision: 10, scale: 2 }).notNull(),
  currency: text("currency").notNull().default("USD"), // USD | SYP
  status: text("status").notNull().default("pending"), // pending | processing | completed | failed | refunded
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertOrderSchema = createInsertSchema(ordersTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Order = typeof ordersTable.$inferSelect;
