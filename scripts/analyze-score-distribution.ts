/**
 * 分析题库分值分布
 */

import { questionManager } from '../src/storage/database';

async function analyzeScoreDistribution() {
  console.log('分析题库分值分布...\n');

  const subjects = ['数学', '物理', '化学', '英语'];

  for (const subject of subjects) {
    console.log(`\n========== ${subject} ==========`);
    const questions = await questionManager.getQuestionsBySubject(subject);

    if (!questions || questions.length === 0) {
      console.log('暂无题目');
      continue;
    }

    // 分值分布
    const scoreDistribution: Record<number, number> = {};
    questions.forEach(q => {
      const score = parseFloat(q.score);
      scoreDistribution[score] = (scoreDistribution[score] || 0) + 1;
    });

    // 按难度统计
    const byDifficulty = {
      easy: questions.filter(q => q.difficulty === 'easy'),
      medium: questions.filter(q => q.difficulty === 'medium'),
      hard: questions.filter(q => q.difficulty === 'hard'),
    };

    console.log(`总题数: ${questions.length}`);
    console.log(`\n分值分布:`);
    Object.keys(scoreDistribution)
      .map(Number)
      .sort((a, b) => a - b)
      .forEach(score => {
        console.log(`  ${score}分: ${scoreDistribution[score]}题 (${(scoreDistribution[score] / questions.length * 100).toFixed(1)}%)`);
      });

    console.log(`\n难度分布:`);
    console.log(`  Easy: ${byDifficulty.easy.length}题, 平均分值: ${(byDifficulty.easy.reduce((sum, q) => sum + parseFloat(q.score), 0) / byDifficulty.easy.length).toFixed(2)}`);
    console.log(`  Medium: ${byDifficulty.medium.length}题, 平均分值: ${(byDifficulty.medium.reduce((sum, q) => sum + parseFloat(q.score), 0) / byDifficulty.medium.length).toFixed(2)}`);
    console.log(`  Hard: ${byDifficulty.hard.length}题, 平均分值: ${(byDifficulty.hard.reduce((sum, q) => sum + parseFloat(q.score), 0) / byDifficulty.hard.length).toFixed(2)}`);
  }

  console.log('\n========== 建议调整分值 ==========');
  console.log('数学（150分制）:');
  console.log('  Easy: 4-5分');
  console.log('  Medium: 5-10分');
  console.log('  Hard: 10-17分');
  console.log('\n物理/化学（100分制）:');
  console.log('  Easy: 4-6分');
  console.log('  Medium: 6-10分');
  console.log('  Hard: 8-15分');
  console.log('\n英语（150分制）:');
  console.log('  Easy: 4-5分');
  console.log('  Medium: 5-10分');
  console.log('  Hard: 10-17分');
}

analyzeScoreDistribution()
  .then(() => process.exit(0))
  .catch(err => {
    console.error(err);
    process.exit(1);
  });
