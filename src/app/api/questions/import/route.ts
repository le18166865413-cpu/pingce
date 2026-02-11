import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { questions } from '@/storage/database/shared/schema';

export async function POST(request: NextRequest) {
  try {
    const questionsData = await request.json();
    const db = await getDb();
    
    // 删除所有现有题目
    await db.execute('DELETE FROM questions');
    
    // 准备插入数据
    const questionsToInsert = questionsData.map((q: any) => ({
      questionNumber: q.questionNumber,
      content: q.content,
      options: q.options,
      difficulty: q.difficulty,
      category: q.category,
      score: q.score,
      correctAnswer: q.correctAnswer,
    }));
    
    // 批量插入新题目
    const result = await db.insert(questions).values(questionsToInsert).returning();
    
    return NextResponse.json({ 
      success: true, 
      count: result.length,
      message: `成功导入 ${result.length} 道题目`
    });
  } catch (error) {
    console.error('导入题目失败:', error);
    return NextResponse.json(
      { success: false, error: String(error) },
      { status: 500 }
    );
  }
}
