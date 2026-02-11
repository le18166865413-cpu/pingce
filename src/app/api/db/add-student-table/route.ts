import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';

export async function POST(request: NextRequest) {
  try {
    const db = await getDb();
    
    // 创建学生信息表
    await db.execute(`
      CREATE TABLE IF NOT EXISTS student_info (
        id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(50),
        grade VARCHAR(20) NOT NULL,
        subject VARCHAR(50),
        province VARCHAR(50),
        city VARCHAR(50),
        school VARCHAR(100),
        "recentScore" NUMERIC(5, 1),
        "scoreType" VARCHAR(20),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);
    
    // 为 assessment_records 添加 studentId 字段
    try {
      await db.execute(`
        ALTER TABLE assessment_records ADD COLUMN IF NOT EXISTS "studentId" VARCHAR(36)
      `);
      
      // 创建索引
      await db.execute(`
        CREATE INDEX IF NOT EXISTS assessment_records_student_id_idx 
        ON assessment_records("studentId")
      `);
    } catch (error) {
      // 字段可能已存在，忽略错误
      console.log('studentId 字段可能已存在');
    }
    
    return NextResponse.json({ 
      success: true, 
      message: '学生信息表创建成功' 
    });
  } catch (error) {
    console.error('创建学生信息表失败:', error);
    return NextResponse.json(
      { success: false, error: String(error) },
      { status: 500 }
    );
  }
}
