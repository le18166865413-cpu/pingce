import { NextRequest, NextResponse } from 'next/server';
import { assessmentManager } from '@/storage/database';
import { studyPlanGenerator } from '@/lib/studyPlanGenerator';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { mode, questions = [], answers = {}, studentId, subject = '数学' } = body;

    // 验证必要参数
    if (!questions || !Array.isArray(questions)) {
      throw new Error('questions 参数缺失或格式错误');
    }

    console.log('收到提交请求:', { mode, subject, questionCount: questions.length, answerCount: Object.keys(answers).length, studentId });

    // 计算评测结果
    let totalScore = 0;
    let earnedScore = 0;
    let correctCount = 0;
    let wrongCount = 0;
    const answerDetails: Array<{
      questionId: string;
      userAnswer: string | null;
      isCorrect: boolean;
      category: string;
      difficulty: string;
      score: number;
      earnedScore: number;
    }> = [];
    const categoryStats = new Map<string, { total: number; correct: number }>();

    questions.forEach((question: any) => {
      const score = parseFloat(question.score);
      totalScore += score;

      const userAnswer = answers[question.id];
      const isCorrect = userAnswer === question.correctAnswer;

      if (isCorrect) {
        earnedScore += score;
        correctCount++;
      } else {
        wrongCount++;
      }

      answerDetails.push({
        questionId: question.id,
        userAnswer: userAnswer || null,
        isCorrect,
        category: question.category,
        difficulty: question.difficulty,
        score,
        earnedScore: isCorrect ? score : 0,
      });

      // 统计知识点正确率
      if (!categoryStats.has(question.category)) {
        categoryStats.set(question.category, { total: 0, correct: 0 });
      }
      const stats = categoryStats.get(question.category)!;
      stats.total++;
      if (isCorrect) stats.correct++;
    });

    const correctRate = correctCount / questions.length;

    // 分析薄弱和强项知识点
    const weakCategories: string[] = [];
    const strongCategories: string[] = [];

    categoryStats.forEach((stats, category) => {
      const rate = stats.correct / stats.total;
      if (rate < 0.5) {
        weakCategories.push(category);
      } else if (rate >= 0.8) {
        strongCategories.push(category);
      }
    });

    // 创建评测记录
    const assessment = await assessmentManager.createAssessment({
      studentId,
      mode,
      totalScore,
      earnedScore,
      correctCount,
      wrongCount,
      correctRate,
      weakCategories,
      strongCategories,
    });

    // 创建答题记录
    await assessmentManager.createAnswers(
      answerDetails.map(a => ({
        ...a,
        assessmentId: assessment.id,
      }))
    );

    // 生成学习计划
    const daysToGaokao = calculateDaysToGaokao();
    const studyPlan = studyPlanGenerator.generate(
      {
        totalScore,
        earnedScore,
        correctRate,
        weakCategories,
        strongCategories,
        answers: answerDetails,
      },
      assessment.id,
      daysToGaokao,
      subject
    );

    // 保存学习计划
    await assessmentManager.createStudyPlan({
      assessmentId: assessment.id,
      daysToGaokao,
      totalStages: studyPlan.totalStages,
      plans: studyPlan.stages,
      progress: {
        completedStages: [],
        currentTasks: [],
      },
    });

    return NextResponse.json({
      success: true,
      assessmentId: assessment.id,
      totalScore,
      earnedScore,
      correctCount,
      wrongCount,
      correctRate,
      weakCategories,
      strongCategories,
      studyPlan,
    });
  } catch (error) {
    console.error('提交评测失败:', error);
    return NextResponse.json(
      {
        error: '提交评测失败',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

// 计算距离高考的天数（假设6月7日）
function calculateDaysToGaokao(): number {
  const today = new Date();
  const gaokaoDate = new Date(today.getFullYear(), 5, 7); // 6月7日

  // 如果今年高考已过，计算明年的
  if (today > gaokaoDate) {
    gaokaoDate.setFullYear(gaokaoDate.getFullYear() + 1);
  }

  const diffTime = gaokaoDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  return Math.max(diffDays, 1);
}
