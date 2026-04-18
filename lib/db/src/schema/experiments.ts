import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const experimentsTable = pgTable("experiments", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  difficulty: text("difficulty").notNull().default("Beginner"),
  expectedImpact: text("expected_impact").notNull().default("Medium"),
  timeToImplement: text("time_to_implement").notNull().default("1 week"),
  status: text("status").notNull().default("active"),
  aiReasoning: text("ai_reasoning"),
  startDate: timestamp("start_date", { withTimezone: true }).notNull().defaultNow(),
  endDate: timestamp("end_date", { withTimezone: true }),
  results: text("results"),
  learnings: text("learnings"),
});

export const insertExperimentSchema = createInsertSchema(experimentsTable).omit({ id: true });
export type InsertExperiment = z.infer<typeof insertExperimentSchema>;
export type Experiment = typeof experimentsTable.$inferSelect;
