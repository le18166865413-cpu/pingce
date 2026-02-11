import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { questions } from '@/storage/database/shared/schema';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const subject = searchParams.get('subject');
    const category = searchParams.get('category');
    const difficulty = searchParams.get('difficulty');
    const limit = parseInt(searchParams.get('limit') || '100');

    const db = await getDb();
    // 查询数据库中的所有题目
    let allQuestions = await db.select().from(questions);

    // 应用筛选
    if (subject) {
      allQuestions = allQuestions.filter(q => q.subject === subject);
    }
    if (category) {
      allQuestions = allQuestions.filter(q => q.category === category);
    }
    if (difficulty) {
      allQuestions = allQuestions.filter(q => q.difficulty === difficulty);
    }

    // 按科目分组统计
    const subjectGroups: Record<string, typeof allQuestions> = {};
    const dbAllQuestions = await db.select().from(questions); // 获取所有题目用于统计
    dbAllQuestions.forEach(q => {
      const subj = q.subject || '其他';
      if (!subjectGroups[subj]) {
        subjectGroups[subj] = [];
      }
      subjectGroups[subj].push(q);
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
      questions: allQuestions.slice(0, limit).map(q => ({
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
