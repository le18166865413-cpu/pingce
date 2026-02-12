/**
 * 题库导入验证 API
 * 在导入前验证题目数据格式和内容
 */

import { NextRequest, NextResponse } from 'next/server';

const REQUIRED_FIELDS = ['content', 'options', 'difficulty', 'category', 'subject', 'score'];
const VALID_DIFFICULTIES = ['easy', 'medium', 'hard'];
const VALID_SUBJECTS = ['数学', '物理', '化学', '英语', '地理'];

export async function POST(request: NextRequest) {
  try {
    const { questions: questionList } = await request.json();

    if (!Array.isArray(questionList)) {
      return NextResponse.json(
        { success: false, error: '题目数据必须是数组' },
        { status: 400 }
      );
    }

    if (questionList.length === 0) {
      return NextResponse.json(
        { success: false, error: '题目数据不能为空' },
        { status: 400 }
      );
    }

    if (questionList.length > 1000) {
      return NextResponse.json(
        { success: false, error: '一次最多导入1000道题目' },
        { status: 400 }
      );
    }

    const validationResults: Array<{
      index: number;
      id: string;
      isValid: boolean;
      errors?: string[];
    }> = [];
    const validQuestions: any[] = [];
    const invalidQuestions: Array<{
      index: number;
      id: string;
      errors: string[];
    }> = [];

    questionList.forEach((q, index) => {
      const errors: string[] = [];

      // 检查必填字段
      REQUIRED_FIELDS.forEach(field => {
        if (q[field] === undefined || q[field] === null || q[field] === '') {
          errors.push(`缺少必填字段: ${field}`);
        }
      });

      // 检查难度
      if (q.difficulty && !VALID_DIFFICULTIES.includes(q.difficulty)) {
        errors.push(`难度无效，必须是: ${VALID_DIFFICULTIES.join(', ')}`);
      }

      // 检查科目
      if (q.subject && !VALID_SUBJECTS.includes(q.subject)) {
        errors.push(`科目无效，必须是: ${VALID_SUBJECTS.join(', ')}`);
      }

      // 检查选项
      if (q.options) {
        if (!Array.isArray(q.options)) {
          errors.push('options 必须是数组');
        } else if (q.options.length !== 4) {
          errors.push('options 必须包含4个选项');
        }
      }

      // 检查分值
      if (q.score) {
        const score = parseFloat(q.score);
        if (isNaN(score) || score <= 0) {
          errors.push('score 必须是大于0的数字');
        } else if (score > 20) {
          errors.push('score 不能超过20分');
        }
      }

      // 检查正确答案
      if (q.correctAnswer) {
        if (!['A', 'B', 'C', 'D', 'AB', 'AC', 'AD', 'BC', 'BD', 'CD', 'ABC', 'ABD', 'ACD', 'BCD', 'ABCD'].includes(q.correctAnswer)) {
          errors.push('correctAnswer 格式无效');
        }
      }

      // 检查题目编号
      if (q.questionNumber) {
        const num = parseInt(q.questionNumber);
        if (isNaN(num) || num < 1 || num > 10000) {
          errors.push('questionNumber 必须是1-10000之间的整数');
        }
      }

      const isValid = errors.length === 0;

      validationResults.push({
        index: index + 1,
        id: q.id || `题目${index + 1}`,
        isValid,
        errors: errors.length > 0 ? errors : undefined,
      });

      if (isValid) {
        validQuestions.push(q);
      } else {
        invalidQuestions.push({
          index: index + 1,
          id: q.id || `题目${index + 1}`,
          errors,
        });
      }
    });

    return NextResponse.json({
      success: true,
      summary: {
        total: questionList.length,
        valid: validQuestions.length,
        invalid: invalidQuestions.length,
        validRate: ((validQuestions.length / questionList.length) * 100).toFixed(2),
      },
      validationResults,
      validQuestions,
      invalidQuestions,
      canImport: invalidQuestions.length === 0,
      message: invalidQuestions.length === 0
        ? '验证通过，可以导入'
        : `发现 ${invalidQuestions.length} 道题目有错误，请修正后重试`,
    });
  } catch (error: any) {
    console.error('验证题目数据失败:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
