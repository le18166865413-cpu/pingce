import { NextRequest, NextResponse } from 'next/server';
import { studentManager } from '@/storage/database';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const student = await studentManager.upsertStudentInfo(body);
    
    return NextResponse.json({
      success: true,
      student,
    });
  } catch (error) {
    console.error('保存学生信息失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: '保存学生信息失败',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
