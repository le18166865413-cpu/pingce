import { NextRequest, NextResponse } from 'next/server';
import { LLMClient, Config } from 'coze-coding-dev-sdk';

// 定义题目接口
interface GeneratedQuestion {
  id: string;
  questionNumber: number;
  content: string;
  options?: string[];
  difficulty: '基础' | '中等' | '困难';
  category: string;
  subject: string;
  score: string;
  correctAnswer: string;
  imageUrl?: string | null;
  year?: number | null;
  province?: string | null;
}

// 各科目知识点体系
const subjectKnowledgePoints = {
  数学: {
    primary: ['函数与导数', '三角函数', '数列', '立体几何', '解析几何', '概率与统计'],
    secondary: ['集合与逻辑', '不等式', '平面向量', '复数', '算法初步'],
  },
  物理: {
    primary: [
      '运动学', '力学', '圆周运动与万有引力',
      '机械振动与机械波', '热学', '电磁学', '光学', '原子物理'
    ],
    secondary: [
      '运动的描述', '匀变速直线运动', '自由落体运动', '竖直上抛运动',
      '相互作用', '牛顿运动定律', '功和能', '动量', '碰撞',
      '曲线运动', '圆周运动', '天体运动', '宇宙速度',
      '简谐运动', '单摆', '波的传播', '干涉与衍射',
      '分子动理论', '气体状态方程', '热力学定律',
      '静电场', '恒定电流', '磁场', '电磁感应', '交流电',
      '几何光学', '物理光学',
      '原子结构', '天然放射现象', '核反应', '质能方程'
    ],
  },
  化学: {
    primary: ['化学反应原理', '元素化合物', '有机化学', '化学实验', '物质结构'],
    secondary: ['化学平衡', '电化学', '化学计算', '化学与生活'],
  },
  英语: {
    primary: ['阅读理解', '完形填空', '语法填空', '书面表达', '短文改错'],
    secondary: ['词汇与短语', '语法知识', '交际用语', '翻译'],
  },
};

// 生成题目的 Prompt 模板（简化版，降低复杂度）
function generatePrompt(
  subject: string,
  count: number,
  difficulty: string,
  knowledgePoint?: string,
  isMultipleChoice: boolean = true
): string {
  const hasOptions = isMultipleChoice;
  const points = knowledgePoint
    ? `知识点：${knowledgePoint}`
    : `知识点：从${subjectKnowledgePoints[subject as keyof typeof subjectKnowledgePoints]?.primary.join('、')}中随机选择`;

  return `生成${count}道${subject}${difficulty}难度选择题。

**要求：**
- ${points}
- 答案必须准确
- 选项内容清晰

**返回纯JSON数组，不要其他文字：**
\`\`\`json
[
  {
    "content": "题目",
    "options": ["选项1", "选项2", "选项3", "选项4"],
    "correctAnswer": "A",
    "difficulty": "${difficulty}",
    "category": "具体知识点"
  }
]
\`\`\``;
}

export async function POST(request: NextRequest) {
  try {
    const {
      subject = '数学',
      count = 10,
      difficulty = '中等',
      knowledgePoint,
      isMultipleChoice = true,
    } = await request.json();

    // 参数验证
    const validSubjects = ['数学', '物理', '化学', '英语'];
    if (!validSubjects.includes(subject)) {
      return NextResponse.json(
        { success: false, error: `无效的科目，必须是：${validSubjects.join('、')}` },
        { status: 400 }
      );
    }

    const validDifficulties = ['基础', '中等', '困难'];
    if (!validDifficulties.includes(difficulty)) {
      return NextResponse.json(
        { success: false, error: `无效的难度，必须是：${validDifficulties.join('、')}` },
        { status: 400 }
      );
    }

    if (count < 1 || count > 50) {
      return NextResponse.json(
        { success: false, error: '生成数量必须在1-50之间' },
        { status: 400 }
      );
    }

    // 初始化 LLM 客户端
    const config = new Config();
    const client = new LLMClient(config);

    // 生成 Prompt
    const prompt = generatePrompt(subject, count, difficulty, knowledgePoint, isMultipleChoice);

    // 调用 LLM
    const messages = [
      {
        role: 'system' as const,
        content: '你是一位专业的高考教师，擅长生成符合高考标准的题目。你必须只返回纯JSON格式的数据，不要包含任何其他文字。',
      },
      {
        role: 'user' as const,
        content: prompt,
      },
    ];

    // 使用快速模型生成题目（带重试机制）
    let response;
    let maxRetries = 3;
    let lastError;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        response = await client.invoke(messages, {
          model: 'doubao-seed-1-6-flash-250615',
          thinking: 'disabled',
          temperature: 0.7,
        });
        break; // 成功则跳出重试循环
      } catch (error: any) {
        lastError = error;
        console.log(`第${attempt}次尝试失败，准备重试...`);
        if (attempt < maxRetries) {
          await new Promise(resolve => setTimeout(resolve, 1000)); // 等待1秒后重试
        }
      }
    }

    if (!response) {
      throw new Error(`生成失败，已重试${maxRetries}次: ${lastError?.message}`);
    }

    // 提取 JSON 数据
    const content = response.content.trim();

    // 尝试提取 JSON 数组
    let jsonMatch = content.match(/\[[\s\S]*\]/);

    if (!jsonMatch) {
      return NextResponse.json(
        {
          success: false,
          error: 'LLM返回的数据格式不正确',
          rawContent: content.substring(0, 500),
        },
        { status: 500 }
      );
    }

    let jsonString = jsonMatch[0];
    let generatedQuestions;

    // 尝试解析 JSON，如果失败则尝试修复常见错误
    try {
      generatedQuestions = JSON.parse(jsonString);
    } catch (parseError: any) {
      console.log('JSON 解析失败，尝试修复...');
      console.log('原始 JSON:', jsonString.substring(0, 200));

      // 尝试修复常见的 JSON 错误
      const fixedJson = jsonString
        .replace(/,(\s*[}\]])/g, '$1') // 移除多余的逗号
        .replace(/([{,]\s*)(\w+)(\s*:)/g, '$1"$2"$3') // 给属性名加引号
        .replace(/:\s*'?([^',{}]+)'?(\s*[,\]}])/g, ':"$1"$2') // 给值加引号
        .replace(/:\s*"([^"]*)"\s*,/g, ':"$1",');

      try {
        generatedQuestions = JSON.parse(fixedJson);
      } catch (retryError: any) {
        console.error('JSON 修复后仍然失败：', retryError);
        return NextResponse.json(
          {
            success: false,
            error: '解析LLM返回的JSON数据失败',
            rawContent: content.substring(0, 500),
            parseError: parseError.message,
          },
          { status: 500 }
        );
      }
    }

    // 转换为数据库格式
    const formattedQuestions: GeneratedQuestion[] = generatedQuestions.map((q: any, index: number) => ({
      id: `generated-${subject}-${Date.now()}-${index}`,
      questionNumber: index + 1,
      content: q.content,
      options: q.options || undefined,
      difficulty: q.difficulty || difficulty,
      category: q.category || knowledgePoint || subject,
      subject: subject,
      score: '5',
      correctAnswer: q.correctAnswer,
      imageUrl: null,
      year: null,
      province: null,
    }));

    return NextResponse.json({
      success: true,
      message: `成功生成 ${formattedQuestions.length} 道${subject}题目`,
      questions: formattedQuestions,
    });
  } catch (error: any) {
    console.error('生成题目失败:', error);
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

// GET 方法：获取可用的知识点列表
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const subject = searchParams.get('subject') || '数学';

  const points = subjectKnowledgePoints[subject as keyof typeof subjectKnowledgePoints];

  return NextResponse.json({
    success: true,
    subject,
    knowledgePoints: points || {},
  });
}
