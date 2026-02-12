/**
 * 导出评测报告 API
 */

import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { assessmentRecords, assessmentAnswers } from '@/storage/database/shared/schema';
import { eq, desc } from 'drizzle-orm';

// GET /api/assessments/export - 导出评测报告为JSON
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const assessmentId = searchParams.get('assessmentId') || undefined;

    const db = await getDb();

    if (assessmentId) {
      // 导出单个评测报告
      const [record, answers] = await Promise.all([
        db.select().from(assessmentRecords).where(eq(assessmentRecords.id, assessmentId)).limit(1),
        db.select().from(assessmentAnswers).where(eq(assessmentAnswers.assessmentId, assessmentId)),
      ]);

      if (!record || record.length === 0) {
        return NextResponse.json(
          {
            success: false,
            error: '评测记录不存在',
          },
          { status: 404 }
        );
      }

      const exportData = {
        record: record[0],
        answers,
        exportDate: new Date().toISOString(),
      };

      const jsonContent = JSON.stringify(exportData, null, 2);
      const filename = `assessment_${assessmentId}_${new Date().toISOString().split('T')[0]}.json`;

      return new NextResponse(jsonContent, {
        headers: {
          'Content-Type': 'application/json',
          'Content-Disposition': `attachment; filename="${encodeURIComponent(filename)}"`,
        },
      });
    } else {
      // 导出所有评测报告
      const records = await db.select().from(assessmentRecords).orderBy(desc(assessmentRecords.createdAt));

      // 获取每个评测的答案
      const exportData = await Promise.all(
        records.map(async record => {
          const answers = await db.select().from(assessmentAnswers).where(eq(assessmentAnswers.assessmentId, record.id));
          return {
            record,
            answers,
          };
        })
      );

      const jsonContent = JSON.stringify(exportData, null, 2);
      const filename = `assessments_all_${new Date().toISOString().split('T')[0]}.json`;

      return new NextResponse(jsonContent, {
        headers: {
          'Content-Type': 'application/json',
          'Content-Disposition': `attachment; filename="${encodeURIComponent(filename)}"`,
        },
      });
    }
  } catch (error: any) {
    console.error('导出评测报告失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || '导出评测报告失败',
      },
      { status: 500 }
    );
  }
}
