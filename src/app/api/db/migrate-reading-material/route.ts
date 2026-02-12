import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';

export async function GET(request: NextRequest) {
  try {
    const db = await getDb();

    console.log('开始添加阅读材料字段...');

    // 添加 reading_material 字段
    await db.execute(`
      ALTER TABLE questions
      ADD COLUMN IF NOT EXISTS reading_material TEXT
    `);

    // 添加 passage_id 字段
    await db.execute(`
      ALTER TABLE questions
      ADD COLUMN IF NOT EXISTS passage_id VARCHAR(100)
    `);

    console.log('字段添加成功！');

    return NextResponse.json({
      success: true,
      message: '数据库迁移成功：已添加 reading_material 和 passage_id 字段'
    });
  } catch (error: any) {
    console.error('数据库迁移失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message,
        details: error.toString()
      },
      { status: 500 }
    );
  }
}
