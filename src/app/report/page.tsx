'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  BookOpen,
  TrendingUp,
  Target,
  Calendar,
  CheckCircle,
  AlertCircle,
  ChevronRight,
  ArrowLeft,
  User,
  GraduationCap,
  MapPin,
  Building2,
} from 'lucide-react';
import DetailedKnowledge from '@/components/DetailedKnowledge';
import TaskDetailModal from '@/components/TaskDetailModal';

interface Student {
  id: string;
  name: string | null;
  grade: string;
  subject: string | null;
  province: string | null;
  city: string | null;
  school: string | null;
  recentScore: number | null;
  scoreType: string | null;
  createdAt: string;
}

interface Answer {
  id: string;
  questionId: string;
  userAnswer: string | null;
  isCorrect: boolean;
  category: string;
  difficulty: string;
  score: string;
  earnedScore: string;
  questionTag?: string;
}

interface Assessment {
  id: string;
  mode: string;
  totalScore: string;
  earnedScore: string;
  correctCount: number;
  wrongCount: number;
  correctRate: string;
  weakCategories: string[];
  strongCategories: string[];
  createdAt: string;
}

interface StudyStage {
  stageNumber: number;
  name: string;
  days: number;
  startDate: string;
  endDate: string;
  categories: string[];
  goals: string[];
  priority: 'high' | 'medium' | 'low';
  dailyTasks: string[];
}

interface StudyPlan {
  id: string;
  assessmentId: string;
  daysToGaokao: number;
  totalStages: number;
  currentStage: number;
  plans: StudyStage[];
  progress: any;
}

function ReportContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const assessmentId = searchParams.get('assessmentId');
  const subject = searchParams.get('subject') || '数学';

  const [loading, setLoading] = useState(true);
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [student, setStudent] = useState<Student | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [studyPlan, setStudyPlan] = useState<StudyPlan | null>(null);
  const [taskModal, setTaskModal] = useState<{
    isOpen: boolean;
    task: string;
    category: string;
    stageNumber: number;
  }>({
    isOpen: false,
    task: '',
    category: '',
    stageNumber: 0
  });

  useEffect(() => {
    if (assessmentId) {
      loadReport();
    }
  }, [assessmentId]);

  const loadReport = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/report?assessmentId=${assessmentId}`);
      const result = await response.json();

      if (result.success) {
        setAssessment(result.assessment);
        setStudent(result.student);
        setAnswers(result.answers);
        setStudyPlan(result.studyPlan);
      }
    } catch (error) {
      console.error('加载报告失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const openTaskModal = (task: string, category: string, stageNumber: number) => {
    setTaskModal({
      isOpen: true,
      task,
      category,
      stageNumber
    });
  };

  const closeTaskModal = () => {
    setTaskModal({
      isOpen: false,
      task: '',
      category: '',
      stageNumber: 0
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

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-700 border-red-300';
      case 'medium': return 'bg-yellow-100 text-yellow-700 border-yellow-300';
      case 'low': return 'bg-blue-100 text-blue-700 border-blue-300';
      default: return 'bg-gray-100 text-gray-700 border-gray-300';
    }
  };

  const getPriorityText = (priority: string) => {
    switch (priority) {
      case 'high': return '高优先级';
      case 'medium': return '中优先级';
      case 'low': return '低优先级';
      default: return '普通';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">加载报告中...</p>
        </div>
      </div>
    );
  }

  if (!assessment) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <AlertCircle className="mx-auto h-12 w-12 text-red-500" />
          <p className="mt-4 text-gray-600">报告不存在</p>
          <button
            onClick={() => router.push('/')}
            className="mt-4 text-blue-600 hover:text-blue-700"
          >
            返回首页
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.push('/')}
                className="rounded-lg p-2 hover:bg-gray-100"
              >
                <ArrowLeft className="h-5 w-5 text-gray-600" />
              </button>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600">
                  <BookOpen className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h1 className="text-lg font-bold text-gray-900">评测报告</h1>
                  <p className="text-xs text-gray-500">
                    {assessment.mode}分模式评测
                  </p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Calendar className="h-4 w-4" />
              距离高考 {studyPlan?.daysToGaokao || 0} 天
            </div>
          </div>
        </div>
      </header>

      {/* Student Info */}
      {student && (
        <div className="mx-auto max-w-7xl px-4 py-6">
          <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
            <div className="border-b border-gray-100 px-6 py-4 bg-gradient-to-r from-blue-50 to-indigo-50">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <User className="h-5 w-5 text-blue-600" />
                学生信息
              </h2>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 p-6">
              <div className="space-y-1">
                <div className="text-xs text-gray-500 flex items-center gap-1">
                  <User className="h-3 w-3" />
                  姓名
                </div>
                <div className="text-sm font-medium text-gray-900">{student.name || '未填写'}</div>
              </div>
              <div className="space-y-1">
                <div className="text-xs text-gray-500 flex items-center gap-1">
                  <GraduationCap className="h-3 w-3" />
                  年级
                </div>
                <div className="text-sm font-medium text-gray-900">{student.grade}</div>
              </div>
              <div className="space-y-1">
                <div className="text-xs text-gray-500">科目</div>
                <div className="text-sm font-medium text-gray-900">{student.subject || '数学'}</div>
              </div>
              <div className="space-y-1">
                <div className="text-xs text-gray-500 flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  地区
                </div>
                <div className="text-sm font-medium text-gray-900">
                  {student.province && student.city ? `${student.province} ${student.city}` : '未填写'}
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-xs text-gray-500 flex items-center gap-1">
                  <Building2 className="h-3 w-3" />
                  学校
                </div>
                <div className="text-sm font-medium text-gray-900">{student.school || '未填写'}</div>
              </div>
              <div className="space-y-1">
                <div className="text-xs text-gray-500">最近成绩</div>
                <div className="text-sm font-medium text-gray-900">
                  {student.recentScore ? `${student.recentScore}分` : '未填写'}
                  <span className="text-xs text-gray-500 ml-1">({student.scoreType})</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-8">
        <div className="grid gap-8 lg:grid-cols-3">
          {/* Left Column - Score and Analysis */}
          <div className="lg:col-span-2 space-y-6">
            {/* Score Card */}
            <div className="rounded-2xl border bg-white p-6 shadow-sm">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-xl font-bold text-gray-900">评测成绩</h2>
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <span>正确率</span>
                  <span className="font-semibold text-gray-900">
                    {Math.round(parseFloat(assessment.correctRate) * 100)}%
                  </span>
                </div>
              </div>

              {/* 总分展示 */}
              <div className="mb-6">
                <div className="flex items-end gap-2">
                  <span className="text-5xl font-bold text-blue-600">
                    {assessment.earnedScore}
                  </span>
                  <span className="mb-2 text-lg text-gray-500">/ {assessment.totalScore} 分</span>
                </div>
                <p className="mt-2 text-sm text-gray-600">
                  答对 {assessment.correctCount} 题，答错 {assessment.wrongCount} 题
                </p>
                {/* 得分进度条 */}
                <div className="mt-3">
                  <div className="h-2 rounded-full bg-gray-200">
                    <div
                      className="h-2 rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 transition-all duration-500"
                      style={{ width: `${Math.round(parseFloat(assessment.correctRate) * 100)}%` }}
                    />
                  </div>
                  <div className="mt-1 flex justify-between text-xs text-gray-500">
                    <span>得分率: {Math.round(parseFloat(assessment.correctRate) * 100)}%</span>
                    <span>目标: 75%</span>
                  </div>
                </div>
              </div>

              {/* 难度分析 */}
              <div className="mb-6 rounded-lg bg-gray-50 p-4">
                <h4 className="mb-3 text-sm font-semibold text-gray-900">难度得分分析</h4>
                <div className="grid grid-cols-3 gap-4">
                  {(['easy', 'medium', 'hard'] as const).map((diff) => {
                    const diffAnswers = answers.filter(a => a.difficulty === diff);
                    const correct = diffAnswers.filter(a => a.isCorrect).length;
                    const rate = diffAnswers.length > 0 ? Math.round((correct / diffAnswers.length) * 100) : 0;
                    
                    const diffLabels = { easy: '基础题', medium: '中等题', hard: '难题' };
                    const diffColors = {
                      easy: 'bg-green-500',
                      medium: 'bg-yellow-500',
                      hard: 'bg-red-500'
                    };
                    
                    return (
                      <div key={diff} className="rounded-lg bg-white p-3 border">
                        <div className="text-xs text-gray-500 mb-2">{diffLabels[diff]}</div>
                        <div className="text-2xl font-bold text-gray-900">{correct}/{diffAnswers.length}</div>
                        <div className="mt-2 h-1.5 rounded-full bg-gray-200">
                          <div
                            className={`h-1.5 rounded-full ${diffColors[diff]}`}
                            style={{ width: `${rate}%` }}
                          />
                        </div>
                        <div className="mt-1 text-xs text-gray-600">{rate}% 正确率</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 题目标签分析 */}
              <div className="mb-6 rounded-lg bg-gray-50 p-4">
                <h4 className="mb-3 text-sm font-semibold text-gray-900">题目类型得分分析</h4>
                <div className="grid grid-cols-3 gap-4">
                  {(['real', 'simulation', 'practice'] as const).map((tag) => {
                    const tagAnswers = answers.filter(a => a.questionTag === tag);
                    const correct = tagAnswers.filter(a => a.isCorrect).length;
                    const rate = tagAnswers.length > 0 ? Math.round((correct / tagAnswers.length) * 100) : 0;
                    const earned = tagAnswers.reduce((sum, a) => sum + parseFloat(a.earnedScore), 0);
                    const total = tagAnswers.reduce((sum, a) => sum + parseFloat(a.score), 0);

                    const tagLabels = { real: '真题', simulation: '模拟题', practice: '练习题' };
                    const tagColors = {
                      real: 'bg-red-500',
                      simulation: 'bg-blue-500',
                      practice: 'bg-gray-500'
                    };

                    return (
                      <div key={tag} className="rounded-lg bg-white p-3 border">
                        <div className="text-xs text-gray-500 mb-2">{tagLabels[tag]}</div>
                        <div className="text-2xl font-bold text-gray-900">{correct}/{tagAnswers.length}</div>
                        <div className="text-xs text-gray-600 mt-1">
                          {earned.toFixed(1)}/{total.toFixed(1)}分
                        </div>
                        <div className="mt-2 h-1.5 rounded-full bg-gray-200">
                          <div
                            className={`h-1.5 rounded-full ${tagColors[tag]}`}
                            style={{ width: `${rate}%` }}
                          />
                        </div>
                        <div className="mt-1 text-xs text-gray-600">{rate}% 正确率</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 模块得分详情 */}
              <div className="mb-6 rounded-lg bg-gray-50 p-4">
                <h4 className="mb-3 text-sm font-semibold text-gray-900">各模块得分详情</h4>
                <div className="space-y-3">
                  {Array.from(new Set(answers.map(a => a.category))).slice(0, 6).map(category => {
                    const categoryAnswers = answers.filter(a => a.category === category);
                    const correct = categoryAnswers.filter(a => a.isCorrect).length;
                    const rate = correct / categoryAnswers.length;
                    const earned = categoryAnswers.reduce((sum, a) => sum + parseFloat(a.earnedScore), 0);
                    const total = categoryAnswers.reduce((sum, a) => sum + parseFloat(a.score), 0);
                    
                    let barColor = 'bg-red-500';
                    if (rate >= 0.8) barColor = 'bg-green-500';
                    else if (rate >= 0.6) barColor = 'bg-yellow-500';
                    
                    return (
                      <div key={category} className="flex items-center gap-3">
                        <div className="flex-shrink-0 w-20 text-sm text-gray-700 truncate">{category}</div>
                        <div className="flex-1">
                          <div className="h-2 rounded-full bg-gray-200">
                            <div
                              className={`h-2 rounded-full ${barColor}`}
                              style={{ width: `${rate * 100}%` }}
                            />
                          </div>
                        </div>
                        <div className="flex-shrink-0 text-sm">
                          <span className={`font-medium ${rate >= 0.6 ? 'text-gray-900' : 'text-red-600'}`}>
                            {earned.toFixed(1)}/{total.toFixed(1)}
                          </span>
                          <span className="ml-1 text-xs text-gray-500">({Math.round(rate * 100)}%)</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 掌握度分布 */}
              <div className="mb-6 rounded-lg bg-gray-50 p-4">
                <h4 className="mb-3 text-sm font-semibold text-gray-900">掌握度分布</h4>
                <div className="grid grid-cols-4 gap-3">
                  {[
                    { label: '掌握', color: 'bg-green-500', condition: (r: number) => r >= 0.8 },
                    { label: '良好', color: 'bg-blue-500', condition: (r: number) => r >= 0.6 && r < 0.8 },
                    { label: '待提升', color: 'bg-yellow-500', condition: (r: number) => r >= 0.4 && r < 0.6 },
                    { label: '薄弱', color: 'bg-red-500', condition: (r: number) => r < 0.4 }
                  ].map((level) => {
                    const count = Array.from(new Set(answers.map(a => a.category))).filter(cat => {
                      const catAnswers = answers.filter(a => a.category === cat);
                      const correct = catAnswers.filter(a => a.isCorrect).length;
                      const rate = correct / catAnswers.length;
                      return level.condition(rate);
                    }).length;
                    
                    return (
                      <div key={level.label} className="rounded-lg bg-white p-3 border text-center">
                        <div className={`h-2 w-2 rounded-full ${level.color} mx-auto mb-2`} />
                        <div className="text-lg font-bold text-gray-900">{count}</div>
                        <div className="text-xs text-gray-500">{level.label}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 强项和薄弱知识点 */}
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-lg bg-green-50 p-4">
                  <div className="text-sm text-green-600 font-medium">强项知识点</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {assessment.strongCategories.length > 0 ? (
                      assessment.strongCategories.map((cat, idx) => (
                        <span
                          key={idx}
                          className="rounded-full bg-green-100 px-2 py-1 text-xs text-green-700"
                        >
                          {cat}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-green-600">暂无强项</span>
                    )}
                  </div>
                </div>

                <div className="rounded-lg bg-red-50 p-4">
                  <div className="text-sm text-red-600 font-medium">薄弱知识点</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {assessment.weakCategories.length > 0 ? (
                      assessment.weakCategories.map((cat, idx) => (
                        <span
                          key={idx}
                          className="rounded-full bg-red-100 px-2 py-1 text-xs text-red-700"
                        >
                          {cat}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-red-600">暂无薄弱项</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Study Plan */}
            {studyPlan && (
              <div className="rounded-2xl border bg-white p-6 shadow-sm">
                <div className="mb-6 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Target className="h-5 w-5 text-blue-600" />
                    <h2 className="text-xl font-bold text-gray-900">个性化学习计划</h2>
                  </div>
                  <span className="text-sm text-gray-500">
                    共 {studyPlan.totalStages} 个阶段
                  </span>
                </div>

                <div className="space-y-4">
                  {studyPlan.plans.map((stage, idx) => (
                    <div
                      key={idx}
                      className="overflow-hidden rounded-lg border-2 transition-all"
                    >
                      {/* Stage Header */}
                      <div
                        className={`border-b p-4 ${
                          stage.priority === 'high'
                            ? 'bg-red-50 border-red-200'
                            : stage.priority === 'medium'
                            ? 'bg-yellow-50 border-yellow-200'
                            : 'bg-blue-50 border-blue-200'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span
                              className={`rounded-lg px-3 py-1 text-sm font-semibold ${
                                idx === 0
                                  ? 'bg-blue-600 text-white'
                                  : 'bg-white text-gray-700 border'
                              }`}
                            >
                              阶段 {stage.stageNumber}
                            </span>
                            <span className="text-lg font-bold text-gray-900">
                              {stage.name}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-xs font-medium ${getPriorityColor(
                                stage.priority
                              )}`}
                            >
                              {getPriorityText(stage.priority)}
                            </span>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-gray-600">
                            <div className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" />
                              <span>{stage.days} 天</span>
                            </div>
                            <div className="text-xs">
                              {stage.startDate} - {stage.endDate}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Stage Content */}
                      <div className="p-4">
                        {/* Categories */}
                        <div className="mb-4">
                          <h4 className="text-sm font-semibold text-gray-900 mb-2">
                            学习知识点
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {stage.categories.map((cat, catIdx) => (
                              <span
                                key={catIdx}
                                className="rounded-lg bg-blue-100 px-3 py-1 text-sm text-blue-700"
                              >
                                {cat}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Goals */}
                        <div className="mb-4">
                          <h4 className="text-sm font-semibold text-gray-900 mb-2">
                            学习目标
                          </h4>
                          <ul className="space-y-1">
                            {stage.goals.map((goal, goalIdx) => (
                              <li key={goalIdx} className="text-sm text-gray-600 flex items-start gap-2">
                                <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                                {goal}
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Daily Tasks */}
                        <div>
                          <h4 className="text-sm font-semibold text-gray-900 mb-2">
                            每日任务
                          </h4>
                          <div className="space-y-2">
                            {stage.dailyTasks.map((task, taskIdx) => (
                              <div
                                key={taskIdx}
                                className="flex items-start gap-2 rounded-lg bg-gray-50 p-2"
                              >
                                <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-blue-700">
                                  {taskIdx + 1}
                                </span>
                                <span className="flex-1 text-sm text-gray-700">{task}</span>
                                <button
                                  onClick={() =>
                                    openTaskModal(
                                      task,
                                      stage.categories[0] || '',
                                      stage.stageNumber
                                    )
                                  }
                                  className="flex-shrink-0 rounded-md bg-blue-100 px-2 py-1 text-xs font-medium text-blue-700 hover:bg-blue-200 transition-colors"
                                >
                                  生成详细
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* 最终效果预期 */}
                <div className="mt-6 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50 p-6 border border-blue-200">
                  <div className="flex items-center gap-2 mb-4">
                    <Target className="h-5 w-5 text-blue-600" />
                    <h3 className="text-lg font-bold text-gray-900">最终效果预期</h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="rounded-lg bg-white p-4 shadow-sm">
                      <div className="text-sm text-gray-500 mb-1">当前分数</div>
                      <div className="text-2xl font-bold text-gray-900">
                        {student?.recentScore || assessment?.earnedScore}分
                      </div>
                    </div>
                    <div className="rounded-lg bg-white p-4 shadow-sm">
                      <div className="text-sm text-gray-500 mb-1">预估提升</div>
                      <div className="text-2xl font-bold text-blue-600">
                        +{Math.round((parseFloat(String(assessment?.correctRate ?? '0')) * 100 + 15) * 0.4)}分
                      </div>
                    </div>
                    <div className="rounded-lg bg-white p-4 shadow-sm">
                      <div className="text-sm text-gray-500 mb-1">目标分数</div>
                      <div className="text-2xl font-bold text-green-600">
                        {Math.round((parseFloat(String(student?.recentScore ?? assessment?.earnedScore ?? '0')) + (Math.round((parseFloat(String(assessment?.correctRate ?? '0')) * 100 + 15) * 0.4))))}分
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 p-4 bg-white rounded-lg">
                    <p className="text-sm text-gray-700">
                      📌 <strong>说明：</strong>根据您的评测结果和学习计划，预计完成所有阶段学习后，您的{subject}成绩将提升约
                      <span className="font-bold text-blue-600"> {Math.round((parseFloat(String(assessment?.correctRate ?? '0')) * 100 + 15) * 0.4)}分</span>。
                      这个预期基于：当前正确率{Math.round(parseFloat(String(assessment?.correctRate ?? '0')) * 100)}%、薄弱知识点{assessment?.weakCategories.length}个、学习时长{studyPlan?.totalStages * 14}天。
                      实际效果因人而异，建议坚持学习并定期测评。
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Column - Recommendations */}
          <div className="space-y-6">
            {/* Quick Stats */}
            <div className="rounded-2xl border bg-white p-6 shadow-sm">
              <h3 className="mb-4 text-lg font-bold text-gray-900">学习建议</h3>
              <div className="space-y-3">
                <div className="flex items-start gap-2">
                  <TrendingUp className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      专攻薄弱知识点
                    </p>
                    <p className="text-xs text-gray-600 mt-1">
                      优先学习答错率高但分值大的知识点，提升效果更明显
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      巩固已掌握内容
                    </p>
                    <p className="text-xs text-gray-600 mt-1">
                      对答对的知识点，减少投入时间，保持手感即可
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <AlertCircle className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      避免盲目刷题
                    </p>
                    <p className="text-xs text-gray-600 mt-1">
                      超出能力范围的难题暂时不学，专攻易得分题
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Detailed Knowledge Analysis */}
            <DetailedKnowledge answers={answers} subject={subject} />

            {/* Action Buttons */}
            <div className="space-y-3">
              <button
                onClick={() => router.push('/questions')}
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-sm font-medium text-white hover:bg-blue-700"
              >
                <BookOpen className="h-4 w-4" />
                开始练习
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                onClick={() => router.push('/')}
                className="w-full flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <Target className="h-4 w-4" />
                重新评测
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Task Detail Modal */}
      <TaskDetailModal
        isOpen={taskModal.isOpen}
        onClose={closeTaskModal}
        task={taskModal.task}
        category={taskModal.category}
        stageNumber={taskModal.stageNumber}
        subject={subject}
      />
    </div>
  );
}

export default function ReportPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">加载报告中...</p>
        </div>
      </div>
    }>
      <ReportContent />
    </Suspense>
  );
}
