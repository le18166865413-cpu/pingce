'use client';

import { Suspense, useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight, CheckCircle, XCircle, BookOpen, TrendingUp, Download, RefreshCw } from 'lucide-react';

interface Question {
  id: number;
  number: number;
  content: string;
  options: string[];
  difficulty: 'easy' | 'medium' | 'hard';
  category: string;
  score: number;
  correctAnswer: string;
  explanation: string;
  knowledgePoints: string[];
}

interface UserAnswer {
  questionId: number;
  selectedAnswer: string;
  isCorrect: boolean;
}

// 模拟结果数据
const generateMockResult = (mode: number) => {
  const difficulties: ('easy' | 'medium' | 'hard')[] = [];
  const scores: number[] = [];

  if (mode === 60) {
    for (let i = 0; i < 25; i++) { difficulties.push('easy'); scores.push(1.5); }
    for (let i = 0; i < 13; i++) { difficulties.push('medium'); scores.push(2.5); }
    for (let i = 0; i < 2; i++) { difficulties.push('hard'); scores.push(5.5); }
  } else if (mode === 90) {
    for (let i = 0; i < 12; i++) { difficulties.push('easy'); scores.push(1.5); }
    for (let i = 0; i < 22; i++) { difficulties.push('medium'); scores.push(2.5); }
    for (let i = 0; i < 6; i++) { difficulties.push('hard'); scores.push(5.5); }
  } else {
    for (let i = 0; i < 5; i++) { difficulties.push('easy'); scores.push(1.5); }
    for (let i = 0; i < 23; i++) { difficulties.push('medium'); scores.push(2.5); }
    for (let i = 0; i < 12; i++) { difficulties.push('hard'); scores.push(5.5); }
  }

  const categories = [
    '函数与导数', '立体几何', '解析几何', '数列', '三角函数', '概率与统计',
    '集合与逻辑', '复数', '不等式', '平面向量'
  ];

  const questions: Question[] = [];
  const userAnswers: UserAnswer[] = [];

  for (let i = 0; i < 40; i++) {
    const correctAnswer = ['A', 'B', 'C', 'D'][Math.floor(Math.random() * 4)];
    const selectedAnswer = ['A', 'B', 'C', 'D'][Math.floor(Math.random() * 4)];
    const isCorrect = selectedAnswer === correctAnswer;

    questions.push({
      id: i + 1,
      number: i + 1,
      content: `题目 ${i + 1}：已知集合A = {x | x² - 3x + 2 < 0}，B = {x | x > 1}，则A∩B =`,
      options: ['A. (1, 2)', 'B. (2, +∞)', 'C. (1, 2]', 'D. [1, 2)'],
      difficulty: difficulties[i],
      category: categories[i % categories.length],
      score: scores[i],
      correctAnswer,
      explanation: `解析：由x² - 3x + 2 < 0得(x-1)(x-2) < 0，解得1 < x < 2，所以A = (1, 2)。与B = {x | x > 1}求交集，得到A∩B = (1, 2)。`,
      knowledgePoints: ['集合运算', '不等式求解']
    });

    userAnswers.push({
      questionId: i + 1,
      selectedAnswer,
      isCorrect
    });
  }

  return { questions, userAnswers };
};

function ResultContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const mode = parseInt(searchParams.get('mode') || '90');

  const [questions, setQuestions] = useState<Question[]>([]);
  const [userAnswers, setUserAnswers] = useState<UserAnswer[]>([]);
  const [currentTab, setCurrentTab] = useState<'overview' | 'analysis' | 'questions'>('overview');
  const [selectedQuestion, setSelectedQuestion] = useState<number | null>(null);

  useEffect(() => {
    const { questions: q, userAnswers: ua } = generateMockResult(mode);
    setQuestions(q);
    setUserAnswers(ua);
  }, [mode]);

  const totalScore = userAnswers.reduce((sum, answer) => {
    const question = questions.find(q => q.id === answer.questionId);
    return sum + (answer.isCorrect ? (question?.score || 0) : 0);
  }, 0);

  const correctCount = userAnswers.filter(a => a.isCorrect).length;
  const accuracy = Math.round((correctCount / questions.length) * 100);

  const categoryStats = questions.reduce((acc, question) => {
    const userAnswer = userAnswers.find(a => a.questionId === question.id);
    if (!acc[question.category]) {
      acc[question.category] = { correct: 0, total: 0 };
    }
    acc[question.category].total++;
    if (userAnswer?.isCorrect) {
      acc[question.category].correct++;
    }
    return acc;
  }, {} as Record<string, { correct: number; total: number }>);

  const getAccuracyColor = (accuracy: number) => {
    if (accuracy >= 80) return 'text-green-600';
    if (accuracy >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getDifficultyText = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return '简单';
      case 'medium': return '中等';
      case 'hard': return '困难';
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'bg-green-100 text-green-700';
      case 'medium': return 'bg-yellow-100 text-yellow-700';
      case 'hard': return 'bg-red-100 text-red-700';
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
                onClick={() => router.push('/')}
                className="rounded-lg p-2 hover:bg-gray-100"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-lg font-semibold text-gray-900">评测结果</h1>
                <p className="text-sm text-gray-500">{mode}分模式 · 40题</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button className="flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                <Download className="h-4 w-4" />
                导出报告
              </button>
              <button
                onClick={() => router.push('/')}
                className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                <RefreshCw className="h-4 w-4" />
                重新评测
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Score Overview */}
        <div className="mb-6 rounded-2xl border bg-white p-6 shadow-sm">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 p-6 text-white">
              <div className="mb-2 text-sm opacity-90">总分</div>
              <div className="text-4xl font-bold">{totalScore.toFixed(1)}</div>
              <div className="mt-2 text-sm opacity-90">满分100分</div>
            </div>
            <div className="rounded-xl bg-gradient-to-br from-green-500 to-green-600 p-6 text-white">
              <div className="mb-2 text-sm opacity-90">正确率</div>
              <div className="text-4xl font-bold">{accuracy}%</div>
              <div className="mt-2 text-sm opacity-90">答对 {correctCount} / {questions.length} 题</div>
            </div>
            <div className="rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 p-6 text-white">
              <div className="mb-2 text-sm opacity-90">用时</div>
              <div className="text-4xl font-bold">45:32</div>
              <div className="mt-2 text-sm opacity-90">平均每题 1.14 分钟</div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="mb-6 flex gap-2 border-b bg-white p-2 rounded-t-xl">
          <button
            onClick={() => setCurrentTab('overview')}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              currentTab === 'overview'
                ? 'bg-blue-50 text-blue-700'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            概览
          </button>
          <button
            onClick={() => setCurrentTab('analysis')}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              currentTab === 'analysis'
                ? 'bg-blue-50 text-blue-700'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            薄弱分析
          </button>
          <button
            onClick={() => setCurrentTab('questions')}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              currentTab === 'questions'
                ? 'bg-blue-50 text-blue-700'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            详细解析
          </button>
        </div>

        {/* Tab Content */}
        <div className="rounded-2xl border bg-white p-6 shadow-sm">
          {currentTab === 'overview' && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-900">答题情况概览</h3>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {questions.map((q) => {
                  const userAnswer = userAnswers.find(a => a.questionId === q.id);
                  return (
                    <button
                      key={q.id}
                      onClick={() => {
                        setCurrentTab('questions');
                        setSelectedQuestion(q.id);
                      }}
                      className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${
                        userAnswer?.isCorrect
                          ? 'border-green-200 bg-green-50'
                          : 'border-red-200 bg-red-50'
                      }`}
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <span className="font-semibold text-gray-900">第 {q.number} 题</span>
                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${getDifficultyColor(q.difficulty)}`}>
                          {getDifficultyText(q.difficulty)}
                        </span>
                      </div>
                      <div className="mb-2 text-sm text-gray-600">{q.category}</div>
                      <div className="flex items-center gap-2">
                        {userAnswer?.isCorrect ? (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-600" />
                        )}
                        <span className="text-sm">
                          {userAnswer?.isCorrect ? '正确' : '错误'} · {q.score}分
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {currentTab === 'analysis' && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-900">知识点薄弱环节分析</h3>
              <div className="space-y-4">
                {Object.entries(categoryStats)
                  .sort(([, a], [, b]) => (a.correct / a.total) - (b.correct / b.total))
                  .map(([category, stats]) => {
                    const accuracy = Math.round((stats.correct / stats.total) * 100);
                    return (
                      <div key={category} className="rounded-xl border p-4">
                        <div className="mb-3 flex items-center justify-between">
                          <span className="font-semibold text-gray-900">{category}</span>
                          <span className={`text-sm font-medium ${getAccuracyColor(accuracy)}`}>
                            {accuracy}% 正确率
                          </span>
                        </div>
                        <div className="mb-2 h-2 overflow-hidden rounded-full bg-gray-200">
                          <div
                            className={`h-full transition-all ${
                              accuracy >= 80 ? 'bg-green-500' : accuracy >= 60 ? 'bg-yellow-500' : 'bg-red-500'
                            }`}
                            style={{ width: `${accuracy}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-sm text-gray-600">
                          <span>答对 {stats.correct} 题</span>
                          <span>共 {stats.total} 题</span>
                        </div>
                      </div>
                    );
                  })}
              </div>

              <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                <div className="flex items-start gap-3">
                  <BookOpen className="mt-0.5 h-5 w-5 text-blue-600" />
                  <div>
                    <h4 className="font-semibold text-blue-900">学习建议</h4>
                    <p className="mt-1 text-sm text-blue-800">
                      根据您的答题情况，建议重点复习正确率低于 60% 的知识点模块。
                      可以通过专项练习巩固薄弱环节，提升整体成绩。
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {currentTab === 'questions' && (
            <div className="space-y-6">
              {selectedQuestion !== null ? (
                <div>
                  <button
                    onClick={() => setSelectedQuestion(null)}
                    className="mb-4 flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    返回列表
                  </button>
                  {(() => {
                    const question = questions.find(q => q.id === selectedQuestion);
                    const userAnswer = userAnswers.find(a => a.questionId === selectedQuestion);
                    if (!question || !userAnswer) return null;

                    return (
                      <div className="space-y-4">
                        <div className="rounded-xl border p-6">
                          <div className="mb-4 flex items-center gap-3">
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-sm font-semibold text-white">
                              {question.number}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${getDifficultyColor(question.difficulty)}`}>
                                {getDifficultyText(question.difficulty)}
                              </span>
                              <span className="text-sm text-gray-500">{question.category}</span>
                            </div>
                          </div>

                          <div className="mb-4 text-lg text-gray-900">
                            {question.content}
                          </div>

                          <div className="space-y-2">
                            {question.options.map((option) => (
                              <div
                                key={option}
                                className={`rounded-lg border p-3 ${
                                  option.startsWith(question.correctAnswer)
                                    ? 'border-green-500 bg-green-50'
                                    : option.startsWith(userAnswer.selectedAnswer) && !userAnswer.isCorrect
                                    ? 'border-red-500 bg-red-50'
                                    : 'border-gray-200'
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="text-gray-900">{option}</span>
                                  {option.startsWith(question.correctAnswer) && (
                                    <CheckCircle className="h-5 w-5 text-green-600" />
                                  )}
                                  {option.startsWith(userAnswer.selectedAnswer) && !userAnswer.isCorrect && (
                                    <XCircle className="h-5 w-5 text-red-600" />
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="rounded-xl border border-blue-200 bg-blue-50 p-6">
                          <div className="mb-3 flex items-center gap-2">
                            <BookOpen className="h-5 w-5 text-blue-600" />
                            <h4 className="font-semibold text-blue-900">解析</h4>
                          </div>
                          <p className="text-sm text-blue-900 leading-relaxed">
                            {question.explanation}
                          </p>
                        </div>

                        <div className="rounded-xl border p-4">
                          <h4 className="mb-2 font-semibold text-gray-900">关联知识点</h4>
                          <div className="flex flex-wrap gap-2">
                            {question.knowledgePoints.map((point) => (
                              <span
                                key={point}
                                className="inline-flex items-center rounded-full bg-gray-100 px-3 py-1 text-sm text-gray-700"
                              >
                                {point}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              ) : (
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold text-gray-900">题目解析</h3>
                  <div className="grid gap-4 md:grid-cols-2">
                    {questions.map((q) => {
                      const userAnswer = userAnswers.find(a => a.questionId === q.id);
                      return (
                        <button
                          key={q.id}
                          onClick={() => setSelectedQuestion(q.id)}
                          className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${
                            userAnswer?.isCorrect
                              ? 'border-green-200 bg-green-50'
                              : 'border-red-200 bg-red-50'
                          }`}
                        >
                          <div className="mb-2 flex items-center justify-between">
                            <span className="font-semibold text-gray-900">第 {q.number} 题</span>
                            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${getDifficultyColor(q.difficulty)}`}>
                              {getDifficultyText(q.difficulty)}
                            </span>
                          </div>
                          <div className="mb-2 text-sm text-gray-600 line-clamp-2">{q.content}</div>
                          <div className="flex items-center gap-2">
                            {userAnswer?.isCorrect ? (
                              <CheckCircle className="h-4 w-4 text-green-600" />
                            ) : (
                              <XCircle className="h-4 w-4 text-red-600" />
                            )}
                            <span className="text-sm">
                              {userAnswer?.isCorrect ? '正确' : '错误'} · {q.score}分
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ResultPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">加载中...</div>}>
      <ResultContent />
    </Suspense>
  );
}

export default ResultPage;
