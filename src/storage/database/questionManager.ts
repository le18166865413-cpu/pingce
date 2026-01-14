import { eq, and, SQL, like, sql } from "drizzle-orm";
import { getDb } from "coze-coding-dev-sdk";
import { questions, insertQuestionSchema, updateQuestionSchema } from "./shared/schema";
import type { Question, InsertQuestion, UpdateQuestion } from "./shared/schema";

export class QuestionManager {
  async createQuestion(data: InsertQuestion): Promise<Question> {
    const db = await getDb();
    // 确保 score 是字符串类型（numeric 类型在 Drizzle 中是 string）
    const dataWithCoercedScore = {
      ...data,
      score: typeof data.score === 'number' ? String(data.score) : data.score,
    };
    const validated = insertQuestionSchema.parse(dataWithCoercedScore);
    const [question] = await db.insert(questions).values(validated).returning();
    return question;
  }

  async createBatchQuestions(dataArray: InsertQuestion[]): Promise<Question[]> {
    const db = await getDb();
    // 确保 score 是字符串类型（numeric 类型在 Drizzle 中是 string）
    const validatedArray = dataArray.map(data => {
      const dataWithCoercedScore = {
        ...data,
        score: typeof data.score === 'number' ? String(data.score) : data.score,
      };
      return insertQuestionSchema.parse(dataWithCoercedScore);
    });
    const result = await db.insert(questions).values(validatedArray).returning();
    return result;
  }

  async getQuestions(options: {
    skip?: number;
    limit?: number;
    filters?: Partial<Pick<Question, 'id' | 'category' | 'difficulty' | 'imageUrl'>>;
    search?: string;
  } = {}): Promise<Question[]> {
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

  async getQuestionById(id: string): Promise<Question | null> {
    const db = await getDb();
    const [question] = await db.select().from(questions).where(eq(questions.id, id));
    return question || null;
  }

  async updateQuestion(id: string, data: UpdateQuestion): Promise<Question | null> {
    const db = await getDb();
    const validated = updateQuestionSchema.parse(data);
    const [question] = await db
      .update(questions)
      .set({ ...validated, updatedAt: new Date() })
      .where(eq(questions.id, id))
      .returning();
    return question || null;
  }

  async deleteQuestion(id: string): Promise<boolean> {
    const db = await getDb();
    const result = await db.delete(questions).where(eq(questions.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async getQuestionsByImageUrl(imageUrl: string): Promise<Question[]> {
    const db = await getDb();
    return db.select().from(questions).where(eq(questions.imageUrl, imageUrl));
  }

  async getQuestionCount(options: {
    filters?: Partial<Pick<Question, 'category' | 'difficulty'>>;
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

    const [result] = await db
      .select({ count: sql<number>`count(*)` })
      .from(questions)
      .where(conditions.length > 0 ? and(...conditions) : undefined);

    return result?.count || 0;
  }
}

export const questionManager = new QuestionManager();
