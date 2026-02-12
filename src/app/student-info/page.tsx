'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { BookOpen, ArrowRight, User, GraduationCap, MapPin, Building2, Award } from 'lucide-react';

function StudentInfoContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const mode = searchParams.get('mode') || '60';
  
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    grade: '',
    subject: '数学',
    province: '',
    city: '',
    school: '',
    recentScore: '',
    scoreType: '期中考试',
  });
  
  const grades = ['高一', '高二', '高三'];
  const subjects = ['数学', '物理', '化学', '英语', '地理'];
  const scoreTypes = ['期中考试', '期末考试', '月考', '模拟考试'];
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const response = await fetch('/api/student/info', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          recentScore: formData.recentScore ? parseFloat(formData.recentScore) : null,
        }),
      });
      
      const result = await response.json();
      if (result.success) {
        // 跳转到答题页面，带上学生ID和科目
        router.push(`/quiz?mode=${mode}&studentId=${result.student.id}&subject=${formData.subject}`);
      }
    } catch (error) {
      console.error('保存学生信息失败:', error);
      alert('保存失败，请重试');
    } finally {
      setLoading(false);
    }
  };
  
  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="mx-auto max-w-4xl px-4 py-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600">
              <BookOpen className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">学生信息</h1>
              <p className="text-sm text-gray-500">请完善基本信息，以便生成个性化学习计划</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-4xl px-4 py-12">
        <div className="overflow-hidden rounded-2xl bg-white shadow-xl">
          <div className="border-b border-gray-100 bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-6">
            <h2 className="text-xl font-semibold text-white">基本信息</h2>
            <p className="mt-1 text-sm text-blue-100">以下信息将帮助我们提供更精准的评测和建议</p>
          </div>
          
          <form onSubmit={handleSubmit} className="p-8">
            <div className="space-y-6">
              {/* 姓名 */}
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                  <User className="h-4 w-4 text-blue-600" />
                  姓名
                  <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  placeholder="请输入真实姓名"
                  required
                />
              </div>
              
              {/* 年级 */}
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                  <GraduationCap className="h-4 w-4 text-blue-600" />
                  年级
                  <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.grade}
                  onChange={(e) => handleChange('grade', e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  required
                >
                  <option value="">请选择年级</option>
                  {grades.map(grade => (
                    <option key={grade} value={grade}>{grade}</option>
                  ))}
                </select>
              </div>
              
              {/* 科目 */}
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                  <BookOpen className="h-4 w-4 text-blue-600" />
                  科目
                </label>
                <select
                  value={formData.subject}
                  onChange={(e) => handleChange('subject', e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  {subjects.map(subject => (
                    <option key={subject} value={subject}>{subject}</option>
                  ))}
                </select>
              </div>
              
              {/* 省市 */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                    <MapPin className="h-4 w-4 text-blue-600" />
                    省份
                  </label>
                  <input
                    type="text"
                    value={formData.province}
                    onChange={(e) => handleChange('province', e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    placeholder="如：北京"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                    <MapPin className="h-4 w-4 text-blue-600" />
                    城市
                  </label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => handleChange('city', e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    placeholder="如：海淀区"
                  />
                </div>
              </div>
              
              {/* 学校 */}
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                  <Building2 className="h-4 w-4 text-blue-600" />
                  学校
                </label>
                <input
                  type="text"
                  value={formData.school}
                  onChange={(e) => handleChange('school', e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  placeholder="请输入学校全称"
                />
              </div>
              
              {/* 最近成绩 */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                    <Award className="h-4 w-4 text-blue-600" />
                    最近成绩
                  </label>
                  <input
                    type="number"
                    value={formData.recentScore}
                    onChange={(e) => handleChange('recentScore', e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    placeholder="0-150"
                    min="0"
                    max="150"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                    <Award className="h-4 w-4 text-blue-600" />
                    考试类型
                  </label>
                  <select
                    value={formData.scoreType}
                    onChange={(e) => handleChange('scoreType', e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    {scoreTypes.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            
            {/* Submit Button */}
            <div className="mt-8 flex items-center justify-between">
              <button
                type="button"
                onClick={() => router.push('/')}
                className="px-6 py-3 text-sm font-medium text-gray-600 hover:text-gray-800"
              >
                返回首页
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-3 text-sm font-medium text-white hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/20 transition-all"
              >
                {loading ? '保存中...' : '开始评测'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>
        
        {/* Tip */}
        <div className="mt-6 rounded-lg bg-blue-50 border border-blue-100 px-6 py-4">
          <p className="text-sm text-blue-800">
            💡 <strong>提示：</strong>您的个人信息将仅用于生成个性化学习计划，不会泄露给第三方。
          </p>
        </div>
      </main>
    </div>
  );
}

export default function StudentInfoPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
          <p className="mt-4 text-gray-600">加载中...</p>
        </div>
      </div>
    }>
      <StudentInfoContent />
    </Suspense>
  );
}
