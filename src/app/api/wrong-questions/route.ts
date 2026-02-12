/**
 * 错题本 API
 */

import { NextRequest, NextResponse } from 'next/server';
import { WrongQuestionManager } from '@/storage/database/wrongQuestionManager';

// GET /api/wrong-questions - 获取错题列表
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const subject = searchParams.get('subject') || undefined;
    const category = searchParams.get('category') || undefined;

    const wrongQuestions = await WrongQuestionManager.getWrongQuestions({
      subject,
      category,
    });

    return NextResponse.json({
      success: true,
      data: wrongQuestions,
    });
  } catch (error: any) {
    console.error('获取错题列表失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || '获取错题列表失败',
      },
      { status: 500 }
    );
  }
}

// POST /api/wrong-questions - 添加错题
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { questionId, subject, category, difficulty, notes } = body;

    if (!questionId || !subject || !category || !difficulty) {
      return NextResponse.json(
        {
          success: false,
          error: '缺少必要参数: questionId, subject, category, difficulty',
        },
        { status: 400 }
      );
    }

    const wrongQuestion = await WrongQuestionManager.addWrongQuestion(
      questionId,
      subject,
      category,
      difficulty,
      notes
    );

    return NextResponse.json({
      success: true,
      data: wrongQuestion,
    });
  } catch (error: any) {
    console.error('添加错题失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || '添加错题失败',
      },
      { status: 500 }
    );
  }
}

// PUT /api/wrong-questions - 标记错题为已解决
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { questionId } = body;

    if (!questionId) {
      return NextResponse.json(
        {
          success: false,
          error: '缺少必要参数: questionId',
        },
        { status: 400 }
      );
    }

    const success = await WrongQuestionManager.resolveWrongQuestion(questionId);

    return NextResponse.json({
      success,
      message: success ? '错题已标记为已解决' : '未找到该错题',
    });
  } catch (error: any) {
    console.error('标记错题失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || '标记错题失败',
      },
      { status: 500 }
    );
  }
}
