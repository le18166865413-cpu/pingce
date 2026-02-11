'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Trash2, RefreshCw, CheckCircle } from 'lucide-react';

// 正确的8大模块
const VALID_CATEGORIES = [
  '运动学',
  '力学',
  '圆周运动与万有引力',
  '机械振动与机械波',
  '热学',
  '电磁学',
  '光学',
  '原子物理',
];

export default function CleanupCategoriesPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [cleaning, setCleaning] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'success' | 'error' | 'info'>('info');

  const loadCategories = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/questions/all-categories?subject=物理');
      const result = await response.json();

      if (result.success) {
        setCategories(result.categories || []);
      } else {
        setMessage(`加载失败：${result.error}`);
        setMessageType('error');
      }
    } catch (error: any) {
      setMessage(`加载失败：${error.message}`);
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  const deleteCategory = async (category: string) => {
    if (!confirm(`确定要删除 "${category}" 分类下的所有题目吗？`)) return;

    try {
      setCleaning(true);
      const response = await fetch('/api/questions/delete-by-category', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, subject: '物理' }),
      });

      const result = await response.json();

      if (result.success) {
        setMessage(`成功删除 "${category}" 分类下的 ${result.deleted} 道题目`);
        setMessageType('success');
        loadCategories(); // 重新加载
      } else {
        setMessage(`删除失败：${result.error}`);
        setMessageType('error');
      }
    } catch (error: any) {
      setMessage(`删除失败：${error.message}`);
      setMessageType('error');
    } finally {
      setCleaning(false);
    }
  };

  const isValidCategory = (name: string) => {
    return VALID_CATEGORIES.includes(name);
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const validCategories = categories.filter(c => isValidCategory(c.name));
  const invalidCategories = categories.filter(c => !isValidCategory(c.name));

  return (
    <div className="container mx-auto py-8 px-4 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">物理知识点分类清理</h1>
        <p className="text-muted-foreground">
          物理题库应该只包含8大模块，以下是当前分类情况
        </p>
      </div>

      {message && (
        <Alert className={`mb-6 ${messageType === 'error' ? 'border-red-500' : messageType === 'success' ? 'border-green-500' : 'border-blue-500'}`}>
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}

      <div className="mb-6 flex gap-4">
        <Button onClick={loadCategories} disabled={loading || cleaning}>
          <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          刷新
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* 正确的分类 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-500" />
              正确的分类（8大模块）
            </CardTitle>
            <CardDescription>这些分类符合规范</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {VALID_CATEGORIES.map(cat => {
                const categoryData = validCategories.find(c => c.name === cat);
                return (
                  <div key={cat} className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-200">
                    <span className="font-medium">{cat}</span>
                    <Badge variant="outline" className="bg-white">
                      {categoryData?.count || 0} 题
                    </Badge>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* 不规范分类 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-600">
              <Trash2 className="h-5 w-5" />
              不规范的分类
            </CardTitle>
            <CardDescription>这些分类需要删除或合并</CardDescription>
          </CardHeader>
          <CardContent>
            {invalidCategories.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">没有不规范分类</p>
            ) : (
              <div className="space-y-2">
                {invalidCategories.map(cat => (
                  <div key={cat.name} className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-200">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{cat.name}</p>
                      <p className="text-sm text-muted-foreground">{cat.count} 题</p>
                    </div>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => deleteCategory(cat.name)}
                      disabled={cleaning}
                    >
                      删除
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
        <h3 className="font-bold mb-2">正确的8大模块定义：</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
          <div>1. 运动学</div>
          <div>2. 力学</div>
          <div>3. 圆周运动与万有引力</div>
          <div>4. 机械振动与机械波</div>
          <div>5. 热学</div>
          <div>6. 电磁学</div>
          <div>7. 光学</div>
          <div>8. 原子物理</div>
        </div>
      </div>
    </div>
  );
}
