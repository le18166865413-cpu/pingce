/**
 * 题库去重处理脚本（第1步：删除完全重复的题目）
 */

import { getDb } from 'coze-coding-dev-sdk';
import { sql } from 'drizzle-orm';

function selectQuestionToKeep(questionGroup: any[]): string {
  const priority: Record<string, number> = {
    real: 3,
    simulation: 2,
    practice: 1,
  };

  questionGroup.sort((a, b) => {
    const priorityDiff = priority[b.questionTag || 'practice'] - priority[a.questionTag || 'practice'];
    if (priorityDiff !== 0) return priorityDiff;
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });

  return questionGroup[0].id;
}

async function removeExactDuplicates() {
  const db = await getDb();

  console.log('🔧 开始删除完全重复的题目...\n');

  // 1. 获取完全重复的题目
  console.log('📋 步骤 1: 查找完全重复的题目...');
  const query = sql`
    SELECT
      jsonb_agg(jsonb_build_object(
        'id', id,
        'content', content,
        'subject', subject,
        'category', category,
        'difficulty', difficulty,
        'score', score,
        'correctAnswer', correct_answer,
        'questionTag', question_tag,
        'createdAt', created_at,
        'questionNumber', question_number
      )) as question_list
    FROM questions
    GROUP BY content
    HAVING COUNT(*) > 1
  `;

  const result = await db.execute(query);
  const duplicateGroups = result.rows
    .filter((row: any) => row.question_list.length > 1)
    .map((row: any) => ({
      content: row.question_list[0].content,
      questions: row.question_list,
    }));

  console.log(`   找到 ${duplicateGroups.length} 组完全重复的题目\n`);

  if (duplicateGroups.length === 0) {
    console.log('✅ 没有找到完全重复的题目');
    return;
  }

  // 2. 删除重复题目
  console.log('📋 步骤 2: 删除重复题目...');
  let totalDeleted = 0;
  let errorCount = 0;

  for (const group of duplicateGroups) {
    try {
      const keepId = selectQuestionToKeep(group.questions);
      const deleteIds = group.questions
        .filter((q: any) => q.id !== keepId)
        .map((q: any) => q.id);

      if (deleteIds.length === 0) continue;

      // 删除重复题目（逐个删除）
      for (const id of deleteIds) {
        await db.execute(
          sql`DELETE FROM questions WHERE id = ${id}`
        );
      }

      totalDeleted += deleteIds.length;

      if (totalDeleted % 100 === 0) {
        console.log(`   已删除 ${totalDeleted} 个重复题目...`);
      }
    } catch (error) {
      errorCount++;
      console.error(`   ❌ 删除失败: ${group.questions[0].content.substring(0, 30)}...`, error);
    }
  }

  console.log(`\n✅ 删除完成！`);
  console.log(`   总共删除: ${totalDeleted} 个重复题目`);
  console.log(`   保留: ${duplicateGroups.length} 个题目`);
  console.log(`   错误: ${errorCount} 个`);

  return totalDeleted;
}

removeExactDuplicates()
  .then((deletedCount) => {
    console.log(`\n✅ 去重脚本执行完成！删除了 ${deletedCount} 个重复题目`);
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ 去重脚本执行失败:', error);
    process.exit(1);
  });
