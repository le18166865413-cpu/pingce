/**
 * 导入统计 API
 */

import { NextRequest, NextResponse } from 'next/server';
import { ImportHistoryManager } from '@/storage/database/importHistoryManager';

export async function GET(request: NextRequest) {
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
