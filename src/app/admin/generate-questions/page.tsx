'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

interface Question {
  id: string;
  content: string;
  options?: string[];
  correctAnswer: string;
  difficulty: string;
  category: string;
}

export default function GenerateQuestionsPage() {
  const [subject, setSubject] = useState('物理');
  const [count, setCount] = useState(3); // 改为3题，提高成功率
  const [difficulty, setDifficulty] = useState('中等');
  const [isMultipleChoice, setIsMultipleChoice] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [generatedQuestions, setGeneratedQuestions] = useState<Question[]>([]);
  const [progress, setProgress] = useState(0);
  const [totalToGenerate, setTotalToGenerate] = useState(0);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'success' | 'error' | 'info'>('info');

  const subjects = ['数学', '物理', '化学', '英语', '地理'];
  const difficulties = ['基础', '中等', '困难'];

  const showMessage = (msg: string, type: 'success' | 'error' | 'info') => {
    setMessage(msg);
    setMessageType(type);
    setTimeout(() => setMessage(''), 5000);
  };

  // 批量生成题目
  const generateQuestions = async () => {
    setIsGenerating(true);
    setGeneratedQuestions([]);
    setProgress(0);
    setTotalToGenerate(count);

    try {
      const batchSize = 10; // 每批生成10道题
      const batches = Math.ceil(count / batchSize);
      let allQuestions: Question[] = [];

      for (let i = 0; i < batches; i++) {
        const currentBatchSize = i === batches - 1 ? count - i * batchSize : batchSize;

        const response = await fetch('/api/questions/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            subject,
            count: currentBatchSize,
            difficulty,
            isMultipleChoice,
          }),
        });

        const result = await response.json();

        if (result.success) {
          allQuestions = [...allQuestions, ...result.questions];
          setProgress(allQuestions.length);
          showMessage(`已生成 ${allQuestions.length}/${count} 道题目`, 'info');
        } else {
          throw new Error(result.error || '生成失败');
        }
      }

      setGeneratedQuestions(allQuestions);
      showMessage(`成功生成 ${allQuestions.length} 道${subject}题目`, 'success');
    } catch (error: any) {
      showMessage(`生成失败：${error.message}`, 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  // 导入题目到数据库
  const importQuestions = async () => {
    if (generatedQuestions.length === 0) {
      showMessage('请先生成题目', 'error');
      return;
    }

    setIsImporting(true);

    try {
      const response = await fetch('/api/questions/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questions: generatedQuestions }),
      });

      const result = await response.json();

      if (result.success) {
        showMessage(`成功导入 ${result.inserted} 道题目`, 'success');
        // 清空已生成的题目
        setGeneratedQuestions([]);
        setProgress(0);
      } else {
        throw new Error(result.error || '导入失败');
      }
    } catch (error: any) {
      showMessage(`导入失败：${error.message}`, 'error');
    } finally {
      setIsImporting(false);
    }
  };

  // 生成并导入（一键完成）
  const generateAndImport = async () => {
    await generateQuestions();
    if (generatedQuestions.length > 0) {
      await importQuestions();
    }
  };

  return (
    <div className="container mx-auto py-8 px-4 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">AI 题目生成器</h1>
        <p className="text-muted-foreground">
          使用大语言模型自动生成高考题目，支持批量生成和一键导入
        </p>
      </div>

      {message && (
        <Alert className={`mb-6 ${messageType === 'error' ? 'border-red-500' : messageType === 'success' ? 'border-green-500' : 'border-blue-500'}`}>
          {messageType === 'success' && <CheckCircle2 className="h-4 w-4 text-green-500" />}
          {messageType === 'error' && <AlertCircle className="h-4 w-4 text-red-500" />}
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {/* 左侧：配置区域 */}
        <Card>
          <CardHeader>
            <CardTitle>生成配置</CardTitle>
            <CardDescription>设置题目生成参数</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label>科目</Label>
              <Select value={subject} onValueChange={setSubject}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {subjects.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>难度</Label>
              <Select value={difficulty} onValueChange={setDifficulty}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {difficulties.map((d) => (
                    <SelectItem key={d} value={d}>
                      {d}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-4">
              <div className="flex justify-between">
                <Label>生成数量</Label>
                <span className="text-sm text-muted-foreground">{count} 道</span>
              </div>
              <Slider
                value={[count]}
                onValueChange={(value) => setCount(value[0])}
                min={5}
                max={100}
                step={5}
                disabled={isGenerating || isImporting}
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>5</span>
                <span>100</span>
              </div>
            </div>

            <div className="space-y-2">
              <Label>题目类型</Label>
              <Select value={isMultipleChoice ? '选择' : '解答'} onValueChange={(value) => setIsMultipleChoice(value === '选择')}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="选择">选择题</SelectItem>
                  <SelectItem value="解答">解答题</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                onClick={generateQuestions}
                disabled={isGenerating || isImporting}
                className="flex-1"
              >
                {isGenerating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                生成题目
              </Button>
              <Button
                onClick={generateAndImport}
                disabled={isGenerating || isImporting}
                variant="secondary"
                className="flex-1"
              >
                {isGenerating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                生成并导入
              </Button>
            </div>

            {generatedQuestions.length > 0 && (
              <Button
                onClick={importQuestions}
                disabled={isImporting}
                className="w-full"
                variant="default"
              >
                {isImporting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                导入到数据库 ({generatedQuestions.length} 道)
              </Button>
            )}
          </CardContent>
        </Card>

        {/* 右侧：预览区域 */}
        <Card>
          <CardHeader>
            <CardTitle>生成预览</CardTitle>
            <CardDescription>
              {isGenerating
                ? `正在生成... ${progress}/${totalToGenerate}`
                : generatedQuestions.length > 0
                ? `已生成 ${generatedQuestions.length} 道题目`
                : '点击"生成题目"开始'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isGenerating ? (
              <div className="space-y-4">
                <div className="w-full bg-secondary rounded-full h-2">
                  <div
                    className="bg-primary h-2 rounded-full transition-all duration-300"
                    style={{ width: `${(progress / totalToGenerate) * 100}%` }}
                  />
                </div>
                <p className="text-sm text-muted-foreground text-center">
                  AI 正在生成题目，请稍候...
                </p>
              </div>
            ) : generatedQuestions.length > 0 ? (
              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
                {generatedQuestions.slice(0, 5).map((q, index) => (
                  <div key={q.id} className="border rounded-lg p-3 space-y-2">
                    <div className="flex items-start gap-2">
                      <span className="text-sm font-medium text-muted-foreground">
                        {index + 1}.
                      </span>
                      <p className="text-sm flex-1">{q.content.substring(0, 100)}...</p>
                    </div>
                    <div className="flex gap-2 text-xs text-muted-foreground">
                      <span className="px-2 py-1 bg-secondary rounded">{q.difficulty}</span>
                      <span className="px-2 py-1 bg-secondary rounded">{q.category}</span>
                    </div>
                  </div>
                ))}
                {generatedQuestions.length > 5 && (
                  <p className="text-sm text-muted-foreground text-center">
                    还有 {generatedQuestions.length - 5} 道题目...
                  </p>
                )}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <p>暂无生成的题目</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
