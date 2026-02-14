import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { sql } from 'drizzle-orm';
import { LLMClient, Config } from 'coze-coding-dev-sdk';

export async function POST(request: NextRequest) {
  try {
    const { limit = 10 } = await request.json();
    const db = await getDb();

    console.log('🔧 开始处理答案冲突...');

    // 1. 查找答案冲突的题目
    const conflictQuery = sql`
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
          'questionNumber', question_number,
          'options', options
        )) as question_list
      FROM questions
      GROUP BY content
      HAVING COUNT(DISTINCT correct_answer) > 1
    `;

    const conflictResult = await db.execute(conflictQuery);
    const conflictGroups = conflictResult.rows
      .filter((row: any) => row.question_list.length > 1)
      .map((row: any) => ({
        content: row.question_list[0].content,
        questions: row.question_list,
      }));

    console.log(`📊 找到 ${conflictGroups.length} 组答案冲突`);

    if (conflictGroups.length === 0) {
      return NextResponse.json({
        success: true,
        message: '没有找到答案冲突的题目',
        processed: 0,
        errors: [],
      });
    }

    // 2. 使用 DeepSeek 处理冲突
    const config = new Config();
    const llm = new LLMClient(config);

    const processed = [];
    const errors = [];

    // 限制处理数量
    const toProcess = conflictGroups.slice(0, limit);

    for (const group of toProcess) {
      try {
        const prompt = `
以下是一道题目及其不同的版本，请帮我判断哪个版本是正确的，或者这些版本是否是同一道题的不同形式。

题目内容：${group.questions[0].content}

不同版本的信息：
${group.questions.map((q: any, idx: number) => `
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

注意：
- keep_all: 保留所有版本（题目不同）
- keep_one: 保留一个版本（题目相同，删除其他）
- delete_all: 删除所有版本（题目无效）
- need_manual_review: 需要人工审核
`;

        const response = await llm.invoke([
          {
            role: 'system',
            content: '你是一位专业的教师，擅长判断题目的正确性和一致性。'
          },
          {
            role: 'user',
            content: prompt
          }
        ], { model: 'deepseek-v3-2-251201' });

        let content = response.content || '';

        // 提取JSON
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
          throw new Error('无法解析LLM响应');
        }

        const result = JSON.parse(jsonMatch[0]);

        if (result.recommendation === 'keep_one' && result.correctAnswer) {
          // 保留一个，删除其他
          const keepId = group.questions[0].id; // 保留第一个
          const deleteIds = group.questions
            .filter((q: any) => q.id !== keepId)
            .map((q: any) => q.id);

          // 删除其他版本
          for (const id of deleteIds) {
            await db.execute(
              sql`DELETE FROM questions WHERE id = ${id}`
            );
          }

          // 更新保留题目的答案
          await db.execute(
            sql`UPDATE questions SET correct_answer = ${result.correctAnswer} WHERE id = ${keepId}`
          );

          processed.push({
            content: group.content.substring(0, 50),
            action: 'keep_one',
            keptId: keepId,
            deletedIds: deleteIds,
            correctAnswer: result.correctAnswer,
          });

          console.log(`   ✅ 保留 ${keepId}，删除 ${deleteIds.length} 个重复`);
        } else if (result.recommendation === 'delete_all') {
          // 全部删除
          const allIds = group.questions.map((q: any) => q.id);

          for (const id of allIds) {
            await db.execute(
              sql`DELETE FROM questions WHERE id = ${id}`
            );
          }

          processed.push({
            content: group.content.substring(0, 50),
            action: 'delete_all',
            deletedIds: allIds,
          });

          console.log(`   ✅ 删除无效题目: ${allIds.length} 个`);
        } else {
          console.log(`   ⚠️  需要人工审核: ${group.content.substring(0, 30)}...`);
          processed.push({
            content: group.content.substring(0, 50),
            action: result.recommendation || 'need_manual_review',
            reasoning: result.reasoning,
          });
        }

        // 避免频繁调用
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (error: any) {
        const errorMsg = `处理答案冲突失败: ${group.content.substring(0, 30)}...`;
        errors.push({
          content: group.content.substring(0, 50),
          error: error.message,
        });
        console.error(`   ❌ ${errorMsg}`, error);
      }
    }

    return NextResponse.json({
      success: true,
      message: `处理完成：${processed.length} 组，错误 ${errors.length} 组`,
      processed,
      errors,
      remaining: conflictGroups.length - processed.length,
    });
  } catch (error: any) {
    console.error('处理答案冲突失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  // 返回待处理的答案冲突数量
  try {
    const db = await getDb();

    const conflictQuery = sql`
      SELECT
        jsonb_agg(jsonb_build_object(
          'id', id,
          'content', content,
          'correctAnswer', correct_answer,
          'category', category
        )) as question_list
      FROM questions
      GROUP BY content
      HAVING COUNT(DISTINCT correct_answer) > 1
    `;

    const conflictResult = await db.execute(conflictQuery);
    const conflictGroups = conflictResult.rows
      .filter((row: any) => row.question_list.length > 1);

    return NextResponse.json({
      success: true,
      count: conflictGroups.length,
      totalQuestions: conflictGroups.reduce((sum: number, row: any) => sum + row.question_list.length, 0),
      conflicts: conflictGroups.slice(0, 5).map((row: any) => ({
        content: row.question_list[0].content.substring(0, 50),
        answers: [...new Set(row.question_list.map((q: any) => q.correctAnswer).filter(Boolean))],
        count: row.question_list.length,
      })),
    });
  } catch (error: any) {
    console.error('查询答案冲突失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 }
    );
  }
}
