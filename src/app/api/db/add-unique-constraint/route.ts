import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';

export async function POST(request: NextRequest) {
  try {
    const db = await getDb();

    console.log('开始为题库添加唯一性约束...');

    // 1. 添加 content + correctAnswer 的唯一约束
    // 这样可以防止完全相同的题目被重复导入
    try {
      await db.execute(`
        ALTER TABLE questions
        ADD CONSTRAINT questions_content_answer_unique
        UNIQUE (content, correct_answer)
      `);
      console.log('✅ 已添加 content + correctAnswer 唯一约束');
    } catch (error: any) {
      if (error.code === '42P07') {
        console.log('⚠️  content + correctAnswer 唯一约束已存在，跳过');
      } else {
        throw error;
      }
    }

    // 2. 如果已经存在重复题目，需要先清理
    console.log('📊 检查是否存在重复题目...');
    const duplicateCheck = await db.execute(`
      SELECT content, correct_answer, COUNT(*) as count
      FROM questions
      GROUP BY content, correct_answer
      HAVING COUNT(*) > 1
    `);

    if (duplicateCheck.rows.length > 0) {
      console.log(`⚠️  发现 ${duplicateCheck.rows.length} 组重复题目，需要先清理`);
      console.log('💡 请先运行去重脚本：npx tsx src/scripts/deduplicate-exact-duplicates.ts');
      return NextResponse.json({
        success: false,
        message: '存在重复题目，请先运行去重脚本',
        duplicateCount: duplicateCheck.rows.length,
      });
    }

    console.log('✅ 唯一性约束添加完成！');

    return NextResponse.json({
      success: true,
      message: '唯一性约束添加成功',
    });
  } catch (error: any) {
    console.error('添加唯一性约束失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 }
    );
  }
}
