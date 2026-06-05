import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { conceptsTable } from "./concepts";
import { mcqsTable } from "./mcqs";
import { conceptResourcesTable } from "./conceptResources";
import { reviewStatusEnum } from "./reviewStatus";

export { reviewStatusEnum } from "./reviewStatus";

export const conceptLevelsTable = pgTable("concept_levels", {
  id: serial("id").primaryKey(),
  conceptId: integer("concept_id")
    .notNull()
    .references(() => conceptsTable.id, { onDelete: "cascade" }),
  levelNumber: integer("level_number").notNull(),
  analogy: text("analogy").notNull(),
  bridge: text("bridge").notNull(),
  formalDefinition: text("formal_definition").notNull(),
  productExample: text("product_example").notNull(),
  isNewAtThisLevel: boolean("is_new_at_this_level").default(true).notNull(),
  pointsReward: integer("points_reward").default(10).notNull(),
  reviewStatus: reviewStatusEnum("review_status").default("approved").notNull(),
  reviewNote: text("review_note"),
  generatedAt: timestamp("generated_at"),
});

export const conceptLevelsRelations = relations(conceptLevelsTable, ({ one, many }) => ({
  concept: one(conceptsTable, {
    fields: [conceptLevelsTable.conceptId],
    references: [conceptsTable.id],
  }),
  mcqs: many(mcqsTable),
  conceptResources: many(conceptResourcesTable),
}));

export const insertConceptLevelSchema = createInsertSchema(conceptLevelsTable).omit({ id: true });
export type InsertConceptLevel = z.infer<typeof insertConceptLevelSchema>;
export type ConceptLevel = typeof conceptLevelsTable.$inferSelect;
