'use client';

import { useState } from 'react';
import { Wrench, Loader2, AlertCircle, CheckCircle } from 'lucide-react';

interface FixResult {
  id: string;
  questionNumber: number;
  oldContent: string;
  newContent: string;
  oldOptions: string[];
  newOptions: string[];
  status: string;
}

export default function FixOptionsPage() {
  const [dryRun, setDryRun] = useState(true);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFix = async () => {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch('/api/questions/fix-options', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ limit, dryRun }),
      });

      const data = await response.json();
      setResult(data);

      if (data.success) {
        alert(dryRun
          ? `模拟完成！共找到 ${data.total} 个需要修复的题目，本次预览了 ${data.processed} 个。`
          : `修复完成！共修复了 ${data.processed} 个题目。`
        );
      } else {
        setError(data.error || '修复失败');
        alert(data.error || '修复失败');
      }
    } catch (err) {
      setError('网络错误');
      alert('网络错误');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="border-b bg-white shadow-sm">
        <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-100">
              <Wrench className="h-6 w-6 text-orange-600" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">修复题目选项</h1>
              <p className="text-sm text-gray-500">将选项从题目内容中提取到options字段</p>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {/* 控制面板 */}
        <div className="mb-8 rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">修复设置</h2>
          <div className="grid gap-6 md:grid-cols-2">
            {/* 模拟运行 */}
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                id="dryRun"
                checked={dryRun}
                onChange={(e) => setDryRun(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <div>
                <label htmlFor="dryRun" className="block text-sm font-medium text-gray-700">
                  模拟运行（Dry Run）
                </label>
                <p className="mt-1 text-sm text-gray-500">
                  不实际修改数据库，只预览将被修复的内容
                </p>
              </div>
            </div>

            {/* 数量限制 */}
            <div>
              <label htmlFor="limit" className="mb-2 block text-sm font-medium text-gray-700">
                修复数量限制
              </label>
              <input
                type="number"
                id="limit"
                value={limit}
                onChange={(e) => setLimit(parseInt(e.target.value) || 10)}
                min="1"
                max="1000"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          <button
            onClick={handleFix}
            disabled={loading}
            className={`mt-6 flex items-center gap-2 rounded-lg px-6 py-3 text-sm font-medium text-white ${
              dryRun
                ? 'bg-blue-600 hover:bg-blue-700'
                : 'bg-orange-600 hover:bg-orange-700'
            } disabled:opacity-50`}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                处理中...
              </>
            ) : (
              <>
                <Wrench className="h-4 w-4" />
                {dryRun ? '模拟运行' : '执行修复'}
              </>
            )}
          </button>
        </div>

        {/* 警告信息 */}
        {!dryRun && (
          <div className="mb-8 rounded-lg border-2 border-red-200 bg-red-50 p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 text-red-600" />
              <div>
                <h3 className="font-medium text-red-900">警告：将实际修改数据库</h3>
                <p className="mt-1 text-sm text-red-700">
                  取消勾选"模拟运行"后，修复操作将直接修改数据库。请先使用模拟运行预览修复效果。
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 结果展示 */}
        {result && (
          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">修复结果</h2>
              {result.success && (
                <div className="flex items-center gap-2 text-sm text-green-600">
                  <CheckCircle className="h-4 w-4" />
                  成功
                </div>
              )}
            </div>

            <div className="mb-6 grid grid-cols-3 gap-4 rounded-lg bg-gray-50 p-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-gray-900">{result.total}</p>
                <p className="text-sm text-gray-500">需要修复</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-blue-600">{result.processed}</p>
                <p className="text-sm text-gray-500">本次处理</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-green-600">
                  {result.dryRun ? '预览' : '已修复'}
                </p>
                <p className="text-sm text-gray-500">状态</p>
              </div>
            </div>

            {/* 详细结果 */}
            {result.results && result.results.length > 0 && (
              <div>
                <h3 className="mb-4 text-sm font-medium text-gray-700">前10个修复示例：</h3>
                <div className="space-y-4">
                  {result.results.map((item: FixResult, index: number) => (
                    <div key={index} className="rounded-lg border border-gray-200 p-4">
                      <div className="mb-3 flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-900">
                          题目 #{item.questionNumber}
                        </span>
                        <span className="text-xs text-gray-500">ID: {item.id}</span>
                      </div>

                      {/* 旧选项 */}
                      <div className="mb-2">
                        <p className="mb-1 text-xs font-medium text-red-600">旧选项（不完整）：</p>
                        <div className="rounded bg-red-50 p-2 text-xs text-red-900">
                          {item.oldOptions.join(', ')}
                        </div>
                      </div>

                      {/* 新选项 */}
                      <div className="mb-2">
                        <p className="mb-1 text-xs font-medium text-green-600">新选项（完整）：</p>
                        <div className="rounded bg-green-50 p-2 text-xs text-green-900">
                          {item.newOptions.map((opt, i) => (
                            <div key={i}>{['A', 'B', 'C', 'D'][i]}. {opt}</div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}
      </main>
    </div>
  );
}
