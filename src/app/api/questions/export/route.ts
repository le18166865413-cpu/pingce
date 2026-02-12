import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { questions } from '@/storage/database/shared/schema';
import { normalizeQuestions } from '@/lib/questionUtils';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const subject = searchParams.get('subject');
    const category = searchParams.get('category');
    const difficulty = searchParams.get('difficulty');

    const db = await getDb();

    // 构建查询条件
    const conditions: any[] = [];
    if (subject && subject !== 'all') {
      conditions.push({ subject });
    }
    if (category && category !== 'all') {
      conditions.push({ category });
    }
    if (difficulty && difficulty !== 'all') {
      conditions.push({ difficulty });
    }

    // 获取题目数据
    let query = db.select().from(questions);

    // TODO: 添加筛选条件（需要根据 drizzle-orm 的语法）
    // 目前先获取所有题目
    const allQuestions = await query;

    // 格式化导出数据
    const normalizedQuestions = normalizeQuestions(allQuestions);
    const exportData = normalizedQuestions.map((q: any) => ({
      id: q.id,
      questionNumber: q.questionNumber,
      content: q.content,
      options: q.options,
      difficulty: q.difficulty,
      category: q.category,
      subject: q.subject,
      score: parseFloat(q.score),
      correctAnswer: q.correctAnswer,
      imageUrl: q.imageUrl,
      year: q.year,
      province: q.province,
    }));

    // 生成 JSON 文件
    const jsonStr = JSON.stringify(exportData, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const filename = `questions-export-${Date.now()}.json`;

    return new NextResponse(blob, {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error: any) {
    console.error('导出题目失败:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
