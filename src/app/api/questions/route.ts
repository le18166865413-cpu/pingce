import { NextRequest, NextResponse } from 'next/server';
import { questionManager } from '@/storage/database';
import { normalizeQuestions } from '@/lib/questionUtils';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;

    const subject = searchParams.get('subject');
    const category = searchParams.get('category');
    const difficulty = searchParams.get('difficulty');
    const tag = searchParams.get('tag');
    const search = searchParams.get('search');
    const limit = parseInt(searchParams.get('limit') || '100');
    const skip = parseInt(searchParams.get('skip') || '0');

    const filters: any = {};
    if (subject && subject !== '全部') {
      filters.subject = subject;
    }
    if (category && category !== '全部') {
      filters.category = category;
    }
    if (difficulty && difficulty !== '全部') {
      filters.difficulty = difficulty;
    }
    if (tag && tag !== '全部') {
      filters.questionTag = tag;
    }

    const questions = await questionManager.getQuestions({
      skip,
      limit,
      filters,
      search: search || undefined,
    });

    const total = await questionManager.getQuestionCount({ filters });

    return NextResponse.json({
      success: true,
      questions: normalizeQuestions(questions),
      total,
      skip,
      limit,
    });
  } catch (error) {
    console.error('获取题目列表失败:', error);
    return NextResponse.json(
      {
        error: '获取题目列表失败',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
