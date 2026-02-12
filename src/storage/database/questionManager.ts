import { eq, and, SQL, sql } from "drizzle-orm";
import { getDb } from "coze-coding-dev-sdk";
import { questions } from "./shared/schema";

export class QuestionManager {
  async createQuestion(data: any): Promise<any> {
    const db = await getDb();
    const dataWithCoercedScore = {
      ...data,
      id: data.id || crypto.randomUUID(),
      score: typeof data.score === 'number' ? String(data.score) : data.score,
    };
    const [question] = await db.insert(questions).values(dataWithCoercedScore).returning();
    return question;
  }

  async createBatchQuestions(dataArray: any[]): Promise<any[]> {
    const db = await getDb();
    const validatedArray = dataArray.map(data => ({
      ...data,
      id: data.id || crypto.randomUUID(),
      score: typeof data.score === 'number' ? String(data.score) : data.score,
    }));
    const result = await db.insert(questions).values(validatedArray).returning();
    return result;
  }

  async getQuestions(options: {
    skip?: number;
    limit?: number;
    filters?: any;
    search?: string;
  } = {}): Promise<any[]> {
    const { skip = 0, limit = 100, filters = {}, search } = options;
    const db = await getDb();

    const conditions: SQL[] = [];

    if (filters.id !== undefined) {
      conditions.push(eq(questions.id, filters.id));
    }
    if (filters.category !== undefined) {
      conditions.push(eq(questions.category, filters.category));
    }
    if (filters.difficulty !== undefined) {
      conditions.push(eq(questions.difficulty, filters.difficulty));
    }
    if (filters.subject !== undefined) {
      conditions.push(eq(questions.subject, filters.subject));
    }
    if (filters.questionTag !== undefined) {
      conditions.push(eq(questions.questionTag, filters.questionTag));
    }
    if (filters.imageUrl !== undefined && filters.imageUrl !== null) {
      conditions.push(eq(questions.imageUrl, filters.imageUrl));
    }

    if (search) {
      conditions.push(
        sql`${questions.content} ILIKE ${`%${search}%`} OR ${questions.category} ILIKE ${`%${search}%`}`
      );
    }

    const query = db.select().from(questions).limit(limit).offset(skip);
    return conditions.length > 0 ? query.where(and(...conditions)) : query;
  }

  async getQuestionById(id: string): Promise<any | null> {
    const db = await getDb();
    const [question] = await db.select().from(questions).where(eq(questions.id, id));
    return question || null;
  }

  async updateQuestion(id: string, data: any): Promise<any | null> {
    const db = await getDb();
    const dataWithCoercedScore = {
      ...data,
      score: typeof data.score === 'number' ? String(data.score) : data.score,
      updatedAt: new Date().toISOString(),
    };
    const [question] = await db
      .update(questions)
      .set(dataWithCoercedScore)
      .where(eq(questions.id, id))
      .returning();
    return question || null;
  }

  async deleteQuestion(id: string): Promise<boolean> {
    const db = await getDb();
    const result = await db.delete(questions).where(eq(questions.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async getQuestionsByImageUrl(imageUrl: string): Promise<any[]> {
    const db = await getDb();
    return db.select().from(questions).where(eq(questions.imageUrl, imageUrl));
  }

  async getQuestionCount(options: {
    filters?: any;
  } = {}): Promise<number> {
    const db = await getDb();
    const { filters = {} } = options;

    const conditions: SQL[] = [];
    if (filters.category !== undefined) {
      conditions.push(eq(questions.category, filters.category));
    }
    if (filters.difficulty !== undefined) {
      conditions.push(eq(questions.difficulty, filters.difficulty));
    }
    if (filters.subject !== undefined) {
      conditions.push(eq(questions.subject, filters.subject));
    }

    const [result] = await db
      .select({ count: sql<number>`count(*)` })
      .from(questions)
      .where(conditions.length > 0 ? and(...conditions) : undefined);

    return result?.count || 0;
  }

  async getQuestionsBySubject(subject: string): Promise<any[]> {
    const db = await getDb();
    return db.select().from(questions).where(eq(questions.subject, subject));
  }
}

export const questionManager = new QuestionManager();
