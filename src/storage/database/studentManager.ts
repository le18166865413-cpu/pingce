import { eq, desc } from 'drizzle-orm';
import { getDb } from 'coze-coding-dev-sdk';
import { studentInfo } from './shared/schema';

export interface StudentInfo {
  id: string;
  name: string | null;
  grade: string;
  subject: string | null;
  province: string | null;
  city: string | null;
  school: string | null;
  recentScore: number | null;
  scoreType: string | null;
  createdAt: string;
}

export class StudentManager {
  /**
   * 创建或更新学生信息
   */
  async upsertStudentInfo(data: {
    name?: string;
    grade: string;
    subject?: string;
    province?: string;
    city?: string;
    school?: string;
    recentScore?: number;
    scoreType?: string;
  }): Promise<StudentInfo> {
    const db = await getDb();
    
    // 尝试查找最近的学生信息（同年级）
    const [existing] = await db.select()
      .from(studentInfo)
      .where(eq(studentInfo.grade, data.grade))
      .orderBy(desc(studentInfo.createdAt))
      .limit(1);
    
    if (existing && data.name && data.school) {
      // 如果提供了完整的姓名和学校，更新记录
      const [updated] = await db.update(studentInfo)
        .set(data)
        .where(eq(studentInfo.id, existing.id))
        .returning();
      return updated;
    } else {
      // 否则创建新记录
      const [created] = await db.insert(studentInfo).values({
        ...data,
        id: crypto.randomUUID(),
      }).returning();
      return created;
    }
  }
  
  /**
   * 根据 ID 获取学生信息
   */
  async getStudentById(id: string): Promise<StudentInfo | null> {
    const db = await getDb();
    const [student] = await db.select().from(studentInfo).where(eq(studentInfo.id, id));
    return student || null;
  }
  
  /**
   * 获取最新的学生信息
   */
  async getLatestStudent(): Promise<StudentInfo | null> {
    const db = await getDb();
    const [student] = await db.select()
      .from(studentInfo)
      .orderBy(desc(studentInfo.createdAt))
      .limit(1);
    return student || null;
  }
}

export const studentManager = new StudentManager();
