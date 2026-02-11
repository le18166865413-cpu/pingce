import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { questions } from '@/storage/database/shared/schema';

export async function POST(request: NextRequest) {
  try {
    const { questions: questionList } = await request.json();

    if (!Array.isArray(questionList)) {
      return NextResponse.json(
        { success: false, error: '题目数据必须是数组' },
        { status: 400 }
      );
    }

    const db = await getDb();
    // 批量插入题目
    const insertedQuestions = [];

    for (const q of questionList) {
      try {
        const questionData = {
          id: q.id || `gaokao-${Date.now()}-${Math.random()}`,
          questionNumber: q.questionNumber || 1,
          content: q.content,
          options: q.options,
          difficulty: q.difficulty,
          category: q.category,
          subject: q.subject || '数学',
          score: String(q.score || 5),
          correctAnswer: q.correctAnswer,
          imageUrl: q.imageUrl || null,
          year: q.year || null,
          province: q.province || null,
        };

        const inserted = await db.insert(questions).values(questionData).returning();
        insertedQuestions.push(inserted[0]);
      } catch (error: any) {
        // 如果是重复ID错误，跳过
        if (error.code === '23505') {
          console.log(`题目 ${q.id} 已存在，跳过`);
          continue;
        }
        console.error(`插入题目 ${q.id} 失败:`, error);
      }
    }

    return NextResponse.json({
      success: true,
      message: `成功导入 ${insertedQuestions.length} 道题目`,
      inserted: insertedQuestions.length,
      total: questionList.length,
    });
  } catch (error: any) {
    console.error('批量导入题目失败:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
