'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Filter, Layers, Target, BookOpen, Clock, Upload, Loader2, ArrowLeft, ChevronRight, Edit, Trash2, XCircle, Download } from 'lucide-react';
import UploadDialog from '@/components/UploadDialog';

interface Question {
  id: string;
  questionNumber: number;
  content: string;
  options: string[];
  difficulty: 'easy' | 'medium' | 'hard';
  category: string;
  subject: string;
  score: number;
  correctAnswer: string | null;
  imageUrl: string | null;
  createdAt: string | Date;
  updatedAt: string | Date | null;
  questionTag?: 'real' | 'simulation' | 'practice';
}

// 各科目的知识点分类
const subjectCategories: Record<string, string[]> = {
  数学: ['函数与导数', '立体几何', '解析几何', '数列', '三角函数', '概率与统计', '集合与逻辑', '复数', '不等式', '平面向量', '未分类'],
  物理: ['运动学', '力学', '圆周运动与万有引力', '机械振动与机械波', '热学', '电磁学', '光学', '原子物理'],
  化学: ['物质的量与化学计量', '化学反应与能量', '化学反应速率与化学平衡', '电解质溶液', '电化学基础', '元素周期律', '元素化合物', '化学实验基础'],
  英语: ['词汇与语法', '阅读理解', '完形填空', '书面表达', '听力理解', '短文改错'],
  地理: ['地球与地图', '自然地理', '人文地理', '区域地理', '地理信息技术', '环境保护与可持续发展', '旅游地理', '城乡规划']
};

export default function QuestionsPage() {
  const router = useRouter();
  const [selectedSubject, setSelectedSubject] = useState<string>('全部');
  const [selectedCategory, setSelectedCategory] = useState<string>('全部');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('全部');
  const [selectedTag, setSelectedTag] = useState<string>('全部');
  const [searchQuery, setSearchQuery] = useState('');
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [updatingTag, setUpdatingTag] = useState<string | null>(null);

  // 更新题目标签
  const handleTagChange = async (questionId: string, newTag: 'real' | 'simulation' | 'practice') => {
    setUpdatingTag(questionId);
    try {
      const response = await fetch('/api/questions/tag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId, tag: newTag }),
      });

      if (response.ok) {
        // 更新本地状态
        setQuestions(prev =>
          prev.map(q =>
            q.id === questionId ? { ...q, questionTag: newTag } : q
          )
        );
      } else {
        const error = await response.json();
        alert(`更新标签失败: ${error.error}`);
      }
    } catch (error) {
      console.error('更新标签失败:', error);
      alert('更新标签失败，请重试');
    } finally {
      setUpdatingTag(null);
    }
  };

  // 根据选中的科目获取对应的知识点列表
  const getCurrentCategories = () => {
    if (selectedSubject === '全部') {
      // 如果选择全部科目，返回所有科目的知识点并去重
      const allCategories = Object.values(subjectCategories).flat();
      return [...new Set(allCategories)];
    }
    return subjectCategories[selectedSubject] || [];
  };

  // 加载题目列表
  const loadQuestions = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedSubject !== '全部') params.append('subject', selectedSubject);
      if (selectedCategory !== '全部') params.append('category', selectedCategory);
      if (selectedDifficulty !== '全部') params.append('difficulty', selectedDifficulty);
      if (selectedTag !== '全部') params.append('tag', selectedTag);
      if (searchQuery) params.append('search', searchQuery);

      const response = await fetch(`/api/questions?${params.toString()}`);
      const result = await response.json();

      if (result.success) {
        setQuestions(result.questions);
        setTotal(result.total);
      }
    } catch (error) {
      console.error('加载题目失败:', error);
    } finally {
      setLoading(false);
    }
  };

  // 初始加载和筛选变化时重新加载
  useEffect(() => {
    loadQuestions();
  }, [selectedSubject, selectedCategory, selectedDifficulty, selectedTag, searchQuery]);

  // 当科目改变时，重置知识点选择
  useEffect(() => {
    setSelectedCategory('全部');
  }, [selectedSubject]);

  const handleUploadSuccess = async (imageUrl: string, fileKey: string, extractedCount?: number) => {
    console.log('上传成功:', { imageUrl, fileKey, extractedCount });
    // 重新加载题库
    await loadQuestions();
  };

  // 导出题库
  const handleExport = async () => {
    try {
      const params = new URLSearchParams();
      if (selectedSubject !== '全部') params.append('subject', selectedSubject);
      if (selectedCategory !== '全部') params.append('category', selectedCategory);
      if (selectedDifficulty !== '全部') params.append('difficulty', selectedDifficulty);
      if (selectedTag !== '全部') params.append('tag', selectedTag);

      const response = await fetch(`/api/questions/export?${params.toString()}`);

      if (!response.ok) {
        throw new Error('导出失败');
      }

      // 获取文件名
      const contentDisposition = response.headers.get('Content-Disposition');
      const filename = contentDisposition
        ? decodeURIComponent(contentDisposition.split('filename=')[1]?.replace(/"/g, ''))
        : 'questions.json';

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

  // 删除题目
  const handleDeleteQuestion = async (e: React.MouseEvent, questionId: string) => {
    e.stopPropagation(); // 阻止事件冒泡，避免触发点击卡片查看详情

    if (!confirm('确定要删除这道题目吗？此操作不可恢复。')) {
      return;
    }

    try {
      const response = await fetch(`/api/questions/${questionId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        // 删除成功，重新加载题目列表
        await loadQuestions();
      } else {
        const error = await response.json();
        alert(`删除失败: ${error.error}`);
      }
    } catch (error) {
      console.error('删除题目失败:', error);
      alert('删除失败，请重试');
    }
  };

  const formatDate = (date: Date | string) => {
    const d = date instanceof Date ? date : new Date(date);
    return d.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'bg-green-100 text-green-700';
      case 'medium': return 'bg-yellow-100 text-yellow-700';
      case 'hard': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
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

  const getTagColor = (tag: string) => {
    switch (tag) {
      case 'real': return 'bg-red-100 text-red-700';
      case 'simulation': return 'bg-blue-100 text-blue-700';
      case 'practice': return 'bg-gray-100 text-gray-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getTagText = (tag: string) => {
    switch (tag) {
      case 'real': return '真题';
      case 'simulation': return '模拟';
      case 'practice': return '练习';
      default: return '未分类';
    }
  };

  // 清理选项文本，移除已存在的字母前缀
  const cleanOptionText = (option: string): string => {
    // 移除开头的 A.、B.、C.、D. 或 A、B、C、D 或 A、B、C、D
    return option.replace(/^[A-D][.、,，]\s*/, '');
  };

  // 从content中提取选项（如果options字段不完整）
  const extractOptionsFromContent = (content: string, options: string[]): { content: string; options: string[] } => {
    // 检查options是否只是字母（A, B, C, D）
    const isOptionsIncomplete = options.length > 0 && options.every(opt => opt.match(/^[A-D]$/));

    if (!isOptionsIncomplete) {
      return { content, options };
    }

    // 从content中提取选项
    const optionRegex = /([A-D])\.\s*([^A-D]+?)(?=\n[A-D]\.|$)/g;
    const matches = Array.from(content.matchAll(optionRegex));

    if (matches.length >= 2) {
      // 找到了选项，将content和options分开
      const extractedOptions: string[] = [];
      let cleanedContent = content;

      matches.forEach((match, index) => {
        const letter = match[1];
        const optionText = match[2].trim();
        extractedOptions.push(optionText);
        // 从content中移除选项行
        cleanedContent = cleanedContent.replace(match[0], '');
      });

      // 清理content
      cleanedContent = cleanedContent
        .split('\n')
        .filter(line => !line.trim().match(/^[A-D]\./))
        .join('\n')
        .trim();

      return { content: cleanedContent, options: extractedOptions };
    }

    return { content, options };
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b bg-white/80 backdrop-blur-sm shadow-sm">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => router.back()}
                className="rounded-lg p-2 hover:bg-gray-100"
              >
                <ArrowLeft className="h-5 w-5 text-gray-600" />
              </button>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600">
                <BookOpen className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">题库</h1>
                <p className="text-sm text-gray-500">共 {total} 道题目</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setIsUploadDialogOpen(true)}
                className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                <Upload className="h-4 w-4" />
                上传题目
              </button>
              <button
                onClick={handleExport}
                disabled={loading || questions.length === 0}
                className="flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download className="h-4 w-4" />
                导出
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Filters */}
        <div className="mb-6 rounded-xl border bg-white p-4 shadow-sm">
          <div className="grid gap-4 md:grid-cols-5">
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

            {/* Subject Filter */}
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-gray-400" />
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="全部">全部科目</option>
                <option value="数学">数学</option>
                <option value="物理">物理</option>
                <option value="化学">化学</option>
                <option value="英语">英语</option>
                <option value="地理">地理</option>
              </select>
            </div>

            {/* Category Filter */}
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-gray-400" />
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="全部">全部知识点</option>
                {getCurrentCategories().map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            {/* Difficulty Filter */}
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-gray-400" />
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

            {/* Tag Filter */}
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-gray-400" />
              <select
                value={selectedTag}
                onChange={(e) => setSelectedTag(e.target.value)}
                className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="全部">全部标签</option>
                <option value="real">真题</option>
                <option value="simulation">模拟</option>
                <option value="practice">练习</option>
              </select>
            </div>
          </div>
        </div>

        {/* Questions List */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            <span className="ml-3 text-gray-600">加载中...</span>
          </div>
        ) : questions.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-gray-300 bg-white p-12 text-center">
            <BookOpen className="mx-auto h-16 w-16 text-gray-300" />
            <h3 className="mt-4 text-lg font-medium text-gray-900">暂无题目</h3>
            <p className="mt-2 text-sm text-gray-500">
              {searchQuery || selectedCategory !== '全部' || selectedDifficulty !== '全部'
                ? '没有找到符合条件的题目'
                : '点击右上角"上传题目"按钮，上传包含数学题目的图片'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {questions.map((question) => (
              <div
                key={question.id}
                onClick={() => router.push(`/questions/${question.id}`)}
                className="overflow-hidden rounded-xl border bg-white shadow-sm transition-shadow hover:shadow-md cursor-pointer"
              >
                <div className="border-b border-gray-100 px-6 py-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-700">
                        {question.questionNumber}
                      </span>
                      <span className="text-sm font-medium text-gray-600">
                        {question.category}
                      </span>
                      <span className="rounded-full px-2 py-0.5 text-xs font-medium bg-purple-100 text-purple-700">
                        {question.subject}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${getDifficultyColor(question.difficulty)}`}
                      >
                        {getDifficultyText(question.difficulty)}
                      </span>
                      {question.questionTag && (
                        <select
                          value={question.questionTag}
                          onChange={(e) => handleTagChange(question.id, e.target.value as 'real' | 'simulation' | 'practice')}
                          disabled={updatingTag === question.id}
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium border-0 cursor-pointer ${getTagColor(question.questionTag)} ${updatingTag === question.id ? 'opacity-50' : ''}`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <option value="real">真题</option>
                          <option value="simulation">模拟</option>
                          <option value="practice">练习</option>
                        </select>
                      )}
                      <span className="text-xs text-gray-500">
                        {question.score} 分
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={async (e) => {
                          e.stopPropagation();
                          try {
                            const response = await fetch('/api/favorite-questions', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                questionId: question.id,
                                subject: question.subject,
                                category: question.category,
                                difficulty: question.difficulty,
                              }),
                            });
                            const data = await response.json();
                            if (data.success) {
                              alert('已收藏到收藏夹');
                            } else {
                              alert(data.error || '收藏失败');
                            }
                          } catch (error) {
                            console.error('收藏失败:', error);
                            alert('收藏失败，请重试');
                          }
                        }}
                        className="rounded-lg p-1.5 text-gray-400 hover:text-yellow-600 hover:bg-yellow-50 transition-colors"
                        title="收藏题目"
                      >
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                        </svg>
                      </button>
                      <button
                        onClick={async (e) => {
                          e.stopPropagation();
                          try {
                            const response = await fetch('/api/wrong-questions', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                questionId: question.id,
                                subject: question.subject,
                                category: question.category,
                                difficulty: question.difficulty,
                              }),
                            });
                            const data = await response.json();
                            if (data.success) {
                              alert('已加入错题本');
                            } else {
                              alert(data.error || '加入错题本失败');
                            }
                          } catch (error) {
                            console.error('加入错题本失败:', error);
                            alert('加入错题本失败，请重试');
                          }
                        }}
                        className="rounded-lg p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                        title="加入错题本"
                      >
                        <XCircle className="h-4 w-4" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/questions/${question.id}/edit`);
                        }}
                        className="rounded-lg p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                        title="编辑题目"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={(e) => handleDeleteQuestion(e, question.id)}
                        className="rounded-lg p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                        title="删除题目"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <span className="text-xs text-gray-400">
                        {formatDate(question.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="px-6 py-4">
                  {(() => {
                    const parsedQuestion = extractOptionsFromContent(
                      question.content || '',
                      question.options || []
                    );
                    return (
                      <>
                        <p className="mb-3 text-sm text-gray-900 leading-relaxed whitespace-pre-wrap">
                          {parsedQuestion.content}
                        </p>

                        {parsedQuestion.options && parsedQuestion.options.length > 0 && (
                          <div className="mt-3 grid grid-cols-2 gap-2">
                            {parsedQuestion.options.map((option, index) => (
                              <div
                                key={index}
                                className={`rounded-lg border px-3 py-2 text-sm ${
                                  question.correctAnswer?.includes(['A', 'B', 'C', 'D'][index])
                                    ? 'border-green-200 bg-green-50 text-green-800'
                                    : 'border-gray-200 bg-gray-50 text-gray-700'
                                }`}
                              >
                                {['A', 'B', 'C', 'D'][index]}. {cleanOptionText(option)}
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    );
                  })()}

                  {question.imageUrl && (
                    <div className="mt-4">
                      <img
                        src={question.imageUrl}
                        alt="题目图片"
                        className="max-h-64 w-full rounded-lg border object-contain"
                      />
                    </div>
                  )}
                </div>

                <div className="border-t border-gray-100 bg-gray-50 px-6 py-2">
                  <div className="flex items-center gap-1 text-sm text-blue-600">
                    点击查看详情
                    <ChevronRight className="h-4 w-4" />
                  </div>
                </div>
              </div>
            ))}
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
