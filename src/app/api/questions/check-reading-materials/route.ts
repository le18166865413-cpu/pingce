import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { questions } from '@/storage/database/shared/schema';
import { eq } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const db = await getDb();

    // 获取所有英语题目
    const allEnglishQuestions = await db
      .select()
      .from(questions)
      .where(eq(questions.subject, '英语'));

    // 统计有阅读材料和没有阅读材料的题目数量
    let withMaterial = 0;
    let withoutMaterial = 0;
    const categories: Record<string, { withMaterial: number; withoutMaterial: number }> = {};

    for (const question of allEnglishQuestions) {
      const category = question.category || '未分类';

      if (!categories[category]) {
        categories[category] = { withMaterial: 0, withoutMaterial: 0 };
      }

      if (question.readingMaterial) {
        withMaterial++;
        categories[category].withMaterial++;
      } else {
        withoutMaterial++;
        categories[category].withoutMaterial++;
      }
    }

    return NextResponse.json({
      success: true,
      message: '英语题目阅读材料统计',
      summary: {
        total: allEnglishQuestions.length,
        withMaterial,
        withoutMaterial,
        coverageRate: ((withMaterial / allEnglishQuestions.length) * 100).toFixed(2) + '%'
      },
      byCategory: categories
    });
  } catch (error: any) {
    console.error('统计失败:', error);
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
