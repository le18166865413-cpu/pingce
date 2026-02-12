'use client';

import { useState, useEffect } from 'react';
import { BarChart3, PieChart, TrendingUp, Database, BookOpen } from 'lucide-react';

interface SubjectStats {
  total: number;
  byDifficulty: {
    easy: number;
    medium: number;
    hard: number;
  };
  byScore: Record<number, number>;
  avgScores: {
    easy: number;
    medium: number;
    hard: number;
  };
  byCategory: Record<string, number>;
  byTag: {
    real: number;
    simulation: number;
    practice: number;
  };
}

interface StatsData {
  [subject: string]: SubjectStats;
}

export default function QuestionStatsPage() {
  const [stats, setStats] = useState<StatsData>({});
  const [loading, setLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState<string>('全部');

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/questions/stats');
      const result = await response.json();

      if (result.success) {
        setStats(result.stats);
      }
    } catch (error) {
      console.error('加载统计数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const subjects = ['数学', '物理', '化学', '英语', '语文'];
  const currentStats = selectedSubject === '全部'
    ? stats
    : { [selectedSubject]: stats[selectedSubject] };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'bg-green-500';
      case 'medium': return 'bg-yellow-500';
      case 'hard': return 'bg-red-500';
      default: return 'bg-gray-500';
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

  const calculateTotalQuestions = () => {
    if (selectedSubject === '全部') {
      return Object.values(stats).reduce((sum, s) => sum + s.total, 0);
    }
    return stats[selectedSubject]?.total || 0;
  };

  const calculateTotalByTag = (tag: 'real' | 'simulation' | 'practice') => {
    if (selectedSubject === '全部') {
      return Object.values(stats).reduce((sum, s) => sum + s.byTag[tag], 0);
    }
    return stats[selectedSubject]?.byTag[tag] || 0;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">加载统计数据中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600">
                <BarChart3 className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">题库统计</h1>
                <p className="text-sm text-gray-500">数据概览</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6">
        {/* 总览卡片 */}
        <div className="mb-6 grid gap-4 md:grid-cols-4">
          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">总题目数</p>
                <p className="text-2xl font-bold text-gray-900">{calculateTotalQuestions()}</p>
              </div>
              <Database className="h-10 w-10 text-blue-600" />
            </div>
          </div>

          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">真题</p>
                <p className="text-2xl font-bold text-red-600">{calculateTotalByTag('real')}</p>
              </div>
              <BookOpen className="h-10 w-10 text-red-600" />
            </div>
          </div>

          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">模拟题</p>
                <p className="text-2xl font-bold text-blue-600">{calculateTotalByTag('simulation')}</p>
              </div>
              <PieChart className="h-10 w-10 text-blue-600" />
            </div>
          </div>

          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">练习题</p>
                <p className="text-2xl font-bold text-gray-600">{calculateTotalByTag('practice')}</p>
              </div>
              <TrendingUp className="h-10 w-10 text-gray-600" />
            </div>
          </div>
        </div>

        {/* 科目选择器 */}
        <div className="mb-6 rounded-xl border bg-white p-4 shadow-sm">
          <div className="flex items-center gap-4">
            <label className="text-sm font-medium text-gray-700">选择科目:</label>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="全部">全部科目</option>
              {subjects.map((subject) => (
                <option key={subject} value={subject}>
                  {subject}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 详细统计 */}
        {Object.entries(currentStats).map(([subject, data]) => (
          <div key={subject} className="mb-6 rounded-xl border bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-bold text-gray-900">{subject}</h2>

            <div className="grid gap-6 md:grid-cols-2">
              {/* 难度分布 */}
              <div>
                <h3 className="mb-3 text-sm font-medium text-gray-700">难度分布</h3>
                <div className="space-y-3">
                  {['easy', 'medium', 'hard'].map((difficulty) => {
                    const count = data.byDifficulty[difficulty as keyof typeof data.byDifficulty];
                    const percentage = data.total > 0 ? (count / data.total) * 100 : 0;
                    return (
                      <div key={difficulty}>
                        <div className="mb-1 flex items-center justify-between text-sm">
                          <span className="text-gray-600">{getDifficultyText(difficulty)}</span>
                          <span className="font-medium text-gray-900">{count}题 ({percentage.toFixed(1)}%)</span>
                        </div>
                        <div className="h-2 rounded-full bg-gray-200">
                          <div
                            className={`h-2 rounded-full ${getDifficultyColor(difficulty)}`}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 平均分值 */}
              <div>
                <h3 className="mb-3 text-sm font-medium text-gray-700">平均分值</h3>
                <div className="space-y-2">
                  {['easy', 'medium', 'hard'].map((difficulty) => {
                    const avgScore = data.avgScores[difficulty as keyof typeof data.avgScores];
                    return (
                      <div key={difficulty} className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">{getDifficultyText(difficulty)}</span>
                        <span className="text-sm font-medium text-gray-900">{avgScore.toFixed(2)}分</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 标签分布 */}
              <div>
                <h3 className="mb-3 text-sm font-medium text-gray-700">标签分布</h3>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">真题</span>
                    <span className="text-sm font-medium text-red-600">{data.byTag.real}题</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">模拟</span>
                    <span className="text-sm font-medium text-blue-600">{data.byTag.simulation}题</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">练习</span>
                    <span className="text-sm font-medium text-gray-600">{data.byTag.practice}题</span>
                  </div>
                </div>
              </div>

              {/* 分值分布（Top 5） */}
              <div>
                <h3 className="mb-3 text-sm font-medium text-gray-700">主要分值</h3>
                <div className="space-y-2">
                  {Object.entries(data.byScore)
                    .sort(([, a], [, b]) => b - a)
                    .slice(0, 5)
                    .map(([score, count]) => (
                      <div key={score} className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">{score}分</span>
                        <span className="text-sm font-medium text-gray-900">{count}题</span>
                      </div>
                    ))}
                </div>
              </div>
            </div>

            {/* 知识点分布 */}
            <div className="mt-6">
              <h3 className="mb-3 text-sm font-medium text-gray-700">知识点分布</h3>
              <div className="flex flex-wrap gap-2">
                {Object.entries(data.byCategory).map(([category, count]) => (
                  <span
                    key={category}
                    className="rounded-full bg-gray-100 px-3 py-1 text-sm text-gray-700"
                  >
                    {category} ({count})
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
