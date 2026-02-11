import { NextRequest, NextResponse } from 'next/server';
import { questionManager } from '@/storage/database';

// 从content中提取选项
function extractOptionsFromContent(content: string): { cleanedContent: string; options: string[] } {
  const optionRegex = /([A-D])\.\s*([^A-D]+?)(?=\n[A-D]\.|$)/g;
  const matches = Array.from(content.matchAll(optionRegex));

  if (matches.length >= 2) {
    const extractedOptions: string[] = [];
    let cleanedContent = content;

    matches.forEach((match) => {
      const optionText = match[2].trim();
      extractedOptions.push(optionText);
      // 从content中移除选项行
      cleanedContent = cleanedContent.replace(match[0], '');
    });

    // 清理content
    cleanedContent = cleanedContent
      .split('\n')
      .filter(line => !line.trim().match(/^[A-D]\./))
      .join('\n')
      .trim();

    return { cleanedContent, options: extractedOptions };
  }

  return { cleanedContent: content, options: [] };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { limit = 100, dryRun = true } = body;

    // 获取所有需要修复的题目
    const allQuestions = await questionManager.getQuestions({ limit: 1000 });

    const questionsToFix = allQuestions.filter(q => {
      const isOptionsIncomplete = q.options && q.options.length > 0 &&
        q.options.every(opt => opt.match(/^[A-D]$/));
      const hasOptionsInContent = q.content && q.content.match(/[A-D]\./);
      return isOptionsIncomplete && hasOptionsInContent;
    });

    const results: any[] = [];
    const limitToProcess = Math.min(questionsToFix.length, limit);

    for (let i = 0; i < limitToProcess; i++) {
      const question = questionsToFix[i];
      const { cleanedContent, options } = extractOptionsFromContent(question.content || '');

      if (options.length >= 2) {
        if (!dryRun) {
          // 实际更新数据库
          await questionManager.updateQuestion(question.id, {
            content: cleanedContent,
            options: options,
          });
        }

        results.push({
          id: question.id,
          questionNumber: question.questionNumber,
          oldContent: question.content,
          newContent: cleanedContent,
          oldOptions: question.options,
          newOptions: options,
          status: 'success'
        });
      }
    }

    return NextResponse.json({
      success: true,
      dryRun,
      processed: results.length,
      total: questionsToFix.length,
      results: results.slice(0, 10), // 只返回前10个示例
    });
  } catch (error) {
    console.error('修复题目选项失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: '修复题目选项失败',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
