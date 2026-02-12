'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  BookOpen,
  Filter,
  TrendingUp,
  Calendar,
  Layers,
  Target,
  Search,
  ChevronRight,
  ArrowLeft,
  CheckCircle,
  AlertCircle,
  Upload,
  Download,
  Globe,
} from 'lucide-react';

interface SubjectStats {
  total: number;
  byDifficulty: {
    easy: number;
    medium: number;
    hard: number;
  };
  byCategory: Record<string, number>;
  byYear: Record<string, number>;
}

interface QuestionSummary {
  total: number;
  bySubject: Record<string, number>;
  byDifficulty: {
    easy: number;
    medium: number;
    hard: number;
  };
  byYear: Record<string, number>;
}

interface Question {
  id: string;
  questionNumber: number;
  category: string;
  subject: string;
  difficulty: string;
  score: string;
  year?: string;
}

export default function QuestionBankPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<QuestionSummary | null>(null);
  const [subjectStats, setSubjectStats] = useState<Record<string, SubjectStats> | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadQuestionBank();
  }, []);

  const loadQuestionBank = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedSubject !== 'all') params.append('subject', selectedSubject);
      if (selectedCategory !== 'all') params.append('category', selectedCategory);
      if (selectedDifficulty !== 'all') params.append('difficulty', selectedDifficulty);
      params.append('limit', '100'); // 最多返回100道题目

      const response = await fetch(`/api/questions/count?${params.toString()}`);
      const result = await response.json();

      if (result.success) {
        // 如果有筛选，重新加载统计数据（不带筛选条件）
        if (selectedSubject !== 'all' || selectedCategory !== 'all' || selectedDifficulty !== 'all') {
          const statsResponse = await fetch('/api/questions/count');
          const statsResult = await statsResponse.json();
          if (statsResult.success) {
            setSummary(statsResult.summary);
            setSubjectStats(statsResult.subjectStats || {});
          }
        } else {
          setSummary(result.summary);
          setSubjectStats(result.subjectStats || {});
        }
        setQuestions(result.questions || []);
      }
    } catch (error) {
      console.error('加载题库失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportQuestions = async () => {
    try {
      const params = new URLSearchParams();
      if (selectedSubject !== 'all') params.append('subject', selectedSubject);
      if (selectedCategory !== 'all') params.append('category', selectedCategory);
      if (selectedDifficulty !== 'all') params.append('difficulty', selectedDifficulty);

      const response = await fetch(`/api/questions/export?${params.toString()}`);
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `questions-export-${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        const error = await response.json();
        alert(`导出失败: ${error.error}`);
      }
    } catch (error) {
      console.error('导出题目失败:', error);
      alert('导出失败，请重试');
    }
  };

  // 当筛选条件改变时重新加载
  useEffect(() => {
    loadQuestionBank();
  }, [selectedSubject, selectedCategory, selectedDifficulty]);

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy':
        return 'bg-green-100 text-green-700 border-green-300';
      case 'medium':
        return 'bg-yellow-100 text-yellow-700 border-yellow-300';
      case 'hard':
        return 'bg-red-100 text-red-700 border-red-300';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-300';
    }
  };

  const getDifficultyText = (difficulty: string) => {
    switch (difficulty) {
      case 'easy':
        return '基础';
      case 'medium':
        return '中等';
      case 'hard':
        return '困难';
      default:
        return difficulty;
    }
  };

  const getSubjectColor = (subject: string) => {
    switch (subject) {
      case '数学':
        return 'bg-blue-100 text-blue-700 border-blue-300';
      case '物理':
        return 'bg-green-100 text-green-700 border-green-300';
      case '化学':
        return 'bg-purple-100 text-purple-700 border-purple-300';
      case '英语':
        return 'bg-orange-100 text-orange-700 border-orange-300';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-300';
    }
  };

  const getFilteredQuestions = () => {
    return questions.filter(q => {
      const matchSubject = selectedSubject === 'all' || q.subject === selectedSubject;
      const matchCategory = selectedCategory === 'all' || q.category === selectedCategory;
      const matchDifficulty = selectedDifficulty === 'all' || q.difficulty === selectedDifficulty;
      const matchSearch = !searchTerm || q.category.includes(searchTerm) || q.subject.includes(searchTerm);
      return matchSubject && matchCategory && matchDifficulty && matchSearch;
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">加载题库中...</p>
        </div>
      </div>
    );
  }

  if (!summary || !subjectStats) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <AlertCircle className="mx-auto h-12 w-12 text-red-500" />
          <p className="mt-4 text-gray-600">加载题库失败</p>
          <button
            onClick={() => router.push('/')}
            className="mt-4 text-blue-600 hover:text-blue-700"
          >
            返回首页
          </button>
        </div>
      </div>
    );
  }

  const currentSubjectStats: { byCategory: Record<string, number>; byYear: Record<string, number>; total: number } = selectedSubject === 'all'
    ? {
        byCategory: {},
        byYear: summary.byYear,
        total: summary.total
      }
    : subjectStats[selectedSubject] || { byCategory: {}, byYear: {}, total: 0 };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.push('/')}
                className="rounded-lg p-2 hover:bg-gray-100"
              >
                <ArrowLeft className="h-5 w-5 text-gray-600" />
              </button>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600">
                  <BookOpen className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h1 className="text-lg font-bold text-gray-900">高考多科题库</h1>
                  <p className="text-xs text-gray-500">
                    数学、物理、化学、英语
                  </p>
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={exportQuestions}
                className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <Download className="h-4 w-4" />
                导出题目
              </button>
              <button
                onClick={() => router.push('/admin/import-questions')}
                className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                <Upload className="h-4 w-4" />
                导入题目
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8">
        {/* 总体统计 */}
        <div className="mb-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">总题数</p>
                <p className="mt-2 text-3xl font-bold text-gray-900">
                  {summary.total}
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-100">
                <BookOpen className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">数学</p>
                <p className="mt-2 text-3xl font-bold text-blue-600">
                  {summary.bySubject['数学'] || 0}
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-100">
                <BookOpen className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">物理</p>
                <p className="mt-2 text-3xl font-bold text-green-600">
                  {summary.bySubject['物理'] || 0}
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-green-100">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">化学</p>
                <p className="mt-2 text-3xl font-bold text-purple-600">
                  {summary.bySubject['化学'] || 0}
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-purple-100">
                <TrendingUp className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">英语</p>
                <p className="mt-2 text-3xl font-bold text-orange-600">
                  {summary.bySubject['英语'] || 0}
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-orange-100">
                <Target className="h-6 w-6 text-orange-600" />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">地理</p>
                <p className="mt-2 text-3xl font-bold text-teal-600">
                  {summary.bySubject['地理'] || 0}
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-teal-100">
                <Globe className="h-6 w-6 text-teal-600" />
              </div>
            </div>
          </div>
        </div>

        {/* 科目筛选器 */}
        <div className="mb-8 rounded-2xl border bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Filter className="h-5 w-5 text-blue-600" />
            <h3 className="text-lg font-bold text-gray-900">科目筛选</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setSelectedSubject('all')}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                selectedSubject === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              全部 ({summary.total})
            </button>
            {Object.entries(summary.bySubject).map(([subject, count]) => (
              <button
                key={subject}
                onClick={() => setSelectedSubject(subject)}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                  selectedSubject === subject
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {subject} ({count})
              </button>
            ))}
          </div>
        </div>

        {/* 按知识点分类 */}
        <div className="mb-8 grid gap-8 lg:grid-cols-2">
          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="h-5 w-5 text-blue-600" />
                <h3 className="text-lg font-bold text-gray-900">
                  {selectedSubject === 'all' ? '全部' : selectedSubject} - 按知识点分类
                </h3>
              </div>
            </div>
            <div className="space-y-3">
              {Object.entries(currentSubjectStats.byCategory || {})
                .sort((a, b) => (b[1] as number) - (a[1] as number))
                .slice(0, 10)
                .map(([category, count]) => (
                  <div key={category} className="flex items-center gap-3">
                    <div className="flex-1">
                      <div className="mb-1 flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-900">{category}</span>
                        <span className="text-sm text-gray-500">{count}题</span>
                      </div>
                      <div className="h-2 rounded-full bg-gray-200">
                        <div
                          className="h-2 rounded-full bg-blue-500"
                          style={{ width: `${((count as number) / (currentSubjectStats.total || summary.total)) * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              {Object.keys(currentSubjectStats.byCategory || {}).length === 0 && (
                <p className="text-sm text-gray-500 text-center py-4">暂无数据</p>
              )}
            </div>
          </div>

          {/* 按年份分类 */}
          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-blue-600" />
                <h3 className="text-lg font-bold text-gray-900">
                  {selectedSubject === 'all' ? '全部' : selectedSubject} - 按年份分类
                </h3>
              </div>
            </div>
            <div className="space-y-3">
              {Object.entries(currentSubjectStats.byYear || {})
                .sort((a, b) => parseInt(b[0]) - parseInt(a[0]))
                .map(([year, count]) => (
                  <div key={year} className="flex items-center gap-3">
                    <div className="flex-1">
                      <div className="mb-1 flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-900">{year}年</span>
                        <span className="text-sm text-gray-500">{count}题</span>
                      </div>
                      <div className="h-2 rounded-full bg-gray-200">
                        <div
                          className="h-2 rounded-full bg-indigo-500"
                          style={{ width: `${((count as number) / (currentSubjectStats.total || summary.total)) * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              {Object.keys(currentSubjectStats.byYear || {}).length === 0 && (
                <p className="text-sm text-gray-500 text-center py-4">暂无数据</p>
              )}
            </div>
          </div>
        </div>

        {/* 题目筛选区域 */}
        <div className="mb-6 rounded-xl border bg-white p-4 shadow-sm">
          <div className="grid gap-4 md:grid-cols-4">
            {/* 搜索框 */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="搜索题目或知识点..."
                className="w-full rounded-lg border border-gray-200 pl-10 pr-4 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            {/* 科目筛选 */}
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-gray-400" />
              <select
                className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
              >
                <option value="all">全部科目</option>
                <option value="数学">数学</option>
                <option value="物理">物理</option>
                <option value="化学">化学</option>
                <option value="英语">英语</option>
                <option value="地理">地理</option>
              </select>
            </div>

            {/* 知识点筛选 */}
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-gray-400" />
              <select
                className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option value="all">全部知识点</option>
                {Object.keys(currentSubjectStats.byCategory || {}).map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            {/* 难度筛选 */}
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-gray-400" />
              <select
                className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value)}
              >
                <option value="all">全部难度</option>
                <option value="easy">简单</option>
                <option value="medium">中等</option>
                <option value="hard">困难</option>
              </select>
            </div>
          </div>
        </div>

        {/* 题目列表预览 */}
        <div className="mt-8 rounded-2xl border bg-white p-6 shadow-sm">
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-blue-600" />
              <h3 className="text-lg font-bold text-gray-900">
                {selectedSubject === 'all' ? '全部' : selectedSubject} - 题目列表
              </h3>
            </div>
            <button
              onClick={() => router.push('/questions')}
              className="flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              查看全部
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <div className="space-y-3">
            {getFilteredQuestions().slice(0, 10).map((question, idx) => (
              <div
                key={question.id}
                onClick={() => router.push('/questions')}
                className="flex items-center justify-between rounded-lg border p-4 hover:bg-gray-50 cursor-pointer"
              >
                <div className="flex items-center gap-4">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-700">
                    {idx + 1}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {question.category}
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium border ${getDifficultyColor(
                          question.difficulty
                        )}`}
                      >
                        {getDifficultyText(question.difficulty)}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium border ${getSubjectColor(
                        question.subject
                      )}`}>
                        {question.subject}
                      </span>
                      {question.year && question.year !== '未知' && (
                        <span className="text-xs text-gray-500">{question.year}年</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="text-sm text-gray-600">{question.score}分</div>
              </div>
            ))}
            {getFilteredQuestions().length === 0 && (
              <p className="text-sm text-gray-500 text-center py-4">暂无符合条件的题目</p>
            )}
          </div>
        </div>

        {/* 开始练习按钮 */}
        <div className="mt-8 flex justify-center gap-4">
          <button
            onClick={() => router.push('/admin/import-questions')}
            className="flex items-center gap-2 rounded-lg border-2 border-blue-600 bg-white px-6 py-4 text-base font-medium text-blue-600 hover:bg-blue-50"
          >
            <Upload className="h-5 w-5" />
            导入题目
          </button>
          <button
            onClick={() => router.push('/quiz')}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-8 py-4 text-base font-medium text-white hover:bg-blue-700 shadow-lg"
          >
            <Target className="h-5 w-5" />
            开始练习
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </main>
    </div>
  );
}
