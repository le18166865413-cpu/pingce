import { NextRequest, NextResponse } from 'next/server';
import { S3Storage } from 'coze-coding-dev-sdk';
import { LLMClient, Config } from 'coze-coding-dev-sdk';
import { questionManager } from '@/storage/database';

// 初始化 S3Storage
let storage: S3Storage | null = null;

// 初始化 LLM
let llmClient: LLMClient | null = null;

console.log('环境变量检查:');
console.log('COZE_BUCKET_ENDPOINT_URL:', process.env.COZE_BUCKET_ENDPOINT_URL ? '已设置' : '未设置');
console.log('COZE_BUCKET_NAME:', process.env.COZE_BUCKET_NAME || '使用默认值 questions');

try {
  storage = new S3Storage({
    bucketName: process.env.COZE_BUCKET_NAME || 'questions',
    region: 'cn-beijing',
  });
  console.log('S3Storage 初始化成功');
} catch (error) {
  console.error('S3Storage 初始化失败:', error);
}

try {
  const config = new Config();
  llmClient = new LLMClient(config);
  console.log('LLMClient 初始化成功');
} catch (error) {
  console.error('LLMClient 初始化失败:', error);
}

// 题目识别的 System Prompt
const EXTRACT_QUESTIONS_PROMPT = `你是一个专业的高考数学题目识别助手。请仔细观察图片，识别出图片中所有的数学题目（可能包含多道题）。

重要要求：
1. 必须识别出图片中的所有题目，不能遗漏
2. 每道题目都要作为独立的条目返回
3. 题目之间按序号或位置顺序排列

返回格式要求（必须是纯 JSON，不要其他文字说明）：

{
  "questions": [
    {
      "questionNumber": 1,
      "content": "题目的完整内容（包括题干）",
      "options": ["A. 选项内容", "B. 选项内容", "C. 选项内容", "D. 选项内容"],
      "difficulty": "easy",
      "category": "函数与导数",
      "score": 1.5,
      "correctAnswer": "A"
    }
  ]
}

字段说明：
- questionNumber: 题目序号（从1开始）
- content: 题目完整内容，包括题干和问题描述
- options: 选项数组，如果没有选择题则为空数组 []
- difficulty: 难度等级，必须是以下之一：easy（简单）、medium（中等）、hard（困难）
- category: 知识点分类，使用标准数学术语，如：函数与导数、立体几何、解析几何、数列、三角函数、概率与统计、集合与逻辑、复数、不等式、平面向量等
- score: 分值，简单题1.5分，中等题2.5分，困难题5.5分
- correctAnswer: 正确答案，如 "A"、"B"、"C"、"D"，没有答案则填 null

特别强调：
- 如果图片中有多个题目，必须在 questions 数组中列出所有题目
- 只返回 JSON 格式的数据，不要在前后添加任何其他文字
- 确保每道题的内容完整，不能遗漏题干或条件`;

async function extractQuestionsFromImage(imageUrl: string): Promise<any[]> {
  if (!llmClient) {
    throw new Error('LLM 服务未初始化');
  }

  console.log('开始使用 LLM Vision 识别题目...');
  console.log('图片 URL:', imageUrl);

  const messages = [
    {
      role: 'system' as const,
      content: EXTRACT_QUESTIONS_PROMPT,
    },
    {
      role: 'user' as const,
      content: [
        {
          type: 'text' as const,
          text: '请识别图片中的所有数学题目，并按照指定的JSON格式返回。',
        },
        {
          type: 'image_url' as const,
          image_url: {
            url: imageUrl,
            detail: 'high' as const,
          },
        },
      ],
    },
  ];

  const response = await llmClient.invoke(messages, {
    model: 'doubao-seed-1-6-vision-250815',
    temperature: 0.3,
  });

  console.log('LLM 原始响应:', response.content);
  console.log('响应长度:', response.content.length);

  // 解析 JSON 响应
  try {
    // 尝试多种方式提取 JSON
    let jsonStr = response.content;

    // 方法1: 尝试提取 ```json ... ``` 代码块
    const jsonMatch = response.content.match(/```json\s*([\s\S]*?)\s*```/);
    if (jsonMatch && jsonMatch[1]) {
      jsonStr = jsonMatch[1].trim();
      console.log('使用方法1提取 JSON:', jsonStr.substring(0, 100));
    }
    // 方法2: 尝试提取 { ... } 对象（匹配完整的花括号）
    else {
      // 匹配最外层的完整 JSON 对象
      const braceMatch = response.content.match(/\{[\s\S]*?\}/);
      if (braceMatch) {
        jsonStr = braceMatch[0];
        console.log('使用方法2提取 JSON:', jsonStr.substring(0, 100));
      } else {
        console.warn('未找到有效的 JSON 对象');
        throw new Error('响应中未找到有效的 JSON 格式');
      }
    }

    console.log('清理后的 JSON 字符串:', jsonStr.substring(0, 200));

    const result = JSON.parse(jsonStr);

    if (!result.questions || !Array.isArray(result.questions)) {
      console.error('LLM 返回的数据结构不正确:', result);
      throw new Error('LLM 返回的格式不正确');
    }

    if (!result.questions || result.questions.length === 0) {
      console.warn('LLM 未识别到任何题目，返回内容:', result);
      throw new Error('图片中未识别到题目，请确保图片清晰或包含数学题目');
    }

    console.log(`✅ 成功识别 ${result.questions.length} 道题目`);
    console.log('题目详情:');
    result.questions.forEach((q: any, idx: number) => {
      console.log(`\n题目 ${idx + 1}:`);
      console.log(`  序号: ${q.questionNumber}`);
      console.log(`  内容: ${q.content?.substring(0, 80)}...`);
      console.log(`  选项数: ${q.options?.length || 0}`);
      console.log(`  难度: ${q.difficulty}`);
      console.log(`  知识点: ${q.category}`);
      console.log(`  分值: ${q.score}`);
    });

    return result.questions;
  } catch (error) {
    console.error('解析 LLM 响应失败:');
    console.error('错误类型:', error instanceof Error ? error.name : typeof error);
    console.error('错误消息:', error instanceof Error ? error.message : String(error));
    console.error('原始响应内容:', response.content);
    throw new Error(`解析题目信息失败: ${error instanceof Error ? error.message : '未知错误'}`);
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('开始处理上传请求...');

    if (!storage || !llmClient) {
      console.error('服务未初始化');
      return NextResponse.json(
        { error: '服务未就绪，请联系管理员' },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;

    console.log('接收到文件:', file?.name, file?.type, file?.size);

    if (!file) {
      return NextResponse.json(
        { error: '没有找到文件' },
        { status: 400 }
      );
    }

    // 验证文件类型
    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      console.log('文件类型不匹配:', file.type);
      return NextResponse.json(
        { error: '不支持的文件类型，请上传图片文件' },
        { status: 400 }
      );
    }

    // 验证文件大小（限制为 10MB）
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      console.log('文件大小超限:', file.size);
      return NextResponse.json(
        { error: '文件大小超过限制，最大支持 10MB' },
        { status: 400 }
      );
    }

    // 将文件转换为 Buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    console.log('文件转换完成，大小:', buffer.length);

    // 清理文件名：移除空格和特殊字符，只保留字母、数字、点、下划线、短横线
    const originalName = file.name;
    const fileExt = originalName.split('.').pop() || 'jpg';
    const cleanName = originalName.replace(/\.[^/.]+$/, '') // 移除扩展名
      .replace(/[^a-zA-Z0-9._-]/g, '_') // 替换非法字符为下划线
      .replace(/_+/g, '_') // 多个连续下划线替换为单个
      .replace(/^_|_$/g, ''); // 移除开头和结尾的下划线

    const timestamp = Date.now();
    const fileName = `questions/${cleanName}_${timestamp}.${fileExt}`;
    console.log('准备上传文件:', fileName, '原始文件名:', originalName);

    // 上传到对象存储
    const fileKey = await storage.uploadFile({
      fileContent: buffer,
      fileName: fileName,
      contentType: file.type,
    });

    console.log('文件上传成功, key:', fileKey);

    // 生成访问 URL（有效期 7 天）
    const imageUrl = await storage.generatePresignedUrl({
      key: fileKey,
      expireTime: 7 * 24 * 60 * 60, // 7 天
    });

    console.log('访问 URL 生成成功:', imageUrl);

    // 使用 LLM Vision 识别题目
    console.log('开始识别图片中的题目...');
    let extractedQuestions: any[] = [];

    try {
      extractedQuestions = await extractQuestionsFromImage(imageUrl);
    } catch (llmError) {
      console.error('LLM 识别失败，将创建一个待编辑的题目:', llmError);

      // 降级处理：即使识别失败，也创建一个基础题目记录
      extractedQuestions = [{
        questionNumber: 1,
        content: '待编辑题目 - 请从下方的图片中查看完整内容',
        options: [],
        difficulty: 'medium',
        category: '未分类',
        score: 2.5,
        correctAnswer: null,
      }];

      // 继续执行，不要抛出错误
    }

    // 保存题目到数据库
    console.log(`\n准备保存 ${extractedQuestions.length} 道题目到数据库...`);

    const questionsToSave = extractedQuestions.map((q: any) => ({
      questionNumber: q.questionNumber,
      content: q.content,
      options: q.options || [],
      difficulty: q.difficulty || 'medium',
      category: q.category || '未分类',
      score: q.score || 2.5, // score 会在 questionManager 中自动转换为字符串
      correctAnswer: q.correctAnswer,
      imageUrl: imageUrl,
    }));

    const savedQuestions = await questionManager.createBatchQuestions(questionsToSave);
    console.log(`✅ 成功保存 ${savedQuestions.length} 道题目到数据库`);
    console.log('保存的题目 ID:', savedQuestions.map((q: any) => q.id));

    return NextResponse.json({
      success: true,
      fileKey,
      imageUrl,
      fileName: file.name,
      fileSize: file.size,
      extractedCount: extractedQuestions.length,
      questions: savedQuestions,
    });
  } catch (error) {
    console.error('上传失败详细错误:', error);
    console.error('错误堆栈:', error instanceof Error ? error.stack : 'No stack trace');

    return NextResponse.json(
      {
        error: '上传失败，请稍后重试',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
