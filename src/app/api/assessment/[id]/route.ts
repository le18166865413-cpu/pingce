import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { assessmentRecords, assessmentAnswers } from '@/storage/database/shared/schema';
import { eq } from 'drizzle-orm';

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: assessmentId } = await params;

    const db = await getDb();

    // Check if assessment exists
    const existing = await db
      .select()
      .from(assessmentRecords)
      .where(eq(assessmentRecords.id, assessmentId))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json(
        { success: false, error: '评测记录不存在' },
        { status: 404 }
      );
    }

    // Delete related assessment answers first
    await db
      .delete(assessmentAnswers)
      .where(eq(assessmentAnswers.assessmentId, assessmentId));

    // Delete assessment record
    await db
      .delete(assessmentRecords)
      .where(eq(assessmentRecords.id, assessmentId));

    return NextResponse.json({
      success: true,
      message: '删除成功'
    });
  } catch (error) {
    console.error('删除评测记录失败:', error);
    return NextResponse.json(
      { success: false, error: '删除失败，请稍后重试' },
      { status: 500 }
    );
  }
}
