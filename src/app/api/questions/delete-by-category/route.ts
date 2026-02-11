import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { questions } from '@/storage/database/shared/schema';
import { eq, and, sql } from 'drizzle-orm';

export async function POST(request: NextRequest) {
  try {
    const { category, subject } = await request.json();

    if (!category) {
      return NextResponse.json(
        { success: false, error: '必须指定要删除的分类' },
        { status: 400 }
      );
    }

    const db = await getDb();

    // 构建删除条件
    const conditions = [eq(questions.category, category)];

    if (subject) {
      conditions.push(eq(questions.subject, subject));
    }

    // 删除题目
    const result = await db
      .delete(questions)
      .where(and(...conditions))
      .returning();

    return NextResponse.json({
      success: true,
      message: `成功删除 ${result.length} 道题目`,
      deleted: result.length,
      category,
    });
  } catch (error: any) {
    console.error('删除题目失败:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
