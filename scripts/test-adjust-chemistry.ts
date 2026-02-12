#!/usr/bin/env tsx
/**
 * 测试化学题目分值调整
 * 只处理前10道题目进行测试
 */

import { questionManager } from '../src/storage/database';

const CHEMISTRY_CONFIG = {
  totalScore: 100,
  distribution: {
    easy: { percentage: 0.4, scoreRange: [4, 6] },
    medium: { percentage: 0.35, scoreRange: [6, 10] },
    hard: { percentage: 0.25, scoreRange: [8, 15] },
  },
};

async function main() {
  console.log('🧪 测试化学题目分值调整（前10题）\n');

  // 获取前10道化学题目
  const allQuestions = await questionManager.getQuestionsBySubject('化学');
  const questions = allQuestions.slice(0, 10);

  console.log(`📊 找到 ${allQuestions.length} 道化学题目`);
  console.log(`🎯 测试前 ${questions.length} 道\n`);

  let successCount = 0;
  let failCount = 0;

  for (let i = 0; i < questions.length; i++) {
    const question = questions[i];
    console.log(`\n[${i + 1}/10] 题目ID: ${question.id}`);
    console.log(`题目: ${question.content.substring(0, 50)}...`);
    console.log(`当前难度: ${question.difficulty}, 当前分值: ${question.score}`);

    const difficultyConfig = CHEMISTRY_CONFIG.distribution[question.difficulty as keyof typeof CHEMISTRY_CONFIG.distribution];
    const [minScore, maxScore] = difficultyConfig.scoreRange;
    console.log(`目标分值范围: ${minScore}-${maxScore}分`);

    try {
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

        const oldScore = parseFloat(question.score);
        const newScore = Number(suggestedScore.toFixed(1));

        console.log(`✅ AI分析成功`);
        console.log(`   建议分值: ${suggestedScore} -> 调整后: ${newScore}`);
        console.log(`   理由: ${result.analysis.scoreReason}`);
        console.log(`   分值变化: ${oldScore} -> ${newScore} ${oldScore !== newScore ? '(变更)' : '(不变)'}`);

        // 更新题目
        await questionManager.updateQuestion(question.id, { score: newScore });
        console.log(`   ✓ 已更新到数据库`);

        successCount++;
      } else {
        console.log(`❌ AI分析失败: ${result.error || '未知错误'}`);
        failCount++;
      }
    } catch (error) {
      console.log(`❌ 请求失败: ${error instanceof Error ? error.message : String(error)}`);
      failCount++;
    }

    // 延迟避免过快请求
    if (i < questions.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  console.log(`\n========== 测试完成 ==========`);
  console.log(`✅ 成功: ${successCount}/10`);
  console.log(`❌ 失败: ${failCount}/10`);

  // 重新获取题目查看更新后的分值
  console.log(`\n📊 更新后的前5题分值:`);
  const updatedQuestions = await questionManager.getQuestionsBySubject('化学');
  updatedQuestions.slice(0, 5).forEach((q, idx) => {
    console.log(`  ${idx + 1}. 难度: ${q.difficulty}, 分值: ${q.score}`);
  });
}

main().catch(console.error);
