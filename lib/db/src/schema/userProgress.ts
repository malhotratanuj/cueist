import { pgTable, serial, integer, text, timestamp, pgEnum, unique } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { conceptLevelsTable } from "./conceptLevels";

export const progressStateEnum = pgEnum("progress_state", ["in_progress", "completed"]);

export const userConceptProgressTable = pgTable(
  "user_concept_progress",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    conceptLevelId: integer("concept_level_id")
      .notNull()
      .references(() => conceptLevelsTable.id, { onDelete: "cascade" }),
    state: progressStateEnum("state").default("in_progress").notNull(),
    pointsEarned: integer("points_earned").default(0).notNull(),
    completedAt: timestamp("completed_at"),
  },
  (t) => [unique("uq_user_concept_level").on(t.userId, t.conceptLevelId)],
);

export const userConceptProgressRelations = relations(userConceptProgressTable, ({ one }) => ({
  user: one(usersTable, {
    fields: [userConceptProgressTable.userId],
    references: [usersTable.id],
  }),
  conceptLevel: one(conceptLevelsTable, {
    fields: [userConceptProgressTable.conceptLevelId],
    references: [conceptLevelsTable.id],
  }),
}));

export const insertUserConceptProgressSchema = createInsertSchema(userConceptProgressTable).omit({ id: true });
export type InsertUserConceptProgress = z.infer<typeof insertUserConceptProgressSchema>;
export type UserConceptProgress = typeof userConceptProgressTable.$inferSelect;
