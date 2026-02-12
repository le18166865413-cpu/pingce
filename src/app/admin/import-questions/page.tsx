'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Upload,
  FileJson,
  Plus,
  CheckCircle,
  AlertCircle,
  Download,
  Trash2,
  ArrowLeft,
  RefreshCw,
  Sparkles,
} from 'lucide-react';

interface ImportResult {
  success: boolean;
  message: string;
  inserted: number;
  total: number;
}

export default function ImportQuestionsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'batch' | 'manual' | 'generate'>('batch');
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [jsonData, setJsonData] = useState('');

  // AI 生成相关状态
  const [generateForm, setGenerateForm] = useState({
    count: 400,
    subject: '英语',
    category: '',
    difficulty: '',
    batchSize: 10,
  });
  const [generatedQuestions, setGeneratedQuestions] = useState<any[]>([]);
  const [generating, setGenerating] = useState(false);
  const [manualForm, setManualForm] = useState({
    questionNumber: 1,
    content: '',
    options: ['', '', '', ''],
    difficulty: 'easy',
    category: '',
    subject: '数学',
    score: 5,
    correctAnswer: 'A',
    year: '',
    province: '',
  });

  // 预设的科目选项
  const subjects = ['数学', '物理', '化学', '英语'];
  const difficulties = ['easy', 'medium', 'hard'];

  // 处理文件选择
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
      
      // 读取文件内容
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        setJsonData(content);
      };
      reader.readAsText(e.target.files[0]);
    }
  };

  // 批量导入JSON数据
  const handleBatchImport = async () => {
    try {
      setImporting(true);
      setImportResult(null);

      let questionsData;
      
      if (selectedFile) {
        // 从文件导入
        const reader = new FileReader();
        reader.onload = async (event) => {
          const content = event.target?.result as string;
          questionsData = JSON.parse(content);
          await performImport(questionsData);
        };
        reader.readAsText(selectedFile);
      } else if (jsonData) {
        // 从文本框导入
        questionsData = JSON.parse(jsonData);
        await performImport(questionsData);
      } else {
        alert('请选择文件或输入JSON数据');
        setImporting(false);
      }
    } catch (error: any) {
      setImportResult({
        success: false,
        message: `导入失败: ${error.message}`,
        inserted: 0,
        total: 0,
      });
      setImporting(false);
    }
  };

  const performImport = async (questionsData: any[]) => {
    try {
      const response = await fetch('/api/questions/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ questions: questionsData }),
      });

      const result = await response.json();
      setImportResult(result);
      setImporting(false);
    } catch (error: any) {
      setImportResult({
        success: false,
        message: `导入失败: ${error.message}`,
        inserted: 0,
        total: 0,
      });
      setImporting(false);
    }
  };

  // 手动添加单题
  const handleManualAdd = async () => {
    try {
      setImporting(true);
      setImportResult(null);

      const question = {
        id: `manual-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        questionNumber: parseInt(manualForm.questionNumber.toString()),
        content: manualForm.content,
        options: manualForm.options.filter(opt => opt.trim() !== ''),
        difficulty: manualForm.difficulty,
        category: manualForm.category,
        subject: manualForm.subject,
        score: String(manualForm.score),
        correctAnswer: manualForm.correctAnswer,
        year: manualForm.year ? parseInt(manualForm.year) : null,
        province: manualForm.province || null,
      };

      const response = await fetch('/api/questions/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ questions: [question] }),
      });

      const result = await response.json();
      setImportResult(result);
      
      if (result.success) {
        // 重置表单
        setManualForm({
          questionNumber: manualForm.questionNumber + 1,
          content: '',
          options: ['', '', '', ''],
          difficulty: 'easy',
          category: manualForm.category,
          subject: manualForm.subject,
          score: 5,
          correctAnswer: 'A',
          year: manualForm.year,
          province: manualForm.province,
        });
      }
      
      setImporting(false);
    } catch (error: any) {
      setImportResult({
        success: false,
        message: `添加失败: ${error.message}`,
        inserted: 0,
        total: 0,
      });
      setImporting(false);
    }
  };

  // 快速导入预设数据
  const quickImport = async (subject: string) => {
    try {
      setImporting(true);
      setImportResult(null);

      const response = await fetch(`/data/gaokao-${subject}-questions.json`);
      if (!response.ok) {
        throw new Error(`无法加载${subject}题目数据`);
      }

      const data = await response.json();
      await performImport(data);
    } catch (error: any) {
      setImportResult({
        success: false,
        message: `快速导入失败: ${error.message}`,
        inserted: 0,
        total: 0,
      });
      setImporting(false);
    }
  };

  // AI 生成题目
  const handleGenerate = async () => {
    try {
      setGenerating(true);
      setGeneratedQuestions([]);
      setImportResult(null);

      console.log('开始生成英语题目...');
      const response = await fetch('/api/questions/generate-english', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          count: generateForm.count,
          category: generateForm.category || undefined,
          difficulty: generateForm.difficulty || undefined,
          batchSize: generateForm.batchSize,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || '生成失败');
      }

      const result = await response.json();
      console.log('生成结果:', result);

      if (result.success && result.questions && result.questions.length > 0) {
        setGeneratedQuestions(result.questions);
        setImportResult({
          success: true,
          message: `成功生成 ${result.questions.length} 道题目，正在导入...`,
          inserted: 0,
          total: result.questions.length,
        });

        // 自动导入生成的题目
        console.log('开始导入题目...');
        await performImport(result.questions);
      } else {
        throw new Error('生成的题目数量为0');
      }
    } catch (error: any) {
      console.error('生成或导入失败:', error);
      setImportResult({
        success: false,
        message: `生成失败: ${error.message}`,
        inserted: 0,
        total: 0,
      });
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.push('/question-bank')}
                className="rounded-lg p-2 hover:bg-gray-100"
              >
                <ArrowLeft className="h-5 w-5 text-gray-600" />
              </button>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600">
                  <Upload className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h1 className="text-lg font-bold text-gray-900">题目采集管理</h1>
                  <p className="text-xs text-gray-500">批量导入 / 手动录入 / 快速导入</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8">
        {/* 导入结果提示 */}
        {importResult && (
          <div
            className={`mb-6 rounded-lg border p-4 ${
              importResult.success
                ? 'border-green-200 bg-green-50'
                : 'border-red-200 bg-red-50'
            }`}
          >
            <div className="flex items-start gap-3">
              {importResult.success ? (
                <CheckCircle className="mt-0.5 h-5 w-5 text-green-600" />
              ) : (
                <AlertCircle className="mt-0.5 h-5 w-5 text-red-600" />
              )}
              <div className="flex-1">
                <p
                  className={`font-medium ${
                    importResult.success ? 'text-green-900' : 'text-red-900'
                  }`}
                >
                  {importResult.success ? '导入成功' : '导入失败'}
                </p>
                <p
                  className={`mt-1 text-sm ${
                    importResult.success ? 'text-green-700' : 'text-red-700'
                  }`}
                >
                  {importResult.message}
                </p>
                {importResult.success && (
                  <div className="mt-2 text-sm text-green-600">
                    成功导入 {importResult.inserted}/{importResult.total} 道题目
                  </div>
                )}
              </div>
              <button
                onClick={() => setImportResult(null)}
                className="rounded p-1 hover:bg-white/50"
              >
                <Trash2 className="h-4 w-4 text-gray-500" />
              </button>
            </div>
          </div>
        )}

        {/* 快速导入区域 */}
        <div className="mb-8 rounded-2xl border bg-white p-6 shadow-sm">
          <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-gray-900">
            <Download className="h-5 w-5 text-blue-600" />
            快速导入预设题库
          </h3>
          <div className="flex flex-wrap gap-3">
            {subjects.map((subject) => (
              <button
                key={subject}
                onClick={() => quickImport(subject)}
                disabled={importing}
                className={`flex items-center gap-2 rounded-lg border-2 px-6 py-3 font-medium transition-colors ${
                  importing
                    ? 'border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed'
                    : 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100'
                }`}
              >
                <FileJson className="h-5 w-5" />
                {subject}题库
                {importing && <RefreshCw className="h-4 w-4 animate-spin" />}
              </button>
            ))}
          </div>
        </div>

        {/* Tab 切换 */}
        <div className="mb-6 border-b border-gray-200">
          <div className="flex gap-4">
            <button
              onClick={() => setActiveTab('batch')}
              className={`px-4 py-3 font-medium transition-colors ${
                activeTab === 'batch'
                  ? 'border-b-2 border-blue-600 text-blue-600'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              批量导入
            </button>
            <button
              onClick={() => setActiveTab('manual')}
              className={`px-4 py-3 font-medium transition-colors ${
                activeTab === 'manual'
                  ? 'border-b-2 border-blue-600 text-blue-600'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              手动录入
            </button>
            <button
              onClick={() => setActiveTab('generate')}
              className={`px-4 py-3 font-medium transition-colors ${
                activeTab === 'generate'
                  ? 'border-b-2 border-blue-600 text-blue-600'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Sparkles className="mr-1 inline h-4 w-4" />
              AI 生成
            </button>
          </div>
        </div>

        {/* 批量导入 Tab */}
        {activeTab === 'batch' && (
          <div className="grid gap-6 lg:grid-cols-2">
            {/* 文件上传 */}
            <div className="rounded-2xl border bg-white p-6 shadow-sm">
              <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-gray-900">
                <Upload className="h-5 w-5 text-blue-600" />
                文件上传
              </h3>
              <div className="space-y-4">
                <div className="rounded-lg border-2 border-dashed border-gray-300 p-8 text-center hover:border-blue-500 transition-colors">
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleFileChange}
                    className="hidden"
                    id="file-upload"
                  />
                  <label
                    htmlFor="file-upload"
                    className="cursor-pointer"
                  >
                    <Upload className="mx-auto h-12 w-12 text-gray-400" />
                    <p className="mt-2 text-sm text-gray-600">
                      点击上传 JSON 文件
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      支持 .json 格式
                    </p>
                  </label>
                </div>
                {selectedFile && (
                  <div className="flex items-center justify-between rounded-lg bg-blue-50 p-3">
                    <div className="flex items-center gap-3">
                      <FileJson className="h-5 w-5 text-blue-600" />
                      <span className="text-sm font-medium text-gray-900">
                        {selectedFile.name}
                      </span>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedFile(null);
                        setJsonData('');
                      }}
                      className="rounded p-1 hover:bg-blue-100"
                    >
                      <Trash2 className="h-4 w-4 text-gray-500" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* JSON 数据输入 */}
            <div className="rounded-2xl border bg-white p-6 shadow-sm">
              <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-gray-900">
                <FileJson className="h-5 w-5 text-blue-600" />
                JSON 数据输入
              </h3>
              <div className="space-y-4">
                <textarea
                  value={jsonData}
                  onChange={(e) => setJsonData(e.target.value)}
                  placeholder="在此粘贴 JSON 数据..."
                  className="h-64 w-full rounded-lg border border-gray-300 p-3 font-mono text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>格式: JSON 数组格式</span>
                  <span>{jsonData.length} 字符</span>
                </div>
              </div>
            </div>

            {/* 导入按钮 */}
            <div className="lg:col-span-2">
              <button
                onClick={handleBatchImport}
                disabled={importing || (!selectedFile && !jsonData)}
                className={`w-full rounded-lg px-6 py-4 font-medium text-white transition-colors ${
                  importing || (!selectedFile && !jsonData)
                    ? 'bg-gray-400 cursor-not-allowed'
                    : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {importing ? (
                  <>
                    <RefreshCw className="mr-2 inline h-5 w-5 animate-spin" />
                    导入中...
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 inline h-5 w-5" />
                    开始批量导入
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* 手动录入 Tab */}
        {activeTab === 'manual' && (
          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <h3 className="mb-6 flex items-center gap-2 text-lg font-bold text-gray-900">
              <Plus className="h-5 w-5 text-blue-600" />
              手动录入题目
            </h3>
            <div className="space-y-6">
              {/* 基本信息 */}
              <div className="grid gap-4 md:grid-cols-3">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    科目 *
                  </label>
                  <select
                    value={manualForm.subject}
                    onChange={(e) =>
                      setManualForm({ ...manualForm, subject: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    {subjects.map((subject) => (
                      <option key={subject} value={subject}>
                        {subject}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    知识点 *
                  </label>
                  <input
                    type="text"
                    value={manualForm.category}
                    onChange={(e) =>
                      setManualForm({
                        ...manualForm,
                        category: e.target.value,
                      })
                    }
                    placeholder="例如：函数与导数"
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    难度 *
                  </label>
                  <select
                    value={manualForm.difficulty}
                    onChange={(e) =>
                      setManualForm({
                        ...manualForm,
                        difficulty: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="easy">基础 (easy)</option>
                    <option value="medium">中等 (medium)</option>
                    <option value="hard">困难 (hard)</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-4">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    题号
                  </label>
                  <input
                    type="number"
                    value={manualForm.questionNumber}
                    onChange={(e) =>
                      setManualForm({
                        ...manualForm,
                        questionNumber: parseInt(e.target.value) || 1,
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    分值
                  </label>
                  <input
                    type="number"
                    value={manualForm.score}
                    onChange={(e) =>
                      setManualForm({
                        ...manualForm,
                        score: parseInt(e.target.value) || 5,
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    年份
                  </label>
                  <input
                    type="number"
                    value={manualForm.year}
                    onChange={(e) =>
                      setManualForm({ ...manualForm, year: e.target.value })
                    }
                    placeholder="例如：2024"
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    省份
                  </label>
                  <input
                    type="text"
                    value={manualForm.province}
                    onChange={(e) =>
                      setManualForm({
                        ...manualForm,
                        province: e.target.value,
                      })
                    }
                    placeholder="例如：全国"
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* 题目内容 */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  题目内容 *
                </label>
                <textarea
                  value={manualForm.content}
                  onChange={(e) =>
                    setManualForm({ ...manualForm, content: e.target.value })
                  }
                  placeholder="输入题目内容..."
                  rows={6}
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* 选项 */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  选项 (A/B/C/D)
                </label>
                <div className="grid gap-3 md:grid-cols-2">
                  {manualForm.options.map((option, index) => (
                    <div key={index} className="flex items-center gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 font-semibold text-gray-700">
                        {String.fromCharCode(65 + index)}
                      </span>
                      <input
                        type="text"
                        value={option}
                        onChange={(e) => {
                          const newOptions = [...manualForm.options];
                          newOptions[index] = e.target.value;
                          setManualForm({
                            ...manualForm,
                            options: newOptions,
                          });
                        }}
                        placeholder={`选项 ${String.fromCharCode(65 + index)}`}
                        className="flex-1 rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* 正确答案 */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  正确答案 *
                </label>
                <div className="flex gap-3">
                  {['A', 'B', 'C', 'D'].map((answer) => (
                    <button
                      key={answer}
                      onClick={() =>
                        setManualForm({ ...manualForm, correctAnswer: answer })
                      }
                      className={`flex h-10 w-10 items-center justify-center rounded-lg font-semibold transition-colors ${
                        manualForm.correctAnswer === answer
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {answer}
                    </button>
                  ))}
                </div>
              </div>

              {/* 提交按钮 */}
              <div className="flex justify-end gap-4">
                <button
                  onClick={() => setManualForm({
                    questionNumber: 1,
                    content: '',
                    options: ['', '', '', ''],
                    difficulty: 'easy',
                    category: '',
                    subject: '数学',
                    score: 5,
                    correctAnswer: 'A',
                    year: '',
                    province: '',
                  })}
                  className="rounded-lg border border-gray-300 px-6 py-3 font-medium text-gray-700 hover:bg-gray-50"
                >
                  重置
                </button>
                <button
                  onClick={handleManualAdd}
                  disabled={importing}
                  className={`flex items-center gap-2 rounded-lg px-6 py-3 font-medium text-white transition-colors ${
                    importing
                      ? 'bg-gray-400 cursor-not-allowed'
                      : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  {importing ? (
                    <>
                      <RefreshCw className="h-5 w-5 animate-spin" />
                      添加中...
                    </>
                  ) : (
                    <>
                      <Plus className="h-5 w-5" />
                      添加题目
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* AI 生成 Tab */}
        {activeTab === 'generate' && (
          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <h3 className="mb-6 flex items-center gap-2 text-lg font-bold text-gray-900">
              <Sparkles className="h-5 w-5 text-blue-600" />
              AI 生成英语题目
            </h3>

            <div className="mb-8 rounded-lg border border-blue-200 bg-blue-50 p-4">
              <div className="flex items-start gap-3">
                <Sparkles className="mt-0.5 h-5 w-5 text-blue-600 flex-shrink-0" />
                <div>
                  <p className="font-medium text-blue-900">智能生成功能</p>
                  <p className="mt-1 text-sm text-blue-700">
                    使用 AI 模型根据知识点体系自动生成英语题目。支持指定数量、分类和难度，生成的题目会自动导入到数据库。
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              {/* 生成配置 */}
              <div className="grid gap-4 md:grid-cols-4">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    题目数量
                  </label>
                  <input
                    type="number"
                    value={generateForm.count}
                    onChange={(e) =>
                      setGenerateForm({
                        ...generateForm,
                        count: parseInt(e.target.value) || 10,
                      })
                    }
                    min="1"
                    max="500"
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  <p className="mt-1 text-xs text-gray-500">建议: 100-500</p>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    每批数量
                  </label>
                  <input
                    type="number"
                    value={generateForm.batchSize}
                    onChange={(e) =>
                      setGenerateForm({
                        ...generateForm,
                        batchSize: parseInt(e.target.value) || 10,
                      })
                    }
                    min="5"
                    max="50"
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  <p className="mt-1 text-xs text-gray-500">越小越慢但更稳定</p>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    分类（可选）
                  </label>
                  <input
                    type="text"
                    value={generateForm.category}
                    onChange={(e) =>
                      setGenerateForm({
                        ...generateForm,
                        category: e.target.value,
                      })
                    }
                    placeholder="留空则自动分配"
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    难度（可选）
                  </label>
                  <select
                    value={generateForm.difficulty}
                    onChange={(e) =>
                      setGenerateForm({
                        ...generateForm,
                        difficulty: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="">自动分配</option>
                    <option value="easy">简单 (easy)</option>
                    <option value="medium">中等 (medium)</option>
                    <option value="hard">困难 (hard)</option>
                  </select>
                </div>
              </div>

              {/* 生成统计 */}
              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                  <p className="text-sm text-gray-600">预期题目数量</p>
                  <p className="mt-2 text-2xl font-bold text-gray-900">{generateForm.count}</p>
                </div>
                <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                  <p className="text-sm text-gray-600">已生成题目</p>
                  <p className="mt-2 text-2xl font-bold text-blue-600">{generatedQuestions.length}</p>
                </div>
                <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                  <p className="text-sm text-gray-600">预计批次</p>
                  <p className="mt-2 text-2xl font-bold text-gray-900">
                    {Math.ceil(generateForm.count / generateForm.batchSize)}
                  </p>
                </div>
              </div>

              {/* 生成按钮 */}
              <div className="flex items-center justify-end gap-4">
                <button
                  onClick={() => {
                    setGeneratedQuestions([]);
                    setImportResult(null);
                  }}
                  className="rounded-lg border border-gray-300 px-6 py-3 font-medium text-gray-700 hover:bg-gray-50"
                  disabled={generating}
                >
                  清空
                </button>
                <button
                  onClick={handleGenerate}
                  disabled={generating}
                  className={`flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-3 font-medium text-white transition-colors ${
                    generating
                      ? 'opacity-70 cursor-not-allowed'
                      : 'hover:from-blue-700 hover:to-indigo-700'
                  }`}
                >
                  {generating ? (
                    <>
                      <RefreshCw className="h-5 w-5 animate-spin" />
                      生成中...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-5 w-5" />
                      开始生成并导入
                    </>
                  )}
                </button>
              </div>

              {/* 生成结果展示 */}
              {generatedQuestions.length > 0 && (
                <div className="rounded-lg border border-gray-200">
                  <div className="border-b border-gray-200 bg-gray-50 p-4">
                    <p className="font-medium text-gray-900">生成的题目预览（前5道）</p>
                  </div>
                  <div className="p-4 space-y-4">
                    {generatedQuestions.slice(0, 5).map((q, index) => (
                      <div key={q.id} className="rounded-lg border border-gray-200 p-4">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-blue-700">
                              {index + 1}
                            </span>
                            <span className="text-sm font-medium text-gray-900">{q.category}</span>
                            <span className={`text-xs px-2 py-1 rounded ${
                              q.difficulty === 'easy' ? 'bg-green-100 text-green-700' :
                              q.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                              'bg-red-100 text-red-700'
                            }`}>
                              {q.difficulty}
                            </span>
                          </div>
                          <span className="text-sm text-gray-500">{q.score}分</span>
                        </div>
                        <p className="text-sm text-gray-800 mb-2">{q.content}</p>
                        <p className="text-xs text-gray-500">
                          正确答案: <span className="font-semibold text-green-600">{q.correctAnswer}</span>
                        </p>
                      </div>
                    ))}
                    {generatedQuestions.length > 5 && (
                      <p className="text-center text-sm text-gray-500 py-2">
                        还有 {generatedQuestions.length - 5} 道题目...
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
