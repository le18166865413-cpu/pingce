/**
 * 题库导入历史 API
 */

import { NextRequest, NextResponse } from 'next/server';
import { ImportHistoryManager } from '@/storage/database/importHistoryManager';

// GET /api/import-history - 获取导入历史
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const limit = parseInt(searchParams.get('limit') || '50');

    const history = await ImportHistoryManager.getImportHistory(limit);

    return NextResponse.json({
      success: true,
      data: history,
    });
  } catch (error: any) {
    console.error('获取导入历史失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || '获取导入历史失败',
      },
      { status: 500 }
    );
  }
}

// GET /api/import-history/stats - 获取导入统计
export async function GET_STATS(request: NextRequest) {
  try {
    const stats = await ImportHistoryManager.getImportStats();

    return NextResponse.json({
      success: true,
      data: stats,
    });
  } catch (error: any) {
    console.error('获取导入统计失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || '获取导入统计失败',
      },
      { status: 500 }
    );
  }
}
