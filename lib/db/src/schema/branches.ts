import { pgTable, text, serial, integer } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { productsTable } from "./products";
import { conceptsTable } from "./concepts";

export const branchesTable = pgTable("branches", {
  id: serial("id").primaryKey(),
  productId: integer("product_id")
    .notNull()
    .references(() => productsTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description").notNull(),
  icon: text("icon").notNull(),
  displayOrder: integer("display_order").default(0).notNull(),
});

export const branchesRelations = relations(branchesTable, ({ one, many }) => ({
  product: one(productsTable, {
    fields: [branchesTable.productId],
    references: [productsTable.id],
  }),
  concepts: many(conceptsTable),
}));

export const insertBranchSchema = createInsertSchema(branchesTable).omit({ id: true });
export type InsertBranch = z.infer<typeof insertBranchSchema>;
export type Branch = typeof branchesTable.$inferSelect;
