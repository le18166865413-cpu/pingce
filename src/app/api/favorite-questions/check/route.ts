/**
 * 检查题目是否已收藏 API
 */

import { NextRequest, NextResponse } from 'next/server';
import { WrongQuestionManager } from '@/storage/database/wrongQuestionManager';

// GET /api/favorite-questions/check?questionId=xxx - 检查题目是否已收藏
export async function GET(request: NextRequest) {
  try {
    const questionId = request.nextUrl.searchParams.get('questionId');

    if (!questionId) {
      return NextResponse.json(
        {
          success: false,
          error: '缺少必要参数: questionId',
        },
        { status: 400 }
      );
    }

    const isFavorited = await WrongQuestionManager.isQuestionFavorited(
      questionId
    );

    return NextResponse.json({
      success: true,
      data: {
        questionId,
        isFavorited,
      },
    });
  } catch (error: any) {
    console.error('检查收藏状态失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || '检查收藏状态失败',
      },
      { status: 500 }
    );
  }
}
