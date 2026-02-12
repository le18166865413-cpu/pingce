/**
 * 批量调整所有科目分值到标准范围
 */

async function adjustAllScores() {
  const subjects = ['数学', '物理', '化学', '英语'];

  for (const subject of subjects) {
    console.log(`\n========================================`);
    console.log(`调整 ${subject} 分值...`);
    console.log(`========================================`);

    try {
      const response = await fetch('http://localhost:5000/api/questions/adjust-scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject,
          dryRun: false,
          limit: 1000, // 调整所有题目
        }),
      });

      const result = await response.json();

      console.log(`总题数: ${result.totalQuestions}`);
      console.log(`已处理: ${result.processed}`);
      console.log(`✓ 完成`);
    } catch (error) {
      console.error(`✗ 失败:`, error);
    }
  }

  console.log('\n✨ 所有科目分值调整完成！');
}

adjustAllScores()
  .then(() => process.exit(0))
  .catch(err => {
    console.error(err);
    process.exit(1);
  });
