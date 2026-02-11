import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { questions, eq } from '@/storage/database/shared/schema';
import { sql } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const subject = searchParams.get('subject');

    const db = await getDb();

    // 获取所有分类及其数量
    const result = await db.execute(sql`
      SELECT category, COUNT(*) as count
      FROM questions
      WHERE ${subject ? sql`subject = ${subject}` : sql`1=1`}
      GROUP BY category
      ORDER BY count DESC
    `);

    const categories = result.rows.map((row: any) => ({
      name: row.category,
      count: parseInt(row.count),
    }));

    return NextResponse.json({
      success: true,
      subject: subject || 'all',
      totalCategories: categories.length,
      categories,
    });
  } catch (error: any) {
    console.error('查询分类失败:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
