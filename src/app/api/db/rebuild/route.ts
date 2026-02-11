import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { sql } from 'drizzle-orm';

export async function POST(request: NextRequest) {
  try {
    const db = await getDb();
    
    // 删除旧表
    await db.execute(`DROP TABLE IF EXISTS assessment_answers CASCADE`);
    await db.execute(`DROP TABLE IF EXISTS study_plans CASCADE`);
    await db.execute(`DROP TABLE IF EXISTS assessment_records CASCADE`);
    
    // 使用正确的数据类型创建 assessment_records 表（字段名与 schema 匹配）
    await db.execute(`
      CREATE TABLE assessment_records (
        id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
        mode VARCHAR(20) NOT NULL,
        "totalScore" NUMERIC(5, 1) NOT NULL,
        "earnedScore" NUMERIC(5, 1) NOT NULL,
        "correctCount" INTEGER NOT NULL,
        "wrongCount" INTEGER NOT NULL,
        "correctRate" NUMERIC(5, 2) NOT NULL,
        "weakCategories" JSONB NOT NULL DEFAULT '[]'::jsonb,
        "strongCategories" JSONB NOT NULL DEFAULT '[]'::jsonb,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);
    
    // 创建索引
    await db.execute(`CREATE INDEX assessment_records_mode_idx ON assessment_records(mode)`);
    
    // 创建 assessment_answers 表（字段名与 schema 匹配）
    await db.execute(`
      CREATE TABLE assessment_answers (
        id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
        "assessmentId" VARCHAR(36) NOT NULL,
        "questionId" VARCHAR(36) NOT NULL,
        "userAnswer" VARCHAR(10),
        "isCorrect" BOOLEAN NOT NULL,
        category VARCHAR(100) NOT NULL,
        difficulty VARCHAR(10) NOT NULL,
        score NUMERIC(4, 1) NOT NULL,
        "earnedScore" NUMERIC(4, 1) NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);
    
    // 创建 study_plans 表（字段名与 schema 匹配）
    await db.execute(`
      CREATE TABLE study_plans (
        id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
        "assessmentId" VARCHAR(36) NOT NULL,
        "daysToGaokao" INTEGER NOT NULL,
        "totalStages" INTEGER NOT NULL,
        "currentStage" INTEGER NOT NULL DEFAULT 1,
        plans JSONB NOT NULL,
        progress JSONB NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE
      )
    `);
    
    // 创建索引
    await db.execute(`CREATE INDEX study_plans_assessment_id_idx ON study_plans("assessmentId")`);
    
    return NextResponse.json({ 
      success: true, 
      message: '数据库表重建成功' 
    });
  } catch (error) {
    console.error('重建表失败:', error);
    return NextResponse.json(
      { success: false, error: String(error) },
      { status: 500 }
    );
  }
}
