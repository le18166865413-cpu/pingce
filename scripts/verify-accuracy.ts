#!/usr/bin/env tsx
/**
 * 验证AI分析准确率
 * 随机抽取题目进行人工验证
 */

import { questionManager } from '../src/storage/database';

interface ValidationResult {
  questionId: string;
  subject: string;
  content: string;
  currentDifficulty: string;
  currentScore: string;
  isHighSchool: boolean;
  aiDifficulty: string;
  aiScore: number;
  aiReason: string;
  difficultyMatch: boolean;
  scoreReasonable: boolean;
  notes: string;
}

async function verifyQuestion(question: any): Promise<ValidationResult> {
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
      const aiDifficulty = result.analysis.difficulty;
      const aiScore = result.analysis.suggestedScore;
      const isHighSchool = result.analysis.isHighSchool;

      // 检查难度是否匹配
      const difficultyMatch = aiDifficulty === question.difficulty;

      // 检查分值是否合理
      const currentScore = parseFloat(question.score);
      const scoreReasonable = Math.abs(aiScore - currentScore) <= 2;

      return {
        questionId: question.id,
        subject: question.subject,
        content: question.content.substring(0, 100),
        currentDifficulty: question.difficulty,
        currentScore: question.score,
        isHighSchool,
        aiDifficulty,
        aiScore,
        aiReason: result.analysis.scoreReason || '',
        difficultyMatch,
        scoreReasonable,
        notes: result.analysis.difficultyReason || '',
      };
    } else {
      throw new Error('AI分析失败');
    }
  } catch (error) {
    return {
      questionId: question.id,
      subject: question.subject,
      content: question.content.substring(0, 100),
      currentDifficulty: question.difficulty,
      currentScore: question.score,
      isHighSchool: false,
      aiDifficulty: 'unknown',
      aiScore: 0,
      aiReason: '',
      difficultyMatch: false,
      scoreReasonable: false,
      notes: `分析失败: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

async function main() {
  console.log('🔍 验证AI分析准确率\n');

  const SUBJECTS = ['数学', '物理', '化学', '英语'];
  const SAMPLE_SIZE = 5; // 每个科目抽样5题

  const allResults: ValidationResult[] = [];

  for (const subject of SUBJECTS) {
    console.log(`\n========== 验证科目：${subject} ==========`);
    console.log(`📊 抽样 ${SAMPLE_SIZE} 题\n`);

    const questions = await questionManager.getQuestionsBySubject(subject);
    if (!questions || questions.length === 0) {
      console.log(`❌ ${subject} 暂无题目`);
      continue;
    }

    // 随机抽样
    const shuffled = [...questions].sort(() => Math.random() - 0.5);
    const sample = shuffled.slice(0, SAMPLE_SIZE);

    for (let i = 0; i < sample.length; i++) {
      const question = sample[i];
      console.log(`[${i + 1}/${SAMPLE_SIZE}] 题目ID: ${question.id}`);

      const result = await verifyQuestion(question);
      allResults.push(result);

      console.log(`  内容: ${result.content}...`);
      console.log(`  当前难度/分值: ${result.currentDifficulty} / ${result.currentScore}`);
      console.log(`  AI判断: 高中题=${result.isHighSchool}, 难度=${result.aiDifficulty}, 分值=${result.aiScore}`);
      console.log(`  难度匹配: ${result.difficultyMatch ? '✅' : '❌'}`);
      console.log(`  分值合理: ${result.scoreReasonable ? '✅' : '❌'}`);
      console.log(`  理由: ${result.aiReason}`);
      console.log(`  备注: ${result.notes}\n`);

      // 延迟避免过快请求
      if (i < sample.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
  }

  // 统计结果
  console.log('\n========== 总体统计 ==========');
  const total = allResults.length;
  const difficultyMatchCount = allResults.filter(r => r.difficultyMatch).length;
  const scoreReasonableCount = allResults.filter(r => r.scoreReasonable).length;
  const highSchoolCount = allResults.filter(r => r.isHighSchool).length;

  console.log(`📊 总样本数: ${total}`);
  console.log(`✅ 难度匹配率: ${difficultyMatchCount}/${total} (${Math.round(difficultyMatchCount / total * 100)}%)`);
  console.log(`✅ 分值合理率: ${scoreReasonableCount}/${total} (${Math.round(scoreReasonableCount / total * 100)}%)`);
  console.log(`🎓 高中题比例: ${highSchoolCount}/${total} (${Math.round(highSchoolCount / total * 100)}%)`);

  // 按科目统计
  console.log(`\n📊 各科目统计:`);
  for (const subject of SUBJECTS) {
    const subjectResults = allResults.filter(r => r.subject === subject);
    const subjectDifficultyMatch = subjectResults.filter(r => r.difficultyMatch).length;
    const subjectScoreReasonable = subjectResults.filter(r => r.scoreReasonable).length;

    console.log(`  ${subject}:`);
    console.log(`    样本: ${subjectResults.length}`);
    console.log(`    难度匹配: ${subjectDifficultyMatch}/${subjectResults.length} (${Math.round(subjectDifficultyMatch / subjectResults.length * 100)}%)`);
    console.log(`    分值合理: ${subjectScoreReasonable}/${subjectResults.length} (${Math.round(subjectScoreReasonable / subjectResults.length * 100)}%)`);
  }

  // 生成详细报告
  console.log(`\n========== 详细报告 ==========`);
  allResults.forEach((result, idx) => {
    console.log(`\n[${idx + 1}] ${result.subject} - ${result.questionId}`);
    console.log(`  题目: ${result.content}...`);
    console.log(`  当前: ${result.currentDifficulty} / ${result.currentScore}`);
    console.log(`  AI: ${result.aiDifficulty} / ${result.aiScore}`);
    console.log(`  匹配: 难度=${result.difficultyMatch ? '✅' : '❌'}, 分值=${result.scoreReasonable ? '✅' : '❌'}`);
  });
}

main().catch(console.error);
