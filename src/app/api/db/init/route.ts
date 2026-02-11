import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';

export async function POST(request: NextRequest) {
  try {
    const db = await getDb();
    
    // 创建 assessment_records 表
    await db.execute(`
      CREATE TABLE IF NOT EXISTS assessment_records (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        mode VARCHAR(20) NOT NULL,
        total_score NUMERIC(10,2),
        correct_count INTEGER DEFAULT 0,
        wrong_count INTEGER DEFAULT 0,
        knowledge_points JSONB,
        strong_points JSONB,
        weak_points JSONB,
        study_plan JSONB,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);
    
    // 创建 assessment_answers 表
    await db.execute(`
      CREATE TABLE IF NOT EXISTS assessment_answers (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        assessment_id UUID NOT NULL REFERENCES assessment_records(id) ON DELETE CASCADE,
        question_id UUID,
        user_answer VARCHAR(10),
        is_correct BOOLEAN DEFAULT false,
        score NUMERIC(10,2),
        knowledge_point VARCHAR(100),
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);
    
    // 创建 study_plans 表
    await db.execute(`
      CREATE TABLE IF NOT EXISTS study_plans (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        assessment_id UUID REFERENCES assessment_records(id) ON DELETE CASCADE,
        stage VARCHAR(20) NOT NULL,
        title VARCHAR(200),
        content TEXT,
        knowledge_points JSONB,
        priority INTEGER DEFAULT 0,
        target_score NUMERIC(10,2),
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);
    
    return NextResponse.json({ 
      success: true, 
      message: '数据库表创建成功' 
    });
  } catch (error) {
    console.error('创建表失败:', error);
    return NextResponse.json(
      { success: false, error: String(error) },
      { status: 500 }
    );
  }
}
