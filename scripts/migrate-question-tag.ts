/**
 * 数据库迁移脚本：添加questionTag字段
 */

import { getDb } from 'coze-coding-dev-sdk';

async function migrate() {
  console.log('开始迁移：添加questionTag字段...');

  try {
    const db = await getDb();

    // 添加questionTag字段
    await db.execute(`
      ALTER TABLE questions
      ADD COLUMN IF NOT EXISTS question_tag VARCHAR(20) DEFAULT 'practice' NOT NULL;
    `);

    // 创建索引
    await db.execute(`
      CREATE INDEX IF NOT EXISTS questions_tag_idx
      ON questions(question_tag);
    `);

    console.log('✓ 迁移完成');
  } catch (error) {
    console.error('✗ 迁移失败:', error);
    process.exit(1);
  }
}

migrate()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));
