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

        {/* Difficulty Mode Selection */}
        <div className="mb-12">
          <div className="mb-8 flex items-center gap-3">
            <Target className="h-6 w-6 text-blue-600" />
            <h2 className="text-2xl font-bold text-gray-900">选择评测模式</h2>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {/* 60分基础模式 */}
            <Link
              href="/student-info?mode=60"
              className="group relative overflow-hidden rounded-2xl border-2 border-gray-200 bg-white p-6 transition-all hover:border-green-400 hover:shadow-lg"
            >
              <div className="mb-4 flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-green-500 to-emerald-600">
                  <Zap className="h-6 w-6 text-white" />
                </div>
                <span className="text-3xl font-bold text-gray-300 group-hover:text-green-400">60</span>
              </div>
              <h3 className="mb-2 text-xl font-bold text-gray-900">基础模式</h3>
              <p className="mb-4 text-sm text-gray-600">适合基础薄弱学生（总分 &lt; 90分）</p>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2 text-gray-700">
                  <div className="h-1.5 flex-1 rounded-full bg-green-500" style={{ width: '62.5%' }} />
                  <span className="text-xs text-gray-500">简单 62.5%</span>
                </div>
                <div className="flex items-center gap-2 text-gray-700">
                  <div className="h-1.5 flex-1 rounded-full bg-yellow-500" style={{ width: '32.5%' }} />
                  <span className="text-xs text-gray-500">中等 32.5%</span>
                </div>
                <div className="flex items-center gap-2 text-gray-700">
                  <div className="h-1.5 flex-1 rounded-full bg-red-500" style={{ width: '5%' }} />
                  <span className="text-xs text-gray-500">困难 5%</span>
                </div>
              </div>
              <div className="mt-4 flex items-center text-sm font-medium text-green-600">
                开始评测
                <ChevronRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>

            {/* 90分进阶模式 */}
            <Link
              href="/student-info?mode=90"
              className="group relative overflow-hidden rounded-2xl border-2 border-blue-200 bg-white p-6 transition-all hover:border-blue-400 hover:shadow-lg"
            >
              <div className="mb-4 flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600">
                  <TrendingUp className="h-6 w-6 text-white" />
                </div>
                <span className="text-3xl font-bold text-blue-200 group-hover:text-blue-400">90</span>
              </div>
              <h3 className="mb-2 text-xl font-bold text-gray-900">进阶模式</h3>
              <p className="mb-4 text-sm text-gray-600">适合中等水平学生（总分 90-120分）</p>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2 text-gray-700">
                  <div className="h-1.5 flex-1 rounded-full bg-green-500" style={{ width: '30%' }} />
                  <span className="text-xs text-gray-500">简单 30%</span>
                </div>
                <div className="flex items-center gap-2 text-gray-700">
                  <div className="h-1.5 flex-1 rounded-full bg-yellow-500" style={{ width: '55%' }} />
                  <span className="text-xs text-gray-500">中等 55%</span>
                </div>
                <div className="flex items-center gap-2 text-gray-700">
                  <div className="h-1.5 flex-1 rounded-full bg-red-500" style={{ width: '15%' }} />
                  <span className="text-xs text-gray-500">困难 15%</span>
                </div>
              </div>
              <div className="mt-4 flex items-center text-sm font-medium text-blue-600">
                开始评测
                <ChevronRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>

            {/* 120分挑战模式 */}
            <Link
              href="/student-info?mode=120"
              className="group relative overflow-hidden rounded-2xl border-2 border-gray-200 bg-white p-6 transition-all hover:border-purple-400 hover:shadow-lg"
            >
              <div className="mb-4 flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 to-pink-600">
                  <Target className="h-6 w-6 text-white" />
                </div>
                <span className="text-3xl font-bold text-gray-300 group-hover:text-purple-400">120</span>
              </div>
              <h3 className="mb-2 text-xl font-bold text-gray-900">挑战模式</h3>
              <p className="mb-4 text-sm text-gray-600">适合优秀学生（总分 120分以上）</p>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2 text-gray-700">
                  <div className="h-1.5 flex-1 rounded-full bg-green-500" style={{ width: '12.5%' }} />
                  <span className="text-xs text-gray-500">简单 12.5%</span>
                </div>
                <div className="flex items-center gap-2 text-gray-700">
                  <div className="h-1.5 flex-1 rounded-full bg-yellow-500" style={{ width: '57.5%' }} />
                  <span className="text-xs text-gray-500">中等 57.5%</span>
                </div>
                <div className="flex items-center gap-2 text-gray-700">
                  <div className="h-1.5 flex-1 rounded-full bg-red-500" style={{ width: '30%' }} />
                  <span className="text-xs text-gray-500">困难 30%</span>
                </div>
              </div>
              <div className="mt-4 flex items-center text-sm font-medium text-purple-600">
                开始评测
                <ChevronRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          </div>
        </div>

        {/* Feature Highlights */}
        <div className="grid gap-8 md:grid-cols-3">
          <div className="rounded-2xl border bg-white p-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100">
              <BookOpen className="h-6 w-6 text-blue-600" />
            </div>
            <h3 className="mb-2 text-lg font-semibold text-gray-900">40题精准评测</h3>
            <p className="text-sm text-gray-600">
              涵盖函数、几何、概率等核心模块，全面检测知识掌握情况
            </p>
          </div>
          <div className="rounded-2xl border bg-white p-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100">
              <TrendingUp className="h-6 w-6 text-indigo-600" />
            </div>
            <h3 className="mb-2 text-lg font-semibold text-gray-900">智能薄弱分析</h3>
            <p className="text-sm text-gray-600">
              知识点雷达图展示，精准定位学习薄弱环节
            </p>
          </div>
          <div className="rounded-2xl border bg-white p-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-purple-100">
              <Target className="h-6 w-6 text-purple-600" />
            </div>
            <h3 className="mb-2 text-lg font-semibold text-gray-900">详细解析推送</h3>
            <p className="text-sm text-gray-600">
              每道题提供详细解析和知识点标签，辅助高效学习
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
