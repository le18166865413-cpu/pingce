import { sql } from "drizzle-orm";
import {
  pgTable,
  text,
  varchar,
  timestamp,
  jsonb,
  integer,
  numeric,
  index,
} from "drizzle-orm/pg-core";
import { createSchemaFactory } from "drizzle-zod";
import { z } from "zod";

export const questions = pgTable(
  "questions",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    questionNumber: integer("question_number").notNull(),
    content: text("content").notNull(),
    options: jsonb("options").notNull(),
    difficulty: varchar("difficulty", { length: 10 }).notNull(),
    category: varchar("category", { length: 100 }).notNull(),
    score: numeric("score", { precision: 4, scale: 1 }).notNull(),
    correctAnswer: varchar("correct_answer", { length: 10 }),
    imageUrl: text("image_url"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => ({
    categoryIdx: index("questions_category_idx").on(table.category),
    difficultyIdx: index("questions_difficulty_idx").on(table.difficulty),
  })
);

// 使用 createSchemaFactory 配置 date coercion（处理前端 string → Date 转换）
const { createInsertSchema: createCoercedInsertSchema } = createSchemaFactory({
  coerce: { date: true },
});

// Zod schemas for validation
export const insertQuestionSchema = createCoercedInsertSchema(questions).pick({
  questionNumber: true,
  content: true,
  options: true,
  difficulty: true,
  category: true,
  score: true,
  correctAnswer: true,
  imageUrl: true,
});

export const updateQuestionSchema = createCoercedInsertSchema(questions)
  .pick({
    questionNumber: true,
    content: true,
    options: true,
    difficulty: true,
    category: true,
    score: true,
    correctAnswer: true,
    imageUrl: true,
  })
  .partial();

// TypeScript types
export type Question = typeof questions.$inferSelect;
export type InsertQuestion = z.infer<typeof insertQuestionSchema>;
export type UpdateQuestion = z.infer<typeof updateQuestionSchema>;




