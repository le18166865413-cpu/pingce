import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { questions, eq } from '@/storage/database/shared/schema';
import { sql } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const subject = searchParams.get('subject');

    const db = await getDb();

    // 构建查询条件
    let query = db
      .select({
        category: questions.category,
        count: sql<number>`count(*)`.mapWith(Number),
      })
      .from(questions)
      .groupBy(questions.category);

    if (subject) {
      query = query.where(eq(questions.subject, subject));
    }

    const categories = await query;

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
