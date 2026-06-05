import { pgTable, serial, text, integer, boolean, timestamp, unique } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { mcqsTable } from "./mcqs";

export const userMcqAnswersTable = pgTable(
  "user_mcq_answers",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    mcqId: integer("mcq_id")
      .notNull()
      .references(() => mcqsTable.id, { onDelete: "cascade" }),
    selectedOption: text("selected_option").notNull(),
    correct: boolean("correct").notNull(),
    answeredAt: timestamp("answered_at").defaultNow().notNull(),
  },
  (t) => [unique("uq_user_mcq").on(t.userId, t.mcqId)],
);

export const userMcqAnswersRelations = relations(userMcqAnswersTable, ({ one }) => ({
  user: one(usersTable, {
    fields: [userMcqAnswersTable.userId],
    references: [usersTable.id],
  }),
  mcq: one(mcqsTable, {
    fields: [userMcqAnswersTable.mcqId],
    references: [mcqsTable.id],
  }),
}));

export const insertUserMcqAnswerSchema = createInsertSchema(userMcqAnswersTable).omit({ id: true });
export type InsertUserMcqAnswer = z.infer<typeof insertUserMcqAnswerSchema>;
export type UserMcqAnswer = typeof userMcqAnswersTable.$inferSelect;
