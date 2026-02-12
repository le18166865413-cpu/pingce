'use client';

import Link from 'next/link';
import { BookOpen, TrendingUp, Target, Zap, ChevronRight } from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600">
                <BookOpen className="h-6 w-6 text-white" />
              </div>
              <span className="text-xl font-bold text-gray-900">高考智能评测</span>
            </div>
            <nav className="flex flex-wrap gap-3 sm:gap-6">
              <Link href="/stats" className="text-xs sm:text-sm font-medium text-gray-600 hover:text-blue-600">
                统计
              </Link>
              <Link href="/question-bank" className="text-xs sm:text-sm font-medium text-gray-600 hover:text-blue-600">
                题库
              </Link>
              <Link href="/questions" className="text-xs sm:text-sm font-medium text-gray-600 hover:text-blue-600">
                练习
              </Link>
              <Link href="/wrong-questions" className="text-xs sm:text-sm font-medium text-gray-600 hover:text-blue-600">
                错题本
              </Link>
              <Link href="/assessment-history" className="text-xs sm:text-sm font-medium text-gray-600 hover:text-blue-600">
                学习报告
              </Link>
            </nav>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-16 text-center">
          <h1 className="mb-4 text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl lg:text-6xl">
            高考
            <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              智能评测
            </span>
          </h1>
          <p className="mx-auto max-w-2xl text-lg text-gray-600">
            覆盖数学、物理、化学、英语、地理五大学科，精准定位薄弱环节
          </p>
        </div>

        {/* 开始评测按钮 */}
        <div className="mb-12">
          <div className="mb-8 flex items-center justify-center gap-3">
            <Target className="h-6 w-6 text-blue-600" />
            <h2 className="text-2xl font-bold text-gray-900">开始智能评测</h2>
          </div>

          <div className="mx-auto max-w-md">
            <Link
              href="/student-info"
              className="block group rounded-2xl border-2 border-blue-200 bg-white p-10 text-center transition-all hover:border-blue-400 hover:shadow-xl"
            >
              <div className="mb-6 flex items-center justify-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg group-hover:scale-110 transition-transform">
                  <Zap className="h-10 w-10 text-white" />
                </div>
              </div>
              <h3 className="mb-3 text-2xl font-bold text-gray-900">开始评测</h3>
              <p className="mb-6 text-gray-600">
                填写基本信息，系统将根据您的水平自动匹配评测模式
              </p>
              <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-6 py-3 text-sm font-medium text-blue-600 group-hover:bg-blue-100 transition-colors">
                立即开始
                <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          </div>
        </div>

        {/* Feature Highlights */}
        <div className="grid gap-8 md:grid-cols-3">
          <div className="rounded-2xl border bg-white p-6 shadow-sm transition-all hover:shadow-md">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100">
              <BookOpen className="h-6 w-6 text-blue-600" />
            </div>
            <h3 className="mb-2 text-lg font-semibold text-gray-900">智能精准评测</h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              40道精选题目，全面覆盖核心知识点，科学评估学习水平，快速定位薄弱环节
            </p>
          </div>
          <div className="rounded-2xl border bg-white p-6 shadow-sm transition-all hover:shadow-md">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100">
              <TrendingUp className="h-6 w-6 text-indigo-600" />
            </div>
            <h3 className="mb-2 text-lg font-semibold text-gray-900">薄弱环节诊断</h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              AI智能分析答题数据，生成详细的知识点薄弱报告，提供针对性提升建议
            </p>
          </div>
          <div className="rounded-2xl border bg-white p-6 shadow-sm transition-all hover:shadow-md">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-purple-100">
              <Target className="h-6 w-6 text-purple-600" />
            </div>
            <h3 className="mb-2 text-lg font-semibold text-gray-900">专业答案解析</h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              每道题配有详细解题思路和知识点标注，帮助学生理解错题根源，举一反三
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-16 border-t bg-white/80">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <p className="text-center text-sm text-gray-600">
            高考智能评测平台 - 科学定位薄弱环节，提升学习效率
          </p>
        </div>
      </footer>
    </div>
  );
}
