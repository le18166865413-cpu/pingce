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

    // 获取包含学生信息的评测数据
    const assessmentWithStudent = await assessmentManager.getAssessmentWithStudentInfo(assessmentId);
    if (!assessmentWithStudent) {
      return NextResponse.json(
        { error: '评测记录不存在' },
        { status: 404 }
      );
    }

    const { assessment, student } = assessmentWithStudent;

    // 获取答题记录
    const answers = await assessmentManager.getAnswersByAssessmentId(assessmentId);

    // 获取学习计划
    const studyPlan = await assessmentManager.getStudyPlanByAssessmentId(assessmentId);

    return NextResponse.json({
      success: true,
      assessment,
      student,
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
