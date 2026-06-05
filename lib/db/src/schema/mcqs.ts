import { pgTable, text, serial, integer, pgEnum } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { conceptLevelsTable } from "./conceptLevels";
import { reviewStatusEnum } from "./reviewStatus";

export const mcqOptionEnum = pgEnum("mcq_option", ["a", "b", "c", "d"]);

export const mcqsTable = pgTable("mcqs", {
  id: serial("id").primaryKey(),
  conceptLevelId: integer("concept_level_id")
    .notNull()
    .references(() => conceptLevelsTable.id, { onDelete: "cascade" }),
  question: text("question").notNull(),
  optionA: text("option_a").notNull(),
  optionB: text("option_b").notNull(),
  optionC: text("option_c").notNull(),
  optionD: text("option_d").notNull(),
  correctOption: mcqOptionEnum("correct_option").notNull(),
  explanation: text("explanation").notNull(),
  pointsReward: integer("points_reward").default(5).notNull(),
  displayOrder: integer("display_order").default(0).notNull(),
  reviewStatus: reviewStatusEnum("review_status").default("approved").notNull(),
  reviewNote: text("review_note"),
});

export const mcqsRelations = relations(mcqsTable, ({ one }) => ({
  conceptLevel: one(conceptLevelsTable, {
    fields: [mcqsTable.conceptLevelId],
    references: [conceptLevelsTable.id],
  }),
}));

export const insertMcqSchema = createInsertSchema(mcqsTable).omit({ id: true });
export type InsertMcq = z.infer<typeof insertMcqSchema>;
export type Mcq = typeof mcqsTable.$inferSelect;
