'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Map,
  Globe,
  TrendingUp,
  BookOpen,
  Target,
  Download,
  Upload,
  Filter,
  RefreshCw,
} from 'lucide-react';

interface CategoryStat {
  name: string;
  count: number;
  avgScore: number;
  difficulty: {
    easy: number;
    medium: number;
    hard: number;
  };
}

interface GeographyStats {
  total: number;
  byDifficulty: {
    easy: number;
    medium: number;
    hard: number;
  };
  byCategory: CategoryStat[];
  byTag: {
    real: number;
    simulation: number;
    practice: number;
  };
}

const geographyCategories = [
  '地球与地图',
  '自然地理',
  '人文地理',
  '区域地理',
  '地理信息技术',
  '环境保护与可持续发展',
  '旅游地理',
  '城乡规划',
];

export default function GeographySubjectPage() {
  const [stats, setStats] = useState<GeographyStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  useEffect(() => {
    loadGeographyStats();
  }, []);

  const loadGeographyStats = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/questions/stats');
      const result = await response.json();

      if (result.success) {
        const geoStats = result.stats.地理;
        // 转换知识点统计
        const categoryStats = geographyCategories.map(cat => ({
          name: cat,
          count: geoStats.byCategory[cat] || 0,
          avgScore: 0, // 这里可以从详细数据计算
          difficulty: {
            easy: 0,
            medium: 0,
            hard: 0,
          },
        }));

        setStats({
          total: geoStats.total,
          byDifficulty: geoStats.byDifficulty,
          byCategory: categoryStats,
          byTag: geoStats.byTag,
        });
      }
    } catch (error) {
      console.error('加载地理统计失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const getCategoryColor = (category: string) => {
    const colors: { [key: string]: string } = {
      '地球与地图': 'bg-blue-500',
      '自然地理': 'bg-green-500',
      '人文地理': 'bg-purple-500',
      '区域地理': 'bg-orange-500',
      '地理信息技术': 'bg-cyan-500',
      '环境保护与可持续发展': 'bg-emerald-500',
      '旅游地理': 'bg-pink-500',
      '城乡规划': 'bg-indigo-500',
    };
    return colors[category] || 'bg-gray-500';
  };

  const getCategoryIcon = (category: string) => {
    if (category.includes('地球') || category.includes('地图')) return <Map className="h-4 w-4" />;
    if (category.includes('自然')) return <Globe className="h-4 w-4" />;
    if (category.includes('人文')) return <BookOpen className="h-4 w-4" />;
    if (category.includes('区域')) return <TrendingUp className="h-4 w-4" />;
    if (category.includes('技术')) return <RefreshCw className="h-4 w-4" />;
    if (category.includes('环境') || category.includes('保护')) return <Target className="h-4 w-4" />;
    return <Map className="h-4 w-4" />;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">加载地理题库中...</p>
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center text-gray-500">无法加载地理题库数据</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 顶部导航 */}
      <div className="bg-gradient-to-r from-blue-600 to-cyan-600 text-white py-8">
        <div className="container mx-auto px-4">
          <div className="flex items-center gap-3 mb-2">
            <Globe className="h-8 w-8" />
            <h1 className="text-3xl font-bold">地理题库管理</h1>
          </div>
          <p className="text-blue-100">管理地理科目的高考题目、知识点和评测资源</p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* 概览统计 */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">总题数</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-600">{stats.total}</div>
              <p className="text-xs text-gray-500 mt-1">地理科目</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">简单题</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">{stats.byDifficulty.easy}</div>
              <p className="text-xs text-gray-500 mt-1">占总数 {((stats.byDifficulty.easy / stats.total) * 100).toFixed(1)}%</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">中等题</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-yellow-600">{stats.byDifficulty.medium}</div>
              <p className="text-xs text-gray-500 mt-1">占总数 {((stats.byDifficulty.medium / stats.total) * 100).toFixed(1)}%</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">困难题</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-600">{stats.byDifficulty.hard}</div>
              <p className="text-xs text-gray-500 mt-1">占总数 {((stats.byDifficulty.hard / stats.total) * 100).toFixed(1)}%</p>
            </CardContent>
          </Card>
        </div>

        {/* 主内容区域 */}
        <Tabs defaultValue="categories" className="space-y-6">
          <div className="flex items-center justify-between">
            <TabsList>
              <TabsTrigger value="categories">知识点分布</TabsTrigger>
              <TabsTrigger value="tools">题库工具</TabsTrigger>
              <TabsTrigger value="tags">标签管理</TabsTrigger>
            </TabsList>

            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={loadGeographyStats}>
                <RefreshCw className="h-4 w-4 mr-2" />
                刷新
              </Button>
            </div>
          </div>

          {/* 知识点分布 */}
          <TabsContent value="categories" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>知识点分布</CardTitle>
                <CardDescription>地理科目各知识点的题目数量分布</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {stats.byCategory
                    .filter(cat => cat.count > 0)
                    .sort((a, b) => b.count - a.count)
                    .map((category) => (
                      <Card key={category.name} className="hover:shadow-lg transition-shadow">
                        <CardHeader className="pb-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className={`p-2 rounded-lg text-white ${getCategoryColor(category.name)}`}>
                                {getCategoryIcon(category.name)}
                              </div>
                              <CardTitle className="text-sm">{category.name}</CardTitle>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-2xl font-bold">{category.count}</span>
                              <Badge variant="outline">{((category.count / stats.total) * 100).toFixed(1)}%</Badge>
                            </div>
                            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                              <div
                                className={`h-full ${getCategoryColor(category.name)}`}
                                style={{ width: `${(category.count / stats.total) * 100}%` }}
                              />
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 题库工具 */}
          <TabsContent value="tools" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Upload className="h-5 w-5" />
                    批量导入地理题目
                  </CardTitle>
                  <CardDescription>导入标准格式的地理题目JSON文件</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button className="w-full">
                    选择JSON文件
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Download className="h-5 w-5" />
                    导出地理题目
                  </CardTitle>
                  <CardDescription>导出地理科目所有题目或筛选结果</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <Button className="w-full" variant="default">
                      导出全部题目
                    </Button>
                    <Button className="w-full" variant="outline">
                      导出筛选结果
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Filter className="h-5 w-5" />
                    高级筛选
                  </CardTitle>
                  <CardDescription>按多个条件筛选地理题目</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button className="w-full">
                    打开筛选工具
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5" />
                    生成地理试卷
                  </CardTitle>
                  <CardDescription>根据知识点和难度生成模拟试卷</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button className="w-full">
                    生成试卷
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* 标签管理 */}
          <TabsContent value="tags" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>标签统计</CardTitle>
                <CardDescription>地理科目标签分布情况</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <div className="text-3xl font-bold text-red-600">{stats.byTag.real}</div>
                        <p className="text-sm text-gray-600 mt-2">真题</p>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <div className="text-3xl font-bold text-blue-600">{stats.byTag.simulation}</div>
                        <p className="text-sm text-gray-600 mt-2">模拟题</p>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <div className="text-3xl font-bold text-gray-600">{stats.byTag.practice}</div>
                        <p className="text-sm text-gray-600 mt-2">练习题</p>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* 学习建议 */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>学习建议</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-3">
                <Badge variant="outline" className="mt-0.5">重点</Badge>
                <p>自然地理和人文地理是地理科目的核心，建议重点掌握气候变化、人口分布、城市化等内容</p>
              </div>
              <div className="flex items-start gap-3">
                <Badge variant="outline" className="mt-0.5">建议</Badge>
                <p>地球与地图是基础，需要熟练掌握等高线地形图、经纬网等读图能力</p>
              </div>
              <div className="flex items-start gap-3">
                <Badge variant="outline" className="mt-0.5">提升</Badge>
                <p>地理信息技术是新增考点，建议关注GIS、GPS、遥感在实际中的应用</p>
              </div>
              <div className="flex items-start gap-3">
                <Badge variant="outline" className="mt-0.5">实践</Badge>
                <p>多做真题和模拟题，培养读图分析能力和综合思维能力</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
