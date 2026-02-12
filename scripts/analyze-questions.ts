#!/usr/bin/env tsx
/**
 * 批量分析题目工具
 * 使用DeepSeek分析题目是否为高中题目、难度、分值等
 */

import { questionManager } from '../src/storage/database';
import { getStandardModeForSubject } from '../src/config/assessmentModes';

const SUBJECTS = ['数学', '物理', '化学', '英语'];
const BATCH_SIZE = 10; // 每批处理10题
const DELAY_MS = 1000; // 每批之间延迟1秒

interface AnalysisResult {
  questionId: string;
  success: boolean;
  isHighSchool?: boolean;
  difficulty?: string;
  suggestedScore?: number;
  oldScore?: number;
  newScore?: number;
  error?: string;
}

async function analyzeQuestion(question: any): Promise<AnalysisResult> {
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
      return {
        questionId: question.id,
        success: true,
        isHighSchool: result.analysis.isHighSchool,
        difficulty: result.analysis.difficulty,
        suggestedScore: result.analysis.suggestedScore,
        oldScore: parseFloat(question.score),
        newScore: result.analysis.suggestedScore,
      };
    } else {
      return {
        questionId: question.id,
        success: false,
        error: 'AI分析失败',
      };
    }
  } catch (error) {
    return {
      questionId: question.id,
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

async function delay(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function processSubject(subject: string) {
  console.log(`\n========== 开始处理科目：${subject} ==========`);

  // 获取所有题目
  const questions = await questionManager.getQuestionsBySubject(subject);
  if (!questions || questions.length === 0) {
    console.log(`❌ ${subject} 暂无题目`);
    return [];
  }

  console.log(`📊 找到 ${questions.length} 道题目`);

  const results: AnalysisResult[] = [];
  let processed = 0;

  // 批量处理
  for (let i = 0; i < questions.length; i += BATCH_SIZE) {
    const batch = questions.slice(i, i + BATCH_SIZE);
    console.log(`\n处理第 ${i + 1}-${Math.min(i + BATCH_SIZE, questions.length)} 题...`);

    const batchResults = await Promise.all(batch.map(analyzeQuestion));
    results.push(...batchResults);

    processed += batch.length;
    console.log(`✅ 已处理 ${processed}/${questions.length} 题`);

    // 更新成功的题目
    for (const result of batchResults) {
      if (result.success && result.newScore !== undefined) {
        await questionManager.updateQuestion(result.questionId, {
          score: result.newScore,
        });
        console.log(`  ✓ 更新题目 ${result.questionId} 分值: ${result.oldScore} -> ${result.newScore}`);
      }
    }

    // 延迟，避免API限流
    if (i + BATCH_SIZE < questions.length) {
      await delay(DELAY_MS);
    }
  }

  // 统计结果
  const successCount = results.filter(r => r.success).length;
  const failCount = results.filter(r => !r.success).length;
  const highSchoolCount = results.filter(r => r.isHighSchool === true).length;

  console.log(`\n========== ${subject} 处理完成 ==========`);
  console.log(`✅ 成功: ${successCount}/${questions.length}`);
  console.log(`❌ 失败: ${failCount}/${questions.length}`);
  console.log(`🎓 高中题目: ${highSchoolCount}/${successCount}`);

  return results;
}

async function main() {
  console.log('🚀 开始批量分析题目...\n');

  const allResults: Record<string, AnalysisResult[]> = {};

  for (const subject of SUBJECTS) {
    try {
      const results = await processSubject(subject);
      allResults[subject] = results;
    } catch (error) {
      console.error(`❌ 处理 ${subject} 时出错:`, error);
    }
  }

  console.log('\n========== 总体统计 ==========');
  for (const subject of SUBJECTS) {
    const results = allResults[subject] || [];
    const successCount = results.filter(r => r.success).length;
    const highSchoolCount = results.filter(r => r.isHighSchool === true).length;
    console.log(`${subject}: 成功 ${successCount}, 高中题目 ${highSchoolCount}`);
  }

  console.log('\n✨ 全部完成！');
}

// 运行主函数
main().catch(console.error);
