import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { sql } from 'drizzle-orm';
import { LLMClient, Config } from 'coze-coding-dev-sdk';

export async function POST(request: NextRequest) {
  try {
    const { limit = 10 } = await request.json();
    const db = await getDb();

    console.log('🔧 开始处理知识点冲突...');

    // 1. 查找知识点冲突的题目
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
          'questionNumber', question_number
        )) as question_list
      FROM questions
      GROUP BY content
      HAVING COUNT(DISTINCT category) > 1
    `;

    const conflictResult = await db.execute(conflictQuery);
    const conflictGroups = conflictResult.rows
      .filter((row: any) => row.question_list.length > 1)
      .map((row: any) => ({
        content: row.question_list[0].content,
        questions: row.question_list,
      }));

    console.log(`📊 找到 ${conflictGroups.length} 组知识点冲突`);

    if (conflictGroups.length === 0) {
      return NextResponse.json({
        success: true,
        message: '没有找到知识点冲突的题目',
        processed: 0,
        errors: [],
      });
    }

    // 2. 使用 DeepSeek 重新归类
    const config = new Config();
    const llm = new LLMClient(config);

    const processed = [];
    const errors = [];

    // 限制处理数量
    const toProcess = conflictGroups.slice(0, limit);

    for (const group of toProcess) {
      try {
        const subject = group.questions[0].subject;
        const content = group.questions[0].content;

        let categories: string[] = [];
        if (subject === '化学') {
          categories = [
            '化学反应与能量',
            '元素化合物',
            '元素周期律',
            '物质的量与化学计量',
            '化学反应速率与化学平衡',
            '电解质溶液',
            '电化学基础',
            '化学实验基础',
          ];
        } else if (subject === '物理') {
          categories = [
            '力学',
            '热学',
            '电磁学',
            '光学',
            '原子物理',
            '振动与波',
            '相对论',
          ];
        } else if (subject === '数学') {
          categories = [
            '函数与导数',
            '数列',
            '立体几何',
            '解析几何',
            '概率统计',
            '三角函数',
            '平面向量',
          ];
        } else if (subject === '英语') {
          categories = [
            '阅读理解',
            '完形填空',
            '语法填空',
            '短文改错',
            '写作',
          ];
        } else {
          categories = [...new Set(group.questions.map((q: any) => q.category))] as string[];
        }

        const prompt = `
这是一道${subject}题目，请你根据题目内容判断它应该属于哪个知识点分类。

题目内容：${content}

当前被错误分类到以下知识点：
${[...new Set(group.questions.map((q: any) => q.category))].join(', ')}

请根据题目的核心知识点，从以下标准知识点中选择一个最合适的：
${categories.map(c => `- ${c}`).join('\n')}

请以JSON格式返回：
{
  "correctCategory": "正确的知识点分类",
  "reasoning": "判断理由"
}

如果题目内容不属于以上任何知识点，请选择最接近的一个，并在reasoning中说明。
`;

        const response = await llm.invoke([
          {
            role: 'system',
            content: `你是一位专业的${subject}教师，擅长题目知识点分类。`
          },
          {
            role: 'user',
            content: prompt
          }
        ], { model: 'deepseek-v3-2-251201' });

        let content_llm = response.content || '';

        // 提取JSON
        const jsonMatch = content_llm.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
          throw new Error('无法解析LLM响应');
        }

        const result = JSON.parse(jsonMatch[0]);

        if (result.correctCategory) {
          // 更新所有相同内容的题目到正确的知识点
          const updateResult = await db.execute(
            sql`UPDATE questions SET category = ${result.correctCategory} WHERE content = ${content}`
          );

          processed.push({
            content: content.substring(0, 50),
            oldCategories: [...new Set(group.questions.map((q: any) => q.category))],
            newCategory: result.correctCategory,
            affectedQuestions: group.questions.length,
            reasoning: result.reasoning,
          });

          console.log(`   ✅ 知识点重新归类: ${content.substring(0, 30)}... → ${result.correctCategory}`);
        }

        // 避免频繁调用
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (error: any) {
        const errorMsg = `处理知识点冲突失败: ${group.content.substring(0, 30)}...`;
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
    console.error('处理知识点冲突失败:', error);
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
  // 返回待处理的知识点冲突数量
  try {
    const db = await getDb();

    const conflictQuery = sql`
      SELECT
        jsonb_agg(jsonb_build_object(
          'id', id,
          'content', content,
          'category', category,
          'subject', subject
        )) as question_list
      FROM questions
      GROUP BY content
      HAVING COUNT(DISTINCT category) > 1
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
        subject: row.question_list[0].subject,
        categories: [...new Set(row.question_list.map((q: any) => q.category))],
        count: row.question_list.length,
      })),
    });
  } catch (error: any) {
    console.error('查询知识点冲突失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 }
    );
  }
}
