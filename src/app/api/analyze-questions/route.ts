import { NextRequest, NextResponse } from 'next/server';
import { LLMClient, Config } from 'coze-coding-dev-sdk';

interface Question {
  id: string;
  question_number: number;
  content: string;
}

interface ImageInfo {
  id: string;
}

export async function POST(request: NextRequest) {
  try {
    const { questions, existingImages } = await request.json();

    const config = new Config();
    const client = new LLMClient(config);

    const systemPrompt = `你是一位地理教育专家。请分析以下地理题目，判断哪些题目需要配图才能让学生更好地理解和作答。

判断标准：
1. 题目中包含"读图"、"图中"等明确提示需要图的词汇
2. 题目涉及需要图示的地理概念（如：等高线、洋流、气候类型、功能区分布、人口结构等）
3. 题目涉及空间关系、位置关系、相对位置等需要视觉辅助的内容
4. 题目涉及数据图表、统计图等需要展示数据的内容

请以JSON格式返回结果，格式如下：
{
  "needs_image": [
    {"id": "题目ID", "reason": "需要图片的原因", "suggested_image": "建议的图片类型"}
  ],
  "summary": "统计信息"
}`;

    const questionsText = questions.map((q: Question) =>
      `ID: ${q.id}, 题目编号: ${q.question_number}, 内容: ${q.content}`
    ).join('\n');

    const existingImagesText = existingImages.map((img: ImageInfo) => img.id).join(', ');

    const userPrompt = `请分析以下地理题目，判断哪些需要配图：

已配置图片的题目ID：${existingImagesText}

题目列表：
${questionsText}

请输出JSON格式结果。`;

    const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt }
    ];

    const response = await client.invoke(messages, {
      model: "deepseek-v3-2-251201",
      temperature: 0.3
    });

    return NextResponse.json({ content: response.content });
  } catch (error) {
    console.error('Error analyzing questions:', error);
    return NextResponse.json({ error: 'Failed to analyze questions' }, { status: 500 });
  }
}
