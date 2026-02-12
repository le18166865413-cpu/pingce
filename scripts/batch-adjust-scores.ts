#!/usr/bin/env tsx
/**
 * 批量调整题目分值脚本
 * 使用DeepSeek AI分析题目并调整分值到标准体系
 */

import { questionManager } from '../src/storage/database';

// 各科目的标准模式配置
const SUBJECT_CONFIGS = {
  '数学': {
    totalScore: 150,
    distribution: {
      easy: { percentage: 0.4, scoreRange: [4, 5] },
      medium: { percentage: 0.35, scoreRange: [5, 10] },
      hard: { percentage: 0.25, scoreRange: [10, 17] },
    },
  },
  '物理': {
    totalScore: 100,
    distribution: {
      easy: { percentage: 0.4, scoreRange: [4, 6] },
      medium: { percentage: 0.35, scoreRange: [6, 8] },
      hard: { percentage: 0.25, scoreRange: [8, 15] },
    },
  },
  '化学': {
    totalScore: 100,
    distribution: {
      easy: { percentage: 0.4, scoreRange: [4, 6] },
      medium: { percentage: 0.35, scoreRange: [6, 10] },
      hard: { percentage: 0.25, scoreRange: [8, 15] },
    },
  },
  '英语': {
    totalScore: 150,
    distribution: {
      easy: { percentage: 0.45, scoreRange: [1, 2] },
      medium: { percentage: 0.35, scoreRange: [1.5, 3] },
      hard: { percentage: 0.2, scoreRange: [2, 25] },
    },
  },
};

interface AdjustmentResult {
  questionId: string;
  oldScore: number;
  newScore: number;
  difficulty: string;
  reason: string;
  success: boolean;
  error?: string;
}

async function analyzeQuestionScore(question: any, config: any): Promise<AdjustmentResult> {
  try {
    const difficultyConfig = config.distribution[question.difficulty as keyof typeof config.distribution];
    const [minScore, maxScore] = difficultyConfig.scoreRange;

    const prompt = `请为以下${question.subject}题目分配合理分值：

【科目】${question.subject}
【总分】${config.totalScore}分
【当前难度】${question.difficulty}
【难度范围】${minScore}-${maxScore}分

【题目内容】
${question.content}

${question.options.length > 0 ? `【选项】
${question.options.map((opt: string, idx: number) => `${['A', 'B', 'C', 'D'][idx]}. ${opt}`).join('\n')}` : ''}

请返回JSON格式：
{
  "suggestedScore": 分值(数字，保留1位小数，必须在${minScore}-${maxScore}之间),
  "reason": "分值分配理由(不超过50字)"
}

只返回JSON，不要其他文字。`;

    const response = await fetch('http://localhost:5000/api/questions/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        questionText: question.content,
        subject: question.subject,
        options: question.options,
      }),
    });

    const result = await response.json();

    if (result.success && result.analysis) {
      let suggestedScore = result.analysis.suggestedScore;

      // 确保分值在范围内
      if (suggestedScore < minScore) suggestedScore = minScore;
      if (suggestedScore > maxScore) suggestedScore = maxScore;

      return {
        questionId: question.id,
        oldScore: parseFloat(question.score),
        newScore: Number(suggestedScore.toFixed(1)),
        difficulty: question.difficulty,
        reason: result.analysis.scoreReason || 'AI分析',
        success: true,
      };
    } else {
      throw new Error('AI分析失败');
    }
  } catch (error) {
    return {
      questionId: question.id,
      oldScore: parseFloat(question.score),
      newScore: parseFloat(question.score),
      difficulty: question.difficulty,
      reason: '分析失败，保持原分值',
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

async function processSubject(subject: string, dryRun = false) {
  console.log(`\n========== 开始处理科目：${subject} ==========`);

  const config = SUBJECT_CONFIGS[subject as keyof typeof SUBJECT_CONFIGS];
  if (!config) {
    console.log(`❌ 未找到${subject}的配置`);
    return;
  }

  // 获取所有题目
  const questions = await questionManager.getQuestionsBySubject(subject);
  if (!questions || questions.length === 0) {
    console.log(`❌ ${subject} 暂无题目`);
    return;
  }

  console.log(`📊 找到 ${questions.length} 道题目`);
  console.log(`🎯 目标总分: ${config.totalScore}分`);
  console.log(`🔧 模式: ${dryRun ? '模拟运行（不更新数据库）' : '正式运行（更新数据库）'}`);

  const results: AdjustmentResult[] = [];
  const BATCH_SIZE = 20; // 每批处理20题
  const DELAY_MS = 500; // 每批之间延迟0.5秒

  let processed = 0;

  // 批量处理
  for (let i = 0; i < questions.length; i += BATCH_SIZE) {
    const batch = questions.slice(i, i + BATCH_SIZE);
    console.log(`\n处理第 ${i + 1}-${Math.min(i + BATCH_SIZE, questions.length)} 题...`);

    const batchResults = await Promise.all(
      batch.map(q => analyzeQuestionScore(q, config))
    );

    results.push(...batchResults);

    // 更新成功的题目
    for (const result of batchResults) {
      if (result.success && !dryRun) {
        await questionManager.updateQuestion(result.questionId, {
          score: result.newScore,
        });
        console.log(`  ✓ 更新题目 ${result.questionId}: ${result.oldScore} -> ${result.newScore}`);
      } else if (result.success && dryRun) {
        console.log(`  ✓ 模拟更新 ${result.questionId}: ${result.oldScore} -> ${result.newScore}`);
      } else if (!result.success) {
        console.log(`  ✗ 失败 ${result.questionId}: ${result.error}`);
      }
    }

    processed += batch.length;
    console.log(`📈 进度: ${processed}/${questions.length} (${Math.round(processed / questions.length * 100)}%)`);

    // 延迟，避免API限流
    if (i + BATCH_SIZE < questions.length) {
      await new Promise(resolve => setTimeout(resolve, DELAY_MS));
    }
  }

  // 统计结果
  const successCount = results.filter(r => r.success).length;
  const failCount = results.filter(r => !r.success).length;
  const changedCount = results.filter(r => r.success && r.newScore !== r.oldScore).length;

  // 计算总分变化
  const oldTotal = results.reduce((sum, r) => sum + r.oldScore, 0);
  const newTotal = results.reduce((sum, r) => sum + r.newScore, 0);

  // 按难度统计
  const byDifficulty: Record<string, { count: number; oldAvg: number; newAvg: number }> = {};
  ['easy', 'medium', 'hard'].forEach(diff => {
    const diffResults = results.filter(r => r.difficulty === diff);
    byDifficulty[diff] = {
      count: diffResults.length,
      oldAvg: diffResults.length > 0 ? diffResults.reduce((sum, r) => sum + r.oldScore, 0) / diffResults.length : 0,
      newAvg: diffResults.length > 0 ? diffResults.reduce((sum, r) => sum + r.newScore, 0) / diffResults.length : 0,
    };
  });

  console.log(`\n========== ${subject} 处理完成 ==========`);
  console.log(`✅ 成功: ${successCount}/${questions.length}`);
  console.log(`❌ 失败: ${failCount}/${questions.length}`);
  console.log(`🔄 变更: ${changedCount}/${questions.length}`);
  console.log(`💰 总分: ${oldTotal.toFixed(1)} -> ${newTotal.toFixed(1)} (目标: ${config.totalScore})`);
  console.log(`\n📊 难度分布统计:`);
  Object.entries(byDifficulty).forEach(([diff, stats]) => {
    console.log(`  ${diff}: ${stats.count}题, 平均 ${stats.oldAvg.toFixed(1)} -> ${stats.newAvg.toFixed(1)}分`);
  });

  return {
    subject,
    totalQuestions: questions.length,
    successCount,
    failCount,
    changedCount,
    oldTotal,
    newTotal,
    targetTotal: config.totalScore,
    results,
  };
}

async function main() {
  console.log('🚀 开始批量调整题目分值...\n');
  console.log('⚠️  默认使用dry-run模式，不会实际更新数据库');
  console.log('💡 要实际更新数据库，请使用: npm run adjust-scores -- --apply\n');

  // 检查命令行参数
  const args = process.argv.slice(2);
  const apply = args.includes('--apply');
  const subjectFilter = args.find(arg => arg.startsWith('--subject='))?.split('=')[1];

  const subjects = subjectFilter ? [subjectFilter] : ['化学', '物理', '英语', '数学'];

  const allResults: any[] = [];

  for (const subject of subjects) {
    try {
      const result = await processSubject(subject, !apply);
      allResults.push(result);
    } catch (error) {
      console.error(`❌ 处理 ${subject} 时出错:`, error);
    }
  }

  console.log('\n========== 总体统计 ==========');
  allResults.forEach(result => {
    if (result) {
      console.log(`${result.subject}:`);
      console.log(`  题目数: ${result.totalQuestions}`);
      console.log(`  成功: ${result.successCount}, 失败: ${result.failCount}`);
      console.log(`  变更: ${result.changedCount}`);
      console.log(`  总分: ${result.oldTotal.toFixed(1)} -> ${result.newTotal.toFixed(1)} (目标: ${result.targetTotal})`);
    }
  });

  console.log('\n✨ 全部完成！');
  if (!apply) {
    console.log('\n💡 提示：使用 --apply 参数可以实际更新数据库');
    console.log('   npm run adjust-scores -- --apply');
  }
}

// 运行主函数
main().catch(console.error);
