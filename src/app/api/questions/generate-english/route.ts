import { NextRequest, NextResponse } from 'next/server';
import { LLMClient, Config } from 'coze-coding-dev-sdk';

// 题目生成配置
const CATEGORIES = [
  '时态语态', '名词性从句', '定语从句', '状语从句', '非谓语动词',
  '倒装句', '强调句', '虚拟语气', '主谓一致', '情态动词',
  '省略句', '词义辨析', '固定搭配', '短语动词',
  '主旨大意', '细节理解', '推理判断', '词义猜测', '观点态度',
  '语境线索', '词义辨析', '固定搭配', '逻辑关系',
  '句子结构', '过渡词', '逻辑连贯', '议论文', '应用文', '图表作文', '故事写作'
];

const DIFFICULTIES = ['easy', 'medium', 'hard'];

// 生成一批题目
async function generateQuestionBatch(
  client: LLMClient,
  batchConfig: { count: number; category: string; difficulty: string },
): Promise<any[]> {
  const { count, category, difficulty } = batchConfig;

  const prompt = `你是一位专业的高考英语题目出题专家。请根据以下要求生成 ${count} 道英语单选题：

**分类**: ${category}
**难度**: ${difficulty} (easy表示基础简单，medium表示中等偏难，hard表示困难复杂)

重要要求：
1. 每道题必须是单选题，只有1个正确答案
2. 每道题必须包含完整的题干和4个选项（A、B、C、D）
3. 4个选项必须都合理且符合语法规则，只有1个是正确答案
4. 正确答案必须唯一且明确
5. 提供详细的解题思路和知识点讲解
6. 标注涉及的知识点
7. 题目质量要符合高考英语标准
8. 确保题意清晰、无歧义
9. 选项设置要有迷惑性，符合高考出题规律
10. 禁止生成多选题，每题只能有一个正确答案

请严格按照以下JSON格式输出（必须是有效的JSON数组，不要包含任何其他文字）：

[
  {
    "content": "题干内容（英文）",
    "options": ["A. 选项1", "B. 选项2", "C. 选项3", "D. 选项4"],
    "correctAnswer": "正确答案（只能是一个字母，如'A'、'B'、'C'或'D'）",
    "difficulty": "${difficulty}",
    "category": "${category}",
    "explanation": "详细的解析说明（中文）",
    "knowledgePoints": ["知识点1", "知识点2"]
  }
]

注意：
1. 只输出JSON数组，不要添加任何额外的说明或文字
2. correctAnswer 字段只能是单个字母 'A'、'B'、'C' 或 'D' 之一
3. 每道题确保只有1个正确答案
4. 4个选项都要合理，不能明显错误`;

  try {
    const response = await client.invoke([
      { role: 'system', content: '你是专业的高考英语题目出题专家，严格按照要求的JSON格式输出，每道题必须是单选题，只输出JSON数组，不添加任何额外文字。' },
      { role: 'user', content: prompt },
    ], {
      temperature: 0.7,
    });

    // 清理返回的内容，提取JSON
    let content = response.content.trim();

    // 尝试找到JSON数组的开始和结束
    const jsonStart = content.indexOf('[');
    const jsonEnd = content.lastIndexOf(']');

    if (jsonStart !== -1 && jsonEnd !== -1) {
      content = content.substring(jsonStart, jsonEnd + 1);
    }

    const questions = JSON.parse(content);

    // 验证并规范化每道题
    return questions.map((q: any, index: number) => {
      // 验证正确答案是否是单个字母
      let validAnswer = q.correctAnswer || 'A';
      if (typeof validAnswer === 'string') {
        validAnswer = validAnswer.trim().toUpperCase();
        // 只取第一个字符
        validAnswer = validAnswer.charAt(0);
        // 确保在 A-D 范围内
        if (!['A', 'B', 'C', 'D'].includes(validAnswer)) {
          validAnswer = 'A';
        }
      } else {
        validAnswer = 'A';
      }

      return {
        id: `english-${category}-${difficulty}-${Date.now()}-${index}`,
        questionNumber: index + 1,
        content: q.content || '',
        options: Array.isArray(q.options) ? q.options : [],
        difficulty: q.difficulty || difficulty,
        category: q.category || category,
        subject: '英语',
        score: getScore(difficulty),
        correctAnswer: validAnswer,
        explanation: q.explanation || '暂无解析',
        knowledgePoints: Array.isArray(q.knowledgePoints) ? q.knowledgePoints : [],
      };
    });
  } catch (error) {
    console.error(`生成题目失败 [${category} - ${difficulty}]:`, error);
    return [];
  }
}

// 根据难度设置分数
function getScore(difficulty: string): number {
  switch (difficulty) {
    case 'easy':
      return 1.5;
    case 'medium':
      return 2.5;
    case 'hard':
      return 3.5;
    default:
      return 2.0;
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const {
      count = 400,
      category,
      difficulty,
      batchSize = 10,
    } = body;

    const config = new Config();
    const client = new LLMClient(config);

    let allQuestions: any[] = [];
    let generationTasks: Array<{ category: string; difficulty: string; count: number }> = [];

    // 如果指定了分类和难度
    if (category && difficulty) {
      generationTasks.push({
        category,
        difficulty,
        count: Math.ceil(count / batchSize) * batchSize, // 确保整批
      });
    } else {
      // 否则按比例分配到不同分类和难度
      // 难度分布: easy 40%, medium 40%, hard 20%
      const easyCount = Math.floor(count * 0.4);
      const mediumCount = Math.floor(count * 0.4);
      const hardCount = count - easyCount - mediumCount;

      // 为每个难度分配分类
      const categoriesPerDifficulty = Math.ceil(CATEGORIES.length / 3);
      const easyCategories = CATEGORIES.slice(0, categoriesPerDifficulty);
      const mediumCategories = CATEGORIES.slice(categoriesPerDifficulty, categoriesPerDifficulty * 2);
      const hardCategories = CATEGORIES.slice(categoriesPerDifficulty * 2);

      // 生成 easy 难度的题目
      easyCategories.forEach(cat => {
        const catCount = Math.ceil(easyCount / easyCategories.length / batchSize) * batchSize;
        generationTasks.push({ category: cat, difficulty: 'easy', count: catCount });
      });

      // 生成 medium 难度的题目
      mediumCategories.forEach(cat => {
        const catCount = Math.ceil(mediumCount / mediumCategories.length / batchSize) * batchSize;
        generationTasks.push({ category: cat, difficulty: 'medium', count: catCount });
      });

      // 生成 hard 难度的题目
      hardCategories.forEach(cat => {
        const catCount = Math.ceil(hardCount / hardCategories.length / batchSize) * batchSize;
        generationTasks.push({ category: cat, difficulty: 'hard', count: catCount });
      });
    }

    console.log(`开始生成 ${generationTasks.length} 批次题目，目标 ${count} 题...`);

    // 逐批生成题目
    for (let i = 0; i < generationTasks.length; i++) {
      const task = generationTasks[i];
      const batches = Math.ceil(task.count / batchSize);

      console.log(`正在生成第 ${i + 1}/${generationTasks.length} 批次: ${task.category} - ${task.difficulty} (${task.count}题)`);

      for (let j = 0; j < batches; j++) {
        const currentBatchSize = Math.min(batchSize, task.count - j * batchSize);
        const batchConfig = {
          count: currentBatchSize,
          category: task.category,
          difficulty: task.difficulty,
        };

        const batchQuestions = await generateQuestionBatch(client, batchConfig);
        allQuestions.push(...batchQuestions);

        console.log(`  - 已生成 ${allQuestions.length}/${count} 题`);

        // 避免过快请求
        if (j < batches - 1) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }

      // 批次之间稍作延迟
      if (i < generationTasks.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }

    // 更新题号
    allQuestions.forEach((q, index) => {
      q.questionNumber = index + 1;
    });

    // 截取到指定数量
    if (allQuestions.length > count) {
      allQuestions = allQuestions.slice(0, count);
    }

    console.log(`题目生成完成，共 ${allQuestions.length} 题`);

    // 验证所有题目都是单选题
    const singleChoiceCount = allQuestions.filter(q => {
      const answer = q.correctAnswer;
      return typeof answer === 'string' && ['A', 'B', 'C', 'D'].includes(answer.toUpperCase().charAt(0));
    }).length;

    console.log(`单选题验证: ${singleChoiceCount}/${allQuestions.length}`);

    return NextResponse.json({
      success: true,
      questions: allQuestions,
      total: allQuestions.length,
      targetCount: count,
      singleChoiceCount,
      stats: {
        byDifficulty: {
          easy: allQuestions.filter(q => q.difficulty === 'easy').length,
          medium: allQuestions.filter(q => q.difficulty === 'medium').length,
          hard: allQuestions.filter(q => q.difficulty === 'hard').length,
        },
        byCategory: (() => {
          const stats: Record<string, number> = {};
          allQuestions.forEach(q => {
            stats[q.category] = (stats[q.category] || 0) + 1;
          });
          return stats;
        })(),
      },
    });
  } catch (error: any) {
    console.error('生成英语题目失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message,
        details: error.stack,
      },
      { status: 500 }
    );
  }
}
