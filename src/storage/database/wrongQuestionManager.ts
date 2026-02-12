/**
 * 错题本和收藏题管理器
 */

import { eq, and, desc, or, sql, count } from 'drizzle-orm';
import { getDb } from 'coze-coding-dev-sdk';
import { wrongQuestions, favoriteQuestions } from './shared/schema';

export type WrongQuestion = {
  id: string;
  studentId?: string;
  questionId: string;
  subject: string;
  category: string;
  difficulty: string;
  wrongCount: number;
  lastWrongAt: string;
  resolvedAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
};

export type FavoriteQuestion = {
  id: string;
  studentId?: string;
  questionId: string;
  subject: string;
  category: string;
  difficulty: string;
  notes?: string;
  createdAt: string;
};

export class WrongQuestionManager {
  /**
   * 添加错题
   */
  static async addWrongQuestion(
    questionId: string,
    subject: string,
    category: string,
    difficulty: string,
    notes?: string
  ): Promise<WrongQuestion> {
    const db = await getDb();

    // 检查是否已存在未解决的错题
    const existing = await db
      .select()
      .from(wrongQuestions)
      .where(
        and(
          eq(wrongQuestions.questionId, questionId),
          sql`${wrongQuestions.resolvedAt} IS NULL`
        )
      )
      .limit(1);

    if (existing.length > 0) {
      // 更新错误次数和最后错误时间
      const updated = await db
        .update(wrongQuestions)
        .set({
          wrongCount: sql`${wrongQuestions.wrongCount} + 1`,
          lastWrongAt: new Date().toISOString(),
          notes: notes ? notes : sql`COALESCE(${notes}, ${wrongQuestions.notes})`,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(wrongQuestions.questionId, questionId))
        .returning();

      return updated[0] as WrongQuestion;
    }

    // 插入新错题
    const id = crypto.randomUUID();
    await db.insert(wrongQuestions).values({
      id,
      studentId: null,
      questionId,
      subject,
      category,
      difficulty,
      wrongCount: 1,
      lastWrongAt: new Date().toISOString(),
      notes,
      createdAt: new Date().toISOString(),
    });

    return {
      id,
      questionId,
      subject,
      category,
      difficulty,
      wrongCount: 1,
      lastWrongAt: new Date().toISOString(),
      notes,
      createdAt: new Date().toISOString(),
    };
  }

  /**
   * 标记错题为已解决
   */
  static async resolveWrongQuestion(questionId: string): Promise<boolean> {
    const db = await getDb();

    const result = await db
      .update(wrongQuestions)
      .set({
        resolvedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })
      .where(
        and(
          eq(wrongQuestions.questionId, questionId),
          sql`${wrongQuestions.resolvedAt} IS NULL`
        )
      );

    return result.rowCount > 0;
  }

  /**
   * 获取所有未解决的错题
   */
  static async getWrongQuestions(filters?: {
    subject?: string;
    category?: string;
  }): Promise<WrongQuestion[]> {
    const db = await getDb();

    const conditions = [sql`${wrongQuestions.resolvedAt} IS NULL`];

    if (filters?.subject) {
      conditions.push(eq(wrongQuestions.subject, filters.subject));
    }

    if (filters?.category) {
      conditions.push(eq(wrongQuestions.category, filters.category));
    }

    const result = await db
      .select()
      .from(wrongQuestions)
      .where(and(...conditions))
      .orderBy(desc(wrongQuestions.lastWrongAt));

    return result as WrongQuestion[];
  }

  /**
   * 获取错题统计
   */
  static async getWrongQuestionStats(filters?: {
    subject?: string;
  }): Promise<{
    totalWrong: number;
    bySubject: Record<string, number>;
    byDifficulty: Record<string, number>;
    byCategory: Record<string, number>;
  }> {
    const db = await getDb();

    let baseConditions = [sql`${wrongQuestions.resolvedAt} IS NULL`];
    if (filters?.subject) {
      baseConditions.push(eq(wrongQuestions.subject, filters.subject));
    }

    // 总错题数
    const totalResult = await db
      .select({ count: count() })
      .from(wrongQuestions)
      .where(and(...baseConditions));
    const totalWrong = Number(totalResult[0].count);

    // 按科目统计
    const subjectResult = await db
      .select({
        subject: wrongQuestions.subject,
        count: count(),
      })
      .from(wrongQuestions)
      .where(and([sql`${wrongQuestions.resolvedAt} IS NULL`]))
      .groupBy(wrongQuestions.subject);

    const bySubject: Record<string, number> = {};
    subjectResult.forEach(row => {
      bySubject[row.subject] = Number(row.count);
    });

    // 按难度统计
    const difficultyResult = await db
      .select({
        difficulty: wrongQuestions.difficulty,
        count: count(),
      })
      .from(wrongQuestions)
      .where(and([sql`${wrongQuestions.resolvedAt} IS NULL`]))
      .groupBy(wrongQuestions.difficulty);

    const byDifficulty: Record<string, number> = {};
    difficultyResult.forEach(row => {
      byDifficulty[row.difficulty] = Number(row.count);
    });

    // 按分类统计
    const categoryResult = await db
      .select({
        category: wrongQuestions.category,
        count: count(),
      })
      .from(wrongQuestions)
      .where(and([sql`${wrongQuestions.resolvedAt} IS NULL`]))
      .groupBy(wrongQuestions.category)
      .orderBy(desc(count()))
      .limit(10);

    const byCategory: Record<string, number> = {};
    categoryResult.forEach(row => {
      byCategory[row.category] = Number(row.count);
    });

    return {
      totalWrong,
      bySubject,
      byDifficulty,
      byCategory,
    };
  }

  /**
   * 添加收藏题
   */
  static async addFavoriteQuestion(
    questionId: string,
    subject: string,
    category: string,
    difficulty: string,
    notes?: string
  ): Promise<FavoriteQuestion> {
    const db = await getDb();

    // 检查是否已收藏
    const existing = await db
      .select()
      .from(favoriteQuestions)
      .where(eq(favoriteQuestions.questionId, questionId))
      .limit(1);

    if (existing.length > 0) {
      throw new Error('该题目已收藏');
    }

    const id = crypto.randomUUID();
    await db.insert(favoriteQuestions).values({
      id,
      studentId: null,
      questionId,
      subject,
      category,
      difficulty,
      notes,
      createdAt: new Date().toISOString(),
    });

    return {
      id,
      questionId,
      subject,
      category,
      difficulty,
      notes,
      createdAt: new Date().toISOString(),
    };
  }

  /**
   * 取消收藏题
   */
  static async removeFavoriteQuestion(questionId: string): Promise<boolean> {
    const db = await getDb();

    const result = await db
      .delete(favoriteQuestions)
      .where(eq(favoriteQuestions.questionId, questionId));

    return result.rowCount > 0;
  }

  /**
   * 获取收藏题列表
   */
  static async getFavoriteQuestions(filters?: {
    subject?: string;
    category?: string;
  }): Promise<FavoriteQuestion[]> {
    const db = await getDb();

    const conditions: any[] = [];

    if (filters?.subject) {
      conditions.push(eq(favoriteQuestions.subject, filters.subject));
    }

    if (filters?.category) {
      conditions.push(eq(favoriteQuestions.category, filters.category));
    }

    const result = await db
      .select()
      .from(favoriteQuestions)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(favoriteQuestions.createdAt));

    return result as FavoriteQuestion[];
  }

  /**
   * 检查题目是否已收藏
   */
  static async isQuestionFavorited(questionId: string): Promise<boolean> {
    const db = await getDb();

    const result = await db
      .select({ count: count() })
      .from(favoriteQuestions)
      .where(eq(favoriteQuestions.questionId, questionId));

    return Number(result[0].count) > 0;
  }
}
