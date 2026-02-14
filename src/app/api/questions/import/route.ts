import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { questions } from '@/storage/database/shared/schema';
import { ImportHistoryManager } from '@/storage/database/importHistoryManager';
import { sql } from 'drizzle-orm';

export async function POST(request: NextRequest) {
  try {
    const { questions: questionList, skipValidation = false } = await request.json();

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

    const db = await getDb();
    const insertedQuestions = [];
    const skippedQuestions = [];
    const failedQuestions = [];

    for (const q of questionList) {
      try {
        // 验证必填字段
        if (!q.content || !q.options || !q.difficulty || !q.category || !q.subject) {
          failedQuestions.push({
            id: q.id || '未提供',
            reason: '缺少必填字段',
          });
          continue;
        }

        // 检查内容是否已存在（防止重复导入）
        const existingQuestion = await db.execute(
          sql`SELECT id FROM questions WHERE content = ${q.content} AND correct_answer = ${q.correctAnswer || null} LIMIT 1`
        );

        if (existingQuestion.rows.length > 0) {
          skippedQuestions.push({
            id: q.id || '未提供',
            reason: '内容已存在',
          });
          continue;
        }

        const questionData = {
          id: q.id || `gaokao-${Date.now()}-${Math.random().toString(36).substring(2, 15)}`,
          questionNumber: q.questionNumber ? parseInt(q.questionNumber) : 1,
          content: q.content,
          options: Array.isArray(q.options) ? q.options : [q.options],
          difficulty: q.difficulty,
          category: q.category,
          subject: q.subject,
          score: String(parseFloat(q.score) || 5),
          correctAnswer: q.correctAnswer || null,
          imageUrl: q.imageUrl || null,
          readingMaterial: q.readingMaterial || null,
          passageId: q.passageId || null,
          year: q.year || null,
          province: q.province || null,
          questionType: q.questionType || 'single_choice',
          questionTag: q.questionTag || 'practice',
        };

        const inserted = await db.insert(questions).values(questionData).returning();
        insertedQuestions.push(inserted[0]);
      } catch (error: any) {
        // 如果是重复ID错误，跳过
        if (error.code === '23505') {
          console.log(`题目 ${q.id} 已存在，跳过`);
          skippedQuestions.push({
            id: q.id || '未提供',
            reason: 'ID重复',
          });
          continue;
        }

        // 其他错误
        console.error(`插入题目 ${q.id} 失败:`, error);
        failedQuestions.push({
          id: q.id || '未提供',
          reason: error.message || '未知错误',
        });
      }
    }

    // 记录导入历史
    await ImportHistoryManager.createImportRecord({
      importType: 'batch',
      totalQuestions: questionList.length,
      insertedCount: insertedQuestions.length,
      skippedCount: skippedQuestions.length,
      failedCount: failedQuestions.length,
      notes: failedQuestions.length > 0 ? `部分导入失败：${failedQuestions.map(f => f.reason).join(', ')}` : undefined,
    });

    return NextResponse.json({
      success: true,
      message: `导入完成：成功 ${insertedQuestions.length} 道，跳过 ${skippedQuestions.length} 道，失败 ${failedQuestions.length} 道`,
      summary: {
        inserted: insertedQuestions.length,
        skipped: skippedQuestions.length,
        failed: failedQuestions.length,
        total: questionList.length,
      },
      insertedQuestions: insertedQuestions.map(q => ({
        id: q.id,
        questionNumber: q.questionNumber,
        subject: q.subject,
        category: q.category,
      })),
      skippedQuestions,
      failedQuestions,
    });
  } catch (error: any) {
    console.error('批量导入题目失败:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
