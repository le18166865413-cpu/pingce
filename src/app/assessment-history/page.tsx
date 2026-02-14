'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  BookOpen,
  Calendar,
  User,
  GraduationCap,
  Building2,
  TrendingUp,
  TrendingDown,
  ArrowLeft,
  Download,
  RefreshCw,
  Filter,
  Trash2,
} from 'lucide-react';

interface AssessmentRecord {
  assessment: {
    id: string;
    mode: string;
    totalScore: number;
    earnedScore: number;
    correctCount: number;
    wrongCount: number;
    correctRate: number;
    weakCategories: string[];
    strongCategories: string[];
    createdAt: string;
    studentId: string;
  };
  student?: {
    id: string;
    name: string;
    grade: string;
    subject: string;
    school: string;
  };
}

function AssessmentHistoryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const studentId = searchParams.get('studentId');

  const [records, setRecords] = useState<AssessmentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const loadRecords = async () => {
    try {
      setLoading(true);
      const offset = (page - 1) * pageSize;
      const response = await fetch(`/api/assessment/history?limit=${pageSize}&offset=${offset}${studentId ? `&studentId=${studentId}` : ''}`);
      const result = await response.json();

      if (result.success) {
        setRecords(result.records);
        setTotal(result.total);
      }
    } catch (error) {
      console.error('加载评测历史失败:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecords();
  }, [page, studentId]);

  const handleViewReport = (assessmentId: string) => {
    router.push(`/report?assessmentId=${assessmentId}`);
  };

  const handleExport = async (assessmentId?: string) => {
    try {
      const params = new URLSearchParams();
      if (assessmentId) params.append('assessmentId', assessmentId);

      const response = await fetch(`/api/assessments/export?${params.toString()}`);

      if (!response.ok) {
        throw new Error('导出失败');
      }

      // 获取文件名
      const contentDisposition = response.headers.get('Content-Disposition');
      const filename = contentDisposition
        ? decodeURIComponent(contentDisposition.split('filename=')[1]?.replace(/"/g, ''))
        : 'assessment.json';

      // 下载文件
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('导出失败:', error);
      alert('导出失败，请重试');
    }
  };

  const formatDate = (date: string) => {
    const d = new Date(date);
    return d.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getModeText = (mode: string) => {
    switch (mode) {
      case '60': return '基础模式';
      case '90': return '进阶模式';
      case '120': return '挑战模式';
      default: return mode;
    }
  };

  const getModeColor = (mode: string) => {
    switch (mode) {
      case '60': return 'bg-green-100 text-green-700';
      case '90': return 'bg-blue-100 text-blue-700';
      case '120': return 'bg-purple-100 text-purple-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleDeleteClick = (assessmentId: string) => {
    setDeletingId(assessmentId);
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingId) return;

    try {
      const response = await fetch(`/api/assessment/${deletingId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('删除失败');
      }

      const result = await response.json();

      if (result.success) {
        // 重新加载记录
        await loadRecords();
      } else {
        alert(result.error || '删除失败');
      }
    } catch (error) {
      console.error('删除评测记录失败:', error);
      alert('删除失败，请稍后重试');
    } finally {
      setShowDeleteConfirm(false);
      setDeletingId(null);
    }
  };

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b bg-white/80 backdrop-blur-sm shadow-sm">
        <div className="mx-auto max-w-6xl px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => router.back()}
                className="rounded-lg p-2 hover:bg-gray-100"
              >
                <ArrowLeft className="h-5 w-5 text-gray-600" />
              </button>
              <div>
                <h1 className="text-xl font-bold text-gray-900">评测档案</h1>
                <p className="text-xs text-gray-500">查看历史评测记录</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handleExport()}
                disabled={loading || records.length === 0}
                className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download className="h-4 w-4" />
                导出全部
              </button>
              <button
                onClick={loadRecords}
                className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                刷新
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-8">
        {loading && records.length === 0 ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
              <p className="mt-4 text-gray-600">加载中...</p>
            </div>
          </div>
        ) : records.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-gray-300 bg-white p-12 text-center">
            <BookOpen className="mx-auto h-16 w-16 text-gray-300" />
            <h3 className="mt-4 text-lg font-medium text-gray-900">暂无评测记录</h3>
            <p className="mt-2 text-sm text-gray-500">完成评测后，记录将显示在这里</p>
            <button
              onClick={() => router.push('/')}
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-medium text-white hover:bg-blue-700"
            >
              开始评测
              <BookOpen className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-xl border bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">总评测次数</p>
                    <p className="mt-2 text-3xl font-bold text-gray-900">{total}</p>
                  </div>
                  <div className="rounded-lg bg-blue-100 p-3">
                    <BookOpen className="h-6 w-6 text-blue-600" />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">平均正确率</p>
                    <p className="mt-2 text-3xl font-bold text-gray-900">
                      {records.length > 0
                        ? ((records.reduce((sum, r) => sum + r.assessment.correctRate, 0) / records.length) * 100).toFixed(1) + '%'
                        : '0%'}
                    </p>
                  </div>
                  <div className="rounded-lg bg-green-100 p-3">
                    <TrendingUp className="h-6 w-6 text-green-600" />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">平均得分</p>
                    <p className="mt-2 text-3xl font-bold text-gray-900">
                      {records.length > 0
                        ? (records.reduce((sum, r) => sum + r.assessment.earnedScore, 0) / records.length).toFixed(1)
                        : '0'}
                    </p>
                  </div>
                  <div className="rounded-lg bg-purple-100 p-3">
                    <TrendingUp className="h-6 w-6 text-purple-600" />
                  </div>
                </div>
              </div>
            </div>

            {/* Records List */}
            <div className="space-y-4">
              {records.map((record) => (
                <div
                  key={record.assessment.id}
                  className="overflow-hidden rounded-xl border bg-white shadow-sm transition-all hover:shadow-md"
                >
                  {/* Record Header */}
                  <div className="border-b border-gray-100 bg-gray-50 px-6 py-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="rounded-lg bg-white p-3 shadow-sm">
                          <Calendar className="h-5 w-5 text-gray-600" />
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900">
                            {record.student?.name || '学员'} - {record.student?.school || '未知学校'}
                          </h3>
                          <div className="flex items-center gap-2 mt-1 text-sm text-gray-500">
                            <GraduationCap className="h-3 w-3" />
                            <span>{record.student?.grade || ''}</span>
                            {record.student?.subject && (
                              <>
                                <span className="mx-1">•</span>
                                <span>{record.student.subject}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`rounded-full px-3 py-1 text-sm font-medium ${getModeColor(record.assessment.mode)}`}>
                          {getModeText(record.assessment.mode)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Record Body */}
                  <div className="px-6 py-4">
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                      <div>
                        <p className="text-sm text-gray-500">评测时间</p>
                        <p className="mt-1 text-sm font-medium text-gray-900">{formatDate(record.assessment.createdAt)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">总分</p>
                        <p className="mt-1 text-sm font-medium text-gray-900">
                          {record.assessment.earnedScore}/{record.assessment.totalScore}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">正确率</p>
                        <p className="mt-1 text-sm font-medium text-gray-900">
                          {(record.assessment.correctRate * 100).toFixed(1)}%
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">答题情况</p>
                        <p className="mt-1 text-sm font-medium text-gray-900">
                          {record.assessment.correctCount}对 {record.assessment.wrongCount}错
                        </p>
                      </div>
                    </div>

                    {/* Weak Categories */}
                    {record.assessment.weakCategories && record.assessment.weakCategories.length > 0 && (
                      <div className="mt-4">
                        <p className="text-sm font-medium text-gray-700 mb-2">薄弱知识点：</p>
                        <div className="flex flex-wrap gap-2">
                          {record.assessment.weakCategories.map((category, idx) => (
                            <span
                              key={idx}
                              className="rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-700"
                            >
                              {category}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Strong Categories */}
                    {record.assessment.strongCategories && record.assessment.strongCategories.length > 0 && (
                      <div className="mt-4">
                        <p className="text-sm font-medium text-gray-700 mb-2">优势知识点：</p>
                        <div className="flex flex-wrap gap-2">
                          {record.assessment.strongCategories.map((category, idx) => (
                            <span
                              key={idx}
                              className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700"
                            >
                              {category}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="mt-6 flex gap-2">
                      <button
                        onClick={() => handleExport(record.assessment.id)}
                        className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                      >
                        <Download className="h-4 w-4" />
                        导出
                      </button>
                      <button
                        onClick={() => handleDeleteClick(record.assessment.id)}
                        className="inline-flex items-center gap-2 rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                        删除
                      </button>
                      <button
                        onClick={() => handleViewReport(record.assessment.id)}
                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                      >
                        查看详细报告
                        <ArrowLeft className="h-4 w-4 rotate-180" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-2">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  上一页
                </button>
                <span className="text-sm text-gray-600">
                  第 {page} / {totalPages} 页
                </span>
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  下一页
                </button>
              </div>
            )}
          </>
        )}

        {/* Delete Confirmation Dialog */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="fixed inset-0 bg-black/50" onClick={() => setShowDeleteConfirm(false)}></div>
            <div className="relative z-10 rounded-lg bg-white p-6 shadow-xl max-w-md w-full mx-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">确认删除</h3>
              <p className="text-gray-600 mb-6">
                确定要删除这条评测记录吗？删除后将无法恢复。
              </p>
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  取消
                </button>
                <button
                  onClick={handleDeleteConfirm}
                  className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
                >
                  确认删除
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function AssessmentHistoryPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">加载中...</p>
        </div>
      </div>
    }>
      <AssessmentHistoryContent />
    </Suspense>
  );
}
