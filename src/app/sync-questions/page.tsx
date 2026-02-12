'use client';

import { BookOpen, Download, Upload, ArrowRight, CheckCircle, AlertCircle, Info, Copy, Check } from 'lucide-react';
import { useState } from 'react';

export default function SyncQuestionsPage() {
  const [copied, setCopied] = useState(false);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const steps = [
    {
      number: 1,
      title: '从开发环境导出题目',
      icon: Download,
      description: '访问开发环境题库页面，导出题目数据',
      details: [
        '访问 http://localhost:5000/question-bank',
        '点击右上角"导出题目"按钮',
        '浏览器自动下载 JSON 文件',
        '可按科目、分类、难度筛选后导出'
      ]
    },
    {
      number: 2,
      title: '在部署环境导入题目',
      icon: Upload,
      description: '访问部署环境题库页面，导入刚才导出的文件',
      details: [
        '访问 {部署域名}/question-bank',
        '点击右上角"导入题目"按钮',
        '选择刚才下载的 JSON 文件',
        '点击"上传并导入"按钮',
        '等待导入完成，查看导入结果'
      ]
    },
    {
      number: 3,
      title: '验证导入结果',
      icon: CheckCircle,
      description: '确认题目已成功导入到部署环境',
      details: [
        '刷新题库页面，查看题目总数',
        '检查各科目的题目数量',
        '尝试访问题目详情页',
        '如果包含图片，确认图片可正常显示'
      ]
    }
  ];

  const tips = [
    {
      icon: Info,
      title: '重复题目自动跳过',
      content: '导入时会自动跳过重复的题目（基于题目 ID），无需担心重复导入'
    },
    {
      icon: Info,
      title: '支持分批导入',
      content: '题目数量多时，可按科目、难度分批导出导入，避免文件过大'
    },
    {
      icon: Info,
      title: '图片链接保留',
      content: '如果题目包含图片，图片链接会被保留。确保对象存储可访问'
    },
    {
      icon: AlertCircle,
      title: '定期同步建议',
      content: '建议在部署上线前、新增大量题目后、或每月定期同步题库数据'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="mx-auto max-w-5xl px-4 py-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600">
              <BookOpen className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">题库数据同步指南</h1>
              <p className="text-sm text-gray-500">将开发环境的题目同步到部署环境</p>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-12">
        {/* 说明卡片 */}
        <div className="mb-8 rounded-2xl border border-blue-200 bg-blue-50 p-6">
          <div className="flex items-start gap-3">
            <Info className="mt-1 h-5 w-5 text-blue-600 flex-shrink-0" />
            <div>
              <h3 className="font-semibold text-blue-900">为什么需要同步？</h3>
              <p className="mt-2 text-sm text-blue-800">
                开发环境和部署环境使用不同的数据库，题目数据不会自动同步。
                您需要手动导出开发环境的题目，然后在部署环境中导入。
              </p>
            </div>
          </div>
        </div>

        {/* 操作步骤 */}
        <div className="mb-12">
          <h2 className="mb-6 text-xl font-bold text-gray-900">操作步骤</h2>
          <div className="space-y-6">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <div key={step.number} className="rounded-2xl border bg-white p-6 shadow-sm">
                  <div className="flex items-start gap-4">
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-blue-600 text-lg font-bold text-white">
                      {step.number}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Icon className="h-5 w-5 text-blue-600" />
                        <h3 className="font-semibold text-gray-900">{step.title}</h3>
                      </div>
                      <p className="mb-4 text-sm text-gray-600">{step.description}</p>
                      <ul className="space-y-2">
                        {step.details.map((detail, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-sm text-gray-700">
                            <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-blue-600" />
                            {detail}
                          </li>
                        ))}
                      </ul>
                    </div>
                    {step.number < 3 && (
                      <ArrowRight className="mt-4 h-5 w-5 text-gray-300 hidden md:block" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 快捷链接 */}
        <div className="mb-12 rounded-2xl border bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-bold text-gray-900">快捷链接</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <a
              href="/question-bank"
              className="flex items-center justify-between rounded-lg border border-gray-200 p-4 hover:border-blue-300 hover:bg-blue-50 transition-all"
            >
              <div>
                <p className="font-medium text-gray-900">开发环境题库</p>
                <p className="text-sm text-gray-500">http://localhost:5000/question-bank</p>
              </div>
              <ArrowRight className="h-5 w-5 text-gray-400" />
            </a>
            <div className="flex items-center justify-between rounded-lg border border-gray-200 p-4 bg-gray-50">
              <div>
                <p className="font-medium text-gray-900">部署环境题库</p>
                <p className="text-sm text-gray-500">{"{你的部署域名}"}/question-bank</p>
              </div>
              <ArrowRight className="h-5 w-5 text-gray-400" />
            </div>
          </div>
        </div>

        {/* 注意事项 */}
        <div className="mb-12">
          <h2 className="mb-6 text-xl font-bold text-gray-900">注意事项</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {tips.map((tip, idx) => {
              const Icon = tip.icon;
              return (
                <div key={idx} className="rounded-xl border bg-white p-5 shadow-sm">
                  <div className="flex items-start gap-3">
                    <Icon className={`h-5 w-5 ${tip.icon === AlertCircle ? 'text-orange-500' : 'text-blue-600'} flex-shrink-0`} />
                    <div>
                      <h4 className="font-medium text-gray-900 mb-1">{tip.title}</h4>
                      <p className="text-sm text-gray-600">{tip.content}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* API 方式 */}
        <div className="rounded-2xl border bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-bold text-gray-900">使用 API 导入（可选）</h2>
          <p className="mb-4 text-sm text-gray-600">
            如果你有 JSON 文件的 URL，也可以使用 API 直接导入：
          </p>
          <div className="rounded-lg bg-gray-900 p-4">
            <div className="flex items-center justify-between mb-2">
              <code className="text-sm text-green-400">POST /api/questions/import</code>
              <button
                onClick={() => copyToClipboard('curl -X POST -H "Content-Type: application/json" -d @questions-export-xxx.json {域名}/api/questions/import')}
                className="flex items-center gap-2 px-3 py-1 rounded bg-gray-800 hover:bg-gray-700 transition-all"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-green-400" />
                    <span className="text-xs text-gray-300">已复制</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-gray-400" />
                    <span className="text-xs text-gray-300">复制</span>
                  </>
                )}
              </button>
            </div>
            <pre className="text-xs text-gray-300 overflow-x-auto">
              <code>{`curl -X POST -H "Content-Type: application/json" -d @questions-export-xxx.json {域名}/api/questions/import`}</code>
            </pre>
          </div>
        </div>

        {/* 返回按钮 */}
        <div className="mt-8 flex justify-center">
          <a
            href="/question-bank"
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-3 text-sm font-medium text-white hover:from-blue-700 hover:to-indigo-700 shadow-lg shadow-blue-500/20 transition-all"
          >
            <BookOpen className="h-4 w-4" />
            前往题库页面
          </a>
        </div>
      </main>
    </div>
  );
}
