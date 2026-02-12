'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Save, Loader2 } from 'lucide-react';

interface Question {
  id: string;
  questionNumber: number;
  content: string;
  options: string[];
  difficulty: 'easy' | 'medium' | 'hard';
  category: string;
  subject: string;
  score: string;
  correctAnswer: string | null;
  imageUrl: string | null;
  explanation: string | null;
  year: number | null;
  province: string | null;
}

const subjects = ['数学', '物理', '化学', '英语', '地理'];

const mathCategories = ['函数与导数', '立体几何', '解析几何', '数列', '三角函数', '概率与统计', '集合与逻辑', '复数', '不等式', '平面向量', '未分类'];
const physicsCategories = ['运动学', '力学', '圆周运动与万有引力', '机械振动与机械波', '热学', '电磁学', '光学', '原子物理'];
const chemistryCategories = ['物质的量与化学计量', '化学反应与能量', '化学反应速率与化学平衡', '电解质溶液', '电化学基础', '元素周期律', '元素化合物', '化学实验基础'];
const englishCategories = ['词汇与语法', '阅读理解', '完形填空', '书面表达', '听力理解', '短文改错'];
const geographyCategories = ['地球与地图', '自然地理', '人文地理', '区域地理', '地理信息技术', '环境保护与可持续发展', '旅游地理', '城乡规划'];

const getCategories = (subject: string) => {
  switch (subject) {
    case '数学': return mathCategories;
    case '物理': return physicsCategories;
    case '化学': return chemistryCategories;
    case '英语': return englishCategories;
    case '地理': return geographyCategories;
    default: return [];
  }
};

export default function EditQuestionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const [question, setQuestion] = useState<Question | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    questionNumber: 0,
    content: '',
    options: ['', '', '', ''] as string[],
    difficulty: 'medium' as 'easy' | 'medium' | 'hard',
    category: '',
    subject: '数学',
    score: '2.5',
    correctAnswer: '',
    explanation: '',
    year: '',
    province: '',
  });

  useEffect(() => {
    loadQuestion();
  }, [params]);

  const loadQuestion = async () => {
    try {
      setLoading(true);
      setError(null);
      const resolvedParams = await params;
      const response = await fetch(`/api/questions/${resolvedParams.id}`);
      const result = await response.json();

      if (result.success) {
        const q = result.question;
        setQuestion(q);
        setFormData({
          questionNumber: q.questionNumber,
          content: q.content || '',
          options: q.options || ['', '', '', ''],
          difficulty: q.difficulty || 'medium',
          category: q.category || '',
          subject: q.subject || '数学',
          score: q.score || '2.5',
          correctAnswer: q.correctAnswer || '',
          explanation: q.explanation || '',
          year: q.year ? String(q.year) : '',
          province: q.province || '',
        });
      } else {
        setError(result.error || '加载题目失败');
      }
    } catch (err) {
      setError('网络错误，请稍后重试');
      console.error('加载题目失败:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const resolvedParams = await params;
      const response = await fetch(`/api/questions/${resolvedParams.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionNumber: formData.questionNumber,
          content: formData.content,
          options: formData.options.filter(opt => opt.trim() !== ''),
          difficulty: formData.difficulty,
          category: formData.category,
          subject: formData.subject,
          score: formData.score,
          correctAnswer: formData.correctAnswer || null,
          explanation: formData.explanation || null,
          year: formData.year ? parseInt(formData.year) : null,
          province: formData.province || null,
        }),
      });

      const result = await response.json();

      if (result.success) {
        alert('题目更新成功');
        router.push(`/questions/${resolvedParams.id}`);
      } else {
        setError(result.error || '更新失败');
        alert(result.error || '更新失败');
      }
    } catch (err) {
      setError('网络错误，更新失败');
      alert('网络错误，更新失败');
      console.error('更新题目失败:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleSubjectChange = (subject: string) => {
    setFormData({ ...formData, subject, category: '' });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-blue-600" />
          <p className="mt-4 text-gray-600">加载中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b bg-white/80 backdrop-blur-sm shadow-sm">
        <div className="mx-auto max-w-4xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <button
              onClick={() => router.back()}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
            >
              <ArrowLeft className="h-4 w-4" />
              返回
            </button>
            <div className="flex items-center gap-2">
              <button
                onClick={() => router.push(`/questions/${question?.id}`)}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                取消
              </button>
              <button
                onClick={handleSubmit}
                disabled={saving}
                className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    保存中...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    保存
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="rounded-2xl border bg-white p-6 shadow-sm">
          <h1 className="mb-6 text-2xl font-bold text-gray-900">编辑题目</h1>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* 基本信息 */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
              {/* 题目编号 */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  题目编号
                </label>
                <input
                  type="number"
                  value={formData.questionNumber}
                  onChange={(e) => setFormData({ ...formData, questionNumber: parseInt(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  required
                />
              </div>

              {/* 科目 */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  科目
                </label>
                <select
                  value={formData.subject}
                  onChange={(e) => handleSubjectChange(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  required
                >
                  {subjects.map((subject) => (
                    <option key={subject} value={subject}>{subject}</option>
                  ))}
                </select>
              </div>

              {/* 难度 */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  难度
                </label>
                <select
                  value={formData.difficulty}
                  onChange={(e) => setFormData({ ...formData, difficulty: e.target.value as 'easy' | 'medium' | 'hard' })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  required
                >
                  <option value="easy">简单</option>
                  <option value="medium">中等</option>
                  <option value="hard">困难</option>
                </select>
              </div>
            </div>

            {/* 知识点 */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                知识点
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                required
              >
                <option value="">请选择知识点</option>
                {getCategories(formData.subject).map((category) => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </div>

            {/* 分值 */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                分值
              </label>
              <input
                type="number"
                step="0.5"
                value={formData.score}
                onChange={(e) => setFormData({ ...formData, score: e.target.value })}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                required
              />
            </div>

            {/* 年份和省份 */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  年份
                </label>
                <input
                  type="number"
                  value={formData.year}
                  onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                  placeholder="例如：2024"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  省份
                </label>
                <input
                  type="text"
                  value={formData.province}
                  onChange={(e) => setFormData({ ...formData, province: e.target.value })}
                  placeholder="例如：北京"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>

            {/* 题目内容 */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                题目内容 <span className="text-red-500">*</span>
              </label>
              <textarea
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                rows={6}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                required
                placeholder="请输入题目内容"
              />
            </div>

            {/* 选项 */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                选项
              </label>
              <div className="space-y-3">
                {formData.options.map((option, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded bg-blue-100 text-sm font-medium text-blue-700">
                      {['A', 'B', 'C', 'D'][index]}
                    </span>
                    <input
                      type="text"
                      value={option}
                      onChange={(e) => {
                        const newOptions = [...formData.options];
                        newOptions[index] = e.target.value;
                        setFormData({ ...formData, options: newOptions });
                      }}
                      className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      placeholder={`选项 ${['A', 'B', 'C', 'D'][index]}`}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* 正确答案 */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                正确答案
              </label>
              <div className="flex gap-4">
                {['A', 'B', 'C', 'D'].map((letter) => (
                  <label key={letter} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="correctAnswer"
                      value={letter}
                      checked={formData.correctAnswer === letter}
                      onChange={(e) => setFormData({ ...formData, correctAnswer: e.target.value })}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700">{letter}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* 解析 */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                解析
              </label>
              <textarea
                value={formData.explanation}
                onChange={(e) => setFormData({ ...formData, explanation: e.target.value })}
                rows={4}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                placeholder="请输入题目解析"
              />
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}
          </form>
        </div>
      </main>
    </div>
  );
}
