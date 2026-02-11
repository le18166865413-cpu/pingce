import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';

export async function GET(request: NextRequest) {
  try {
    const db = await getDb();
    
    // 查询所有表
    const result = await db.execute(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name
    `);
    
    const tables = result.rows || [];
    
    return NextResponse.json({ 
      success: true, 
      tables: tables.map(row => row.table_name),
      count: tables.length
    });
  } catch (error) {
    console.error('检查表失败:', error);
    return NextResponse.json(
      { success: false, error: String(error) },
      { status: 500 }
    );
  }
}
