import { NextRequest, NextResponse } from 'next/server';
import { questionManager } from '@/storage/database';

/**
 * 获取题库统计数据
 */
export async function GET(request: NextRequest) {
  try {
    const subjects = ['数学', '物理', '化学', '英语', '地理'];
    const stats: any = {};

    for (const subject of subjects) {
      const questions = await questionManager.getQuestionsBySubject(subject);

      if (!questions || questions.length === 0) {
        stats[subject] = {
          total: 0,
          byDifficulty: { easy: 0, medium: 0, hard: 0 },
          byScore: {},
          avgScores: { easy: 0, medium: 0, hard: 0 },
          byCategory: {},
          byTag: { real: 0, simulation: 0, practice: 0 },
        };
        continue;
      }

      // 按难度统计
      const byDifficulty = {
        easy: questions.filter(q => q.difficulty === 'easy'),
        medium: questions.filter(q => q.difficulty === 'medium'),
        hard: questions.filter(q => q.difficulty === 'hard'),
      };

      // 分值分布
      const byScore: Record<number, number> = {};
      questions.forEach(q => {
        const score = parseFloat(q.score);
        byScore[score] = (byScore[score] || 0) + 1;
      });

      // 平均分值
      const avgScores = {
        easy: byDifficulty.easy.length > 0
          ? byDifficulty.easy.reduce((sum, q) => sum + parseFloat(q.score), 0) / byDifficulty.easy.length
          : 0,
        medium: byDifficulty.medium.length > 0
          ? byDifficulty.medium.reduce((sum, q) => sum + parseFloat(q.score), 0) / byDifficulty.medium.length
          : 0,
        hard: byDifficulty.hard.length > 0
          ? byDifficulty.hard.reduce((sum, q) => sum + parseFloat(q.score), 0) / byDifficulty.hard.length
          : 0,
      };

      // 知识点分布
      const byCategory: Record<string, number> = {};
      questions.forEach(q => {
        byCategory[q.category] = (byCategory[q.category] || 0) + 1;
      });

      // 标签分布
      const byTag = {
        real: questions.filter(q => q.questionTag === 'real').length,
        simulation: questions.filter(q => q.questionTag === 'simulation').length,
        practice: questions.filter(q => q.questionTag === 'practice' || !q.questionTag).length,
      };

      stats[subject] = {
        total: questions.length,
        byDifficulty: {
          easy: byDifficulty.easy.length,
          medium: byDifficulty.medium.length,
          hard: byDifficulty.hard.length,
        },
        byScore,
        avgScores,
        byCategory,
        byTag,
      };
    }

    return NextResponse.json({
      success: true,
      stats,
    });
  } catch (error) {
    console.error('获取统计数据失败:', error);
    return NextResponse.json(
      {
        error: '获取统计数据失败',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
