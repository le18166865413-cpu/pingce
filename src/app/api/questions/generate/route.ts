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

// 生成题目的 Prompt 模板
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
    : '知识点：请从以下知识点中随机选择：' + subjectKnowledgePoints[subject as keyof typeof subjectKnowledgePoints]?.primary.join('、');

  return `你是一位资深的高考${subject}教师。请生成 ${count} 道符合以下要求的${subject}题目：

**要求：**
1. 科目：${subject}
2. 难度：${difficulty}
3. ${points}
4. 题目类型：${isMultipleChoice ? '选择题（单选）' : '解答题'}
5. 题目难度分布：基础题占40%，中等题占40%，困难题占20%

**选择题格式要求：**
- options 数组只包含选项内容，不要包含 A、B、C、D 等字母前缀
- correctAnswer 填选项字母（A、B、C、D）
- 例如："options": ["选项A内容", "选项B内容", "选项C内容", "选项D内容"]

**输出格式（严格遵循纯JSON数组格式，不要包含任何其他文字）：**
\`\`\`json
[
  {
    "content": "题目内容",
    "options": ["选项1内容", "选项2内容", "选项3内容", "选项4内容"],
    "correctAnswer": "A",
    "difficulty": "基础",
    "category": "具体知识点",
    "analysis": "详细解析"
  }
]
\`\`\`

**注意事项：**
1. 题目内容要符合高考标准，难度适中
2. 知识点要准确，表述要清晰
3. 答案要准确，解析要详细
4. 只返回JSON数组，不要包含任何解释性文字、代码块标记或其他内容
5. options 数组中的每个选项必须是纯字符串，不要包含 A. B. C. D. 等前缀
6. JSON 格式必须完全正确，所有字符串必须使用双引号
7. analysis 字段可以是简短解析，不要过长，避免包含特殊字符`;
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
    const client = new LLMClient(config, {});

    // 生成 Prompt
    const prompt = generatePrompt(subject, count, difficulty, knowledgePoint, isMultipleChoice);

    // 调用 LLM
    const messages = [
      {
        role: 'system',
        content: '你是一位专业的高考教师，擅长生成符合高考标准的题目。你必须只返回纯JSON格式的数据，不要包含任何其他文字。',
      },
      {
        role: 'user',
        content: prompt,
      },
    ];

    // 使用快速模型生成题目
    const response = await client.invoke(messages, {
      model: 'doubao-seed-1-6-flash-250615', // 使用快速模型
      thinking: 'disabled',
      temperature: 0.7,
    });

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
