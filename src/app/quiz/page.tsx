'use client';

import { Suspense, useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight, Bookmark, Clock, CheckCircle } from 'lucide-react';

interface Question {
  id: number;
  number: number;
  content: string;
  options: string[];
  difficulty: 'easy' | 'medium' | 'hard';
  category: string;
  score: number;
}

// 模拟题库数据
const generateQuestions = (mode: number): Question[] => {
  const difficulties: ('easy' | 'medium' | 'hard')[] = [];
  const scores: number[] = [];

  if (mode === 60) {
    // 基础模式：25简单 + 13中等 + 2困难
    for (let i = 0; i < 25; i++) { difficulties.push('easy'); scores.push(1.5); }
    for (let i = 0; i < 13; i++) { difficulties.push('medium'); scores.push(2.5); }
    for (let i = 0; i < 2; i++) { difficulties.push('hard'); scores.push(5.5); }
  } else if (mode === 90) {
    // 进阶模式：12简单 + 22中等 + 6困难
    for (let i = 0; i < 12; i++) { difficulties.push('easy'); scores.push(1.5); }
    for (let i = 0; i < 22; i++) { difficulties.push('medium'); scores.push(2.5); }
    for (let i = 0; i < 6; i++) { difficulties.push('hard'); scores.push(5.5); }
  } else {
    // 挑战模式：5简单 + 23中等 + 12困难
    for (let i = 0; i < 5; i++) { difficulties.push('easy'); scores.push(1.5); }
    for (let i = 0; i < 23; i++) { difficulties.push('medium'); scores.push(2.5); }
    for (let i = 0; i < 12; i++) { difficulties.push('hard'); scores.push(5.5); }
  }

  const categories = [
    '函数与导数', '立体几何', '解析几何', '数列', '三角函数', '概率与统计',
    '集合与逻辑', '复数', '不等式', '平面向量'
  ];

  const questions: Question[] = [];
  for (let i = 0; i < 40; i++) {
    questions.push({
      id: i + 1,
      number: i + 1,
      content: `题目 ${i + 1}：${getQuestionContent(i, difficulties[i])}`,
      options: ['A', 'B', 'C', 'D'],
      difficulty: difficulties[i],
      category: categories[i % categories.length],
      score: scores[i]
    });
  }

  return questions;
};

const getQuestionContent = (index: number, difficulty: string): string => {
  const questions = [
    '已知集合A = {x | x² - 3x + 2 < 0}，B = {x | x > 1}，则A∩B =',
    '若复数z = (1 + i)(2 - i)，则|z| =',
    '已知向量a = (1, 2)，b = (3, 4)，则a·b =',
    '函数f(x) = sin(2x + π/3)的最小正周期为',
    '等差数列{an}中，a1 = 2，a3 = 6，则a5 =',
    '已知直线l过点(1, 2)且斜率为3，则l的方程为',
    '从1, 2, 3, 4, 5中任取2个数，则这两个数都是偶数的概率为',
    '设f(x) = x³ - 3x² + 2x，则f\'(x) =',
    '已知三角形的两边长分别为3和4，夹角为60°，则第三边长为',
    '不等式x² - 2x - 3 > 0的解集为',
    // ... 可以继续添加更多题目
  ];

  return questions[index % questions.length] + `（${difficulty === 'easy' ? '简单' : difficulty === 'medium' ? '中等' : '困难'}）`;
};

function QuizContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const mode = parseInt(searchParams.get('mode') || '90');

  const [questions] = useState<Question[]>(generateQuestions(mode));
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [bookmarks, setBookmarks] = useState<Set<number>>(new Set());
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeElapsed((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleAnswerSelect = (questionId: number, option: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: option }));
  };

  const handleBookmark = (questionId: number) => {
    setBookmarks((prev) => {
      const newBookmarks = new Set(prev);
      if (newBookmarks.has(questionId)) {
        newBookmarks.delete(questionId);
      } else {
        newBookmarks.add(questionId);
      }
      return newBookmarks;
    });
  };

  const handlePrevious = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1);
    }
  };

  const handleNext = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    }
  };

  const handleSubmit = () => {
    const answeredCount = Object.keys(answers).length;
    if (answeredCount < questions.length) {
      if (!confirm(`还有 ${questions.length - answeredCount} 道题未完成，确定要提交吗？`)) {
        return;
      }
    }
    setIsSubmitting(true);
    router.push(`/result?mode=${mode}`);
  };

  const answeredCount = Object.keys(answers).length;
  const currentQ = questions[currentQuestion];

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'bg-green-500';
      case 'medium': return 'bg-yellow-500';
      case 'hard': return 'bg-red-500';
    }
  };

  const getDifficultyText = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return '简单';
      case 'medium': return '中等';
      case 'hard': return '困难';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.back()}
                className="rounded-lg p-2 hover:bg-gray-100"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-lg font-semibold text-gray-900">
                  {mode}分{mode === 60 ? '基础' : mode === 90 ? '进阶' : '挑战'}模式
                </h1>
                <p className="text-sm text-gray-500">
                  第 {currentQuestion + 1} / {questions.length} 题
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Clock className="h-4 w-4" />
                {formatTime(timeElapsed)}
              </div>
              <button
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                提交试卷
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-4">
          {/* Question Area */}
          <div className="lg:col-span-3">
            <div className="rounded-2xl border bg-white p-6 shadow-sm">
              {/* Question Header */}
              <div className="mb-4 flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-sm font-semibold text-white">
                    {currentQ.number}
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium text-white ${getDifficultyColor(currentQ.difficulty)}`}>
                        {getDifficultyText(currentQ.difficulty)}
                      </span>
                      <span className="text-sm text-gray-500">{currentQ.category}</span>
                      <span className="text-sm text-gray-500">{currentQ.score}分</span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => handleBookmark(currentQ.id)}
                  className={`rounded-lg p-2 transition-colors ${
                    bookmarks.has(currentQ.id) ? 'text-blue-600' : 'text-gray-400 hover:text-gray-600'
                  }`}
                >
                  <Bookmark className={`h-5 w-5 ${bookmarks.has(currentQ.id) ? 'fill-current' : ''}`} />
                </button>
              </div>

              {/* Question Content */}
              <div className="mb-6 text-lg text-gray-900">
                {currentQ.content}
              </div>

              {/* Options */}
              <div className="space-y-3">
                {currentQ.options.map((option) => (
                  <button
                    key={option}
                    onClick={() => handleAnswerSelect(currentQ.id, option)}
                    className={`w-full rounded-xl border-2 p-4 text-left transition-all ${
                      answers[currentQ.id] === option
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-gray-900">选项 {option}</span>
                      {answers[currentQ.id] === option && (
                        <CheckCircle className="h-5 w-5 text-blue-600" />
                      )}
                    </div>
                  </button>
                ))}
              </div>

              {/* Navigation */}
              <div className="mt-6 flex items-center justify-between">
                <button
                  onClick={handlePrevious}
                  disabled={currentQuestion === 0}
                  className="flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
                >
                  <ChevronLeft className="h-4 w-4" />
                  上一题
                </button>
                <button
                  onClick={handleNext}
                  disabled={currentQuestion === questions.length - 1}
                  className="flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
                >
                  下一题
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Question Navigator */}
          <div className="lg:col-span-1">
            <div className="sticky top-20 rounded-2xl border bg-white p-4 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-semibold text-gray-900">答题卡</h3>
                <span className="text-sm text-gray-500">
                  {answeredCount}/{questions.length}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {questions.map((q) => (
                  <button
                    key={q.id}
                    onClick={() => setCurrentQuestion(q.number - 1)}
                    className={`flex aspect-square items-center justify-center rounded-lg text-sm font-medium transition-all ${
                      currentQuestion === q.number - 1
                        ? 'ring-2 ring-blue-500 ring-offset-2'
                        : ''
                    } ${
                      answers[q.id]
                        ? 'bg-blue-600 text-white'
                        : bookmarks.has(q.id)
                        ? 'bg-orange-100 text-orange-700'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {q.number}
                  </button>
                ))}
              </div>
              <div className="mt-4 space-y-2 text-xs">
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded bg-blue-600" />
                  <span className="text-gray-600">已答题</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded bg-orange-100" />
                  <span className="text-gray-600">标记</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded bg-gray-100" />
                  <span className="text-gray-600">未答题</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function QuizPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">加载中...</div>}>
      <QuizContent />
    </Suspense>
  );
}

export default QuizPage;
