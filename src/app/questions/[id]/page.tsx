'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Edit, Trash2, BookOpen, Calendar, Target, Layers, Tag } from 'lucide-react';

interface Question {
  id: string;
  questionNumber: number;
  content: string;
  options: string[];
  difficulty: 'easy' | 'medium' | 'hard';
  category: string;
  subject: string;
  score: string;
  correctAnswer: string | null;
  imageUrl: string | null;
  readingMaterial?: string;  // 阅读材料
  passageId?: string;  // 阅读理解文章ID
  explanation: string | null;
  questionType?: 'single_choice' | 'multiple_choice';
  createdAt: string | Date;
  updatedAt: string | Date | null;
}

export default function QuestionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const [question, setQuestion] = useState<Question | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadQuestion = async () => {
      try {
        setLoading(true);
        setError(null);
        const resolvedParams = await params;
        const response = await fetch(`/api/questions/${resolvedParams.id}`);
        const result = await response.json();

        if (result.success) {
          setQuestion(result.question);
        } else {
          setError(result.error || '加载题目失败');
        }
      } catch (err) {
        setError('网络错误，请稍后重试');
        console.error('加载题目失败:', err);
      } finally {
        setLoading(false);
      }
    };

    loadQuestion();
  }, [params]);

  const handleDelete = async () => {
    if (!confirm('确定要删除这道题目吗？此操作不可恢复。')) {
      return;
    }

    try {
      const resolvedParams = await params;
      const response = await fetch(`/api/questions/${resolvedParams.id}`, {
        method: 'DELETE',
      });
      const result = await response.json();

      if (result.success) {
        alert('题目已删除');
        router.push('/questions');
      } else {
        alert(result.error || '删除失败');
      }
    } catch (err) {
      alert('网络错误，删除失败');
      console.error('删除题目失败:', err);
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'bg-green-100 text-green-700 border-green-200';
      case 'medium': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'hard': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const getDifficultyText = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return '简单';
      case 'medium': return '中等';
      case 'hard': return '困难';
      default: return '未知';
    }
  };

  // 清理选项文本，移除已存在的字母前缀
  const cleanOptionText = (option: string): string => {
    // 移除开头的 A.、B.、C.、D. 或 A、B、C、D 或 A、B、C、D
    return option.replace(/^[A-D][.、,，]\s*/, '');
  };

  const formatDate = (date: Date | string) => {
    const d = date instanceof Date ? date : new Date(date);
    return d.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // 从content中提取选项（如果options字段不完整）
  const extractOptionsFromContent = (content: string, options: string[]): { content: string; options: string[] } => {
    // 检查options是否只是字母（A, B, C, D）
    const isOptionsIncomplete = options.length > 0 && options.every(opt => opt.match(/^[A-D]$/));

    if (!isOptionsIncomplete) {
      return { content, options };
    }

    // 从content中提取选项
    const optionRegex = /([A-D])\.\s*([^A-D]+?)(?=\n[A-D]\.|$)/g;
    const matches = Array.from(content.matchAll(optionRegex));

    if (matches.length >= 2) {
      // 找到了选项，将content和options分开
      const extractedOptions: string[] = [];
      let cleanedContent = content;

      matches.forEach((match, index) => {
        const letter = match[1];
        const optionText = match[2].trim();
        extractedOptions.push(optionText);
        // 从content中移除选项行
        cleanedContent = cleanedContent.replace(match[0], '');
      });

      // 清理content
      cleanedContent = cleanedContent
        .split('\n')
        .filter(line => !line.trim().match(/^[A-D]\./))
        .join('\n')
        .trim();

      return { content: cleanedContent, options: extractedOptions };
    }

    return { content, options };
  };

  // 解析题目内容和选项
  const parseQuestion = (q: Question) => {
    const { content: cleanedContent, options: parsedOptions } = extractOptionsFromContent(
      q.content || '',
      q.options || []
    );
    return {
      ...q,
      content: cleanedContent,
      options: parsedOptions.length > 0 ? parsedOptions : q.options
    };
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
          <p className="mt-4 text-gray-600">加载中...</p>
        </div>
      </div>
    );
  }

  if (error || !question) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <BookOpen className="mx-auto h-16 w-16 text-gray-300" />
          <h3 className="mt-4 text-lg font-medium text-gray-900">加载失败</h3>
          <p className="mt-2 text-sm text-gray-500">{error || '题目不存在'}</p>
          <button
            onClick={() => router.back()}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <ArrowLeft className="h-4 w-4" />
            返回
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b bg-white/80 backdrop-blur-sm shadow-sm">
        <div className="mx-auto max-w-4xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <button
              onClick={() => router.back()}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
            >
              <ArrowLeft className="h-4 w-4" />
              返回
            </button>
            <div className="flex items-center gap-2">
              <button
                onClick={() => router.push(`/questions/${question.id}/edit`)}
                className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <Edit className="h-4 w-4" />
                编辑
              </button>
              <button
                onClick={async () => {
                  try {
                    const response = await fetch('/api/favorite-questions', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        questionId: question.id,
                        subject: question.subject,
                        category: question.category,
                        difficulty: question.difficulty,
                      }),
                    });
                    const data = await response.json();
                    if (data.success) {
                      alert('已收藏到收藏夹');
                    } else {
                      alert(data.error || '收藏失败');
                    }
                  } catch (error) {
                    console.error('收藏失败:', error);
                    alert('收藏失败，请重试');
                  }
                }}
                className="flex items-center gap-2 rounded-lg border border-yellow-300 bg-white px-3 py-2 text-sm font-medium text-yellow-600 hover:bg-yellow-50"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                </svg>
                收藏
              </button>
              <button
                onClick={async () => {
                  try {
                    const response = await fetch('/api/wrong-questions', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        questionId: question.id,
                        subject: question.subject,
                        category: question.category,
                        difficulty: question.difficulty,
                      }),
                    });
                    const data = await response.json();
                    if (data.success) {
                      alert('已加入错题本');
                    } else {
                      alert(data.error || '加入错题本失败');
                    }
                  } catch (error) {
                    console.error('加入错题本失败:', error);
                    alert('加入错题本失败，请重试');
                  }
                }}
                className="flex items-center gap-2 rounded-lg border border-orange-300 bg-white px-3 py-2 text-sm font-medium text-orange-600 hover:bg-orange-50"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                加入错题本
              </button>
              <button
                onClick={handleDelete}
                className="flex items-center gap-2 rounded-lg border border-red-300 bg-white px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
                删除
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        {/* 题目卡片 */}
        <div className="rounded-2xl border bg-white shadow-sm">
          {/* 题目标签 */}
          <div className="border-b border-gray-100 px-6 py-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-purple-100 px-3 py-1 text-sm font-medium text-purple-700">
                {question.subject}
              </span>
              <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-medium text-blue-700">
                {question.category}
              </span>
              {/* 题目类型标签 */}
              {question.questionType === 'multiple_choice' && (
                <span className="rounded-full bg-indigo-100 px-3 py-1 text-sm font-medium text-indigo-700">
                  多选题
                </span>
              )}
              <span className={`rounded-full border px-3 py-1 text-sm font-medium ${getDifficultyColor(question.difficulty)}`}>
                {getDifficultyText(question.difficulty)}
              </span>
              <span className="rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-700">
                {question.score} 分
              </span>
            </div>
          </div>

          {/* 题目内容 */}
          <div className="px-6 py-6">
            <div className="mb-4 flex items-center gap-2 text-sm text-gray-500">
              <BookOpen className="h-4 w-4" />
              <span>题目编号：{question.questionNumber}</span>
            </div>

            {/* 解析题目和选项 */}
            {(() => {
              const parsedQuestion = parseQuestion(question);
              return (
                <>
                  {/* Reading Material (for English reading comprehension) */}
                  {question.readingMaterial && (
                    <div className="mb-6 rounded-lg bg-gray-50 p-4 border border-gray-200">
                      <div className="flex items-center gap-2 mb-2">
                        <BookOpen className="h-4 w-4 text-gray-600" />
                        <h3 className="text-sm font-semibold text-gray-900">阅读材料</h3>
                      </div>
                      <div className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed max-h-96 overflow-y-auto">
                        {question.readingMaterial}
                      </div>
                    </div>
                  )}

                  <div className="prose max-w-none">
                    <p className="text-base leading-relaxed text-gray-900 whitespace-pre-wrap">
                      {parsedQuestion.content}
                    </p>
                  </div>

                  {/* 题目图片 */}
                  {question.imageUrl && (
                    <div className="mt-6">
                      <img
                        src={question.imageUrl}
                        alt="题目图片"
                        className="max-h-96 w-full rounded-lg border object-contain"
                      />
                    </div>
                  )}

                  {/* 选项 */}
                  {parsedQuestion.options && parsedQuestion.options.length > 0 && (
                    <div className="mt-6 space-y-3">
                      <h3 className="text-sm font-medium text-gray-900">选项：</h3>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {parsedQuestion.options.map((option, index) => {
                          const optionLabel = ['A', 'B', 'C', 'D'][index];
                          const isCorrect = question.correctAnswer?.includes(optionLabel);
                          const cleanedOption = cleanOptionText(option);
                          return (
                            <div
                              key={index}
                              className={`rounded-lg border px-4 py-3 ${
                                isCorrect
                                  ? 'border-green-300 bg-green-50 text-green-900'
                                  : 'border-gray-200 bg-gray-50 text-gray-700'
                              }`}
                            >
                              <span className="font-semibold">{optionLabel}.</span> {cleanedOption}
                              {isCorrect && (
                                <span className="ml-2 text-xs font-medium text-green-600">
                                  ✓ 正确答案
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              );
            })()}

            {/* 解析 */}
            {question.explanation && (
              <div className="mt-6 rounded-lg border border-gray-200 bg-gray-50 p-4">
                <h3 className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-900">
                  <Tag className="h-4 w-4" />
                  解析
                </h3>
                <p className="text-sm leading-relaxed text-gray-700 whitespace-pre-wrap">
                  {question.explanation}
                </p>
              </div>
            )}
          </div>

          {/* 底部信息 */}
          <div className="border-t border-gray-100 bg-gray-50 px-6 py-3">
            <div className="flex items-center justify-between text-xs text-gray-500">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  <span>创建时间：{formatDate(question.createdAt)}</span>
                </div>
                {question.updatedAt && (
                  <div className="flex items-center gap-1">
                    <span>更新时间：{formatDate(question.updatedAt)}</span>
                  </div>
                )}
              </div>
              <div className="text-gray-400">
                ID: {question.id}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
