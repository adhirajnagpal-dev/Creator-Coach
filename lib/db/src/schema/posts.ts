import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const postsTable = pgTable("posts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  platform: text("platform").notNull(),
  type: text("type").notNull(),
  postedAt: timestamp("posted_at", { withTimezone: true }).notNull(),
  reach: integer("reach"),
  likes: integer("likes"),
  comments: integer("comments"),
  saves: integer("saves"),
  shares: integer("shares"),
  url: text("url"),
});

export const insertPostSchema = createInsertSchema(postsTable).omit({ id: true });
export type InsertPost = z.infer<typeof insertPostSchema>;
export type Post = typeof postsTable.$inferSelect;
