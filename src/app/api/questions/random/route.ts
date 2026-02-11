import { NextRequest, NextResponse } from 'next/server';
import { questionManager } from '@/storage/database';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { easyCount = 25, mediumCount = 13, hardCount = 2, subject } = body;

    // 构建筛选条件
    const filters: { difficulty: string; subject?: string } = { difficulty: 'easy' };
    if (subject) {
      filters.subject = subject;
    }

    // 获取各难度的题目
    const [easyQuestions, mediumQuestions, hardQuestions] = await Promise.all([
      questionManager.getQuestions({
        filters: { ...filters, difficulty: 'easy' },
        limit: easyCount,
      }),
      questionManager.getQuestions({
        filters: { ...filters, difficulty: 'medium' },
        limit: mediumCount,
      }),
      questionManager.getQuestions({
        filters: { ...filters, difficulty: 'hard' },
        limit: hardCount,
      }),
    ]);

    // 如果题目不够，使用所有可用题目
    const questions = [
      ...easyQuestions.slice(0, easyCount),
      ...mediumQuestions.slice(0, mediumCount),
      ...hardQuestions.slice(0, hardCount),
    ];

    // 按难度排序，然后重新编号
    const sortedQuestions = questions
      .map((q, idx) => ({ ...q, questionNumber: idx + 1 }));

    return NextResponse.json({
      success: true,
      questions: sortedQuestions,
      total: sortedQuestions.length,
      subject,
    });
  } catch (error) {
    console.error('获取题目失败:', error);
    return NextResponse.json(
      {
        error: '获取题目失败',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
