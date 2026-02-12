import { NextRequest, NextResponse } from 'next/server';
import { LLMClient, Config } from 'coze-coding-dev-sdk';

/**
 * 使用DeepSeek分析题目
 * 判断题目是否是高中阶段的题目、分值和难度
 */
export async function POST(request: NextRequest) {
  try {
    const { questionText, subject, options = [] } = await request.json();

    if (!questionText) {
      return NextResponse.json(
        { error: '题目内容不能为空' },
        { status: 400 }
      );
    }

    // 初始化LLM客户端（不使用customHeaders）
    const config = new Config();
    const client = new LLMClient(config);

    // 构建分析提示词
    const prompt = `你是一位资深的出题专家，请分析以下高中${subject || ''}题目：

【题目内容】
${questionText}

${options.length > 0 ? `【选项】
${options.map((opt: string, idx: number) => `${['A', 'B', 'C', 'D'][idx]}. ${opt}`).join('\n')}` : ''}

请以JSON格式返回分析结果，格式如下：
{
  "isHighSchool": true/false,
  "grade": "高一/高二/高三/初中/其他",
  "difficulty": "easy/medium/hard",
  "difficultyReason": "难度判断理由",
  "suggestedScore": 分值建议(数字),
  "scoreReason": "分值判断理由",
  "knowledgePoints": ["知识点1", "知识点2"],
  "questionType": "题型(选择题/填空题/解答题等)",
  "tags": ["标签1", "标签2"]
}

要求：
1. isHighSchool: 判断是否是高中阶段题目
2. grade: 判断题目适合的年级（高一、高二、高三、初中、或其他）
3. difficulty: 根据题目复杂度和高中高考标准判断难度
   - easy: 基础概念、直接应用、计算简单
   - medium: 需要多步推理、综合运用、有一定难度
   - hard: 综合性强、需要深度分析、计算复杂或创新性
4. suggestedScore: 根据题目难度和类型给出合理分值
   - 选择题：1-5分
   - 填空题：3-6分
   - 解答题：5-15分
   - 注意：语数外科目建议最高150分，其他科目最高100分
5. difficultyReason和scoreReason: 给出简洁的理由
6. knowledgePoints: 提取题目涉及的主要知识点
7. questionType: 判断题目类型
8. tags: 提取相关标签

只返回JSON，不要包含其他文字。`;

    // 使用DeepSeek模型进行分析
    const response = await client.invoke(
      [
        { role: 'system', content: '你是一位资深的高中出题专家，擅长分析题目难度和分值。' },
        { role: 'user', content: prompt }
      ],
      {
        model: 'deepseek-v3-2-251201',
        temperature: 0.3, // 降低温度以获得更稳定的分析结果
        thinking: 'disabled',
      }
    );

    // 解析JSON响应
    let analysisResult;
    try {
      // 清理可能存在的markdown代码块标记
      let jsonText = response.content.trim();
      if (jsonText.startsWith('```json')) {
        jsonText = jsonText.slice(7);
      }
      if (jsonText.startsWith('```')) {
        jsonText = jsonText.slice(3);
      }
      if (jsonText.endsWith('```')) {
        jsonText = jsonText.slice(0, -3);
      }
      jsonText = jsonText.trim();

      analysisResult = JSON.parse(jsonText);
    } catch (parseError) {
      console.error('JSON解析失败:', response.content);
      return NextResponse.json(
        {
          error: 'AI分析结果解析失败',
          rawResponse: response.content,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      analysis: analysisResult,
      rawResponse: response.content,
    });
  } catch (error) {
    console.error('题目分析失败:', error);
    return NextResponse.json(
      {
        error: '题目分析失败',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
