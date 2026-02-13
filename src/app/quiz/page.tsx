'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { BookOpen, ChevronRight, CheckCircle, XCircle } from 'lucide-react';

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
  readingMaterial?: string;  // 阅读材料
  passageId?: string;  // 阅读理解文章ID
}

function QuizContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const mode = searchParams.get('mode') || '60';
  const studentId = searchParams.get('studentId') || undefined;
  const subject = searchParams.get('subject') || '数学';

  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    loadQuestions();
  }, [mode, subject]);

  const loadQuestions = async () => {
    try {
      setLoading(true);

      // 使用智能分配器
      const response = await fetch('/api/questions/allocate-intelligent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject,
          mode: mode,  // 可以是 'math-150-standard', 'physics-100-standard' 等
        }),
      });

      const result = await response.json();
      console.log('智能分配器响应:', { success: result.success, issues: result.issues, selectedQuestionsCount: result.selectedQuestions?.length });

      if (result.success) {
        setQuestions(result.selectedQuestions);
        // 更新当前题目标题为实际模式
        document.title = `${result.difficultyDistribution.easy.targetScore + result.difficultyDistribution.medium.targetScore + result.difficultyDistribution.hard.targetScore}分模式评测 - ${subject}`;
      } else {
        console.error('智能分配失败:', result.issues);
        // 如果智能分配失败，回退到旧方式
        const config = getModeConfig(mode);
        const fallbackResponse = await fetch('/api/questions/random', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...config,
            subject,
          }),
        });
        const fallbackResult = await fallbackResponse.json();
        if (fallbackResult.success) {
          setQuestions(fallbackResult.questions);
        }
      }
    } catch (error) {
      console.error('加载题目失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const getModeConfig = (mode: string) => {
    switch (mode) {
      case '60':
        return {
          easyCount: 25,
          mediumCount: 13,
          hardCount: 2,
        };
      case '90':
        return {
          easyCount: 12,
          mediumCount: 22,
          hardCount: 6,
        };
      case '120':
        return {
          easyCount: 5,
          mediumCount: 23,
          hardCount: 12,
        };
      default:
        return {
          easyCount: 25,
          mediumCount: 13,
          hardCount: 2,
        };
    }
  };

  const handleAnswer = (questionId: string, answer: string) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: answer,
    }));
  };

  const handleSubmit = async () => {
    if (submitting) return;

    setSubmitting(true);
    try {
      const response = await fetch('/api/assessment/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          questions,
          answers,
          studentId,
          subject,
        }),
      });

      const result = await response.json();
      if (result.success) {
        router.push(`/report?assessmentId=${result.assessmentId}&subject=${subject}`);
      }
    } catch (error) {
      console.error('提交失败:', error);
      alert('提交失败，请重试');
    } finally {
      setSubmitting(false);
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'bg-green-100 text-green-700';
      case 'medium': return 'bg-yellow-100 text-yellow-700';
      case 'hard': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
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

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">加载题目中...</p>
        </div>
      </div>
    );
  }

  const answeredCount = Object.keys(answers).length;
  const progress = ((currentIndex + 1) / questions.length) * 100;
  const totalScore = questions.reduce((sum, q) => sum + parseFloat(q.score), 0);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b bg-white shadow-sm">
        <div className="mx-auto max-w-4xl px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600">
                <BookOpen className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-gray-900">{Math.round(totalScore)}分模式评测 - {subject}</h1>
                <p className="text-xs text-gray-500">
                  已答 {answeredCount}/{questions.length} 题
                </p>
              </div>
            </div>
            <button
              onClick={handleSubmit}
              disabled={answeredCount === 0 || submitting}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? '提交中...' : '提交评测'}
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Progress Bar */}
          <div className="mt-4 h-2 rounded-full bg-gray-200">
            <div
              className="h-2 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </header>

      {/* Questions */}
      <main className="mx-auto max-w-4xl px-4 py-8">
        <div className="space-y-6">
          {questions.map((question, index) => (
            <div
              key={question.id}
              className={`overflow-hidden rounded-xl border bg-white shadow-sm transition-all ${
                index === currentIndex ? 'ring-2 ring-blue-500' : ''
              }`}
            >
              {/* Question Header */}
              <div className="border-b border-gray-100 px-6 py-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-700">
                      {question.questionNumber}
                    </span>
                    <span className="text-sm font-medium text-gray-600">
                      {question.category}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${getDifficultyColor(question.difficulty)}`}
                    >
                      {getDifficultyText(question.difficulty)}
                    </span>
                    <span className="text-xs text-gray-500">{question.score} 分</span>
                  </div>
                  {answers[question.id] && (
                    <CheckCircle className="h-5 w-5 text-green-500" />
                  )}
                </div>
              </div>

              {/* Question Content */}
              <div className="px-6 py-4">
                {/* Reading Material (for English reading comprehension) */}
                {question.readingMaterial && (
                  <div className="mb-4 rounded-lg bg-gray-50 p-4 border border-gray-200">
                    <div className="flex items-center gap-2 mb-2">
                      <BookOpen className="h-4 w-4 text-gray-600" />
                      <h3 className="text-sm font-semibold text-gray-900">阅读材料</h3>
                    </div>
                    <div className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed max-h-96 overflow-y-auto">
                      {question.readingMaterial}
                    </div>
                  </div>
                )}

                <p className="mb-4 text-sm text-gray-900 leading-relaxed">
                  {question.content}
                </p>

                {/* Options */}
                {question.options && question.options.length > 0 && (
                  <div className="space-y-2">
                    {question.options.map((option, optIndex) => {
                      const optionLetter = ['A', 'B', 'C', 'D'][optIndex];
                      const isSelected = answers[question.id] === optionLetter;
                      const cleanedOption = cleanOptionText(option);

                      return (
                        <button
                          key={optIndex}
                          onClick={() => handleAnswer(question.id, optionLetter)}
                          className={`w-full rounded-lg border px-4 py-3 text-left text-sm transition-all ${
                            isSelected
                              ? 'border-blue-500 bg-blue-50 text-blue-700'
                              : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                          }`}
                        >
                          {optionLetter}. {cleanedOption}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

export default function QuizPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">加载题目中...</p>
        </div>
      </div>
    }>
      <QuizContent />
    </Suspense>
  );
}
