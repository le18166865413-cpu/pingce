'use client';

import { useState } from 'react';
import { Search, Filter, ChevronRight, BookOpen, Clock, Upload } from 'lucide-react';
import UploadDialog from '@/components/UploadDialog';

interface Question {
  id: number;
  number: number;
  content: string;
  options: string[];
  difficulty: 'easy' | 'medium' | 'hard';
  category: string;
  score: number;
  correctAnswer: string;
}

// 模拟题库数据
const allQuestions: Question[] = [];

const categories = [
  '函数与导数', '立体几何', '解析几何', '数列', '三角函数', '概率与统计',
  '集合与逻辑', '复数', '不等式', '平面向量'
];

const difficulties: ('easy' | 'medium' | 'hard')[] = [];
const scores: number[] = [];

// 生成基础模式题目（25简单 + 13中等 + 2困难）
for (let i = 0; i < 25; i++) { difficulties.push('easy'); scores.push(1.5); }
for (let i = 0; i < 13; i++) { difficulties.push('medium'); scores.push(2.5); }
for (let i = 0; i < 2; i++) { difficulties.push('hard'); scores.push(5.5); }

const questionContents = [
  '已知集合A = {x | x² - 3x + 2 < 0}，B = {x | x > 1}，则A∩B =',
  '若复数z = (1 + i)(2 - i)，则|z| =',
  '已知向量a = (1, 2)，b = (3, 4)，则a·b =',
  '函数f(x) = sin(2x + π/3)的最小正周期为',
  '等差数列{an}中，a1 = 2，a3 = 6，则a5 =',
  '已知直线l过点(1, 2)且斜率为3，则l的方程为',
  '从1, 2, 3, 4, 5中任取2个数，则这两个数都是偶数的概率为',
  '设f(x) = x³ - 3x² + 2x，则f\'(x) =',
  '已知三角形的两边长分别为3和4，夹角为60°，则第三边长为',
  '不等式x² - 2x - 3 > 0的解集为',
  '设函数f(x) = logₐx(a > 0且a ≠ 1)，若f(4) = 2，则a的值为',
  '已知双曲线x²/a² - y²/b² = 1(a > 0, b > 0)的一条渐近线方程为y = √3x，则该双曲线的离心率为',
  '在△ABC中，若A = 60°，a = 4，b = 3，则c =',
  '已知函数f(x) = e^x + 2e^{-x}，则f(x)的最小值为',
  '设等比数列{an}的前n项和为Sn，若a1 = 1，a2 = 2，则S5 =',
  '已知直线x + y - 1 = 0与圆x² + y² - 2x - 4y + 1 = 0相交于A、B两点，则|AB| =',
  '从5名男学生和4名女学生中选出3人，要求至少有1名女学生，则不同的选法有',
  '设函数f(x) = x³ - 3x，则f(x)的极值点为',
  '已知空间四边形ABCD中，AB = 2，BC = √2，CD = √2，DA = 2，且AB⊥BC，CD⊥DA，则AC与BD所成的角为',
  '若不等式|x - 2| + |x + 1| > a恒成立，则a的取值范围是',
  '设向量a = (1, 2, 3)，b = (2, -1, 0)，则a·b =',
  '函数f(x) = 2^x - 1的零点为',
  '设数列{an}满足an+1 = 2an + 1，且a1 = 1，则an =',
  '已知直线l1：x + y - 1 = 0与l2：2x - y - 1 = 0的交点为',
  '若复数z满足z(1 - i) = 2 + i，则|z| =',
  '设等差数列{an}的前n项和为Sn，若S3 = 9，则a2 =',
  '在△ABC中，若a = 7，b = 8，c = 9，则cosC =',
  '设函数f(x) = ln x - ax(a > 0)，则f(x)的单调递减区间为',
  '已知抛物线y² = 4x的焦点为F，过点F的直线交抛物线于A、B两点，则|AB|的最小值为',
  '从1, 2, 3, 4, 5, 6中任取3个数，则这3个数之和为偶数的概率为',
  '设函数f(x) = x^4 - 8x² + 16，则f(x)的极值为',
  '设函数f(x) = e^x(ax + b)，若f(0) = 1，f\'(0) = 2，则f(x) =',
  '设函数f(x) = x^3 - 3x² + 2x + 1，则f(x)的零点个数为',
  '设等比数列{an}的前n项和为Sn，若S2 = 3，S4 = 15，则S6 =',
  '设复数z = (1 - i)² + 2i，则z的共轭复数为',
  '设函数f(x) = sin x + cos x，则f(x)的最大值为',
  '已知双曲线x² - y²/4 = 1，则其渐近线方程为',
  '设向量a = (1, 0)，b = (0, 1)，则|a + b| =',
  '设函数f(x) = log₂(x + 1)，则f(3) =',
  '设等差数列{an}满足a3 = 5，a7 = 13，则a5 =',
  '在△ABC中，若A = 30°，b = 2，a = √3，则B ='
];

for (let i = 0; i < 40; i++) {
  allQuestions.push({
    id: i + 1,
    number: i + 1,
    content: questionContents[i] || `题目 ${i + 1}：集合运算相关题目`,
    options: ['A. (1, 2)', 'B. (2, +∞)', 'C. (1, 2]', 'D. [1, 2]'],
    difficulty: difficulties[i],
    category: categories[i % categories.length],
    score: scores[i],
    correctAnswer: ['A', 'B', 'C', 'D'][Math.floor(Math.random() * 4)]
  });
}

export default function QuestionsPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>('全部');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('全部');
  const [searchQuery, setSearchQuery] = useState('');
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);

  const handleUploadSuccess = (imageUrl: string, fileKey: string) => {
    console.log('上传成功:', { imageUrl, fileKey });
    // 这里可以将上传的题目信息保存到数据库或添加到题库
    // 暂时仅打印到控制台
  };

  const filteredQuestions = allQuestions.filter((question) => {
    const matchCategory = selectedCategory === '全部' || question.category === selectedCategory;
    const matchDifficulty = selectedDifficulty === '全部' || question.difficulty === selectedDifficulty;
    const matchSearch = searchQuery === '' ||
      question.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      question.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCategory && matchDifficulty && matchSearch;
  });

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'bg-green-100 text-green-700';
      case 'medium': return 'bg-yellow-100 text-yellow-700';
      case 'hard': return 'bg-red-100 text-red-700';
    }
  };

  const getDifficultyText = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return '简单';
      case 'medium': return '中等';
      case 'hard': return '困难';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b bg-white/80 backdrop-blur-sm shadow-sm">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600">
                <BookOpen className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">题库</h1>
                <p className="text-sm text-gray-500">共 {allQuestions.length} 道题目</p>
              </div>
            </div>
            <button
              onClick={() => setIsUploadDialogOpen(true)}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              <Upload className="h-4 w-4" />
              上传题目
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Filters */}
        <div className="mb-6 rounded-xl border bg-white p-4 shadow-sm">
          <div className="grid gap-4 md:grid-cols-3">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="搜索题目或知识点..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-lg border border-gray-200 pl-10 pr-4 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            {/* Category Filter */}
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-gray-400" />
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="全部">全部知识点</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            {/* Difficulty Filter */}
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-gray-400" />
              <select
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value)}
                className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="全部">全部难度</option>
                <option value="easy">简单</option>
                <option value="medium">中等</option>
                <option value="hard">困难</option>
              </select>
            </div>
          </div>
        </div>

        {/* Results Info */}
        <div className="mb-4 flex items-center justify-between text-sm text-gray-600">
          <span>
            显示 {filteredQuestions.length} 道题目
            {filteredQuestions.length !== allQuestions.length && `（共 ${allQuestions.length} 道）`}
          </span>
          {(selectedCategory !== '全部' || selectedDifficulty !== '全部' || searchQuery) && (
            <button
              onClick={() => {
                setSelectedCategory('全部');
                setSelectedDifficulty('全部');
                setSearchQuery('');
              }}
              className="text-blue-600 hover:text-blue-700"
            >
              清除筛选
            </button>
          )}
        </div>

        {/* Questions Grid */}
        <div className="grid gap-4 md:grid-cols-2">
          {filteredQuestions.map((question) => (
            <div
              key={question.id}
              className="rounded-xl border bg-white p-4 shadow-sm transition-all hover:shadow-md hover:border-blue-200"
            >
              <div className="mb-3 flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded bg-blue-600 text-xs font-semibold text-white">
                    {question.number}
                  </span>
                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${getDifficultyColor(question.difficulty)}`}>
                    {getDifficultyText(question.difficulty)}
                  </span>
                </div>
                <span className="text-sm text-gray-500">{question.score}分</span>
              </div>

              <p className="mb-3 text-sm text-gray-900 line-clamp-2 leading-relaxed">
                {question.content}
              </p>

              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-500">{question.category}</span>
                <button className="flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-700">
                  查看详情
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Empty State */}
        {filteredQuestions.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-white py-12 text-center">
            <BookOpen className="mb-4 h-12 w-12 text-gray-300" />
            <h3 className="mb-2 text-lg font-semibold text-gray-900">没有找到匹配的题目</h3>
            <p className="text-sm text-gray-600">尝试调整筛选条件或搜索关键词</p>
          </div>
        )}
      </div>

      {/* Upload Dialog */}
      <UploadDialog
        isOpen={isUploadDialogOpen}
        onClose={() => setIsUploadDialogOpen(false)}
        onUploadSuccess={handleUploadSuccess}
      />
    </div>
  );
}
