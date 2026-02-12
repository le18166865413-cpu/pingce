import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { assessmentRecords, studentInfo } from '@/storage/database/shared/schema';
import { eq, desc, sql } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const studentId = searchParams.get('studentId');
    const limit = parseInt(searchParams.get('limit') || '20');
    const offset = parseInt(searchParams.get('offset') || '0');

    const db = await getDb();

    // 如果指定了studentId，则筛选该学生的评测记录
    const conditions = studentId ? [eq(assessmentRecords.studentId, studentId)] : [];

    const query = db
      .select({
        assessment: assessmentRecords,
        student: studentInfo,
      })
      .from(assessmentRecords)
      .leftJoin(studentInfo, eq(assessmentRecords.studentId, studentInfo.id))
      .where(conditions.length > 0 ? eq(assessmentRecords.studentId, studentId as string) : undefined)
      .orderBy(desc(assessmentRecords.createdAt))
      .limit(limit)
      .offset(offset);

    const records = await query;

    // 获取总数
    const [countResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(assessmentRecords)
      .where(studentId ? eq(assessmentRecords.studentId, studentId) : undefined);

    return NextResponse.json({
      success: true,
      records,
      total: countResult?.count || 0,
      limit,
      offset,
    });
  } catch (error: any) {
    console.error('获取评测历史失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message,
        details: error.toString()
      },
      { status: 500 }
    );
  }
}
