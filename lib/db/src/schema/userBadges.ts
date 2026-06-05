import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { badgesTable } from "./badges";

export const userBadgesTable = pgTable("user_badges", {
  id: serial("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  badgeId: integer("badge_id")
    .notNull()
    .references(() => badgesTable.id, { onDelete: "cascade" }),
  awardedAt: timestamp("awarded_at").defaultNow().notNull(),
});

export const userBadgesRelations = relations(userBadgesTable, ({ one }) => ({
  user: one(usersTable, {
    fields: [userBadgesTable.userId],
    references: [usersTable.id],
  }),
  badge: one(badgesTable, {
    fields: [userBadgesTable.badgeId],
    references: [badgesTable.id],
  }),
}));

export const insertUserBadgeSchema = createInsertSchema(userBadgesTable).omit({ id: true });
export type InsertUserBadge = z.infer<typeof insertUserBadgeSchema>;
export type UserBadge = typeof userBadgesTable.$inferSelect;
