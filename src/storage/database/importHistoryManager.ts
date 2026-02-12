/**
 * 题库导入历史管理器
 */

import { eq, desc } from 'drizzle-orm';
import { getDb } from 'coze-coding-dev-sdk';
import { questionImportHistory } from './shared/schema';

export type ImportHistory = {
  id: string;
  importType: string;
  totalQuestions: number;
  insertedCount: number;
  skippedCount: number;
  failedCount: number;
  fileName?: string;
  source?: string;
  notes?: string;
  createdAt: string;
};

export class ImportHistoryManager {
  /**
   * 记录导入历史
   */
  static async createImportRecord(data: {
    importType: string;
    totalQuestions: number;
    insertedCount: number;
    skippedCount?: number;
    failedCount?: number;
    fileName?: string;
    source?: string;
    notes?: string;
  }): Promise<ImportHistory> {
    const db = await getDb();

    const id = crypto.randomUUID();
    await db.insert(questionImportHistory).values({
      id,
      importType: data.importType,
      totalQuestions: data.totalQuestions,
      insertedCount: data.insertedCount,
      skippedCount: data.skippedCount || 0,
      failedCount: data.failedCount || 0,
      fileName: data.fileName || null,
      source: data.source || null,
      notes: data.notes || null,
      createdAt: new Date().toISOString(),
    });

    return {
      id,
      importType: data.importType,
      totalQuestions: data.totalQuestions,
      insertedCount: data.insertedCount,
      skippedCount: data.skippedCount || 0,
      failedCount: data.failedCount || 0,
      fileName: data.fileName,
      source: data.source,
      notes: data.notes,
      createdAt: new Date().toISOString(),
    };
  }

  /**
   * 获取导入历史记录
   */
  static async getImportHistory(limit: number = 50): Promise<ImportHistory[]> {
    const db = await getDb();

    const result = await db
      .select()
      .from(questionImportHistory)
      .orderBy(desc(questionImportHistory.createdAt))
      .limit(limit);

    return result as ImportHistory[];
  }

  /**
   * 获取导入统计
   */
  static async getImportStats(): Promise<{
    totalImports: number;
    totalQuestionsImported: number;
    totalQuestionsSkipped: number;
    totalQuestionsFailed: number;
    recentImports: ImportHistory[];
  }> {
    const db = await getDb();

    const [totalResult] = await db
      .select({ count: { total: questionImportHistory.totalQuestions, inserted: questionImportHistory.insertedCount, skipped: questionImportHistory.skippedCount, failed: questionImportHistory.failedCount } })
      .from(questionImportHistory);

    const recentImports = await this.getImportHistory(10);

    // 计算总数
    const totalImports = recentImports.length;
    const totalQuestionsImported = recentImports.reduce((sum, r) => sum + r.insertedCount, 0);
    const totalQuestionsSkipped = recentImports.reduce((sum, r) => sum + r.skippedCount, 0);
    const totalQuestionsFailed = recentImports.reduce((sum, r) => sum + r.failedCount, 0);

    return {
      totalImports,
      totalQuestionsImported,
      totalQuestionsSkipped,
      totalQuestionsFailed,
      recentImports,
    };
  }
}
