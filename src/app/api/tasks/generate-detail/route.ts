import { NextRequest, NextResponse } from 'next/server';
import { LLM } from '@coze-coding-dev-sdk';

// 缓存机制，避免重复调用LLM
const cache = new Map<string, {
  data: any;
  timestamp: number;
}>();

const CACHE_TTL = 5 * 60 * 1000; // 5分钟缓存

export async function POST(request: NextRequest) {
  try {
    const { task, category, stageNumber, subject } = await request.json();

    // 生成缓存key
    const cacheKey = `${task}-${category}-${stageNumber}-${subject}`;

    // 检查缓存
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return NextResponse.json({
        success: true,
        details: cached.data
      });
    }

    // 初始化LLM
    const llm = new LLM({
      apiKey: process.env.COZE_API_KEY || '',
      baseURL: process.env.COZE_API_BASE_URL || '',
      model: 'deepseek-chat',
    });

    // 构建提示词
    const prompt = `你是一位专业的${subject}教师，正在为学生制定详细的学习计划。

当前信息：
- 科目：${subject}
- 知识点：${category}
- 阶段：阶段${stageNumber}
- 任务：${task}

请根据任务内容，生成以下详细信息：

1. 如果任务涉及"复习"，请生成3-5个具体的复习要点，包括需要掌握的概念、公式、定理等
2. 如果任务涉及"练习"，请生成3-5道具体的练习题目，包括题目描述和简要答案
3. 如果任务涉及"测试"或"综合测试"，请生成一个测试方案，包括测试内容、题型分布、时长等

请以JSON格式返回，格式如下：
{
  "reviewContent": ["复习要点1", "复习要点2", ...],
  "practiceQuestions": ["题目1", "题目2", ...],
  "testContent": "测试方案描述"
}

注意：
- 如果某个部分不适用，可以返回空数组或空字符串
- 复习内容要具体、可操作
- 练习题目要符合当前知识点的难度和范围
- 测试方案要合理，时长适中

现在开始生成：`;

    // 调用LLM生成内容
    const response = await llm.chat({
      messages: [
        {
          role: 'system',
          content: '你是一位专业的高中教师，擅长制定详细的学习计划和教学方案。'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      stream: false,
    });

    let content = response?.output || response?.choices?.[0]?.message?.content || '';

    // 提取JSON内容
    let details;
    try {
      // 尝试提取JSON部分
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        details = JSON.parse(jsonMatch[0]);
      } else {
        // 如果没有找到JSON，创建一个默认结构
        details = {
          reviewContent: [],
          practiceQuestions: [],
          testContent: content
        };
      }
    } catch (error) {
      console.error('解析JSON失败:', error);
      // 如果解析失败，创建一个默认结构
      details = {
        reviewContent: [],
        practiceQuestions: [],
        testContent: content
      };
    }

    // 确保返回的结构正确
    const result = {
      reviewContent: Array.isArray(details?.reviewContent) ? details.reviewContent : [],
      practiceQuestions: Array.isArray(details?.practiceQuestions) ? details.practiceQuestions : [],
      testContent: typeof details?.testContent === 'string' ? details.testContent : ''
    };

    // 存入缓存
    cache.set(cacheKey, {
      data: result,
      timestamp: Date.now()
    });

    return NextResponse.json({
      success: true,
      details: result
    });

  } catch (error) {
    console.error('生成任务详情失败:', error);
    return NextResponse.json({
      success: false,
      error: '生成任务详情失败，请稍后重试'
    }, { status: 500 });
  }
}
