/**
 * 错题统计 API
 */

import { NextRequest, NextResponse } from 'next/server';
import { WrongQuestionManager } from '@/storage/database/wrongQuestionManager';

// GET /api/wrong-questions/stats - 获取错题统计
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const subject = searchParams.get('subject') || undefined;

    const stats = await WrongQuestionManager.getWrongQuestionStats({
      subject,
    });

    return NextResponse.json({
      success: true,
      data: stats,
    });
  } catch (error: any) {
    console.error('获取错题统计失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || '获取错题统计失败',
      },
      { status: 500 }
    );
  }
}
