import { NextRequest, NextResponse } from 'next/server';
import { questionManager } from '@/storage/database';
import { questionQualityScorer, QuestionForScoring } from '@/lib/questionQualityScorer';

/**
 * 题目质量评分API
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const subject = searchParams.get('subject');
    const limit = parseInt(searchParams.get('limit') || '10');

    // 获取题目
    let questions: any[] = [];
    if (subject) {
      questions = await questionManager.getQuestionsBySubject(subject);
    } else {
      // 获取所有科目的前limit道题
      questions = await questionManager.getQuestions({ limit });
    }

    if (!questions || questions.length === 0) {
      return NextResponse.json(
        { error: '暂无题目' },
        { status: 404 }
      );
    }

    // 转换为评分格式
    const questionsForScoring: QuestionForScoring[] = questions.map(q => ({
      id: q.id,
      subject: q.subject,
      content: q.content,
      options: q.options || [],
      difficulty: q.difficulty,
      score: parseFloat(q.score),
      category: q.category,
      correctAnswer: q.correctAnswer,
      explanation: q.explanation,
      knowledgePoints: [], // 如果有可以添加
    }));

    // 批量评分
    const scores = questionQualityScorer.batchScore(questionsForScoring);

    // 统计
    const gradeCounts = {
      A: scores.filter(s => s.grade === 'A').length,
      B: scores.filter(s => s.grade === 'B').length,
      C: scores.filter(s => s.grade === 'C').length,
      D: scores.filter(s => s.grade === 'D').length,
      E: scores.filter(s => s.grade === 'E').length,
    };

    const avgScore = scores.reduce((sum, s) => sum + s.totalScore, 0) / scores.length;

    return NextResponse.json({
      success: true,
      total: scores.length,
      averageScore: Math.round(avgScore * 10) / 10,
      gradeDistribution: gradeCounts,
      scores: scores.map((s, idx) => ({
        questionId: questionsForScoring[idx].id,
        subject: questionsForScoring[idx].subject,
        content: questionsForScoring[idx].content.substring(0, 100),
        ...s,
      })),
    });
  } catch (error) {
    console.error('质量评分失败:', error);
    return NextResponse.json(
      {
        error: '质量评分失败',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

/**
 * 单题评分
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const questionForScoring: QuestionForScoring = {
      id: body.id || 'temp',
      subject: body.subject,
      content: body.content,
      options: body.options || [],
      difficulty: body.difficulty,
      score: parseFloat(body.score),
      category: body.category,
      correctAnswer: body.correctAnswer,
      explanation: body.explanation,
    };

    const score = questionQualityScorer.score(questionForScoring);

    return NextResponse.json({
      success: true,
      score,
    });
  } catch (error) {
    console.error('单题评分失败:', error);
    return NextResponse.json(
      {
        error: '单题评分失败',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
