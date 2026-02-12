/**
 * 创建题库导入历史表
 */

import { getDb } from 'coze-coding-dev-sdk';

async function createImportHistoryTable() {
  console.log('开始创建题库导入历史表...\n');

  try {
    const db = await getDb();

    // 创建题库导入历史表
    await db.execute(`
      CREATE TABLE IF NOT EXISTS question_import_history (
        id VARCHAR(36) PRIMARY KEY NOT NULL,
        import_type VARCHAR(20) NOT NULL,
        total_questions INTEGER NOT NULL,
        inserted_count INTEGER NOT NULL,
        skipped_count INTEGER NOT NULL DEFAULT 0,
        failed_count INTEGER NOT NULL DEFAULT 0,
        file_name VARCHAR(255),
        source VARCHAR(50),
        notes TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
      );
    `);

    // 创建索引
    await db.execute(`
      CREATE INDEX IF NOT EXISTS import_history_created_at_idx
      ON question_import_history(created_at DESC);
    `);

    await db.execute(`
      CREATE INDEX IF NOT EXISTS import_history_type_idx
      ON question_import_history(import_type);
    `);

    console.log('✓ 题库导入历史表创建完成');
  } catch (error) {
    console.error('✗ 创建表失败:', error);
    process.exit(1);
  }
}

createImportHistoryTable()
  .then(() => process.exit(0))
  .catch(err => {
    console.error(err);
    process.exit(1);
  });
