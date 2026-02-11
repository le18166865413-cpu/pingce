import { sql } from "drizzle-orm";
import { pgTable, index, varchar, integer, text, jsonb, numeric, timestamp, boolean } from "drizzle-orm/pg-core"



export const questions = pgTable("questions", {
	id: varchar({ length: 36 }).default(sql`gen_random_uuid()`).primaryKey().notNull(),
	questionNumber: integer("question_number").notNull(),
	content: text().notNull(),
	options: jsonb().notNull(),
	difficulty: varchar({ length: 10 }).notNull(),
	category: varchar({ length: 100 }).notNull(),
	subject: varchar({ length: 20 }).notNull().default("数学"),
	score: numeric({ precision: 4, scale:  1 }).notNull(),
	correctAnswer: varchar("correct_answer", { length: 10 }),
	imageUrl: text("image_url"),
	year: integer("year"),
	province: varchar({ length: 50 }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	index("questions_category_idx").using("btree", table.category.asc().nullsLast().op("text_ops")),
	index("questions_difficulty_idx").using("btree", table.difficulty.asc().nullsLast().op("text_ops")),
	index("questions_subject_idx").using("btree", table.subject.asc().nullsLast().op("text_ops")),
]);

// 学生信息表
export const studentInfo = pgTable("student_info", {
	id: varchar({ length: 36 }).default(sql`gen_random_uuid()`).primaryKey().notNull(),
	name: varchar({ length: 50 }), // 姓名
	grade: varchar({ length: 20 }).notNull(), // 年级（高一、高二、高三）
	subject: varchar({ length: 50 }), // 科目
	province: varchar({ length: 50 }), // 省份
	city: varchar({ length: 50 }), // 城市
	school: varchar({ length: 100 }), // 学校
	recentScore: numeric({ precision: 5, scale: 1 }), // 最近一次考试成绩
	scoreType: varchar({ length: 20 }), // 成绩类型（期中、期末）
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
});

// 评测记录表
export const assessmentRecords = pgTable("assessment_records", {
	id: varchar({ length: 36 }).default(sql`gen_random_uuid()`).primaryKey().notNull(),
	studentId: varchar({ length: 36 }), // 关联学生信息
	mode: varchar({ length: 10 }).notNull(), // 60, 90, 120
	totalScore: numeric({ precision: 5, scale: 1 }).notNull(), // 总分
	earnedScore: numeric({ precision: 5, scale: 1 }).notNull(), // 得分
	correctCount: integer().notNull(), // 正确题数
	wrongCount: integer().notNull(), // 错误题数
	correctRate: numeric({ precision: 5, scale: 2 }).notNull(), // 正确率
	weakCategories: jsonb().notNull(), // 薄弱知识点
	strongCategories: jsonb().notNull(), // 强项知识点
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("assessment_records_mode_idx").using("btree", table.mode.asc().nullsLast().op("text_ops")),
	index("assessment_records_student_id_idx").using("btree", table.studentId.asc().nullsLast().op("text_ops")),
]);

// 评测答题记录表
export const assessmentAnswers = pgTable("assessment_answers", {
	id: varchar({ length: 36 }).default(sql`gen_random_uuid()`).primaryKey().notNull(),
	assessmentId: varchar({ length: 36 }).notNull(), // 关联评测记录
	questionId: varchar({ length: 36 }).notNull(), // 题目ID
	userAnswer: varchar({ length: 10 }), // 用户答案
	isCorrect: boolean().notNull(), // 是否正确
	category: varchar({ length: 100 }).notNull(), // 知识点
	difficulty: varchar({ length: 10 }).notNull(), // 难度
	score: numeric({ precision: 4, scale: 1 }).notNull(), // 题目分值
	earnedScore: numeric({ precision: 4, scale: 1 }).notNull(), // 得分
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("assessment_answers_assessment_id_idx").using("btree", table.assessmentId.asc().nullsLast().op("text_ops")),
	index("assessment_answers_category_idx").using("btree", table.category.asc().nullsLast().op("text_ops")),
]);

// 学习计划表
export const studyPlans = pgTable("study_plans", {
	id: varchar({ length: 36 }).default(sql`gen_random_uuid()`).primaryKey().notNull(),
	assessmentId: varchar({ length: 36 }).notNull(), // 关联评测记录
	daysToGaokao: integer().notNull(), // 距离高考天数
	totalStages: integer().notNull(), // 总阶段数
	currentStage: integer().notNull().default(1), // 当前阶段
	plans: jsonb().notNull(), // 详细计划 JSON
	progress: jsonb().notNull(), // 进度跟踪
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	index("study_plans_assessment_id_idx").using("btree", table.assessmentId.asc().nullsLast().op("text_ops")),
]);

// 导出表类型
export type Question = typeof questions.$inferSelect;
export type AssessmentRecord = typeof assessmentRecords.$inferSelect;
export type AssessmentAnswer = typeof assessmentAnswers.$inferSelect;
export type StudyPlan = typeof studyPlans.$inferSelect;
