import { eq, and, SQL, desc } from 'drizzle-orm';
import { getDb } from 'coze-coding-dev-sdk';
import { assessmentRecords, assessmentAnswers, studyPlans, questions, studentInfo } from './shared/schema';
import { studentManager } from './studentManager';

export interface AssessmentRecord {
  id: string;
  studentId: string | null;
  mode: string;
  totalScore: string;
  earnedScore: string;
  correctCount: number;
  wrongCount: number;
  correctRate: string;
  weakCategories: string[];
  strongCategories: string[];
  createdAt: string;
}

export interface AssessmentAnswer {
  id: string;
  assessmentId: string;
  questionId: string;
  userAnswer: string | null;
  isCorrect: boolean;
  category: string;
  difficulty: string;
  score: string;
  earnedScore: string;
  questionTag?: string;
  createdAt: string;
}

export interface StudyPlan {
  id: string;
  assessmentId: string;
  daysToGaokao: number;
  totalStages: number;
  currentStage: number;
  plans: any;
  progress: any;
  createdAt: string;
  updatedAt: string | null;
}

export class AssessmentManager {
  /**
   * 创建评测记录
   */
  async createAssessment(data: {
    studentId?: string;
    mode: string;
    totalScore: number;
    earnedScore: number;
    correctCount: number;
    wrongCount: number;
    correctRate: number;
    weakCategories: string[];
    strongCategories: string[];
  }): Promise<AssessmentRecord> {
    const db = await getDb();
    const insertData: any = {
      id: crypto.randomUUID(),
      mode: data.mode,
      totalScore: data.totalScore,
      earnedScore: data.earnedScore,
      correctCount: data.correctCount,
      wrongCount: data.wrongCount,
      correctRate: data.correctRate,
      weakCategories: data.weakCategories,
      strongCategories: data.strongCategories,
    };
    
    if (data.studentId) {
      insertData.studentId = data.studentId;
    }
    
    const [record] = await db.insert(assessmentRecords).values(insertData).returning();

    // 类型转换
    return {
      ...record,
      weakCategories: record.weakCategories as string[],
      strongCategories: record.strongCategories as string[],
      createdAt: record.createdAt || new Date().toISOString(),
    };
  }

  /**
   * 批量创建答题记录
   */
  async createAnswers(answers: Array<{
    assessmentId: string;
    questionId: string;
    userAnswer: string | null;
    isCorrect: boolean;
    category: string;
    difficulty: string;
    score: number;
    earnedScore: number;
  }>): Promise<AssessmentAnswer[]> {
    const db = await getDb();
    // 为每个答案生成ID，并将分数转换为字符串
    const answersWithIds = answers.map(answer => ({
      id: crypto.randomUUID(),
      assessmentId: answer.assessmentId,
      questionId: answer.questionId,
      userAnswer: answer.userAnswer,
      isCorrect: answer.isCorrect,
      category: answer.category,
      difficulty: answer.difficulty,
      score: answer.score.toString(),
      earnedScore: answer.earnedScore.toString(),
    }));
    const result = await db.insert(assessmentAnswers).values(answersWithIds).returning();
    // 类型转换：处理可能的 null 值
    return result.map(r => ({
      ...r,
      createdAt: r.createdAt || new Date().toISOString(),
    }));
  }

  /**
   * 获取评测详情
   */
  async getAssessmentById(id: string): Promise<AssessmentRecord | null> {
    const db = await getDb();
    const [record] = await db.select().from(assessmentRecords).where(eq(assessmentRecords.id, id));
    if (!record) return null;

    // 类型转换：unknown -> string[]
    return {
      ...record,
      weakCategories: record.weakCategories as string[],
      strongCategories: record.strongCategories as string[],
      createdAt: record.createdAt || new Date().toISOString(),
    };
  }

  /**
   * 获取评测的答题记录（包含题目标签）
   */
  async getAnswersByAssessmentId(assessmentId: string): Promise<AssessmentAnswer[]> {
    const db = await getDb();
    const answers = await db
      .select({
        id: assessmentAnswers.id,
        assessmentId: assessmentAnswers.assessmentId,
        questionId: assessmentAnswers.questionId,
        userAnswer: assessmentAnswers.userAnswer,
        isCorrect: assessmentAnswers.isCorrect,
        category: assessmentAnswers.category,
        difficulty: assessmentAnswers.difficulty,
        score: assessmentAnswers.score,
        earnedScore: assessmentAnswers.earnedScore,
        createdAt: assessmentAnswers.createdAt,
        questionTag: questions.questionTag,
      })
      .from(assessmentAnswers)
      .leftJoin(questions, eq(assessmentAnswers.questionId, questions.id))
      .where(eq(assessmentAnswers.assessmentId, assessmentId));

    // 类型转换：处理可能的 null 值
    return answers.map(r => ({
      id: r.id,
      assessmentId: r.assessmentId,
      questionId: r.questionId,
      userAnswer: r.userAnswer,
      isCorrect: r.isCorrect,
      category: r.category,
      difficulty: r.difficulty,
      score: r.score,
      earnedScore: r.earnedScore,
      questionTag: (r.questionTag as any) || 'practice',
      createdAt: r.createdAt || new Date().toISOString(),
    }));
  }

  /**
   * 获取最新的评测记录
   */
  async getLatestAssessment(): Promise<AssessmentRecord | null> {
    const db = await getDb();
    const [record] = await db.select()
      .from(assessmentRecords)
      .orderBy(desc(assessmentRecords.createdAt))
      .limit(1);
    if (!record) return null;

    // 类型转换：unknown -> string[]
    return {
      ...record,
      weakCategories: record.weakCategories as string[],
      strongCategories: record.strongCategories as string[],
      createdAt: record.createdAt || new Date().toISOString(),
    };
  }

  /**
   * 获取包含学生信息的评测详情
   */
  async getAssessmentWithStudentInfo(assessmentId: string): Promise<{
    assessment: AssessmentRecord;
    student: any;
  } | null> {
    const assessment = await this.getAssessmentById(assessmentId);
    if (!assessment) return null;

    let student = null;
    if (assessment.studentId) {
      student = await studentManager.getStudentById(assessment.studentId);
    }

    return {
      assessment,
      student,
    };
  }

  /**
   * 创建学习计划
   */
  async createStudyPlan(data: {
    assessmentId: string;
    daysToGaokao: number;
    totalStages: number;
    plans: any;
    progress: any;
  }): Promise<StudyPlan> {
    const db = await getDb();
    const [plan] = await db.insert(studyPlans).values({
      ...data,
      id: crypto.randomUUID(),
    }).returning();
    // 类型转换：处理可能的 null 值
    return {
      ...plan,
      createdAt: plan.createdAt || new Date().toISOString(),
    };
  }

  /**
   * 获取学习计划
   */
  async getStudyPlanByAssessmentId(assessmentId: string): Promise<StudyPlan | null> {
    const db = await getDb();
    const [plan] = await db.select().from(studyPlans).where(eq(studyPlans.assessmentId, assessmentId));
    if (!plan) return null;
    // 类型转换：处理可能的 null 值
    return {
      ...plan,
      createdAt: plan.createdAt || new Date().toISOString(),
    };
  }

  /**
   * 更新学习计划进度
   */
  async updateStudyPlanProgress(
    id: string,
    currentStage: number,
    progress: any
  ): Promise<StudyPlan | null> {
    const db = await getDb();
    const [plan] = await db.update(studyPlans)
      .set({
        currentStage,
        progress,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(studyPlans.id, id))
      .returning();
    if (!plan) return null;
    // 类型转换：处理可能的 null 值
    return {
      ...plan,
      createdAt: plan.createdAt || new Date().toISOString(),
    };
  }
}

export const assessmentManager = new AssessmentManager();
