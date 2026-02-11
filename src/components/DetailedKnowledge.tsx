'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight, CheckCircle, XCircle } from 'lucide-react';
import { getKnowledgePointsBySubject, getSubjectInfo } from '@/data/knowledgePoints';

interface DetailedKnowledgeProps {
  answers: any[];
  subject?: string;
}

export default function DetailedKnowledge({ answers, subject = '数学' }: DetailedKnowledgeProps) {
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);

  // 根据科目获取知识点
  const knowledgePoints = getKnowledgePointsBySubject(subject);
  const subjectInfo = getSubjectInfo(subject);

  // 计算每个知识点的掌握情况
  const calculateCategoryStats = () => {
    const stats: Record<string, { total: number; correct: number }> = {};

    answers.forEach(answer => {
      const category = answer.category;
      if (!stats[category]) {
        stats[category] = { total: 0, correct: 0 };
      }
      stats[category].total++;
      if (answer.isCorrect) {
        stats[category].correct++;
      }
    });

    return stats;
  };

  const stats = calculateCategoryStats();

  // 模拟每个子知识点的掌握情况（实际应该从数据库获取）
  const getSubPointStatus = (category: string, subPoint: string) => {
    // 这里用随机数模拟，实际应该根据具体题目来判断
    const categoryStats = stats[category];
    if (!categoryStats) return 'unknown';

    const rate = categoryStats.correct / categoryStats.total;
    const hash = subPoint.length % 10;
    
    if (rate > 0.8 && hash > 5) return 'mastered';
    if (rate > 0.5 && hash > 3) return 'learning';
    return 'weak';
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'mastered':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'learning':
        return <CheckCircle className="h-4 w-4 text-yellow-500" />;
      case 'weak':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return null;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'mastered':
        return '已掌握';
      case 'learning':
        return '学习中';
      case 'weak':
        return '薄弱';
      default:
        return '未测试';
    }
  };

  const getCategoryStats = (category: string) => {
    const stat = stats[category];
    if (!stat) return { total: 0, correct: 0, rate: 0 };
    return {
      total: stat.total,
      correct: stat.correct,
      rate: (stat.correct / stat.total) * 100,
    };
  };

  return (
    <div className="rounded-2xl border bg-white shadow-sm">
      <div className="border-b border-gray-100 p-6 bg-gradient-to-r from-blue-50 to-indigo-50">
        <h2 className="text-xl font-bold text-gray-900">详细知识点分析</h2>
        <p className="mt-2 text-sm text-gray-600">
          共{subjectInfo.modules}大模块，约{subjectInfo.points}个核心考点
        </p>
      </div>

      <div className="p-6 space-y-4 max-h-[600px] overflow-y-auto">
        {Object.entries(knowledgePoints).map(([category, subPoints]: [string, string[]]) => {
          const categoryStat = getCategoryStats(category);
          const isExpanded = expandedCategory === category;

          return (
            <div key={category} className="rounded-lg border border-gray-200 overflow-hidden">
              {/* Category Header */}
              <button
                onClick={() => setExpandedCategory(isExpanded ? null : category)}
                className="w-full p-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
              >
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-gray-900">{category}</span>
                    {categoryStat.total > 0 && (
                      <span className="text-sm text-gray-500">
                        {categoryStat.correct}/{categoryStat.total} 题
                        ({Math.round(categoryStat.rate)}%)
                      </span>
                    )}
                  </div>
                  {categoryStat.total > 0 && (
                    <div className="mt-2 h-1.5 rounded-full bg-gray-200 overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          categoryStat.rate >= 80
                            ? 'bg-green-500'
                            : categoryStat.rate >= 50
                            ? 'bg-yellow-500'
                            : 'bg-red-500'
                        }`}
                        style={{ width: `${categoryStat.rate}%` }}
                      />
                    </div>
                  )}
                </div>
                {isExpanded ? (
                  <ChevronDown className="ml-4 h-5 w-5 text-gray-500" />
                ) : (
                  <ChevronRight className="ml-4 h-5 w-5 text-gray-500" />
                )}
              </button>

              {/* Sub Points */}
              {isExpanded && (
                <div className="border-t border-gray-100 bg-gray-50 p-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {subPoints.map((subPoint, idx) => {
                      const status = getSubPointStatus(category, subPoint);
                      return (
                        <div
                          key={idx}
                          className="flex items-center gap-2 p-2 rounded-lg bg-white hover:bg-gray-50 transition-colors"
                        >
                          {getStatusIcon(status)}
                          <span className="text-sm text-gray-700 flex-1">
                            {subPoint}
                          </span>
                          <span
                            className={`text-xs px-2 py-1 rounded-full ${
                              status === 'mastered'
                                ? 'bg-green-100 text-green-700'
                                : status === 'learning'
                                ? 'bg-yellow-100 text-yellow-700'
                                : status === 'weak'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {getStatusText(status)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="border-t border-gray-100 p-4 bg-gray-50">
        <div className="flex items-center justify-center gap-6 text-sm">
          <div className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4 text-green-500" />
            <span className="text-gray-600">已掌握</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4 text-yellow-500" />
            <span className="text-gray-600">学习中</span>
          </div>
          <div className="flex items-center gap-2">
            <XCircle className="h-4 w-4 text-red-500" />
            <span className="text-gray-600">薄弱</span>
          </div>
        </div>
      </div>
    </div>
  );
}
