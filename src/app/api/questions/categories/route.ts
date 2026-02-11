import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { eq, sql } from 'drizzle-orm';
import { questions } from '@/storage/database/shared/schema';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const subject = searchParams.get('subject');

    const db = await getDb();

    // 构建查询条件
    let result;

    if (subject) {
      result = await db
        .select({
          category: questions.category,
          count: sql<number>`count(*)`.mapWith(Number),
        })
        .from(questions)
        .where(eq(questions.subject, subject))
        .groupBy(questions.category);
    } else {
      result = await db
        .select({
          category: questions.category,
          count: sql<number>`count(*)`.mapWith(Number),
        })
        .from(questions)
        .groupBy(questions.category);
    }

    const categories = result;

    return NextResponse.json({
      success: true,
      subject,
      categories: categories.map(c => ({
        name: c.category,
        count: c.count,
      })),
    });
  } catch (error: any) {
    console.error('查询分类失败:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
