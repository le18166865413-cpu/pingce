import { NextRequest, NextResponse } from 'next/server';
import { questionManager } from '@/storage/database';
import { getStandardModeForSubject } from '@/config/assessmentModes';
import { LLMClient, Config } from 'coze-coding-dev-sdk';

/**
 * 批量调整题目分值
 * 根据科目总分体系（150分/100分）和难度分布重新分配分值
 */
export async function POST(request: NextRequest) {
  try {
    const { subject, dryRun = true } = await request.json();

    if (!subject) {
      return NextResponse.json(
        { error: '请指定科目' },
        { status: 400 }
      );
    }

    // 获取该科目的标准模式配置
    const mode = getStandardModeForSubject(subject);
    if (!mode) {
      return NextResponse.json(
        { error: '未找到该科目的标准模式配置' },
        { status: 404 }
      );
    }

    // 获取该科目所有题目
    const questions = await questionManager.getQuestionsBySubject(subject);

    if (!questions || questions.length === 0) {
      return NextResponse.json(
        { error: '该科目暂无题目' },
        { status: 404 }
      );
    }

    // 按难度分组
    const easyQuestions = questions.filter(q => q.difficulty === 'easy');
    const mediumQuestions = questions.filter(q => q.difficulty === 'medium');
    const hardQuestions = questions.filter(q => q.difficulty === 'hard');

    // 计算各难度目标总分
    const targetEasyScore = mode.totalScore * mode.distribution.easy.percentage;
    const targetMediumScore = mode.totalScore * mode.distribution.medium.percentage;
    const targetHardScore = mode.totalScore * mode.distribution.hard.percentage;

    // 计算每题平均分值
    const avgEasyScore = easyQuestions.length > 0 ? targetEasyScore / easyQuestions.length : 0;
    const avgMediumScore = mediumQuestions.length > 0 ? targetMediumScore / mediumQuestions.length : 0;
    const avgHardScore = hardQuestions.length > 0 ? targetHardScore / hardQuestions.length : 0;

    // 使用DeepSeek为每道题目分配具体分值
    const config = new Config();
    const client = new LLMClient(config);

    const adjustments: Array<{
      questionId: string;
      oldScore: number;
      newScore: number;
      difficulty: string;
      reason: string;
    }> = [];

    // 批量分析题目
    for (let i = 0; i < Math.min(questions.length, 20); i++) { // 限制每次处理20题，避免超时
      const question = questions[i];

      const prompt = `请根据以下信息为题目分配合理的分值：

【科目】${subject}
【总分】${mode.totalScore}分
【当前难度】${question.difficulty}
【难度参考分值】
- 简单题平均分：${avgEasyScore.toFixed(1)}分
- 中等题平均分：${avgMediumScore.toFixed(1)}分
- 困难题平均分：${avgHardScore.toFixed(1)}分

【题目内容】
${question.content}

【选项】
${question.options.join('\n')}

请返回JSON格式：
{
  "suggestedScore": 具体分值(数字，保留1位小数),
  "reason": "分值分配理由"
}

要求：
1. 分值必须在难度对应的范围内：${mode.distribution[question.difficulty as keyof typeof mode.distribution].scoreRange[0]}-${mode.distribution[question.difficulty as keyof typeof mode.distribution].scoreRange[1]}分
2. 根据题目复杂度和计算量适当调整
3. 只返回JSON，不要其他文字`;

      try {
        const response = await client.invoke(
          [
            { role: 'system', content: '你是专业的出题专家，擅长为题目分配合理分值。' },
            { role: 'user', content: prompt }
          ],
          {
            model: 'deepseek-v3-2-251201',
            temperature: 0.3,
          }
        );

        // 解析响应
        let jsonText = response.content.trim();
        if (jsonText.startsWith('```json')) jsonText = jsonText.slice(7);
        if (jsonText.startsWith('```')) jsonText = jsonText.slice(3);
        if (jsonText.endsWith('```')) jsonText = jsonText.slice(0, -3);
        jsonText = jsonText.trim();

        const result = JSON.parse(jsonText);

        const oldScore = parseFloat(question.score);
        const newScore = parseFloat(result.suggestedScore);

        adjustments.push({
          questionId: question.id,
          oldScore,
          newScore,
          difficulty: question.difficulty,
          reason: result.reason,
        });

        // 如果不是dry run，更新数据库
        if (!dryRun) {
          await questionManager.updateQuestion(question.id, { score: newScore });
        }
      } catch (error) {
        console.error(`分析题目 ${question.id} 失败:`, error);
        adjustments.push({
          questionId: question.id,
          oldScore: parseFloat(question.score),
          newScore: parseFloat(question.score),
          difficulty: question.difficulty,
          reason: 'AI分析失败，保持原分值',
        });
      }
    }

    return NextResponse.json({
      success: true,
      subject,
      mode: mode.name,
      totalQuestions: questions.length,
      processed: adjustments.length,
      distribution: {
        easy: { count: easyQuestions.length, targetScore: targetEasyScore, avgScore: avgEasyScore },
        medium: { count: mediumQuestions.length, targetScore: targetMediumScore, avgScore: avgMediumScore },
        hard: { count: hardQuestions.length, targetScore: targetHardScore, avgScore: avgHardScore },
      },
      adjustments,
      dryRun,
      message: dryRun ? '模拟运行，未实际更新数据库' : '已更新数据库',
    });
  } catch (error) {
    console.error('调整分值失败:', error);
    return NextResponse.json(
      {
        error: '调整分值失败',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

/**
 * GET方法：获取当前分值分布情况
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

    const questions = await questionManager.getQuestionsBySubject(subject);

    if (!questions) {
      return NextResponse.json(
        { error: '该科目暂无题目' },
        { status: 404 }
      );
    }

    const mode = getStandardModeForSubject(subject);

    const easyQuestions = questions.filter(q => q.difficulty === 'easy');
    const mediumQuestions = questions.filter(q => q.difficulty === 'medium');
    const hardQuestions = questions.filter(q => q.difficulty === 'hard');

    const currentEasyScore = easyQuestions.reduce((sum, q) => sum + parseFloat(q.score), 0);
    const currentMediumScore = mediumQuestions.reduce((sum, q) => sum + parseFloat(q.score), 0);
    const currentHardScore = hardQuestions.reduce((sum, q) => sum + parseFloat(q.score), 0);
    const currentTotalScore = currentEasyScore + currentMediumScore + currentHardScore;

    return NextResponse.json({
      success: true,
      subject,
      mode: mode ? {
        name: mode.name,
        totalScore: mode.totalScore,
        targetDistribution: mode.distribution,
      } : null,
      currentDistribution: {
        easy: {
          count: easyQuestions.length,
          totalScore: currentEasyScore,
          avgScore: easyQuestions.length > 0 ? currentEasyScore / easyQuestions.length : 0,
        },
        medium: {
          count: mediumQuestions.length,
          totalScore: currentMediumScore,
          avgScore: mediumQuestions.length > 0 ? currentMediumScore / mediumQuestions.length : 0,
        },
        hard: {
          count: hardQuestions.length,
          totalScore: currentHardScore,
          avgScore: hardQuestions.length > 0 ? currentHardScore / hardQuestions.length : 0,
        },
      },
      totalQuestions: questions.length,
      currentTotalScore,
    });
  } catch (error) {
    console.error('获取分值分布失败:', error);
    return NextResponse.json(
      {
        error: '获取分值分布失败',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
