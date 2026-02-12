import { pgTable, index, varchar, integer, text, jsonb, numeric, timestamp, boolean } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"



export const questions = pgTable("questions", {
	id: varchar({ length: 36 }).primaryKey().notNull(),
	questionNumber: integer("question_number").notNull(),
	content: text().notNull(),
	options: jsonb().notNull(),
	difficulty: varchar({ length: 10 }).notNull(),
	category: varchar({ length: 100 }).notNull(),
	subject: varchar({ length: 20 }).notNull().default("数学"),
	score: numeric({ precision: 4, scale:  1 }).notNull(),
	correctAnswer: varchar("correct_answer", { length: 10 }),
	imageUrl: text("image_url"),
	readingMaterial: text("reading_material"), // 阅读材料/文章内容
	passageId: varchar("passage_id", { length: 100 }), // 阅读理解文章ID
	year: integer(),
	province: varchar({ length: 50 }),
	questionType: varchar("question_type", { length: 20 }).default("single_choice").notNull(),
	questionTag: varchar("question_tag", { length: 20 }).default("practice").notNull(), // 真题(real)/模拟(simulation)/练习(practice)
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	index("questions_category_idx").using("btree", table.category.asc().nullsLast().op("text_ops")),
	index("questions_difficulty_idx").using("btree", table.difficulty.asc().nullsLast().op("text_ops")),
	index("questions_subject_idx").using("btree", table.subject.asc().nullsLast().op("text_ops")),
	index("questions_tag_idx").using("btree", table.questionTag.asc().nullsLast().op("text_ops")),
]);

export const assessmentAnswers = pgTable("assessment_answers", {
	id: varchar({ length: 36 }).primaryKey().notNull(),
	assessmentId: varchar({ length: 36 }).notNull(),
	questionId: varchar({ length: 36 }).notNull(),
	userAnswer: varchar({ length: 10 }),
	isCorrect: boolean().notNull(),
	category: varchar({ length: 100 }).notNull(),
	difficulty: varchar({ length: 10 }).notNull(),
	score: numeric({ precision: 4, scale:  1 }).notNull(),
	earnedScore: numeric({ precision: 4, scale:  1 }).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});

export const studyPlans = pgTable("study_plans", {
	id: varchar({ length: 36 }).primaryKey().notNull(),
	assessmentId: varchar({ length: 36 }).notNull(),
	daysToGaokao: integer().notNull(),
	totalStages: integer().notNull(),
	currentStage: integer().default(1).notNull(),
	plans: jsonb().notNull(),
	progress: jsonb().notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	index("study_plans_assessment_id_idx").using("btree", table.assessmentId.asc().nullsLast().op("text_ops")),
]);

export const assessmentRecords = pgTable("assessment_records", {
	id: varchar({ length: 36 }).primaryKey().notNull(),
	mode: varchar({ length: 30 }).notNull(),
	totalScore: numeric({ precision: 5, scale:  1 }).notNull(),
	earnedScore: numeric({ precision: 5, scale:  1 }).notNull(),
	correctCount: integer().notNull(),
	wrongCount: integer().notNull(),
	correctRate: numeric({ precision: 5, scale:  2 }).notNull(),
	weakCategories: jsonb().default([]).notNull(),
	strongCategories: jsonb().default([]).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
	studentId: varchar({ length: 36 }),
}, (table) => [
	index("assessment_records_mode_idx").using("btree", table.mode.asc().nullsLast().op("text_ops")),
	index("assessment_records_student_id_idx").using("btree", table.studentId.asc().nullsLast().op("text_ops")),
]);

export const studentInfo = pgTable("student_info", {
	id: varchar({ length: 36 }).primaryKey().notNull(),
	name: varchar({ length: 50 }),
	grade: varchar({ length: 20 }).notNull(),
	subject: varchar({ length: 50 }),
	province: varchar({ length: 50 }),
	city: varchar({ length: 50 }),
	school: varchar({ length: 100 }),
	recentScore: numeric({ precision: 5, scale:  1 }),
	scoreType: varchar({ length: 20 }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});

export const wrongQuestions = pgTable("wrong_questions", {
	id: varchar({ length: 36 }).primaryKey().notNull(),
	studentId: varchar("student_id", { length: 36 }),
	questionId: varchar("question_id", { length: 36 }).notNull(),
	subject: varchar({ length: 20 }).notNull(),
	category: varchar({ length: 100 }).notNull(),
	difficulty: varchar({ length: 10 }).notNull(),
	wrongCount: integer("wrong_count").notNull().default(1),
	lastWrongAt: timestamp("last_wrong_at", { withTimezone: true, mode: 'string' }).defaultNow(),
	resolvedAt: timestamp("resolved_at", { withTimezone: true, mode: 'string' }),
	notes: text(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	index("wrong_questions_student_id_idx").using("btree", table.studentId.asc().nullsLast().op("text_ops")),
	index("wrong_questions_subject_idx").using("btree", table.subject.asc().nullsLast().op("text_ops")),
	index("wrong_questions_category_idx").using("btree", table.category.asc().nullsLast().op("text_ops")),
]);

export const favoriteQuestions = pgTable("favorite_questions", {
	id: varchar({ length: 36 }).primaryKey().notNull(),
	studentId: varchar("student_id", { length: 36 }),
	questionId: varchar("question_id", { length: 36 }).notNull(),
	subject: varchar({ length: 20 }).notNull(),
	category: varchar({ length: 100 }).notNull(),
	difficulty: varchar({ length: 10 }).notNull(),
	notes: text(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("favorite_questions_student_id_idx").using("btree", table.studentId.asc().nullsLast().op("text_ops")),
	index("favorite_questions_subject_idx").using("btree", table.subject.asc().nullsLast().op("text_ops")),
]);

export const questionImportHistory = pgTable("question_import_history", {
	id: varchar({ length: 36 }).primaryKey().notNull(),
	importType: varchar("import_type", { length: 20 }).notNull(),
	totalQuestions: integer("total_questions").notNull(),
	insertedCount: integer("inserted_count").notNull(),
	skippedCount: integer("skipped_count").notNull().default(0),
	failedCount: integer("failed_count").notNull().default(0),
	fileName: varchar("file_name", { length: 255 }),
	source: varchar({ length: 50 }),
	notes: text(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("import_history_created_at_idx").using("btree", table.createdAt.desc().nullsLast().op("text_ops")),
	index("import_history_type_idx").using("btree", table.importType.asc().nullsLast().op("text_ops")),
]);
