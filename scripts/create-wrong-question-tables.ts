/**
 * 创建错题本相关表
 */

import { getDb } from 'coze-coding-dev-sdk';

async function createWrongQuestionTables() {
  console.log('开始创建错题本相关表...\n');

  try {
    const db = await getDb();

    // 创建错题本表
    await db.execute(`
      CREATE TABLE IF NOT EXISTS wrong_questions (
        id VARCHAR(36) PRIMARY KEY NOT NULL,
        student_id VARCHAR(36),
        question_id VARCHAR(36) NOT NULL,
        subject VARCHAR(20) NOT NULL,
        category VARCHAR(100) NOT NULL,
        difficulty VARCHAR(10) NOT NULL,
        wrong_count INTEGER NOT NULL DEFAULT 1,
        last_wrong_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        resolved_at TIMESTAMP WITH TIME ZONE,
        notes TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
        updated_at TIMESTAMP WITH TIME ZONE
      );
    `);

    // 创建收藏题表
    await db.execute(`
      CREATE TABLE IF NOT EXISTS favorite_questions (
        id VARCHAR(36) PRIMARY KEY NOT NULL,
        student_id VARCHAR(36),
        question_id VARCHAR(36) NOT NULL,
        subject VARCHAR(20) NOT NULL,
        category VARCHAR(100) NOT NULL,
        difficulty VARCHAR(10) NOT NULL,
        notes TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
      );
    `);

    // 创建索引
    await db.execute(`
      CREATE INDEX IF NOT EXISTS wrong_questions_student_id_idx
      ON wrong_questions(student_id);
    `);

    await db.execute(`
      CREATE INDEX IF NOT EXISTS wrong_questions_subject_idx
      ON wrong_questions(subject);
    `);

    await db.execute(`
      CREATE INDEX IF NOT EXISTS wrong_questions_category_idx
      ON wrong_questions(category);
    `);

    await db.execute(`
      CREATE INDEX IF NOT EXISTS favorite_questions_student_id_idx
      ON favorite_questions(student_id);
    `);

    await db.execute(`
      CREATE INDEX IF NOT EXISTS favorite_questions_subject_idx
      ON favorite_questions(subject);
    `);

    console.log('✓ 错题本和收藏题表创建完成');
  } catch (error) {
    console.error('✗ 创建表失败:', error);
    process.exit(1);
  }
}

createWrongQuestionTables()
  .then(() => process.exit(0))
  .catch(err => {
    console.error(err);
    process.exit(1);
  });
