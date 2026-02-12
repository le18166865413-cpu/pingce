import { questions } from '../src/db/schema';
import { db } from '../src/db';
import { eq } from 'drizzle-orm';

async function checkEnglishQuestions() {
  console.log('正在查询英语题目...\n');

  const englishQuestions = await db
    .select()
    .from(questions)
    .where(eq(questions.subject, '英语'))
    .limit(5);

  console.log(`英语题目总数: ${englishQuestions.length}`);
  console.log('\n前5道英语题目:\n');

  englishQuestions.forEach((q, i) => {
    console.log(`题目 ${i + 1} (ID: ${q.id}):`);
    console.log(`  内容: ${q.content}`);
    console.log(`  分类: ${q.category}`);
    console.log(`  难度: ${q.difficulty}`);

    // 检查options字段
    console.log(`  选项类型: ${typeof q.options}`);
    if (q.options) {
      if (typeof q.options === 'string') {
        const parsed = JSON.parse(q.options);
        console.log(`  选项: ${JSON.stringify(parsed, null, 2)}`);
      } else {
        console.log(`  选项: ${JSON.stringify(q.options, null, 2)}`);
      }
    } else {
      console.log(`  选项: 无`);
    }

    console.log(`  答案: ${q.answer}`);
    console.log('');
  });

  // 检查是否有选项缺少ABCD前缀的情况
  console.log('\n检查选项格式...');
  let hasFormatIssue = false;
  englishQuestions.forEach((q, i) => {
    if (q.options) {
      let opts;
      if (typeof q.options === 'string') {
        opts = JSON.parse(q.options);
      } else {
        opts = q.options;
      }

      // 检查每个选项是否以A./B./C./D.开头
      if (Array.isArray(opts)) {
        const missingPrefix = opts.some((opt, idx) => {
          const prefix = ['A.', 'B.', 'C.', 'D.'][idx];
          return !opt.toString().startsWith(prefix);
        });

        if (missingPrefix) {
          console.log(`❌ 题目 ${i + 1} 的选项格式不正确: ${opts.join(', ')}`);
          hasFormatIssue = true;
        }
      }
    }
  });

  if (!hasFormatIssue) {
    console.log('✓ 所有选项格式正确，都包含ABCD前缀');
  }

  process.exit(0);
}

checkEnglishQuestions().catch(e => {
  console.error('错误:', e);
  process.exit(1);
});
