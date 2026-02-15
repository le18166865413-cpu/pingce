/**
 * 排查题库重复题目脚本
 */

import { getDb } from 'coze-coding-dev-sdk';
import { questions } from '@/storage/database/shared/schema';
import { sql } from 'drizzle-orm';

interface DuplicateGroup {
  key: string;
  count: number;
  questions: Array<{
    id: string;
    content: string;
    subject: string;
    category: string;
    difficulty: string;
    score: string;
    questionNumber: number;
  }>;
}

interface DuplicateReport {
  totalQuestions: number;
  duplicateByContent: DuplicateGroup[];
  duplicateByContentAndAnswer: DuplicateGroup[];
  duplicateByContentAndCategory: DuplicateGroup[];
  stats: {
    exactDuplicates: number; // 完全重复（内容相同）
    withDifferentAnswer: number; // 内容相同但答案不同
    withDifferentCategory: number; // 内容相同但知识点不同
  };
}

async function findDuplicateQuestions() {
  // 连接数据库
  const db = await getDb();

  console.log('🔍 开始排查题库重复题目...\n');

  // 1. 获取总题数
  const [totalResult] = await db.select({ count: sql<number>`count(*)` }).from(questions);
  const totalQuestions = Number(totalResult.count);
  console.log(`📊 总题数: ${totalQuestions}\n`);

  const report: DuplicateReport = {
    totalQuestions,
    duplicateByContent: [],
    duplicateByContentAndAnswer: [],
    duplicateByContentAndCategory: [],
    stats: {
      exactDuplicates: 0,
      withDifferentAnswer: 0,
      withDifferentCategory: 0,
    },
  };

  // 2. 查找完全重复的题目（基于内容）
  console.log('📋 查找完全重复的题目（内容相同）...');
  const duplicateContentQuery = sql`
    SELECT
      content,
      COUNT(*) as count,
      jsonb_agg(jsonb_build_object(
        'id', id,
        'content', content,
        'subject', subject,
        'category', category,
        'difficulty', difficulty,
        'score', score,
        'questionNumber', question_number
      )) as question_list
    FROM questions
    GROUP BY content
    HAVING COUNT(*) > 1
    ORDER BY count DESC
  `;

  const contentDuplicates = await db.execute(duplicateContentQuery);
  report.duplicateByContent = contentDuplicates.rows.map((row: any) => ({
    key: row.content.substring(0, 50) + (row.content.length > 50 ? '...' : ''),
    count: Number(row.count),
    questions: row.question_list,
  }));
  report.stats.exactDuplicates = contentDuplicates.rows.length;

  console.log(`   找到 ${contentDuplicates.rows.length} 组完全重复的题目\n`);

  // 3. 查找内容相同但答案不同的题目
  console.log('📋 查找内容相同但答案不同的题目...');
  const duplicateContentAndAnswerQuery = sql`
    SELECT
      content,
      correct_answer,
      COUNT(*) as count,
      jsonb_agg(jsonb_build_object(
        'id', id,
        'content', content,
        'subject', subject,
        'category', category,
        'difficulty', difficulty,
        'score', score,
        'questionNumber', question_number,
        'correctAnswer', correct_answer
      )) as question_list
    FROM questions
    GROUP BY content, correct_answer
    HAVING COUNT(*) > 1
    ORDER BY count DESC
  `;

  const answerDuplicates = await db.execute(duplicateContentAndAnswerQuery);
  report.duplicateByContentAndAnswer = answerDuplicates.rows.map((row: any) => ({
    key: row.content.substring(0, 50) + (row.content.length > 50 ? '...' : ''),
    count: Number(row.count),
    questions: row.question_list,
  }));
  report.stats.withDifferentAnswer = answerDuplicates.rows.length;

  console.log(`   找到 ${answerDuplicates.rows.length} 组内容相同但答案不同的题目\n`);

  // 4. 查找内容相同但知识点不同的题目
  console.log('📋 查找内容相同但知识点不同的题目...');
  const duplicateContentAndCategoryQuery = sql`
    SELECT
      content,
      category,
      COUNT(*) as count,
      jsonb_agg(jsonb_build_object(
        'id', id,
        'content', content,
        'subject', subject,
        'category', category,
        'difficulty', difficulty,
        'score', score,
        'questionNumber', question_number
      )) as question_list
    FROM questions
    GROUP BY content, category
    HAVING COUNT(*) > 1
    ORDER BY count DESC
  `;

  const categoryDuplicates = await db.execute(duplicateContentAndCategoryQuery);
  report.duplicateByContentAndCategory = categoryDuplicates.rows.map((row: any) => ({
    key: row.content.substring(0, 50) + (row.content.length > 50 ? '...' : ''),
    count: Number(row.count),
    questions: row.question_list,
  }));
  report.stats.withDifferentCategory = categoryDuplicates.rows.length;

  console.log(`   找到 ${categoryDuplicates.rows.length} 组内容相同但知识点不同的题目\n`);

  // 5. 按科目统计重复情况
  console.log('📊 按科目统计重复情况...');
  const subjectStatsResult = await db.execute(sql`
    SELECT
      subject,
      COUNT(*) as total,
      COUNT(DISTINCT content) as unique_content
    FROM questions
    GROUP BY subject
    ORDER BY total DESC
  `);
  const subjectStats = subjectStatsResult.rows;

  console.log('\n┌────────────┬────────┬──────────┬──────────┐');
  console.log('│ 科目       │ 总题数 │ 唯一内容 │ 重复率  │');
  console.log('├────────────┼────────┼──────────┼──────────┤');
  subjectStats.forEach((stat: any) => {
    const total = Number(stat.total);
    const unique = Number(stat.unique_content);
    const duplicates = total - unique;
    const rate = ((duplicates / total) * 100).toFixed(1);
    console.log(`│ ${stat.subject.padEnd(10)} │ ${total.toString().padStart(6)} │ ${unique.toString().padStart(8)} │ ${rate.padStart(8)}% │`);
  });
  console.log('└────────────┴────────┴──────────┴──────────┘\n');

  // 6. 输出重复题目详情
  if (report.duplicateByContent.length > 0) {
    console.log('🔴 完全重复的题目详情（前5组）:\n');
    report.duplicateByContent.slice(0, 5).forEach((group, idx) => {
      console.log(`${idx + 1}. 重复次数: ${group.count}`);
      console.log(`   题目: ${group.key}`);
      console.log(`   涉及科目: ${[...new Set(group.questions.map((q: any) => q.subject))].join(', ')}`);
      console.log(`   涉及知识点: ${[...new Set(group.questions.map((q: any) => q.category))].join(', ')}`);
      group.questions.forEach((q: any, qIdx: number) => {
        console.log(`   [${qIdx + 1}] ID: ${q.id}, 科目: ${q.subject}, 难度: ${q.difficulty}, 分数: ${q.score}`);
      });
      console.log('');
    });
  }

  if (report.stats.withDifferentAnswer > 0 && report.stats.withDifferentAnswer !== report.stats.exactDuplicates) {
    console.log('🟡 内容相同但答案不同的题目（前5组）:\n');
    report.duplicateByContentAndAnswer.slice(0, 5).forEach((group, idx) => {
      console.log(`${idx + 1}. 重复次数: ${group.count}`);
      console.log(`   题目: ${group.key}`);
      group.questions.forEach((q: any, qIdx: number) => {
        console.log(`   [${qIdx + 1}] ID: ${q.id}, 答案: ${q.correctAnswer || 'N/A'}, 科目: ${q.subject}`);
      });
      console.log('');
    });
  }

  if (report.stats.withDifferentCategory > 0 && report.stats.withDifferentCategory !== report.stats.exactDuplicates) {
    console.log('🟠 内容相同但知识点不同的题目（前5组）:\n');
    report.duplicateByContentAndCategory.slice(0, 5).forEach((group, idx) => {
      console.log(`${idx + 1}. 重复次数: ${group.count}`);
      console.log(`   题目: ${group.key}`);
      const categories = [...new Set(group.questions.map((q: any) => q.category))];
      console.log(`   涉及知识点: ${categories.join(', ')}`);
      console.log('');
    });
  }

  // 7. 生成总结报告
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  console.log('📈 重复题目排查总结:\n');
  console.log(`   总题数: ${report.totalQuestions}`);
  console.log(`   完全重复组数: ${report.stats.exactDuplicates}`);
  console.log(`   内容相同但答案不同: ${report.stats.withDifferentAnswer}`);
  console.log(`   内容相同但知识点不同: ${report.stats.withDifferentCategory}`);
  console.log('');

  // 8. 去重建议
  console.log('💡 去重建议:\n');
  if (report.stats.exactDuplicates > 0) {
    console.log('   ⚠️  发现完全重复的题目，建议删除重复项，保留一个即可');
    console.log('   📌 优先保留：真题 > 模拟题 > 练习题');
    console.log('   📌 同等条件下，保留创建时间较早的记录');
  }
  if (report.stats.withDifferentAnswer > report.stats.exactDuplicates) {
    console.log('   ⚠️  发现内容相同但答案不同的题目，需要人工确认');
    console.log('   📌 可能是题目录入错误或题目变体，需要逐一核对');
  }
  if (report.stats.withDifferentCategory > report.stats.exactDuplicates) {
    console.log('   ⚠️  发现内容相同但知识点不同的题目');
    console.log('   📌 可能是知识点分类错误，需要重新归类');
  }
  console.log('');

  // 9. 保存报告到文件
  const fs = require('fs');
  const path = require('path');
  const reportPath = path.join(process.cwd(), 'duplicate-questions-report.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf-8');
  console.log(`✅ 详细报告已保存到: ${reportPath}\n`);

  return report;
}

// 执行排查
findDuplicateQuestions()
  .then((report) => {
    console.log('✅ 排查完成!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ 排查失败:', error);
    process.exit(1);
  });
