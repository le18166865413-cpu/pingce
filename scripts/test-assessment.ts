/**
 * 评测测试脚本
 * 测试智能题目分配功能并生成报告
 */

import { questionManager } from '../src/storage/database/questionManager';
import { intelligentQuestionAllocator } from '../src/lib/intelligentQuestionAllocator';

interface TestResult {
  subject: string;
  totalQuestions: number;
  allocationSuccess: boolean;
  totalScore: number;
  targetScore: number;
  scoreAccuracy: number;
  difficultyDistribution: {
    easy: { count: number; score: number; targetScore: number };
    medium: { count: number; score: number; targetScore: number };
    hard: { count: number; score: number; targetScore: number };
  };
  categoryCoverage: number;
  issues: string[];
}

class AssessmentTester {
  private results: TestResult[] = [];

  /**
   * 测试单个科目
   */
  async testSubject(subject: string, mode?: string): Promise<TestResult> {
    console.log(`\n========================================`);
    console.log(`测试科目: ${subject}`);
    console.log(`========================================`);

    // 获取所有题目
    const allQuestions = await questionManager.getQuestionsBySubject(subject);

    if (!allQuestions || allQuestions.length === 0) {
      console.log('❌ 该科目暂无题目');
      return {
        subject,
        totalQuestions: 0,
        allocationSuccess: false,
        totalScore: 0,
        targetScore: 0,
        scoreAccuracy: 0,
        difficultyDistribution: {
          easy: { count: 0, score: 0, targetScore: 0 },
          medium: { count: 0, score: 0, targetScore: 0 },
          hard: { count: 0, score: 0, targetScore: 0 },
        },
        categoryCoverage: 0,
        issues: ['该科目暂无题目'],
      };
    }

    console.log(`总题目数: ${allQuestions.length}`);

    // 统计题目难度分布
    const byDifficulty = {
      easy: allQuestions.filter(q => q.difficulty === 'easy').length,
      medium: allQuestions.filter(q => q.difficulty === 'medium').length,
      hard: allQuestions.filter(q => q.difficulty === 'hard').length,
    };
    console.log(`题目难度分布: Easy=${byDifficulty.easy}, Medium=${byDifficulty.medium}, Hard=${byDifficulty.hard}`);

    // 执行智能分配
    const result = intelligentQuestionAllocator.allocate(allQuestions, subject, mode);

    console.log(`\n分配结果:`);
    console.log(`✓ 成功: ${result.success}`);
    console.log(`✓ 总分: ${result.totalScore} / ${result.targetScore}`);
    console.log(`✓ 题目数: ${result.selectedQuestions.length}`);
    console.log(`\n难度分布:`);
    console.log(`  Easy: ${result.difficultyDistribution.easy.count}题, ${result.difficultyDistribution.easy.score}分 / ${result.difficultyDistribution.easy.targetScore}分`);
    console.log(`  Medium: ${result.difficultyDistribution.medium.count}题, ${result.difficultyDistribution.medium.score}分 / ${result.difficultyDistribution.medium.targetScore}分`);
    console.log(`  Hard: ${result.difficultyDistribution.hard.count}题, ${result.difficultyDistribution.hard.score}分 / ${result.difficultyDistribution.hard.targetScore}分`);

    // 计算知识点覆盖率
    const uniqueCategories = Object.keys(result.categoryDistribution).length;
    const categoryCoverage = uniqueCategories;
    console.log(`\n知识点覆盖: ${uniqueCategories}个知识点`);

    if (result.issues.length > 0) {
      console.log(`\n⚠️  问题:`);
      result.issues.forEach(issue => console.log(`  - ${issue}`));
    }

    const testResult: TestResult = {
      subject,
      totalQuestions: allQuestions.length,
      allocationSuccess: result.success,
      totalScore: result.totalScore,
      targetScore: result.targetScore,
      scoreAccuracy: (1 - Math.abs(result.totalScore - result.targetScore) / result.targetScore) * 100,
      difficultyDistribution: result.difficultyDistribution,
      categoryCoverage,
      issues: result.issues,
    };

    this.results.push(testResult);
    return testResult;
  }

  /**
   * 测试所有科目
   */
  async testAllSubjects() {
    const subjects = ['数学', '语文', '英语', '物理', '化学'];

    for (const subject of subjects) {
      await this.testSubject(subject);
    }

    this.generateReport();
  }

  /**
   * 生成测试报告
   */
  generateReport() {
    console.log('\n\n========================================');
    console.log('测试报告总结');
    console.log('========================================\n');

    const totalTests = this.results.length;
    const successfulTests = this.results.filter(r => r.allocationSuccess).length;
    const avgScoreAccuracy = this.results.reduce((sum, r) => sum + r.scoreAccuracy, 0) / totalTests;
    const avgCategoryCoverage = this.results.reduce((sum, r) => sum + r.categoryCoverage, 0) / totalTests;

    console.log(`总测试数: ${totalTests}`);
    console.log(`成功数: ${successfulTests} (${(successfulTests / totalTests * 100).toFixed(1)}%)`);
    console.log(`平均分数准确率: ${avgScoreAccuracy.toFixed(1)}%`);
    console.log(`平均知识点覆盖数: ${avgCategoryCoverage.toFixed(1)}个\n`);

    console.log('详细结果:');
    console.log('----------------------------------------');

    this.results.forEach(result => {
      console.log(`\n${result.subject}:`);
      console.log(`  总题数: ${result.totalQuestions}`);
      console.log(`  分配: ${result.allocationSuccess ? '✓' : '✗'} ${result.totalScore}/${result.targetScore}分 (准确率: ${result.scoreAccuracy.toFixed(1)}%)`);
      console.log(`  难度分布: E${result.difficultyDistribution.easy.count}/M${result.difficultyDistribution.medium.count}/H${result.difficultyDistribution.hard.count}`);
      console.log(`  知识点: ${result.categoryCoverage}个`);

      if (result.issues.length > 0) {
        console.log(`  问题: ${result.issues.length}个`);
      }
    });

    console.log('\n========================================\n');

    // 返回JSON格式的报告
    return JSON.stringify({
      summary: {
        totalTests,
        successfulTests,
        successRate: successfulTests / totalTests * 100,
        avgScoreAccuracy,
        avgCategoryCoverage,
      },
      details: this.results,
    }, null, 2);
  }
}

// 主函数
async function main() {
  const tester = new AssessmentTester();

  // 测试单个科目（可选）
  // await tester.testSubject('数学', 'math-150-standard');

  // 测试所有科目
  await tester.testAllSubjects();
}

// 运行测试
if (require.main === module) {
  main().catch(console.error);
}

export { AssessmentTester };
