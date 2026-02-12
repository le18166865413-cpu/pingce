/**
 * 收藏题 API
 */

import { NextRequest, NextResponse } from 'next/server';
import { WrongQuestionManager } from '@/storage/database/wrongQuestionManager';

// GET /api/favorite-questions - 获取收藏题列表
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const subject = searchParams.get('subject') || undefined;
    const category = searchParams.get('category') || undefined;

    const favoriteQuestions = await WrongQuestionManager.getFavoriteQuestions({
      subject,
      category,
    });

    return NextResponse.json({
      success: true,
      data: favoriteQuestions,
    });
  } catch (error: any) {
    console.error('获取收藏题列表失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || '获取收藏题列表失败',
      },
      { status: 500 }
    );
  }
}

// POST /api/favorite-questions - 添加收藏题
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

    const favoriteQuestion = await WrongQuestionManager.addFavoriteQuestion(
      questionId,
      subject,
      category,
      difficulty,
      notes
    );

    return NextResponse.json({
      success: true,
      data: favoriteQuestion,
    });
  } catch (error: any) {
    console.error('添加收藏题失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || '添加收藏题失败',
      },
      { status: 500 }
    );
  }
}

// DELETE /api/favorite-questions - 取消收藏题
export async function DELETE(request: NextRequest) {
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

    const success = await WrongQuestionManager.removeFavoriteQuestion(
      questionId
    );

    return NextResponse.json({
      success,
      message: success ? '已取消收藏' : '未找到该收藏题',
    });
  } catch (error: any) {
    console.error('取消收藏题失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || '取消收藏题失败',
      },
      { status: 500 }
    );
  }
}
