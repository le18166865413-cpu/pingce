'use client';

import { useState, useEffect } from 'react';
import { X, Loader2, ChevronRight, BookOpen, ClipboardList, FileText } from 'lucide-react';

interface TaskDetail {
  reviewContent: string[];
  practiceQuestions: string[];
  testContent: string;
}

interface TaskDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  task: string;
  category: string;
  stageNumber: number;
  subject: string;
}

export default function TaskDetailModal({
  isOpen,
  onClose,
  task,
  category,
  stageNumber,
  subject
}: TaskDetailModalProps) {
  const [loading, setLoading] = useState(false);
  const [details, setDetails] = useState<TaskDetail | null>(null);

  useEffect(() => {
    if (isOpen && !details) {
      generateDetails();
    }
  }, [isOpen]);

  const generateDetails = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/tasks/generate-detail', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task,
          category,
          stageNumber,
          subject
        })
      });

      const result = await response.json();
      if (result.success) {
        setDetails(result.details);
      }
    } catch (error) {
      console.error('生成详细内容失败:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-w-2xl w-full max-h-[80vh] overflow-y-auto rounded-2xl bg-white shadow-xl">
        {/* Header */}
        <div className="sticky top-0 z-10 border-b bg-white px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-gray-900">任务详情</h3>
              <p className="text-sm text-gray-500 mt-1">{category}</p>
            </div>
            <button
              onClick={onClose}
              className="rounded-lg p-2 hover:bg-gray-100 transition-colors"
            >
              <X className="h-5 w-5 text-gray-600" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="px-6 py-4">
          <div className="mb-4 p-3 bg-blue-50 rounded-lg">
            <p className="text-sm font-medium text-gray-900">{task}</p>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
              <p className="mt-4 text-sm text-gray-600">正在生成详细内容...</p>
            </div>
          ) : details ? (
            <div className="space-y-6">
              {/* 复习内容 */}
              {details.reviewContent.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <BookOpen className="h-5 w-5 text-blue-600" />
                    <h4 className="font-semibold text-gray-900">复习内容详情</h4>
                  </div>
                  <div className="space-y-2 pl-7">
                    {details.reviewContent.map((item, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-sm text-gray-700">
                        <ChevronRight className="h-4 w-4 text-blue-600 flex-shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 练习题目 */}
              {details.practiceQuestions.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <ClipboardList className="h-5 w-5 text-green-600" />
                    <h4 className="font-semibold text-gray-900">练习题目</h4>
                  </div>
                  <div className="space-y-3 pl-7">
                    {details.practiceQuestions.map((question, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg bg-gray-50 p-3 text-sm text-gray-700"
                      >
                        <div className="flex items-start gap-2">
                          <span className="flex-shrink-0 font-semibold text-blue-600">
                            Q{idx + 1}.
                          </span>
                          <span>{question}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 综合测试 */}
              {details.testContent && (
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <FileText className="h-5 w-5 text-orange-600" />
                    <h4 className="font-semibold text-gray-900">综合测试内容</h4>
                  </div>
                  <div className="rounded-lg bg-orange-50 p-4 text-sm text-gray-700 pl-7">
                    {details.testContent}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 border-t bg-white px-6 py-4">
          <button
            onClick={onClose}
            className="w-full rounded-lg bg-gray-100 px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-200 transition-colors"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
}
