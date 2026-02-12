import { NextRequest, NextResponse } from 'next/server';
import { questionManager } from '@/storage/database';
import { intelligentQuestionAllocator } from '@/lib/intelligentQuestionAllocator';
import { optimizedQuestionAllocator } from '@/lib/optimizedQuestionAllocator';

/**
 * 智能题目分配API
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { subject, mode, questionCount, useOptimized = true } = body;

    if (!subject) {
      return NextResponse.json(
        { error: '请指定科目' },
        { status: 400 }
      );
    }

    // 获取所有题目
    const allQuestions = await questionManager.getQuestionsBySubject(subject);

    if (!allQuestions || allQuestions.length === 0) {
      return NextResponse.json(
        { error: '该科目暂无题目' },
        { status: 404 }
      );
    }

    // 如果指定了题目数量，随机抽取指定数量的题目进行分配
    let questionsToAllocate = allQuestions;
    if (questionCount && questionCount < allQuestions.length) {
      const shuffled = [...allQuestions].sort(() => Math.random() - 0.5);
      questionsToAllocate = shuffled.slice(0, questionCount);
    }

    // 执行智能分配（使用优化版或原版）
    const allocator = useOptimized ? optimizedQuestionAllocator : intelligentQuestionAllocator;
    const result = allocator.allocate(questionsToAllocate, subject, mode);

    return NextResponse.json({
      subject,
      mode: mode || 'standard',
      algorithm: useOptimized ? 'optimized' : 'standard',
      ...result,
    });
  } catch (error) {
    console.error('智能分配失败:', error);
    return NextResponse.json(
      {
        error: '智能分配失败',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

/**
 * GET方法：获取分配配置
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const subject = searchParams.get('subject');

    if (!subject) {
      return NextResponse.json(
        { error: '请指定科目' },
        { status: 400 }
      );
    }

    // 获取题目统计
    const allQuestions = await questionManager.getQuestionsBySubject(subject);
    if (!allQuestions || allQuestions.length === 0) {
      return NextResponse.json(
        { error: '该科目暂无题目' },
        { status: 404 }
      );
    }

    // 按难度分组
    const byDifficulty = {
      easy: allQuestions.filter(q => q.difficulty === 'easy'),
      medium: allQuestions.filter(q => q.difficulty === 'medium'),
      hard: allQuestions.filter(q => q.difficulty === 'hard'),
    };

    // 按知识点分组
    const byCategory: Record<string, number> = {};
    allQuestions.forEach(q => {
      byCategory[q.category] = (byCategory[q.category] || 0) + 1;
    });

    return NextResponse.json({
      success: true,
      subject,
      totalQuestions: allQuestions.length,
      byDifficulty: {
        easy: {
          count: byDifficulty.easy.length,
          avgScore: byDifficulty.easy.reduce((sum, q) => sum + parseFloat(q.score), 0) / byDifficulty.easy.length,
          scoreRange: [
            Math.min(...byDifficulty.easy.map(q => parseFloat(q.score))),
            Math.max(...byDifficulty.easy.map(q => parseFloat(q.score))),
          ],
        },
        medium: {
          count: byDifficulty.medium.length,
          avgScore: byDifficulty.medium.reduce((sum, q) => sum + parseFloat(q.score), 0) / byDifficulty.medium.length,
          scoreRange: [
            Math.min(...byDifficulty.medium.map(q => parseFloat(q.score))),
            Math.max(...byDifficulty.medium.map(q => parseFloat(q.score))),
          ],
        },
        hard: {
          count: byDifficulty.hard.length,
          avgScore: byDifficulty.hard.reduce((sum, q) => sum + parseFloat(q.score), 0) / byDifficulty.hard.length,
          scoreRange: [
            Math.min(...byDifficulty.hard.map(q => parseFloat(q.score))),
            Math.max(...byDifficulty.hard.map(q => parseFloat(q.score))),
          ],
        },
      },
      byCategory,
    });
  } catch (error) {
    console.error('获取配置失败:', error);
    return NextResponse.json(
      {
        error: '获取配置失败',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
