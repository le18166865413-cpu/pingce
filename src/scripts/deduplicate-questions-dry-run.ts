/**
 * 题库去重处理脚本（测试模式）
 * 不会真正删除或修改数据，只是展示将要执行的操作
 */

import { getDb } from 'coze-coding-dev-sdk';
import { sql } from 'drizzle-orm';

interface DuplicateGroup {
  content: string;
  questions: Array<{
    id: string;
    content: string;
    subject: string;
    category: string;
    difficulty: string;
    score: string;
    correctAnswer: string | null;
    questionTag: string;
    createdAt: string;
    questionNumber: number;
  }>;
}

function selectQuestionToKeep(questionGroup: any[]): { id: string; reason: string } {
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

  const keep = questionGroup[0];
  const reason = `题型标签: ${keep.questionTag} (优先级${priority[keep.questionTag || 'practice']}), 创建时间: ${keep.createdAt}`;

  return { id: keep.id, reason };
}

async function dryRunDeduplication() {
  const db = await getDb();

  console.log('🔍 题库去重测试模式（不会真正删除数据）\n');

  // 1. 完全重复的题目
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('📋 步骤 1: 完全重复的题目');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  const exactDuplicatesQuery = sql`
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

  const exactDuplicatesResult = await db.execute(exactDuplicatesQuery);
  const exactDuplicates = exactDuplicatesResult.rows
    .filter((row: any) => row.question_list.length > 1)
    .map((row: any) => ({
      content: row.question_list[0].content,
      questions: row.question_list,
    }));

  console.log(`找到 ${exactDuplicates.length} 组完全重复的题目\n`);

  // 显示前10组
  exactDuplicates.slice(0, 10).forEach((group, idx) => {
    console.log(`${idx + 1}. "${group.content.substring(0, 50)}..."`);
    console.log(`   重复次数: ${group.questions.length}`);

    const keep = selectQuestionToKeep(group.questions);
    console.log(`   🟢 保留: ${keep.id}`);
    console.log(`      原因: ${keep.reason}`);

    const toDelete = group.questions.filter((q: any) => q.id !== keep.id);
    console.log(`   🔴 删除: ${toDelete.map((q: any) => q.id).join(', ')}`);
    console.log('');
  });

  if (exactDuplicates.length > 10) {
    console.log(`   ... 还有 ${exactDuplicates.length - 10} 组\n`);
  }

  // 统计
  let totalDuplicates = exactDuplicates.reduce((sum, g) => sum + g.questions.length, 0);
  let toDeleteCount = totalDuplicates - exactDuplicates.length;
  console.log(`统计:`);
  console.log(`  重复题目总数: ${totalDuplicates}`);
  console.log(`  保留题目数: ${exactDuplicates.length}`);
  console.log(`  删除题目数: ${toDeleteCount}`);
  console.log(`  节省空间: ${(toDeleteCount / totalDuplicates * 100).toFixed(1)}%`);
  console.log('');

  // 2. 内容相同但答案不同的题目
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('📋 步骤 2: 内容相同但答案不同的题目');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  const answerConflictsQuery = sql`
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
    HAVING COUNT(DISTINCT correct_answer) > 1
  `;

  const answerConflictsResult = await db.execute(answerConflictsQuery);
  const answerConflicts = answerConflictsResult.rows
    .filter((row: any) => row.question_list.length > 1)
    .map((row: any) => ({
      content: row.question_list[0].content,
      questions: row.question_list,
    }));

  console.log(`找到 ${answerConflicts.length} 组答案冲突的题目\n`);

  answerConflicts.slice(0, 5).forEach((group, idx) => {
    console.log(`${idx + 1}. "${group.content.substring(0, 50)}..."`);
    const answers = [...new Set(group.questions.map((q: any) => q.correctAnswer).filter(Boolean))];
    console.log(`   不同答案: ${answers.join(', ')}`);
    console.log(`   涉及题目: ${group.questions.length} 个`);
    console.log('');
  });

  if (answerConflicts.length > 5) {
    console.log(`   ... 还有 ${answerConflicts.length - 5} 组\n`);
  }

  // 3. 内容相同但知识点不同的题目
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('📋 步骤 3: 内容相同但知识点不同的题目');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  const categoryConflictsQuery = sql`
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
    HAVING COUNT(DISTINCT category) > 1
  `;

  const categoryConflictsResult = await db.execute(categoryConflictsQuery);
  const categoryConflicts = categoryConflictsResult.rows
    .filter((row: any) => row.question_list.length > 1)
    .map((row: any) => ({
      content: row.question_list[0].content,
      questions: row.question_list,
    }));

  console.log(`找到 ${categoryConflicts.length} 组知识点冲突的题目\n`);

  categoryConflicts.slice(0, 5).forEach((group, idx) => {
    console.log(`${idx + 1}. "${group.content.substring(0, 50)}..."`);
    const categories = [...new Set(group.questions.map((q: any) => q.category))];
    console.log(`   不同知识点: ${categories.join(', ')}`);
    console.log(`   涉及题目: ${group.questions.length} 个`);
    console.log('');
  });

  if (categoryConflicts.length > 5) {
    console.log(`   ... 还有 ${categoryConflicts.length - 5} 组\n`);
  }

  // 总结
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('📊 去重操作预览');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  console.log('操作类型:');
  console.log(`  1. 删除完全重复题目: ${toDeleteCount} 题`);
  console.log(`  2. 处理答案冲突: ${answerConflicts.reduce((sum, g) => sum + g.questions.length, 0)} 题`);
  console.log(`  3. 重新归类知识点: ${categoryConflicts.reduce((sum, g) => sum + g.questions.length, 0)} 题`);
  console.log('');
  console.log('⚠️  这只是测试模式，不会真正修改数据！');
  console.log('⚠️  如需执行实际去重，请运行: npx tsx src/scripts/deduplicate-questions.ts');
}

dryRunDeduplication()
  .then(() => {
    console.log('\n✅ 测试完成!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ 测试失败:', error);
    process.exit(1);
  });
