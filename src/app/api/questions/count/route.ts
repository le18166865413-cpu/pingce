import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { questions } from '@/storage/database/shared/schema';

export async function GET() {
  try {
    const db = await getDb();
    // 查询数据库中的所有题目
    const allQuestions = await db.select().from(questions);
    
    // 按科目分组统计
    const subjectGroups: Record<string, typeof allQuestions> = {};
    allQuestions.forEach(q => {
      const subject = q.subject || '其他';
      if (!subjectGroups[subject]) {
        subjectGroups[subject] = [];
      }
      subjectGroups[subject].push(q);
    });

    // 按科目生成统计
    const subjectStats: Record<string, {
      total: number;
      byDifficulty: { easy: number; medium: number; hard: number };
      byCategory: Record<string, number>;
      byYear: Record<string, number>;
    }> = {};

    // 全局统计
    const difficultyStats = { easy: 0, medium: 0, hard: 0 };
    const yearStats: Record<string, number> = {};

    Object.keys(subjectGroups).forEach(subject => {
      const subjectQuestions = subjectGroups[subject];
      
      const subjectDifficultyStats = { easy: 0, medium: 0, hard: 0 };
      const categoryStats: Record<string, number> = {};
      const subjectYearStats: Record<string, number> = {};

      subjectQuestions.forEach(q => {
        // 统计难度
        if (subjectDifficultyStats[q.difficulty as keyof typeof subjectDifficultyStats] !== undefined) {
          subjectDifficultyStats[q.difficulty as keyof typeof subjectDifficultyStats]++;
          difficultyStats[q.difficulty as keyof typeof difficultyStats]++;
        }
        
        // 统计知识点
        const category = q.category || '其他';
        categoryStats[category] = (categoryStats[category] || 0) + 1;
        
        // 统计年份
        const yearMatch = q.id.match(/gaokao-(\d{4})/);
        if (yearMatch) {
          const year = yearMatch[1];
          subjectYearStats[year] = (subjectYearStats[year] || 0) + 1;
          yearStats[year] = (yearStats[year] || 0) + 1;
        }
      });

      subjectStats[subject] = {
        total: subjectQuestions.length,
        byDifficulty: subjectDifficultyStats,
        byCategory: categoryStats,
        byYear: subjectYearStats
      };
    });
    
    return NextResponse.json({
      success: true,
      summary: {
        total: allQuestions.length,
        bySubject: Object.keys(subjectStats).reduce((acc, subject) => {
          acc[subject] = subjectStats[subject].total;
          return acc;
        }, {} as Record<string, number>),
        byDifficulty: difficultyStats,
        byYear: yearStats
      },
      subjectStats,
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
