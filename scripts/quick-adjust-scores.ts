/**
 * 快速调整分值脚本（基于难度）
 * 不使用AI，直接根据难度分配标准分值范围
 */

import { questionManager } from '../src/storage/database';

// 标准分值范围
const STANDARD_SCORES = {
  数学: {
    totalScore: 150,
    easy: { min: 4, max: 5 },
    medium: { min: 5, max: 10 },
    hard: { min: 10, max: 17 },
  },
  英语: {
    totalScore: 150,
    easy: { min: 4, max: 5 },
    medium: { min: 5, max: 10 },
    hard: { min: 10, max: 17 },
  },
  物理: {
    totalScore: 100,
    easy: { min: 4, max: 6 },
    medium: { min: 6, max: 10 },
    hard: { min: 8, max: 15 },
  },
  化学: {
    totalScore: 100,
    easy: { min: 4, max: 6 },
    medium: { min: 6, max: 10 },
    hard: { min: 8, max: 15 },
  },
};

function getRandomScore(min: number, max: number): number {
  // 生成0.5的倍数
  const range = max - min;
  const random = Math.random() * range;
  const score = min + random;
  return Math.round(score * 2) / 2;
}

async function adjustSubjectScores(subject: string) {
  console.log(`\n========== 调整 ${subject} ==========`);

  const questions = await questionManager.getQuestionsBySubject(subject);

  if (!questions || questions.length === 0) {
    console.log('❌ 该科目暂无题目');
    return;
  }

  const standard = STANDARD_SCORES[subject as keyof typeof STANDARD_SCORES];
  if (!standard) {
    console.log('❌ 该科目无标准配置');
    return;
  }

  console.log(`总题数: ${questions.length}`);

  let adjusted = 0;
  const adjustments: Array<{ id: string; oldScore: number; newScore: number; difficulty: string }> = [];

  for (const question of questions) {
    const oldScore = parseFloat(question.score);
    const standard = STANDARD_SCORES[subject as keyof typeof STANDARD_SCORES];

    // 获取难度对应的分值范围
    let range: { min: number; max: number };
    switch (question.difficulty) {
      case 'easy':
        range = standard.easy;
        break;
      case 'medium':
        range = standard.medium;
        break;
      case 'hard':
        range = standard.hard;
        break;
      default:
        continue;
    }

    const newScore = getRandomScore(range.min, range.max);

    // 如果分值在范围内，跳过
    if (oldScore >= range.min && oldScore <= range.max) {
      continue;
    }

    await questionManager.updateQuestion(question.id, {
      score: newScore,
    });

    adjustments.push({
      id: question.id,
      oldScore,
      newScore,
      difficulty: question.difficulty,
    });

    adjusted++;

    if (adjusted % 50 === 0) {
      console.log(`已调整 ${adjusted}/${questions.length} 题...`);
    }
  }

  console.log(`✓ 完成！共调整 ${adjusted} 题`);

  // 统计调整情况
  const byDifficulty = {
    easy: adjustments.filter(a => a.difficulty === 'easy').length,
    medium: adjustments.filter(a => a.difficulty === 'medium').length,
    hard: adjustments.filter(a => a.difficulty === 'hard').length,
  };

  console.log('调整分布:');
  console.log(`  Easy: ${byDifficulty.easy}题`);
  console.log(`  Medium: ${byDifficulty.medium}题`);
  console.log(`  Hard: ${byDifficulty.hard}题`);

  // 显示一些示例
  console.log('\n示例调整:');
  adjustments.slice(0, 5).forEach(adj => {
    console.log(`  ${adj.difficulty}: ${adj.oldScore} → ${adj.newScore}`);
  });
}

async function main() {
  const subjects = ['数学', '英语', '物理', '化学'];

  for (const subject of subjects) {
    await adjustSubjectScores(subject);
  }

  console.log('\n✨ 所有科目分值调整完成！');
}

main()
  .then(() => process.exit(0))
  .catch(err => {
    console.error(err);
    process.exit(1);
  });
