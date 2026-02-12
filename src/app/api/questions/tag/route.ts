import { NextRequest, NextResponse } from 'next/server';
import { questionManager } from '@/storage/database';
import { z } from 'zod';

// 验证Schema
const tagSchema = z.object({
  questionId: z.string(),
  tag: z.enum(['real', 'simulation', 'practice']),
});

/**
 * POST方法：设置题目标签
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // 验证输入
    const validatedData = tagSchema.parse(body);

    // 获取题目
    const question = await questionManager.getQuestionById(validatedData.questionId);

    if (!question) {
      return NextResponse.json(
        { error: '题目不存在' },
        { status: 404 }
      );
    }

    // 更新标签
    await questionManager.updateQuestion(validatedData.questionId, {
      questionTag: validatedData.tag,
    });

    return NextResponse.json({
      success: true,
      questionId: validatedData.questionId,
      tag: validatedData.tag,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '参数验证失败', details: error.issues },
        { status: 400 }
      );
    }

    console.error('设置标签失败:', error);
    return NextResponse.json(
      {
        error: '设置标签失败',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

/**
 * PUT方法：批量设置题目标签
 */
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { questionIds, tag } = body;

    // 验证输入
    if (!Array.isArray(questionIds) || questionIds.length === 0) {
      return NextResponse.json(
        { error: 'questionIds必须是非空数组' },
        { status: 400 }
      );
    }

    if (!['real', 'simulation', 'practice'].includes(tag)) {
      return NextResponse.json(
        { error: '标签必须是real、simulation或practice之一' },
        { status: 400 }
      );
    }

    // 批量更新
    const results = [];
    const errors = [];

    for (const questionId of questionIds) {
      try {
        await questionManager.updateQuestion(questionId, {
          questionTag: tag,
        });
        results.push(questionId);
      } catch (error) {
        errors.push({ questionId, error: error instanceof Error ? error.message : String(error) });
      }
    }

    return NextResponse.json({
      success: true,
      updated: results.length,
      failed: errors.length,
      results,
      errors,
    });
  } catch (error) {
    console.error('批量设置标签失败:', error);
    return NextResponse.json(
      {
        error: '批量设置标签失败',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

/**
 * GET方法：获取题目标签统计
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const subject = searchParams.get('subject');

    // 获取所有题目
    const allQuestions = await questionManager.getQuestions();

    // 按科目过滤
    let questions = allQuestions;
    if (subject) {
      questions = allQuestions.filter(q => q.subject === subject);
    }

    // 统计标签分布
    const tagDistribution = {
      real: questions.filter(q => q.questionTag === 'real').length,
      simulation: questions.filter(q => q.questionTag === 'simulation').length,
      practice: questions.filter(q => q.questionTag === 'practice').length,
    };

    // 按科目和标签分组统计
    const subjectTagStats: Record<string, typeof tagDistribution> = {};

    allQuestions.forEach(q => {
      if (!subjectTagStats[q.subject]) {
        subjectTagStats[q.subject] = {
          real: 0,
          simulation: 0,
          practice: 0,
        };
      }

      if (q.questionTag === 'real') {
        subjectTagStats[q.subject].real++;
      } else if (q.questionTag === 'simulation') {
        subjectTagStats[q.subject].simulation++;
      } else {
        subjectTagStats[q.subject].practice++;
      }
    });

    return NextResponse.json({
      success: true,
      subject: subject || 'all',
      total: questions.length,
      tagDistribution,
      subjectTagStats,
    });
  } catch (error) {
    console.error('获取标签统计失败:', error);
    return NextResponse.json(
      {
        error: '获取标签统计失败',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
