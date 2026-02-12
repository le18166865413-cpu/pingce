import { NextRequest, NextResponse } from 'next/server';
import { questionManager } from '@/storage/database';
import { normalizeQuestion } from '@/lib/questionUtils';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const question = await questionManager.getQuestionById(id);

    if (!question) {
      return NextResponse.json(
        { success: false, error: '题目不存在' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      question: normalizeQuestion(question),
    });
  } catch (error) {
    console.error('获取题目详情失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: '获取题目详情失败',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const updatedQuestion = await questionManager.updateQuestion(id, body);

    if (!updatedQuestion) {
      return NextResponse.json(
        { success: false, error: '题目不存在或更新失败' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      question: updatedQuestion,
      message: '题目更新成功',
    });
  } catch (error) {
    console.error('更新题目失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: '更新题目失败',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const success = await questionManager.deleteQuestion(id);

    if (!success) {
      return NextResponse.json(
        { success: false, error: '题目不存在或删除失败' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: '题目已删除',
    });
  } catch (error) {
    console.error('删除题目失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: '删除题目失败',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
