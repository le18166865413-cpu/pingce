import { NextRequest, NextResponse } from 'next/server';
import { questionManager } from '@/storage/database';

// 检查是否是多选题
function detectQuestionType(correctAnswer: string): 'single_choice' | 'multiple_choice' {
  if (!correctAnswer) return 'single_choice';
  // 检查是否包含多个选项（用、或分隔）
  const hasMultiple = /、|,|、|，/.test(correctAnswer) ||
    correctAnswer.length > 1 && /^[A-D]+$/.test(correctAnswer);
  return hasMultiple ? 'multiple_choice' : 'single_choice';
}

// 从content中提取选项
function extractOptionsFromContent(content: string): { cleanedContent: string; options: string[] } {
  const optionRegex = /([A-D])[.、,，]\s*([^A-D]+?)(?=\n[A-D][.、,，]|$)/g;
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

    // 清理content（移除空行和选项标记）
    cleanedContent = cleanedContent
      .split('\n')
      .filter(line => !line.trim().match(/^[A-D][.、,，]/) && line.trim() !== '')
      .join('\n')
      .trim();

    return { cleanedContent, options: extractedOptions };
  }

  return { cleanedContent: content, options: [] };
}

// 清理options数组中的格式问题
function cleanupOptions(options: string[]): string[] {
  return options.map(opt => {
    // 如果选项只是字母标记（A, B, C, D），返回空字符串
    if (opt.match(/^[A-D]$/)) return '';
    // 如果选项包含多个选项标记（如"B、C、D"），返回空字符串（需要从content提取）
    if (/[A-D][、,，][A-D]/.test(opt)) return '';
    // 清理选项开头的字母标记
    return opt.replace(/^[A-D][.、,，]\s*/, '').trim();
  }).filter(opt => opt.length > 0);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { limit = 100, dryRun = true } = body;

    // 获取所有需要修复的题目
    const allQuestions = await questionManager.getQuestions({ limit: 1000 });

    const questionsToFix = allQuestions.filter(q => {
      if (!q.options || q.options.length === 0) return false;

      // 检查1: options只包含字母标记
      const isOptionsIncomplete = q.options.every((opt: string) => opt.match(/^[A-D]$/));
      // 检查2: options包含特殊分隔符（如"B、C、D"）
      const hasMultipleAnswersInOptions = q.options.some((opt: string) => /[A-D][、,，][A-D]/.test(opt));
      // 检查3: content中是否有选项
      const hasOptionsInContent = q.content && q.content.match(/[A-D][.、,，]/);

      return (isOptionsIncomplete || hasMultipleAnswersInOptions) && hasOptionsInContent;
    });

    const results: any[] = [];
    const limitToProcess = Math.min(questionsToFix.length, limit);

    for (let i = 0; i < limitToProcess; i++) {
      const question = questionsToFix[i];
      const { cleanedContent, options } = extractOptionsFromContent(question.content || '');

      if (options.length >= 2) {
        const questionType = detectQuestionType(question.correctAnswer || '');

        if (!dryRun) {
          // 实际更新数据库
          await questionManager.updateQuestion(question.id, {
            content: cleanedContent,
            options: options,
            questionType: questionType,
          });
        }

        results.push({
          id: question.id,
          questionNumber: question.questionNumber,
          subject: question.subject,
          category: question.category,
          oldContent: question.content?.substring(0, 50) + '...',
          newContent: cleanedContent.substring(0, 50) + '...',
          oldOptions: question.options,
          newOptions: options,
          correctAnswer: question.correctAnswer,
          detectedType: questionType,
          status: 'success'
        });
      }
    }

    return NextResponse.json({
      success: true,
      dryRun,
      processed: results.length,
      total: questionsToFix.length,
      results: results.slice(0, 20), // 返回前20个示例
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
