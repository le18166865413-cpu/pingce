'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { XCircle, CheckCircle, BookMarked, Trash2, RefreshCw, TrendingUp } from 'lucide-react';

interface WrongQuestion {
  id: string;
  questionId: string;
  subject: string;
  category: string;
  difficulty: string;
  wrongCount: number;
  lastWrongAt: string;
  notes?: string;
}

interface FavoriteQuestion {
  id: string;
  questionId: string;
  subject: string;
  category: string;
  difficulty: string;
  notes?: string;
  createdAt: string;
}

interface WrongQuestionStats {
  totalWrong: number;
  bySubject: Record<string, number>;
  byDifficulty: Record<string, number>;
  byCategory: Record<string, number>;
}

export default function WrongQuestionsPage() {
  const [wrongQuestions, setWrongQuestions] = useState<WrongQuestion[]>([]);
  const [favoriteQuestions, setFavoriteQuestions] = useState<FavoriteQuestion[]>([]);
  const [stats, setStats] = useState<WrongQuestionStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('wrong');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');

  const subjects = ['数学', '物理', '化学', '英语', '地理'];
  const difficulties = ['简单', '中等', '困难'];

  useEffect(() => {
    loadData();
  }, [selectedSubject]);

  const loadData = async () => {
    setLoading(true);
    try {
      // 加载错题
      const wrongRes = await fetch(
        `/api/wrong-questions?${selectedSubject !== 'all' ? `subject=${selectedSubject}` : ''}`
      );
      const wrongData = await wrongRes.json();
      if (wrongData.success) {
        setWrongQuestions(wrongData.data);
      }

      // 加载收藏题
      const favRes = await fetch(
        `/api/favorite-questions?${selectedSubject !== 'all' ? `subject=${selectedSubject}` : ''}`
      );
      const favData = await favRes.json();
      if (favData.success) {
        setFavoriteQuestions(favData.data);
      }

      // 加载统计
      const statsRes = await fetch('/api/wrong-questions/stats');
      const statsData = await statsRes.json();
      if (statsData.success) {
        setStats(statsData.data);
      }
    } catch (error) {
      console.error('加载数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleResolveWrong = async (questionId: string) => {
    try {
      const res = await fetch('/api/wrong-questions', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId }),
      });

      const data = await res.json();
      if (data.success) {
        setWrongQuestions(wrongQuestions.filter(q => q.questionId !== questionId));
        loadData(); // 重新加载统计
      }
    } catch (error) {
      console.error('标记已解决失败:', error);
    }
  };

  const handleRemoveFavorite = async (questionId: string) => {
    try {
      const res = await fetch('/api/favorite-questions', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId }),
      });

      const data = await res.json();
      if (data.success) {
        setFavoriteQuestions(favoriteQuestions.filter(q => q.questionId !== questionId));
      }
    } catch (error) {
      console.error('取消收藏失败:', error);
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case '简单':
        return 'bg-green-100 text-green-800 hover:bg-green-200';
      case '中等':
        return 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200';
      case '困难':
        return 'bg-red-100 text-red-800 hover:bg-red-200';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getSubjectColor = (subject: string) => {
    switch (subject) {
      case '数学':
        return 'bg-blue-100 text-blue-800';
      case '物理':
        return 'bg-purple-100 text-purple-800';
      case '化学':
        return 'bg-green-100 text-green-800';
      case '英语':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <RefreshCw className="w-12 h-12 animate-spin mx-auto text-blue-600 mb-4" />
            <p className="text-gray-600">加载中...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">学习助手</h1>
          <p className="text-gray-600">管理您的错题本和收藏题，巩固学习成果</p>
        </div>

        {/* 统计卡片 */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>总错题数</CardDescription>
                <CardTitle className="text-3xl text-red-600">{stats.totalWrong}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>收藏题数</CardDescription>
                <CardTitle className="text-3xl text-blue-600">{favoriteQuestions.length}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>最薄弱科目</CardDescription>
                <CardTitle className="text-3xl text-orange-600">
                  {Object.keys(stats.bySubject).length > 0
                    ? Object.entries(stats.bySubject).sort((a, b) => b[1] - a[1])[0][0]
                    : '-'}
                </CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>需要重点突破</CardDescription>
                <CardTitle className="text-3xl text-purple-600">
                  {Object.keys(stats.byCategory).length > 0
                    ? Object.entries(stats.byCategory).sort((a, b) => b[1] - a[1])[0][0]
                    : '-'}
                </CardTitle>
              </CardHeader>
            </Card>
          </div>
        )}

        {/* 筛选 */}
        <div className="mb-6 flex items-center gap-4">
          <span className="text-sm font-medium text-gray-700">筛选科目:</span>
          <div className="flex gap-2">
            <Button
              variant={selectedSubject === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedSubject('all')}
            >
              全部
            </Button>
            {subjects.map(subject => (
              <Button
                key={subject}
                variant={selectedSubject === subject ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedSubject(subject)}
              >
                {subject}
              </Button>
            ))}
          </div>
        </div>

        {/* Tab */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="wrong">
              <XCircle className="w-4 h-4 mr-2" />
              错题本 ({wrongQuestions.length})
            </TabsTrigger>
            <TabsTrigger value="favorite">
              <BookMarked className="w-4 h-4 mr-2" />
              收藏题 ({favoriteQuestions.length})
            </TabsTrigger>
          </TabsList>

          {/* 错题本 */}
          <TabsContent value="wrong">
            {wrongQuestions.length === 0 ? (
              <Card>
                <CardContent className="py-12">
                  <div className="text-center">
                    <CheckCircle className="w-16 h-16 mx-auto text-green-500 mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      太棒了！暂无错题
                    </h3>
                    <p className="text-gray-600">继续保持，你的学习效果很好！</p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {wrongQuestions.map(question => (
                  <Card key={question.id} className="hover:shadow-lg transition-shadow">
                    <CardHeader>
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex gap-2">
                          <Badge className={getSubjectColor(question.subject)}>
                            {question.subject}
                          </Badge>
                          <Badge className={getDifficultyColor(question.difficulty)}>
                            {question.difficulty}
                          </Badge>
                        </div>
                        <Badge variant="outline">
                          错误 {question.wrongCount} 次
                        </Badge>
                      </div>
                      <CardTitle className="text-lg line-clamp-2">
                        {question.category}
                      </CardTitle>
                      <CardDescription className="text-xs">
                        最后错误时间: {new Date(question.lastWrongAt).toLocaleDateString('zh-CN')}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {question.notes && (
                        <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                          {question.notes}
                        </p>
                      )}
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={() => window.open(`/questions?subject=${question.subject}`, '_blank')}
                        >
                          查看题目
                        </Button>
                        <Button
                          variant="default"
                          size="sm"
                          className="flex-1"
                          onClick={() => handleResolveWrong(question.questionId)}
                        >
                          <CheckCircle className="w-4 h-4 mr-1" />
                          已掌握
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* 收藏题 */}
          <TabsContent value="favorite">
            {favoriteQuestions.length === 0 ? (
              <Card>
                <CardContent className="py-12">
                  <div className="text-center">
                    <BookMarked className="w-16 h-16 mx-auto text-gray-400 mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      暂无收藏题
                    </h3>
                    <p className="text-gray-600">
                      在做题时点击收藏按钮，将重要题目加入收藏夹
                    </p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {favoriteQuestions.map(question => (
                  <Card key={question.id} className="hover:shadow-lg transition-shadow">
                    <CardHeader>
                      <div className="flex gap-2 mb-2">
                        <Badge className={getSubjectColor(question.subject)}>
                          {question.subject}
                        </Badge>
                        <Badge className={getDifficultyColor(question.difficulty)}>
                          {question.difficulty}
                        </Badge>
                      </div>
                      <CardTitle className="text-lg line-clamp-2">
                        {question.category}
                      </CardTitle>
                      <CardDescription className="text-xs">
                        收藏时间: {new Date(question.createdAt).toLocaleDateString('zh-CN')}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {question.notes && (
                        <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                          {question.notes}
                        </p>
                      )}
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={() => window.open(`/questions?subject=${question.subject}`, '_blank')}
                        >
                          查看题目
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleRemoveFavorite(question.questionId)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
