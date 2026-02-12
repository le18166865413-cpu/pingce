import { NextRequest, NextResponse } from 'next/server';
import { questionManager } from '@/storage/database';
import { normalizeQuestions } from '@/lib/questionUtils';

// 科目配置 - 知识点权重
const subjectConfigs: Record<string, { categories: Record<string, number> }> = {
  '数学': {
    categories: {
      '函数与导数': 25,
      '立体几何': 20,
      '解析几何': 20,
      '数列': 10,
      '三角函数': 10,
      '概率与统计': 8,
      '集合与逻辑': 3,
      '复数': 2,
      '不等式': 2,
      '平面向量': 5,
    },
  },
  '物理': {
    categories: {
      '力学': 30,
      '电磁学': 25,
      '运动学': 15,
      '圆周运动与万有引力': 15,
      '机械振动与机械波': 8,
      '光学': 5,
      '热学': 4,
      '原子物理': 3,
    },
  },
  '化学': {
    categories: {
      '化学反应与能量': 20,
      '化学反应速率与化学平衡': 18,
      '电解质溶液': 15,
      '电化学基础': 12,
      '元素化合物': 15,
      '元素周期律': 10,
      '物质的量与化学计量': 5,
      '化学实验基础': 5,
    },
  },
  '英语': {
    categories: {
      '阅读理解': 30,
      '书面表达': 25,
      '听力理解': 20,
      '完形填空': 15,
      '词汇与语法': 5,
      '短文改错': 5,
    },
  },
};

// 知识点难度映射
const categoryDifficultyMap: Record<string, Record<string, 'easy' | 'medium' | 'hard'>> = {
  '数学': {
    '集合与逻辑': 'easy',
    '复数': 'easy',
    '不等式': 'medium',
    '平面向量': 'medium',
    '三角函数': 'medium',
    '数列': 'medium',
    '概率与统计': 'medium',
    '函数与导数': 'hard',
    '立体几何': 'hard',
    '解析几何': 'hard',
  },
  '物理': {
    '运动学': 'easy',
    '热学': 'easy',
    '机械振动与机械波': 'medium',
    '光学': 'medium',
    '原子物理': 'medium',
    '力学': 'medium',
    '电磁学': 'hard',
    '圆周运动与万有引力': 'hard',
  },
  '化学': {
    '物质的量与化学计量': 'easy',
    '元素化合物': 'medium',
    '化学实验基础': 'medium',
    '化学反应与能量': 'medium',
    '化学反应速率与化学平衡': 'hard',
    '电解质溶液': 'hard',
    '电化学基础': 'hard',
    '元素周期律': 'medium',
  },
  '英语': {
    '词汇与语法': 'easy',
    '听力理解': 'medium',
    '完形填空': 'medium',
    '阅读理解': 'medium',
    '书面表达': 'hard',
    '短文改错': 'medium',
  },
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { easyCount = 25, mediumCount = 13, hardCount = 2, subject = '数学' } = body;

    // 获取科目配置
    const config = subjectConfigs[subject] || subjectConfigs['数学'];
    const difficultyMap = categoryDifficultyMap[subject] || categoryDifficultyMap['数学'];

    // 计算知识点分配
    const categoryAllocation = calculateCategoryAllocation(
      config.categories,
      difficultyMap,
      easyCount,
      mediumCount,
      hardCount
    );

    // 按知识点和难度获取题目
    const questions = await fetchQuestionsByAllocation(categoryAllocation, subject);

    // 重新编号
    const sortedQuestions = questions.map((q, idx) => ({ ...q, questionNumber: idx + 1 }));

    return NextResponse.json({
      success: true,
      questions: sortedQuestions,
      total: sortedQuestions.length,
      subject,
      categoryAllocation: Object.fromEntries(categoryAllocation.entries()),
    });
  } catch (error) {
    console.error('获取题目失败:', error);
    return NextResponse.json(
      {
        error: '获取题目失败',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

/**
 * 计算各知识点的题目分配
 */
function calculateCategoryAllocation(
  categoryWeights: Record<string, number>,
  difficultyMap: Record<string, 'easy' | 'medium' | 'hard'>,
  easyCount: number,
  mediumCount: number,
  hardCount: number
): Map<string, { easy: number; medium: number; hard: number }> {
  const allocation = new Map<string, { easy: number; medium: number; hard: number }>();

  const totalWeight = Object.values(categoryWeights).reduce((sum, w) => sum + w, 0);

  // 为每个知识点分配题目
  Object.entries(categoryWeights).forEach(([category, weight]) => {
    const difficulty = difficultyMap[category] || 'medium';

    let easy = 0, medium = 0, hard = 0;

    // 根据知识点难度和权重分配题目
    if (difficulty === 'easy') {
      // 简单知识点：主要分配easy题目，少量medium
      const total = Math.round((weight / totalWeight) * (easyCount + mediumCount + hardCount));
      easy = Math.round(total * 0.7);
      medium = Math.round(total * 0.3);
    } else if (difficulty === 'medium') {
      // 中等知识点：均衡分配easy和medium，少量hard
      const total = Math.round((weight / totalWeight) * (easyCount + mediumCount + hardCount));
      easy = Math.round(total * 0.2);
      medium = Math.round(total * 0.6);
      hard = Math.round(total * 0.2);
    } else {
      // 困难知识点：主要分配medium和hard，少量easy
      const total = Math.round((weight / totalWeight) * (easyCount + mediumCount + hardCount));
      easy = Math.round(total * 0.1);
      medium = Math.round(total * 0.5);
      hard = Math.round(total * 0.4);
    }

    // 确保至少有2道题目
    if (easy + medium + hard < 2) {
      medium = 2;
    }

    allocation.set(category, { easy, medium, hard });
  });

  // 调整分配以确保总数匹配
  adjustAllocationToMatchTotals(allocation, easyCount, mediumCount, hardCount);

  return allocation;
}

/**
 * 调整分配以匹配目标总数
 */
function adjustAllocationToMatchTotals(
  allocation: Map<string, { easy: number; medium: number; hard: number }>,
  targetEasy: number,
  targetMedium: number,
  targetHard: number
) {
  // 计算当前总数
  let currentEasy = 0, currentMedium = 0, currentHard = 0;
  allocation.forEach(alloc => {
    currentEasy += alloc.easy;
    currentMedium += alloc.medium;
    currentHard += alloc.hard;
  });

  // 计算需要的调整
  const needEasy = targetEasy - currentEasy;
  const needMedium = targetMedium - currentMedium;
  const needHard = targetHard - currentHard;

  // 如果需要增加easy题目
  if (needEasy > 0) {
    let added = 0;
    // 优先从简单和中等知识点增加
    for (const [category, alloc] of allocation.entries()) {
      if (added >= needEasy) break;
      const difficulty = categoryDifficultyMap['物理']?.[category] || 'medium';
      if (difficulty === 'easy' || difficulty === 'medium') {
        const toAdd = Math.min(needEasy - added, 3 - alloc.easy);
        alloc.easy += toAdd;
        added += toAdd;
      }
    }
  }

  // 如果需要减少easy题目（通过减少简单知识点的easy题目）
  if (needEasy < 0) {
    let removed = 0;
    for (const [category, alloc] of allocation.entries()) {
      if (removed >= Math.abs(needEasy)) break;
      const difficulty = categoryDifficultyMap['物理']?.[category] || 'medium';
      if (difficulty === 'easy' && alloc.easy > 1) {
        const toRemove = Math.min(Math.abs(needEasy) - removed, alloc.easy - 1);
        alloc.easy -= toRemove;
        removed += toRemove;
      }
    }
  }

  // 如果需要增加medium题目
  if (needMedium > 0) {
    let added = 0;
    for (const [category, alloc] of allocation.entries()) {
      if (added >= needMedium) break;
      const toAdd = Math.min(needMedium - added, 4 - alloc.medium);
      alloc.medium += toAdd;
      added += toAdd;
    }
  }

  // 如果需要减少medium题目
  if (needMedium < 0) {
    let removed = 0;
    for (const [category, alloc] of allocation.entries()) {
      if (removed >= Math.abs(needMedium)) break;
      if (alloc.medium > 1) {
        const toRemove = Math.min(Math.abs(needMedium) - removed, alloc.medium - 1);
        alloc.medium -= toRemove;
        removed += toRemove;
      }
    }
  }

  // 如果需要增加hard题目
  if (needHard > 0) {
    let added = 0;
    for (const [category, alloc] of allocation.entries()) {
      if (added >= needHard) break;
      const difficulty = categoryDifficultyMap['物理']?.[category] || 'medium';
      if (difficulty === 'hard' || difficulty === 'medium') {
        const toAdd = Math.min(needHard - added, 2 - alloc.hard);
        alloc.hard += toAdd;
        added += toAdd;
      }
    }
  }

  // 如果需要减少hard题目
  if (needHard < 0) {
    let removed = 0;
    for (const [category, alloc] of allocation.entries()) {
      if (removed >= Math.abs(needHard)) break;
      if (alloc.hard > 0) {
        const toRemove = Math.min(Math.abs(needHard) - removed, alloc.hard);
        alloc.hard -= toRemove;
        removed += toRemove;
      }
    }
  }
}

/**
 * 按分配获取题目
 */
async function fetchQuestionsByAllocation(
  allocation: Map<string, { easy: number; medium: number; hard: number }>,
  subject: string
) {
  const allQuestions: any[] = [];

  // 计算请求的总数
  const requestedTotal = Array.from(allocation.values()).reduce(
    (sum, counts) => sum + counts.easy + counts.medium + counts.hard,
    0
  );

  // 实际获取的数量跟踪
  const actualCounts = new Map<string, { easy: number; medium: number; hard: number }>();

  // 第一轮：按分配获取题目
  for (const [category, counts] of allocation.entries()) {
    const promises: Promise<any>[] = [];

    // 初始化实际计数
    actualCounts.set(category, { easy: 0, medium: 0, hard: 0 });

    if (counts.easy > 0) {
      promises.push(
        questionManager.getQuestions({
          filters: { subject, category, difficulty: 'easy' },
          limit: counts.easy,
        }).then(questions => ({ category, difficulty: 'easy', questions }))
      );
    }

    if (counts.medium > 0) {
      promises.push(
        questionManager.getQuestions({
          filters: { subject, category, difficulty: 'medium' },
          limit: counts.medium,
        }).then(questions => ({ category, difficulty: 'medium', questions }))
      );
    }

    if (counts.hard > 0) {
      promises.push(
        questionManager.getQuestions({
          filters: { subject, category, difficulty: 'hard' },
          limit: counts.hard,
        }).then(questions => ({ category, difficulty: 'hard', questions }))
      );
    }

    const results = await Promise.all(promises);
    results.forEach(({ category, difficulty, questions }: { category: string; difficulty: 'easy' | 'medium' | 'hard'; questions: any[] }) => {
      allQuestions.push(...questions);

      // 更新实际获取的数量
      if (actualCounts.has(category)) {
        const counts = actualCounts.get(category)!;
        counts[difficulty] = questions.length;
      }
    });
  }

  // 计算还需要的题目
  const actualTotal = allQuestions.length;
  const remaining = requestedTotal - actualTotal;

  // 如果题目不够，从剩余题目中补充
  if (remaining > 0) {
    console.log(`还需要 ${remaining} 道题目，从其他题目中补充`);

    // 获取所有已使用题目的ID
    const usedIds = new Set(allQuestions.map(q => q.id));

    // 计算每个难度还需要的数量
    let easyNeeded = 0, mediumNeeded = 0, hardNeeded = 0;
    allocation.forEach((requested, category) => {
      const actual = actualCounts.get(category) || { easy: 0, medium: 0, hard: 0 };
      easyNeeded += Math.max(0, requested.easy - actual.easy);
      mediumNeeded += Math.max(0, requested.medium - actual.medium);
      hardNeeded += Math.max(0, requested.hard - actual.hard);
    });

    // 获取所有科目题目
    const allSubjectQuestions = await questionManager.getQuestions({
      filters: { subject },
      limit: 200,
    });

    // 过滤未使用的题目
    const availableQuestions = allSubjectQuestions.filter(q => !usedIds.has(q.id));

    // 按难度补充
    const easyAvailable = availableQuestions.filter(q => q.difficulty === 'easy');
    const mediumAvailable = availableQuestions.filter(q => q.difficulty === 'medium');
    const hardAvailable = availableQuestions.filter(q => q.difficulty === 'hard');

    allQuestions.push(...easyAvailable.slice(0, easyNeeded));
    allQuestions.push(...mediumAvailable.slice(0, mediumNeeded));
    allQuestions.push(...hardAvailable.slice(0, hardNeeded));
  }

  // 统一将options转换为数组格式
  return normalizeQuestions(allQuestions);
}
