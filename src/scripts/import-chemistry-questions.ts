/**
 * 导入化学单选题脚本
 * 从JSON文件导入题目到数据库
 */

import { getDb } from 'coze-coding-dev-sdk';
import { questions, questionImportHistory } from '@/storage/database/shared/schema';
import { sql } from 'drizzle-orm';
import { randomUUID } from 'crypto';
import { readFileSync } from 'fs';
import { join } from 'path';

interface ImportQuestion {
  id: string;
  questionNumber: number;
  content: string;
  options: Record<string, string>;
  correctAnswer: string;
  difficulty: string;
  category: string;
  subject: string;
  score: string;
  questionType: string;
  questionTag: string;
}

interface ImportResult {
  totalQuestions: number;
  insertedCount: number;
  skippedCount: number;
  failedCount: number;
  errors: string[];
}

/**
 * 读取JSON文件
 */
function readQuestionsFromFile(filePath: string): ImportQuestion[] {
  try {
    const fileContent = readFileSync(filePath, 'utf-8');
    return JSON.parse(fileContent);
  } catch (error) {
    throw new Error(`读取文件失败: ${error}`);
  }
}

/**
 * 导入题目到数据库
 */
async function importQuestions(questionsData: ImportQuestion[]): Promise<ImportResult> {
  const db = await getDb();

  const result: ImportResult = {
    totalQuestions: questionsData.length,
    insertedCount: 0,
    skippedCount: 0,
    failedCount: 0,
    errors: []
  };

  console.log(`开始导入 ${questionsData.length} 道题目...`);

  for (const question of questionsData) {
    try {
      // 检查题目是否已存在（根据题目内容和选项）
      const existingQuestions = await db.execute(
        sql`SELECT id FROM questions WHERE content = ${question.content} AND subject = ${question.subject} LIMIT 1`
      );

      if (existingQuestions.rows && existingQuestions.rows.length > 0) {
        console.log(`跳过已存在的题目: ${question.questionNumber} - ${question.content.substring(0, 30)}...`);
        result.skippedCount++;
        continue;
      }

      // 生成新的ID
      const newId = randomUUID();

      // 插入题目（支持图片）
      await db.execute(
        sql`INSERT INTO questions (
          id, question_number, content, options, difficulty, category, subject, score,
          correct_answer, question_type, question_tag, image_url, created_at
        ) VALUES (
          ${newId},
          ${question.questionNumber},
          ${question.content},
          ${JSON.stringify(question.options)},
          ${question.difficulty},
          ${question.category},
          ${question.subject},
          ${question.score},
          ${question.correctAnswer},
          ${question.questionType},
          ${question.questionTag},
          ${question.imageUrl || null},
          ${new Date().toISOString()}
        )`
      );

      const imageMsg = question.imageUrl ? ` [含图片: ${question.imageUrl}]` : '';
      console.log(`成功导入题目: ${question.questionNumber} - ${question.content.substring(0, 30)}...${imageMsg}`);
      result.insertedCount++;

    } catch (error) {
      const errorMessage = `导入题目失败 (${question.questionNumber}): ${error}`;
      console.error(errorMessage);
      result.errors.push(errorMessage);
      result.failedCount++;
    }
  }

  return result;
}

/**
 * 记录导入历史
 */
async function recordImportHistory(
  result: ImportResult,
  fileName: string
): Promise<void> {
  const db = await getDb();

  const historyId = randomUUID();

  await db.execute(
    sql`INSERT INTO question_import_history (
      id, import_type, total_questions, inserted_count, skipped_count, failed_count,
      file_name, source, notes, created_at
    ) VALUES (
      ${historyId},
      'json',
      ${result.totalQuestions},
      ${result.insertedCount},
      ${result.skippedCount},
      ${result.failedCount},
      ${fileName},
      'tiku.cn',
      ${result.errors.length > 0
        ? `导入完成，但遇到 ${result.errors.length} 个错误`
        : '导入成功'},
      ${new Date().toISOString()}
    )`
  );

  console.log(`导入历史已记录，ID: ${historyId}`);
}

/**
 * 主函数
 */
async function main() {
  try {
    console.log('========== 化学单选题导入脚本 ==========');
    console.log('');

    // 读取题目数据
    const jsonFilePath = join(process.cwd(), 'src', 'scripts', 'chemistry-single-choice-questions.json');
    console.log(`读取文件: ${jsonFilePath}`);

    const questionsData = readQuestionsFromFile(jsonFilePath);
    console.log(`文件包含 ${questionsData.length} 道题目`);
    console.log('');

    // 导入题目
    const result = await importQuestions(questionsData);

    // 记录导入历史
    await recordImportHistory(result, 'chemistry-single-choice-questions.json');

    // 输出总结
    console.log('');
    console.log('========== 导入完成 ==========');
    console.log(`总题目数: ${result.totalQuestions}`);
    console.log(`成功导入: ${result.insertedCount}`);
    console.log(`跳过重复: ${result.skippedCount}`);
    console.log(`导入失败: ${result.failedCount}`);

    if (result.errors.length > 0) {
      console.log('');
      console.log('错误列表:');
      result.errors.forEach((error, index) => {
        console.log(`${index + 1}. ${error}`);
      });
    }

    console.log('');
    console.log('=================================');

  } catch (error) {
    console.error('脚本执行失败:', error);
    process.exit(1);
  }
}

// 执行主函数
main();
