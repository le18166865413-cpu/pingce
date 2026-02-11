import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { questions } from '@/storage/database/shared/schema';

export async function GET() {
  try {
    const db = await getDb();
    // 查询数据库中的所有题目
    const allQuestions = await db.select().from(questions);
    
    // 按难度分类统计
    const difficultyStats = {
      easy: 0,
      medium: 0,
      hard: 0
    };

    // 按科目分类统计
    const subjectStats: Record<string, number> = {};

    // 按知识点分类统计
    const categoryStats: Record<string, number> = {};

    // 按年份统计
    const yearStats: Record<string, number> = {};

    allQuestions.forEach(q => {
      // 统计难度
      if (difficultyStats[q.difficulty as keyof typeof difficultyStats] !== undefined) {
        difficultyStats[q.difficulty as keyof typeof difficultyStats]++;
      }

      // 统计科目
      const subject = q.subject || '其他';
      subjectStats[subject] = (subjectStats[subject] || 0) + 1;

      // 统计知识点
      const category = q.category || '其他';
      categoryStats[category] = (categoryStats[category] || 0) + 1;

      // 统计年份（从题目ID中提取，格式如 gaokao-2024-1）
      const yearMatch = q.id.match(/gaokao-(\d{4})/);
      if (yearMatch) {
        const year = yearMatch[1];
        yearStats[year] = (yearStats[year] || 0) + 1;
      }
    });
    
    return NextResponse.json({
      success: true,
      summary: {
        total: allQuestions.length,
        bySubject: subjectStats,
        byDifficulty: difficultyStats,
        byCategory: categoryStats,
        byYear: yearStats
      },
      questions: allQuestions.slice(0, 20).map(q => ({
        id: q.id,
        questionNumber: q.questionNumber,
        category: q.category,
        subject: q.subject,
        difficulty: q.difficulty,
        score: q.score,
        year: q.id.match(/gaokao-(\d{4})/)?.[1] || '未知'
      }))
    });
  } catch (error: any) {
    console.error('查询题目失败:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
