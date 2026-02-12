/**
 * 导出题库 API
 */

import { NextRequest, NextResponse } from 'next/server';
import { QuestionManager } from '@/storage/database/questionManager';

// GET /api/questions/export - 导出题库为JSON
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const subject = searchParams.get('subject') || undefined;
    const category = searchParams.get('category') || undefined;
    const difficulty = searchParams.get('difficulty') || undefined;
    const tag = searchParams.get('tag') || undefined;

    const questionManager = new QuestionManager();
    const questions = await questionManager.getQuestions({
      skip: 0,
      limit: 10000,
      filters: {
        subject,
        category,
        difficulty,
        questionTag: tag as any,
      },
    });

    // 转换为导出格式
    const exportData = questions.map(q => ({
      id: q.id,
      questionNumber: q.questionNumber,
      subject: q.subject,
      category: q.category,
      difficulty: q.difficulty,
      score: Number(q.score),
      content: q.content,
      options: q.options,
      correctAnswer: q.correctAnswer,
      explanation: q.explanation,
      imageUrl: q.imageUrl,
      questionTag: q.questionTag,
      year: q.year,
      province: q.province,
      createdAt: q.createdAt,
    }));

    // 创建下载响应
    const jsonContent = JSON.stringify(exportData, null, 2);
    const filename = `questions_${subject || 'all'}_${new Date().toISOString().split('T')[0]}.json`;

    return new NextResponse(jsonContent, {
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="${encodeURIComponent(filename)}"`,
      },
    });
  } catch (error: any) {
    console.error('导出题库失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || '导出题库失败',
      },
      { status: 500 }
    );
  }
}
