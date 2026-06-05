import { pgEnum } from "drizzle-orm/pg-core";

export const reviewStatusEnum = pgEnum("review_status", ["pending_review", "approved", "rejected"]);
