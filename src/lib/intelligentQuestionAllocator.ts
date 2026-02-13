/**
 * 智能评测题目分配器
 * 基于新分值体系（150分/100分）实现智能题目分配
 */

import { getStandardModeForSubject, getFullAssessmentModeForSubject, AssessmentMode } from '@/config/assessmentModes';

export interface Question {
  id: string;
  subject: string;
  content: string;
  options: string[];
  difficulty: 'easy' | 'medium' | 'hard';
  score: string;  // 数据库中是 numeric 类型，映射为 string
  category: string;
  questionNumber: number;
}

export interface AllocationResult {
  selectedQuestions: Question[];
  totalScore: number;
  targetScore: number;
  difficultyDistribution: {
    easy: { count: number; score: number; targetScore: number };
    medium: { count: number; score: number; targetScore: number };
    hard: { count: number; score: number; targetScore: number };
  };
  categoryDistribution: Record<string, number>;
  success: boolean;
  issues: string[];
}

export class IntelligentQuestionAllocator {
  /**
   * 智能分配题目
   */
  allocate(
    questions: Question[],
    subject: string,
    mode?: string
  ): AllocationResult {
    const issues: string[] = [];

    // 获取标准模式配置
    // 优先通过 mode ID 查找，如果找不到则通过 subject 查找
    let assessmentMode: AssessmentMode | null = null;
    if (mode) {
      assessmentMode = this.findModeById(mode, subject);
    }
    if (!assessmentMode) {
      assessmentMode = getStandardModeForSubject(subject);
    }

    if (!assessmentMode) {
      return {
        selectedQuestions: [],
        totalScore: 0,
        targetScore: 0,
        difficultyDistribution: {
          easy: { count: 0, score: 0, targetScore: 0 },
          medium: { count: 0, score: 0, targetScore: 0 },
          hard: { count: 0, score: 0, targetScore: 0 },
        },
        categoryDistribution: {},
        success: false,
        issues: [`未找到${subject}的评测模式配置`],
      };
    }

    const targetScore = assessmentMode.totalScore;
    const distribution = assessmentMode.distribution;

    // 按难度分组
    const easyQuestions = questions.filter(q => q.difficulty === 'easy');
    const mediumQuestions = questions.filter(q => q.difficulty === 'medium');
    const hardQuestions = questions.filter(q => q.difficulty === 'hard');

    console.log(`[allocateIntelligentByMode] ${subject} - 题库: easy=${easyQuestions.length}, medium=${mediumQuestions.length}, hard=${hardQuestions.length}, 模式=${mode}`);
    const fs = require('fs');
    fs.appendFileSync('/tmp/allocate.log', `[${new Date().toISOString()}] ${subject} - 题库: easy=${easyQuestions.length}, medium=${mediumQuestions.length}, hard=${hardQuestions.length}, 模式=${mode}\n`);

    // 检查是否有足够的题目
    const requiredEasyCount = Math.ceil(assessmentMode.questionCount * distribution.easy.percentage);
    const requiredMediumCount = Math.ceil(assessmentMode.questionCount * distribution.medium.percentage);
    const requiredHardCount = Math.ceil(assessmentMode.questionCount * distribution.hard.percentage);

    if (easyQuestions.length < requiredEasyCount) {
      issues.push(`Easy题目不足（需要${requiredEasyCount}道，实际${easyQuestions.length}道）`);
    }
    if (mediumQuestions.length < requiredMediumCount) {
      issues.push(`Medium题目不足（需要${requiredMediumCount}道，实际${mediumQuestions.length}道）`);
    }
    if (hardQuestions.length < requiredHardCount) {
      issues.push(`Hard题目不足（需要${requiredHardCount}道，实际${hardQuestions.length}道）`);
    }

    // 分配题目
    const selected: Question[] = [];

    // 1. 分配Easy题目
    const targetEasyScore = targetScore * distribution.easy.percentage;
    console.log(`[allocateIntelligentByMode] 开始分配Easy: 目标${distribution.easy.count}题, ${targetEasyScore}分, 可用${easyQuestions.length}题`);
    const easyAllocation = this.allocateByDifficulty(
      easyQuestions,
      targetEasyScore,
      distribution.easy.scoreRange,
      0.05, // 降低tolerance到0.05，更严格要求题目数量
      distribution.easy.count  // 传入目标题目数量
    );
    console.log(`[allocateIntelligentByMode] Easy分配完成: ${easyAllocation.questions.length}题`);
    selected.push(...easyAllocation.questions);
    issues.push(...easyAllocation.issues);

    // 2. 分配Medium题目
    const targetMediumScore = targetScore * distribution.medium.percentage;
    console.log(`[allocateIntelligentByMode] 开始分配Medium: 目标${distribution.medium.count}题, ${targetMediumScore}分, 可用${mediumQuestions.length}题`);
    const mediumAllocation = this.allocateByDifficulty(
      mediumQuestions,
      targetMediumScore,
      distribution.medium.scoreRange,
      0.05,
      distribution.medium.count
    );
    console.log(`[allocateIntelligentByMode] Medium分配完成: ${mediumAllocation.questions.length}题`);
    selected.push(...mediumAllocation.questions);
    issues.push(...mediumAllocation.issues);

    // 3. 分配Hard题目
    const targetHardScore = targetScore * distribution.hard.percentage;
    console.log(`[allocateIntelligentByMode] 开始分配Hard: 目标${distribution.hard.count}题, ${targetHardScore}分, 可用${hardQuestions.length}题`);
    const hardAllocation = this.allocateByDifficulty(
      hardQuestions,
      targetHardScore,
      distribution.hard.scoreRange,
      0.05,
      distribution.hard.count
    );
    console.log(`[allocateIntelligentByMode] Hard分配完成: ${hardAllocation.questions.length}题`);
    selected.push(...hardAllocation.questions);
    issues.push(...hardAllocation.issues);

    // 4. 计算总分
    const totalScore = selected.reduce((sum, q) => sum + parseFloat(q.score), 0);

    console.log(`[allocateIntelligentByMode] ${subject} - 分配完成: ${selected.length}题, ${totalScore}分`);
    // 暂时禁用精细调整
    // const finalSelection = this.fineTuneScore(selected, targetScore, issues);
    const finalSelection = selected;

    // 5. 按题目编号排序
    finalSelection.sort((a, b) => a.questionNumber - b.questionNumber);

    // 7. 统计分类分布
    const categoryDistribution: Record<string, number> = {};
    finalSelection.forEach(q => {
      categoryDistribution[q.category] = (categoryDistribution[q.category] || 0) + 1;
    });

    // 8. 计算实际难度分布
    const actualDistribution = {
      easy: {
        count: finalSelection.filter(q => q.difficulty === 'easy').length,
        score: finalSelection.filter(q => q.difficulty === 'easy').reduce((sum, q) => sum + parseFloat(q.score), 0),
        targetScore: targetEasyScore,
      },
      medium: {
        count: finalSelection.filter(q => q.difficulty === 'medium').length,
        score: finalSelection.filter(q => q.difficulty === 'medium').reduce((sum, q) => sum + parseFloat(q.score), 0),
        targetScore: targetMediumScore,
      },
      hard: {
        count: finalSelection.filter(q => q.difficulty === 'hard').length,
        score: finalSelection.filter(q => q.difficulty === 'hard').reduce((sum, q) => sum + parseFloat(q.score), 0),
        targetScore: targetHardScore,
      },
    };

    const finalTotalScore = finalSelection.reduce((sum, q) => sum + parseFloat(q.score), 0);

    return {
      selectedQuestions: finalSelection,
      totalScore: finalTotalScore,
      targetScore,
      difficultyDistribution: actualDistribution,
      categoryDistribution,
      success: Math.abs(finalTotalScore - targetScore) <= 20, // 允许20分的误差（考虑地理等科目的分值差异）
      issues,
    };
  }

  /**
   * 按难度分配题目
   */
  private allocateByDifficulty(
    questions: Question[],
    targetScore: number,
    scoreRange: [number, number],
    tolerance: number,
    targetCount?: number  // 新增参数：目标题目数量
  ): { questions: Question[]; issues: string[] } {
    const issues: string[] = [];
    const selected: Question[] = [];
    let currentScore = 0;

    // 计算目标题目数量
    let targetQuestionCount: number;
    if (targetCount) {
      targetQuestionCount = targetCount;
    } else {
      // 如果没有指定，基于分数和平均分值估算
      const [minScore, maxScore] = scoreRange;
      const avgScore = (minScore + maxScore) / 2;
      targetQuestionCount = Math.ceil(targetScore / avgScore);
    }

    // 如果有目标题目数量，优先选择低分题目，确保能够分配到目标数量
    if (targetCount) {
      // 按分值排序，优先选择低分题目
      const sortedQuestions = [...questions].sort((a, b) => parseFloat(a.score) - parseFloat(b.score));

      for (let i = 0; i < targetCount && i < sortedQuestions.length; i++) {
        selected.push(sortedQuestions[i]);
        currentScore += parseFloat(sortedQuestions[i].score);
      }

      console.log(`[allocateByDifficulty] ${questions[0]?.difficulty || 'unknown'} - 按分数分配: 已选${selected.length}题, ${currentScore}分`);
    } else {
      // 没有目标题目数量，使用原来的逻辑
      // 按知识点分组，确保多样性
      const questionsByCategory = this.groupByCategory(questions);

      // 策略1：从每个知识点选择题目
      const categories = Object.keys(questionsByCategory);
      let categoryIndex = 0;

      console.log(`[allocateByDifficulty] ${questions[0]?.difficulty || 'unknown'} - 开始分配: 目标${targetQuestionCount}题, 可用${questions.length}题`);

      let iterationCount = 0;
      let categoriesExhaustedCount = 0;
      while (selected.length < targetQuestionCount) {
        iterationCount++;
        const category = categories[categoryIndex % categories.length];
        const categoryQuestions = questionsByCategory[category];

        // 选择该知识点中未选过的题目
        const availableQuestions = categoryQuestions.filter(q => !selected.includes(q));

        if (availableQuestions.length === 0) {
          categoryIndex++;
          // 检查是否所有知识点的题目都已被选中
          const allCategoriesExhausted = categories.every(cat =>
            questionsByCategory[cat].every(q => selected.includes(q))
          );
          if (allCategoriesExhausted) {
            // 从全局剩余题目中选择
            const globalRemainingQuestions = questions.filter(q => !selected.includes(q));
            if (globalRemainingQuestions.length > 0) {
              const bestQuestion = this.selectBestQuestion(globalRemainingQuestions, targetScore - currentScore, scoreRange);
              if (bestQuestion) {
                selected.push(bestQuestion);
                currentScore += parseFloat(bestQuestion.score);
                continue;
              }
            }
            console.log(`[allocateByDifficulty] ${questions[0]?.difficulty || 'unknown'} - 所有题目已选完，已选${selected.length}题`);
            break;
          }
          continue;
        }

        // 选择分值最合适的题目
        const bestQuestion = this.selectBestQuestion(availableQuestions, targetScore - currentScore, scoreRange);
        if (!bestQuestion) {
          console.log(`[allocateByDifficulty] ${questions[0]?.difficulty || 'unknown'} - 无法选择题目: 可用题目${availableQuestions.length}个，剩余分数${targetScore - currentScore}`);
          categoryIndex++;
          continue;
        }
        selected.push(bestQuestion);
        currentScore += parseFloat(bestQuestion.score);

        categoryIndex++;
        categoriesExhaustedCount = 0; // 重置计数器
      }

      console.log(`[allocateByDifficulty] ${questions[0]?.difficulty || 'unknown'} - 循环完成: 迭代${iterationCount}次，已选${selected.length}题，当前分数${currentScore}分`);
    }

    console.log(`[allocateByDifficulty] ${questions[0]?.difficulty || 'unknown'} - 策略1完成: 已选${selected.length}题, ${currentScore}分 (目标${targetQuestionCount}题, ${targetScore}分)`);

    // 策略2：如果题目数量不够，从剩余题目中选择
    if (selected.length < targetQuestionCount) {
      const remainingQuestions = questions.filter(q => !selected.includes(q));
      console.log(`[allocateByDifficulty] ${questions[0]?.difficulty || 'unknown'} - 策略2: 还需要${targetQuestionCount - selected.length}题, 剩余${remainingQuestions.length}题可用`);

      // 强制添加题目，直到达到目标数量
      let addedCount = 0;
      for (const q of remainingQuestions) {
        selected.push(q);
        currentScore += parseFloat(q.score);
        addedCount++;

        if (selected.length >= targetQuestionCount) {
          break;
        }
      }
      console.log(`[allocateByDifficulty] ${questions[0]?.difficulty || 'unknown'} - 策略2完成: 添加${addedCount}题, 总共${selected.length}题, ${currentScore}分`);
    }

    // 检查是否达标
    console.log(`[allocateByDifficulty] ${questions[0]?.difficulty || 'unknown'} - 达标检查: 已选${selected.length}题 (目标${targetQuestionCount}题, 下限${Math.floor(targetQuestionCount * (1 - tolerance))}题)`);
    if (selected.length < targetQuestionCount * (1 - tolerance)) {
      issues.push(
        `${questions[0].difficulty}题目数量不足（需要${targetQuestionCount}道，实际${selected.length}道）`
      );
    } else if (currentScore > targetScore * (1 + tolerance) && targetCount) {
      issues.push(
        `${questions[0].difficulty}题目分值超限（需要${targetScore.toFixed(1)}分，实际${currentScore.toFixed(1)}分）`
      );
    }

    return { questions: selected, issues };
  }

  /**
   * 选择最合适的题目
   */
  private selectBestQuestion(questions: Question[], remainingScore: number, scoreRange: [number, number]): Question {
    // 优先选择分值接近剩余需要的题目，但在合理范围内
    const [minScore, maxScore] = scoreRange;

    // 如果剩余分数很小，选择最小分值的题目
    if (remainingScore <= minScore) {
      const minScoreQuestions = questions.filter(q => parseFloat(q.score) === minScore);
      if (minScoreQuestions.length > 0) {
        return minScoreQuestions[Math.floor(Math.random() * minScoreQuestions.length)];
      }
    }

    // 否则选择分值最接近剩余分数的题目
    const sortedByScore = [...questions].sort((a, b) => {
      const scoreA = parseFloat(a.score);
      const scoreB = parseFloat(b.score);
      return Math.abs(scoreA - remainingScore) - Math.abs(scoreB - remainingScore);
    });

    // 确保选择的题目分值在合理范围内
    const suitableQuestions = sortedByScore.filter(q => {
      const score = parseFloat(q.score);
      return score >= minScore && score <= maxScore;
    });

    if (suitableQuestions.length > 0) {
      return suitableQuestions[0];
    }

    // 如果没有合适的，返回分值最小的
    if (sortedByScore.length > 0) {
      return sortedByScore[sortedByScore.length - 1];
    }

    // 如果仍然没有题目，返回第一个题目
    return questions[0];
  }

  /**
   * 精细调整分值
   */
  private fineTuneScore(questions: Question[], targetScore: number, issues: string[]): Question[] {
    let currentScore = questions.reduce((sum, q) => sum + parseFloat(q.score), 0);
    const tolerance = 1; // 允许1分的误差

    // 如果总分已经达标，直接返回
    if (Math.abs(currentScore - targetScore) <= tolerance) {
      return questions;
    }

    // 需要调整的分数
    const diff = targetScore - currentScore;

    // 如果需要增加分数
    if (diff > 0) {
      // 尝试用中等题目替换简单题目
      const easyQuestions = questions.filter(q => q.difficulty === 'easy');
      const mediumQuestions = questions.filter(q => q.difficulty === 'medium');

      if (easyQuestions.length > 0 && mediumQuestions.length > 0) {
        // 计算可以获得的额外分数
        const maxGain = Math.min(diff, 2); // 最多增加2分

        // 找到一个简单的题目，尝试替换
        for (let i = 0; i < questions.length; i++) {
          if (questions[i].difficulty === 'easy') {
            const mediumQuestion = mediumQuestions.find(mq =>
              parseFloat(mq.score) - parseFloat(questions[i].score) <= maxGain && !questions.includes(mq)
            );
            if (mediumQuestion) {
              const oldScore = parseFloat(questions[i].score);
              questions[i] = mediumQuestion;
              currentScore += parseFloat(mediumQuestion.score) - oldScore;
              break;
            }
          }
          if (Math.abs(currentScore - targetScore) <= tolerance) break;
        }
      }
    }

    // 如果需要减少分数
    if (diff < 0) {
      const adjustNeeded = -diff;

      // 尝试替换为分值更小的题目
      for (let i = 0; i < questions.length; i++) {
        // 找一个更小的题目
        const currentCategory = questions[i].category;
        const sameCategoryQuestions = questions.filter(q => q.category === currentCategory);
        const smallerQuestion = sameCategoryQuestions.find(q => parseFloat(q.score) < parseFloat(questions[i].score));

        if (smallerQuestion) {
          const oldScore = parseFloat(questions[i].score);
          currentScore -= oldScore - parseFloat(smallerQuestion.score);
          questions[i] = smallerQuestion;

          if (Math.abs(currentScore - targetScore) <= tolerance) break;
        }
      }
    }

    return questions;
  }

  /**
   * 按知识点分组
   */
  private groupByCategory(questions: Question[]): Record<string, Question[]> {
    const groups: Record<string, Question[]> = {};

    questions.forEach(q => {
      if (!groups[q.category]) {
        groups[q.category] = [];
      }
      groups[q.category].push(q);
    });

    return groups;
  }

  /**
   * 根据ID查找模式
   */
  private findModeById(modeId: string, subject?: string): AssessmentMode | null {
    const allModes = [
      ...this.getSubject150Modes(),
      ...this.getSubject100Modes(),
      ...this.getPracticeModes(),
      ...this.getLegacyModes(),
      ...this.getFullAssessmentModes(subject),
    ];

    return allModes.find(m => m.id === modeId) || null;
  }

  /**
   * 获取40题完整评测模式
   */
  private getFullAssessmentModes(subject?: string) {
    if (subject) {
      const mode = getFullAssessmentModeForSubject(subject);
      return mode ? [mode] : [];
    }

    // 如果没有指定科目，返回所有40题模式
    return [
      {
        id: 'math-40-full',
        name: '数学完整测评（40题）',
        description: '40道精选题目，全面覆盖核心知识点，科学评估学习水平，快速定位薄弱环节',
        totalScore: 310,
        subject: '数学',
        questionCount: 40,
        distribution: {
          easy: {
            count: 16,
            scoreRange: [4, 5] as [number, number],
            percentage: 0.23,
          },
          medium: {
            count: 14,
            scoreRange: [5, 10] as [number, number],
            percentage: 0.34,
          },
          hard: {
            count: 10,
            scoreRange: [10, 17] as [number, number],
            percentage: 0.43,
          },
        },
        timeLimit: 120,
      },
      {
        id: 'physics-40-full',
        name: '物理完整测评（40题）',
        description: '40道精选题目，全面覆盖核心知识点，科学评估学习水平，快速定位薄弱环节',
        totalScore: 310,
        subject: '物理',
        questionCount: 40,
        distribution: {
          easy: {
            count: 16,
            scoreRange: [4, 6] as [number, number],
            percentage: 0.26,
          },
          medium: {
            count: 14,
            scoreRange: [6, 10] as [number, number],
            percentage: 0.36,
          },
          hard: {
            count: 10,
            scoreRange: [8, 15] as [number, number],
            percentage: 0.38,
          },
        },
        timeLimit: 120,
      },
      {
        id: 'chemistry-40-full',
        name: '化学完整测评（40题）',
        description: '40道精选题目，全面覆盖核心知识点，科学评估学习水平，快速定位薄弱环节',
        totalScore: 280,
        subject: '化学',
        questionCount: 40,
        distribution: {
          easy: {
            count: 20,
            scoreRange: [4, 6] as [number, number],
            percentage: 0.43,
          },
          medium: {
            count: 16,
            scoreRange: [6, 10] as [number, number],
            percentage: 0.46,
          },
          hard: {
            count: 4,
            scoreRange: [8, 15] as [number, number],
            percentage: 0.11,
          },
        },
        timeLimit: 120,
      },
      {
        id: 'geography-40-full',
        name: '地理完整测评（40题）',
        description: '40道精选题目，全面覆盖核心知识点，科学评估学习水平，快速定位薄弱环节',
        totalScore: 175,
        subject: '地理',
        questionCount: 40,
        distribution: {
          easy: {
            count: 16,
            scoreRange: [3, 4] as [number, number],
            percentage: 0.32,
          },
          medium: {
            count: 14,
            scoreRange: [4, 5] as [number, number],
            percentage: 0.36,
          },
          hard: {
            count: 10,
            scoreRange: [5, 6] as [number, number],
            percentage: 0.32,
          },
        },
        timeLimit: 120,
      },
      {
        id: 'english-40-full',
        name: '英语完整测评（40题）',
        description: '40道精选题目，全面覆盖核心知识点，科学评估学习水平，快速定位薄弱环节',
        totalScore: 80,
        subject: '英语',
        questionCount: 40,
        distribution: {
          easy: {
            count: 16,
            scoreRange: [1, 2] as [number, number],
            percentage: 0.4,
          },
          medium: {
            count: 14,
            scoreRange: [1.5, 3] as [number, number],
            percentage: 0.35,
          },
          hard: {
            count: 10,
            scoreRange: [2, 5] as [number, number],
            percentage: 0.25,
          },
        },
        timeLimit: 120,
      },
    ];
  }

  /**
   * 获取旧版60/90/120档位模式配置
   * 这些模式基于目标总分和实际题目分值
   */
  private getLegacyModes() {
    return [
      {
        id: '60',
        name: '基础练习（60分）',
        description: '以基础题为主，适合成绩较低的学生巩固基础知识',
        totalScore: 55,  // 调整为55分以适应各科目的实际分值
        subject: '通用',
        questionCount: 12,
        distribution: {
          easy: { count: 6, scoreRange: [4, 5] as [number, number], percentage: 0.5 },
          medium: { count: 5, scoreRange: [5, 5] as [number, number], percentage: 0.35 },
          hard: { count: 1, scoreRange: [6, 16] as [number, number], percentage: 0.15 },
        },
      },
      {
        id: '90',
        name: '标准练习（90分）',
        description: '难度适中，适合成绩中等的学生提升能力',
        totalScore: 85,  // 调整为85分以适应各科目的实际分值
        subject: '通用',
        questionCount: 18,
        distribution: {
          easy: { count: 7, scoreRange: [4, 5] as [number, number], percentage: 0.4 },
          medium: { count: 8, scoreRange: [5, 5] as [number, number], percentage: 0.45 },
          hard: { count: 3, scoreRange: [6, 16] as [number, number], percentage: 0.15 },
        },
      },
      {
        id: '120',
        name: '冲刺练习（120分）',
        description: '高难度题目为主，适合成绩较高的学生冲刺高分',
        totalScore: 115,  // 调整为115分以适应各科目的实际分值
        subject: '通用',
        questionCount: 24,
        distribution: {
          easy: { count: 6, scoreRange: [4, 5] as [number, number], percentage: 0.25 },
          medium: { count: 12, scoreRange: [5, 5] as [number, number], percentage: 0.5 },
          hard: { count: 6, scoreRange: [6, 16] as [number, number], percentage: 0.25 },
        },
      },
    ];
  }

  private getSubject150Modes() {
    return [
      {
        id: 'math-150-standard',
        name: '数学标准测试（150分）',
        description: '包含选择题、填空题和解答题，覆盖所有高中数学知识点',
        totalScore: 150,
        subject: '数学',
        questionCount: 22,
        distribution: {
          easy: { count: 8, scoreRange: [4, 5] as [number, number], percentage: 0.4 },
          medium: { count: 10, scoreRange: [5, 10] as [number, number], percentage: 0.35 },
          hard: { count: 4, scoreRange: [10, 17] as [number, number], percentage: 0.25 },
        },
      },
    ];
  }

  private getSubject100Modes() {
    return [
      {
        id: 'physics-100-standard',
        name: '物理标准测试（100分）',
        description: '包含选择题、实验题和计算题，覆盖力热光电等模块',
        totalScore: 100,
        subject: '物理',
        questionCount: 15,
        distribution: {
          easy: { count: 5, scoreRange: [4, 6] as [number, number], percentage: 0.4 },
          medium: { count: 7, scoreRange: [6, 8] as [number, number], percentage: 0.35 },
          hard: { count: 3, scoreRange: [8, 15] as [number, number], percentage: 0.25 },
        },
      },
      {
        id: 'chemistry-100-standard',
        name: '化学标准测试（100分）',
        description: '包含选择题、实验题和推断题，覆盖所有化学模块',
        totalScore: 100,
        subject: '化学',
        questionCount: 14,
        distribution: {
          easy: { count: 5, scoreRange: [4, 6] as [number, number], percentage: 0.4 },
          medium: { count: 6, scoreRange: [6, 10] as [number, number], percentage: 0.35 },
          hard: { count: 3, scoreRange: [8, 15] as [number, number], percentage: 0.25 },
        },
      },
      {
        id: 'geography-100-standard',
        name: '地理标准测试（100分）',
        description: '包含选择题和综合题，覆盖自然地理、人文地理、区域地理等模块',
        totalScore: 100,
        subject: '地理',
        questionCount: 25,
        distribution: {
          easy: { count: 11, scoreRange: [3, 4] as [number, number], percentage: 0.4 },
          medium: { count: 10, scoreRange: [4, 6] as [number, number], percentage: 0.35 },
          hard: { count: 4, scoreRange: [6, 12] as [number, number], percentage: 0.25 },
        },
      },
    ];
  }

  private getPracticeModes() {
    return [
      {
        id: 'practice-standard',
        name: '标准练习',
        description: '难度均衡的练习模式',
        totalScore: 100,
        subject: '通用',
        questionCount: 30,
        distribution: {
          easy: { count: 12, scoreRange: [2, 4] as [number, number], percentage: 0.4 },
          medium: { count: 12, scoreRange: [3, 6] as [number, number], percentage: 0.4 },
          hard: { count: 6, scoreRange: [5, 8] as [number, number], percentage: 0.2 },
        },
      },
    ];
  }
}

export const intelligentQuestionAllocator = new IntelligentQuestionAllocator();
