/**
 * 题库去重处理脚本
 * 1. 完全重复的题目：删除重复项，保留一个
 * 2. 内容相同但答案不同：使用DeepSeek确认后修改或删除
 * 3. 内容相同但知识点不同：使用DeepSeek重新归类
 */

import { getDb } from 'coze-coding-dev-sdk';
import { questions } from '@/storage/database/shared/schema';
import { sql, eq, and } from 'drizzle-orm';
import { LLM } from '@coze-coding-dev-sdk';

interface DeduplicationResult {
  totalProcessed: number;
  exactDuplicatesRemoved: number;
  answerConflictsResolved: number;
  categoryConflictsResolved: number;
  errors: string[];
}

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

/**
 * 获取完全重复的题目
 */
async function getExactDuplicates(db: any) {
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
  return result.rows
    .filter((row: any) => row.question_list.length > 1)
    .map((row: any) => ({
      content: row.question_list[0].content,
      questions: row.question_list,
    }));
}

/**
 * 选择要保留的题目
 * 优先级：真题 > 模拟题 > 练习题
 * 同等条件下，保留创建时间较早的记录
 */
function selectQuestionToKeep(questionGroup: any[]): string {
  const priority = {
    real: 3,
    simulation: 2,
    practice: 1,
  };

  // 按优先级和创建时间排序
  questionGroup.sort((a, b) => {
    const priorityDiff = priority[b.questionTag] - priority[a.questionTag];
    if (priorityDiff !== 0) return priorityDiff;
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });

  return questionGroup[0].id;
}

/**
 * 删除重复题目（保留一个）
 */
async function removeExactDuplicates(db: any, duplicateGroups: DuplicateGroup[]) {
  let removedCount = 0;
  const errors: string[] = [];

  for (const group of duplicateGroups) {
    try {
      const keepId = selectQuestionToKeep(group.questions);
      const deleteIds = group.questions
        .filter((q) => q.id !== keepId)
        .map((q) => q.id);

      if (deleteIds.length === 0) continue;

      // 删除重复题目
      await db.execute(
        sql`DELETE FROM questions WHERE id = ANY(${deleteIds})`
      );

      removedCount += deleteIds.length;
      console.log(`   ✅ 删除 ${deleteIds.length} 个重复题目（保留: ${keepId}）`);
    } catch (error) {
      const errorMsg = `删除重复题目失败: ${group.questions[0].content.substring(0, 30)}...`;
      errors.push(errorMsg);
      console.error(`   ❌ ${errorMsg}`, error);
    }
  }

  return { removedCount, errors };
}

/**
 * 使用 DeepSeek 处理答案冲突
 */
async function resolveAnswerConflictsWithLLM(db: any, conflictGroups: DuplicateGroup[]): Promise<{ resolved: number; errors: string[] }> {
  let resolvedCount = 0;
  const errors: string[] = [];

  const llm = new LLM({
    apiKey: process.env.COZE_API_KEY || '',
    baseURL: process.env.COZE_API_BASE_URL || '',
    model: 'deepseek-chat',
  });

  for (const group of conflictGroups.slice(0, 10)) { // 限制处理数量
    try {
      const prompt = `
以下是一道题目及其不同的版本，请帮我判断哪个版本是正确的，或者这些版本是否是同一道题的不同形式。

题目内容：${group.questions[0].content}

不同版本的信息：
${group.questions.map((q, idx) => `
版本${idx + 1}:
  - ID: ${q.id}
  - 答案: ${q.correctAnswer || '未设置'}
  - 知识点: ${q.category}
  - 难度: ${q.difficulty}
  - 题型标签: ${q.questionTag}
  - 选项: ${JSON.stringify(q.options) || '无'}
`).join('\n')}

请判断：
1. 这些版本是否是同一道题？
2. 如果是同一道题，正确的答案是什么？
3. 如果不是同一道题，它们的区别是什么？

请以JSON格式返回：
{
  "isSameQuestion": true/false,
  "correctAnswer": "A/B/C/D/...",
  "reasoning": "判断理由",
  "recommendation": "keep_all/keep_one/delete_all/need_manual_review"
}
`;

      const response = await llm.chat({
        messages: [
          {
            role: 'system',
            content: '你是一位专业的教师，擅长判断题目的正确性和一致性。'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        stream: false,
      });

      let content = response?.output || response?.choices?.[0]?.message?.content || '';

      // 提取JSON
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('无法解析LLM响应');
      }

      const result = JSON.parse(jsonMatch[0]);

      if (result.recommendation === 'keep_one' && result.correctAnswer) {
        // 保留一个，删除其他
        const keepId = selectQuestionToKeep(group.questions);
        const deleteIds = group.questions
          .filter((q) => q.id !== keepId)
          .map((q) => q.id);

        await db.execute(
          sql`DELETE FROM questions WHERE id = ANY(${deleteIds})`
        );

        // 更新保留题目的答案
        await db.execute(
          sql`UPDATE questions SET correct_answer = ${result.correctAnswer} WHERE id = ${keepId}`
        );

        resolvedCount += deleteIds.length;
        console.log(`   ✅ 答案冲突解决: 保留 ${keepId}，删除 ${deleteIds.length} 个重复`);
      } else if (result.recommendation === 'delete_all') {
        // 全部删除
        const allIds = group.questions.map((q) => q.id);
        await db.execute(
          sql`DELETE FROM questions WHERE id = ANY(${allIds})`
        );

        resolvedCount += allIds.length;
        console.log(`   ✅ 删除无效题目: ${allIds.length} 个`);
      } else {
        console.log(`   ⚠️  需要人工审核: ${group.questions[0].content.substring(0, 30)}...`);
      }

      // 避免频繁调用
      await new Promise(resolve => setTimeout(resolve, 1000));
    } catch (error) {
      const errorMsg = `处理答案冲突失败: ${group.questions[0].content.substring(0, 30)}...`;
      errors.push(errorMsg);
      console.error(`   ❌ ${errorMsg}`, error);
    }
  }

  return { resolved: resolvedCount, errors };
}

/**
 * 使用 DeepSeek 重新归类知识点
 */
async function resolveCategoryConflictsWithLLM(db: any, conflictGroups: DuplicateGroup[]): Promise<{ resolved: number; errors: string[] }> {
  let resolvedCount = 0;
  const errors: string[] = [];

  const llm = new LLM({
    apiKey: process.env.COZE_API_KEY || '',
    baseURL: process.env.COZE_API_BASE_URL || '',
    model: 'deepseek-chat',
  });

  for (const group of conflictGroups.slice(0, 10)) { // 限制处理数量
    try {
      const subject = group.questions[0].subject;
      const content = group.questions[0].content;

      const prompt = `
这是一道${subject}题目，请你根据题目内容判断它应该属于哪个知识点分类。

题目内容：${content}

当前被错误分类到以下知识点：
${[...new Set(group.questions.map(q => q.category))].join(', ')}

请根据题目的核心知识点，从以下标准知识点中选择一个最合适的：
- 化学反应与能量
- 元素化合物
- 元素周期律
- 物质的量与化学计量
- 化学反应速率与化学平衡
- 电解质溶液
- 电化学基础
- 化学实验基础

请以JSON格式返回：
{
  "correctCategory": "正确的知识点分类",
  "reasoning": "判断理由"
}
`;

      const response = await llm.chat({
        messages: [
          {
            role: 'system',
            content: '你是一位专业的化学教师，擅长题目知识点分类。'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        stream: false,
      });

      let content_llm = response?.output || response?.choices?.[0]?.message?.content || '';

      // 提取JSON
      const jsonMatch = content_llm.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('无法解析LLM响应');
      }

      const result = JSON.parse(jsonMatch[0]);

      if (result.correctCategory) {
        // 更新所有相同内容的题目到正确的知识点
        await db.execute(
          sql`UPDATE questions SET category = ${result.correctCategory} WHERE content = ${content}`
        );

        resolvedCount += group.questions.length;
        console.log(`   ✅ 知识点重新归类: ${content.substring(0, 30)}... → ${result.correctCategory}`);
      }

      // 避免频繁调用
      await new Promise(resolve => setTimeout(resolve, 1000));
    } catch (error) {
      const errorMsg = `处理知识点冲突失败: ${group.questions[0].content.substring(0, 30)}...`;
      errors.push(errorMsg);
      console.error(`   ❌ ${errorMsg}`, error);
    }
  }

  return { resolved: resolvedCount, errors };
}

/**
 * 主去重函数
 */
async function deduplicateQuestions() {
  const db = await getDb();
  const result: DeduplicationResult = {
    totalProcessed: 0,
    exactDuplicatesRemoved: 0,
    answerConflictsResolved: 0,
    categoryConflictsResolved: 0,
    errors: [],
  };

  console.log('🔧 开始题库去重处理...\n');

  // 1. 处理完全重复的题目
  console.log('📋 步骤 1: 处理完全重复的题目');
  console.log('   正在查找重复题目...');
  const exactDuplicates = await getExactDuplicates(db);
  console.log(`   找到 ${exactDuplicates.length} 组完全重复的题目`);

  if (exactDuplicates.length > 0) {
    console.log('   开始删除重复题目...');
    const { removedCount, errors } = await removeExactDuplicates(db, exactDuplicates);
    result.exactDuplicatesRemoved = removedCount;
    result.errors.push(...errors);
    console.log(`   ✅ 删除了 ${removedCount} 个重复题目\n`);
  }

  // 2. 处理内容相同但答案不同的题目
  console.log('📋 步骤 2: 处理内容相同但答案不同的题目');
  console.log('   正在查找答案冲突...');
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

  console.log(`   找到 ${answerConflicts.length} 组答案冲突的题目`);

  if (answerConflicts.length > 0) {
    console.log('   使用 DeepSeek 处理答案冲突...');
    const { resolved, errors } = await resolveAnswerConflictsWithLLM(db, answerConflicts);
    result.answerConflictsResolved = resolved;
    result.errors.push(...errors);
    console.log(`   ✅ 处理了 ${resolved} 个答案冲突\n`);
  }

  // 3. 处理内容相同但知识点不同的题目
  console.log('📋 步骤 3: 处理内容相同但知识点不同的题目');
  console.log('   正在查找知识点冲突...');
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

  console.log(`   找到 ${categoryConflicts.length} 组知识点冲突的题目`);

  if (categoryConflicts.length > 0) {
    console.log('   使用 DeepSeek 重新归类知识点...');
    const { resolved, errors } = await resolveCategoryConflictsWithLLM(db, categoryConflicts);
    result.categoryConflictsResolved = resolved;
    result.errors.push(...errors);
    console.log(`   ✅ 重新归类了 ${resolved} 个题目\n`);
  }

  result.totalProcessed =
    result.exactDuplicatesRemoved +
    result.answerConflictsResolved +
    result.categoryConflictsResolved;

  // 输出总结
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  console.log('✅ 去重处理完成!\n');
  console.log('📊 处理统计:');
  console.log(`   完全重复题目删除: ${result.exactDuplicatesRemoved} 题`);
  console.log(`   答案冲突解决: ${result.answerConflictsResolved} 题`);
  console.log(`   知识点重新归类: ${result.categoryConflictsResolved} 题`);
  console.log(`   总计处理: ${result.totalProcessed} 题`);

  if (result.errors.length > 0) {
    console.log(`\n⚠️  发生 ${result.errors.length} 个错误:`);
    result.errors.forEach((error, idx) => {
      console.log(`   ${idx + 1}. ${error}`);
    });
  }

  return result;
}

// 执行去重
deduplicateQuestions()
  .then((result) => {
    console.log('\n✅ 去重脚本执行完成!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ 去重脚本执行失败:', error);
    process.exit(1);
  });
