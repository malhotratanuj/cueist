import { pgTable, serial, integer, boolean } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { conceptLevelsTable } from "./conceptLevels";
import { resourcesTable } from "./resources";

export const conceptResourcesTable = pgTable("concept_resources", {
  id: serial("id").primaryKey(),
  conceptLevelId: integer("concept_level_id")
    .notNull()
    .references(() => conceptLevelsTable.id, { onDelete: "cascade" }),
  resourceId: integer("resource_id")
    .notNull()
    .references(() => resourcesTable.id, { onDelete: "cascade" }),
  bestForLevel: boolean("best_for_level").default(false).notNull(),
});

export const conceptResourcesRelations = relations(conceptResourcesTable, ({ one }) => ({
  conceptLevel: one(conceptLevelsTable, {
    fields: [conceptResourcesTable.conceptLevelId],
    references: [conceptLevelsTable.id],
  }),
  resource: one(resourcesTable, {
    fields: [conceptResourcesTable.resourceId],
    references: [resourcesTable.id],
  }),
}));

export const insertConceptResourceSchema = createInsertSchema(conceptResourcesTable).omit({ id: true });
export type InsertConceptResource = z.infer<typeof insertConceptResourceSchema>;
export type ConceptResource = typeof conceptResourcesTable.$inferSelect;
