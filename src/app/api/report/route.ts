import { NextRequest, NextResponse } from 'next/server';
import { assessmentManager } from '@/storage/database';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const assessmentId = searchParams.get('assessmentId');

    if (!assessmentId) {
      return NextResponse.json(
        { error: '缺少 assessmentId 参数' },
        { status: 400 }
      );
    }

    // 获取评测记录
    const assessment = await assessmentManager.getAssessmentById(assessmentId);
    if (!assessment) {
      return NextResponse.json(
        { error: '评测记录不存在' },
        { status: 404 }
      );
    }

    // 获取答题记录
    const answers = await assessmentManager.getAnswersByAssessmentId(assessmentId);

    // 获取学习计划
    const studyPlan = await assessmentManager.getStudyPlanByAssessmentId(assessmentId);

    return NextResponse.json({
      success: true,
      assessment,
      answers,
      studyPlan,
    });
  } catch (error) {
    console.error('获取报告失败:', error);
    return NextResponse.json(
      {
        error: '获取报告失败',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
