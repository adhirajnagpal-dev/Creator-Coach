import { pgTable, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const followerLogsTable = pgTable("follower_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  count: integer("count").notNull(),
  date: timestamp("date", { withTimezone: true }).notNull().defaultNow(),
});

export const insertFollowerLogSchema = createInsertSchema(followerLogsTable).omit({ id: true });
export type InsertFollowerLog = z.infer<typeof insertFollowerLogSchema>;
export type FollowerLog = typeof followerLogsTable.$inferSelect;
