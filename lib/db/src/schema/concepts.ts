import { pgTable, text, serial, integer } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { branchesTable } from "./branches";
import { conceptLevelsTable } from "./conceptLevels";

export const conceptsTable = pgTable("concepts", {
  id: serial("id").primaryKey(),
  branchId: integer("branch_id")
    .notNull()
    .references(() => branchesTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  displayOrder: integer("display_order").default(0).notNull(),
});

export const conceptsRelations = relations(conceptsTable, ({ one, many }) => ({
  branch: one(branchesTable, {
    fields: [conceptsTable.branchId],
    references: [branchesTable.id],
  }),
  levels: many(conceptLevelsTable),
}));

export const insertConceptSchema = createInsertSchema(conceptsTable).omit({ id: true });
export type InsertConcept = z.infer<typeof insertConceptSchema>;
export type Concept = typeof conceptsTable.$inferSelect;
