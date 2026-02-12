/**
 * 批量删除题目 API
 */

import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { questions } from '@/storage/database/shared/schema';
import { inArray } from 'drizzle-orm';

export async function DELETE(request: NextRequest) {
  try {
    const { questionIds } = await request.json();

    if (!Array.isArray(questionIds) || questionIds.length === 0) {
      return NextResponse.json(
        { success: false, error: '请提供要删除的题目ID数组' },
        { status: 400 }
      );
    }

    if (questionIds.length > 100) {
      return NextResponse.json(
        { success: false, error: '一次最多删除100道题目' },
        { status: 400 }
      );
    }

    const db = await getDb();

    // 先查询存在的题目
    const existingQuestions = await db
      .select({ id: questions.id })
      .from(questions)
      .where(inArray(questions.id, questionIds));

    const existingIds = existingQuestions.map(q => q.id);

    if (existingIds.length === 0) {
      return NextResponse.json({
        success: true,
        message: '没有找到要删除的题目',
        deleted: 0,
        notFound: questionIds.length,
      });
    }

    // 批量删除
    const result = await db
      .delete(questions)
      .where(inArray(questions.id, existingIds));

    return NextResponse.json({
      success: true,
      message: `成功删除 ${existingIds.length} 道题目`,
      deleted: existingIds.length,
      notFound: questionIds.length - existingIds.length,
    });
  } catch (error: any) {
    console.error('批量删除题目失败:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
