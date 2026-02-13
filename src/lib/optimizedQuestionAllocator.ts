/**
 * 优化的智能题目分配器 - 提升准确率版本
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

export class OptimizedQuestionAllocator {
  private readonly MAX_ITERATIONS = 100; // 最大迭代次数
  private readonly SCORE_TOLERANCE = 20; // 允许的误差（放宽到20分以容纳地理等科目的分值差异）

  /**
   * 智能分配题目（优化版本）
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

    // 按难度分组
    const easyQuestions = questions.filter(q => q.difficulty === 'easy');
    const mediumQuestions = questions.filter(q => q.difficulty === 'medium');
    const hardQuestions = questions.filter(q => q.difficulty === 'hard');

    // 计算目标分值分布
    const targetEasyScore = targetScore * assessmentMode.distribution.easy.percentage;
    const targetMediumScore = targetScore * assessmentMode.distribution.medium.percentage;
    const targetHardScore = targetScore * assessmentMode.distribution.hard.percentage;

    // 使用贪心算法选择题目
    const selectedEasy = this.selectQuestionsWithTargetScore(
      easyQuestions,
      targetEasyScore,
      assessmentMode.distribution.easy.scoreRange,
      assessmentMode.distribution.easy.count
    );

    const selectedMedium = this.selectQuestionsWithTargetScore(
      mediumQuestions,
      targetMediumScore,
      assessmentMode.distribution.medium.scoreRange,
      assessmentMode.distribution.medium.count
    );

    const selectedHard = this.selectQuestionsWithTargetScore(
      hardQuestions,
      targetHardScore,
      assessmentMode.distribution.hard.scoreRange,
      assessmentMode.distribution.hard.count
    );

    const selected = [...selectedEasy, ...selectedMedium, ...selectedHard];
    const totalScore = selected.reduce((sum, q) => sum + parseFloat(q.score), 0);

    // 尝试优化总分
    const optimized = this.optimizeScore(
      selected,
      targetScore,
      selectedEasy,
      selectedMedium,
      selectedHard,
      targetEasyScore,
      targetMediumScore,
      targetHardScore
    );

    // 按题目编号排序
    optimized.sort((a, b) => a.questionNumber - b.questionNumber);

    // 统计分类分布
    const categoryDistribution: Record<string, number> = {};
    optimized.forEach(q => {
      categoryDistribution[q.category] = (categoryDistribution[q.category] || 0) + 1;
    });

    // 计算实际难度分布
    const actualDistribution = {
      easy: {
        count: optimized.filter(q => q.difficulty === 'easy').length,
        score: optimized.filter(q => q.difficulty === 'easy').reduce((sum, q) => sum + parseFloat(q.score), 0),
        targetScore: targetEasyScore,
      },
      medium: {
        count: optimized.filter(q => q.difficulty === 'medium').length,
        score: optimized.filter(q => q.difficulty === 'medium').reduce((sum, q) => sum + parseFloat(q.score), 0),
        targetScore: targetMediumScore,
      },
      hard: {
        count: optimized.filter(q => q.difficulty === 'hard').length,
        score: optimized.filter(q => q.difficulty === 'hard').reduce((sum, q) => sum + parseFloat(q.score), 0),
        targetScore: targetHardScore,
      },
    };

    const finalTotalScore = optimized.reduce((sum, q) => sum + parseFloat(q.score), 0);

    // 检查问题
    this.checkIssues(issues, easyQuestions.length, mediumQuestions.length, hardQuestions.length, assessmentMode);

    return {
      selectedQuestions: optimized,
      totalScore: finalTotalScore,
      targetScore,
      difficultyDistribution: actualDistribution,
      categoryDistribution,
      success: Math.abs(finalTotalScore - targetScore) <= this.SCORE_TOLERANCE,
      issues,
    };
  }

  /**
   * 使用贪心算法选择题目
   */
  private selectQuestionsWithTargetScore(
    questions: Question[],
    targetScore: number,
    scoreRange: [number, number],
    targetQuestionCount?: number  // 新增参数：目标题目数量
  ): Question[] {
    const selected: Question[] = [];
    let currentScore = 0;

    // 复制题目列表，避免修改原数组
    const availableQuestions = [...questions];

    // 如果指定了目标题目数量，优先保证数量
    if (targetQuestionCount) {
      while (selected.length < targetQuestionCount && availableQuestions.length > 0) {
        const remainingScore = targetScore - currentScore;

        // 选择最合适的题目
        const bestQuestion = this.selectBestQuestionGreedy(availableQuestions, remainingScore, scoreRange);

        if (!bestQuestion) break;

        // 移除已选择的题目
        const index = availableQuestions.indexOf(bestQuestion);
        availableQuestions.splice(index, 1);

        selected.push(bestQuestion);
        currentScore += parseFloat(bestQuestion.score);
      }
    } else {
      // 没有指定目标题目数量，使用分数作为目标
      while (currentScore < targetScore * 0.9 && availableQuestions.length > 0) {
        const remainingScore = targetScore - currentScore;

        // 选择最合适的题目
        const bestQuestion = this.selectBestQuestionGreedy(availableQuestions, remainingScore, scoreRange);

        if (!bestQuestion) break;

        // 移除已选择的题目
        const index = availableQuestions.indexOf(bestQuestion);
        availableQuestions.splice(index, 1);

        selected.push(bestQuestion);
        currentScore += parseFloat(bestQuestion.score);
      }
    }

    return selected;
  }

  /**
   * 贪心选择最佳题目
   */
  private selectBestQuestionGreedy(
    questions: Question[],
    remainingScore: number,
    scoreRange: [number, number]
  ): Question | null {
    if (questions.length === 0) return null;

    // 优先选择分值接近剩余需要的题目
    const sorted = [...questions].sort((a, b) => {
      const scoreA = parseFloat(a.score);
      const scoreB = parseFloat(b.score);
      const diffA = Math.abs(scoreA - remainingScore);
      const diffB = Math.abs(scoreB - remainingScore);
      return diffA - diffB;
    });

    // 过滤在合理范围内的题目
    const [minScore, maxScore] = scoreRange;
    const suitableQuestions = sorted.filter(q => {
      const score = parseFloat(q.score);
      return score >= minScore && score <= maxScore;
    });

    // 如果有合适的，返回最接近的
    if (suitableQuestions.length > 0) {
      return suitableQuestions[0];
    }

    // 否则返回所有题目中最接近的
    return sorted[0];
  }

  /**
   * 优化总分
   */
  private optimizeScore(
    questions: Question[],
    targetScore: number,
    easyQuestions: Question[],
    mediumQuestions: Question[],
    hardQuestions: Question[],
    targetEasyScore: number,
    targetMediumScore: number,
    targetHardScore: number
  ): Question[] {
    let currentScore = questions.reduce((sum, q) => sum + parseFloat(q.score), 0);
    let optimized = [...questions];

    // 如果总分达标，直接返回
    if (Math.abs(currentScore - targetScore) <= this.SCORE_TOLERANCE) {
      return optimized;
    }

    const diff = targetScore - currentScore;

    if (diff > 0) {
      // 需要增加分数
      optimized = this.increaseScore(
        optimized,
        easyQuestions,
        mediumQuestions,
        hardQuestions,
        diff,
        targetEasyScore,
        targetMediumScore,
        targetHardScore
      );
    } else {
      // 需要减少分数
      optimized = this.decreaseScore(optimized, -diff);
    }

    return optimized;
  }

  /**
   * 增加分数
   */
  private increaseScore(
    questions: Question[],
    easyQuestions: Question[],
    mediumQuestions: Question[],
    hardQuestions: Question[],
    diff: number,
    targetEasyScore: number,
    targetMediumScore: number,
    targetHardScore: number
  ): Question[] {
    const result = [...questions];
    let currentDiff = diff;

    // 统计当前各难度的分数
    const easyScore = result.filter(q => q.difficulty === 'easy').reduce((sum, q) => sum + parseFloat(q.score), 0);
    const mediumScore = result.filter(q => q.difficulty === 'medium').reduce((sum, q) => sum + parseFloat(q.score), 0);
    const hardScore = result.filter(q => q.difficulty === 'hard').reduce((sum, q) => sum + parseFloat(q.score), 0);

    // 尝试用更高难度的题目替换
    if (easyScore < targetEasyScore && mediumQuestions.length > 0) {
      const added = this.replaceWithHigherDifficulty(result, easyQuestions, mediumQuestions, 'easy', 'medium', currentDiff);
      currentDiff -= added;
    }

    if (mediumScore < targetMediumScore && hardQuestions.length > 0 && currentDiff > 0) {
      const added = this.replaceWithHigherDifficulty(result, mediumQuestions, hardQuestions, 'medium', 'hard', currentDiff);
      currentDiff -= added;
    }

    // 如果还不够，添加新题目
    if (currentDiff > 0) {
      const allQuestions = [...easyQuestions, ...mediumQuestions, ...hardQuestions];
      const availableQuestions = allQuestions.filter(q => !result.includes(q));

      for (const q of availableQuestions) {
        if (currentDiff <= 0) break;
        const score = parseFloat(q.score);
        if (score <= currentDiff + 2) { // 允许稍微超出
          result.push(q);
          currentDiff -= score;
        }
      }
    }

    return result;
  }

  /**
   * 替换为更高难度的题目
   */
  private replaceWithHigherDifficulty(
    questions: Question[],
    lowerQuestions: Question[],
    higherQuestions: Question[],
    lowerDifficulty: string,
    higherDifficulty: string,
    diff: number
  ): number {
    let added = 0;

    const lowerScoreQuestions = questions.filter(q => q.difficulty === lowerDifficulty);
    const availableHigherQuestions = higherQuestions.filter(q => !questions.includes(q));

    for (const lowerQ of lowerScoreQuestions) {
      if (added >= diff) break;

      // 找一个更高难度的题目
      const bestHigher = availableHigherQuestions.find(hq => {
        const lowerScore = parseFloat(lowerQ.score);
        const higherScore = parseFloat(hq.score);
        return higherScore > lowerScore && (higherScore - lowerScore) <= (diff - added + 1);
      });

      if (bestHigher) {
        // 替换
        const index = questions.indexOf(lowerQ);
        questions[index] = bestHigher;
        added += parseFloat(bestHigher.score) - parseFloat(lowerQ.score);
      }
    }

    return added;
  }

  /**
   * 减少分数
   */
  private decreaseScore(questions: Question[], diff: number): Question[] {
    const result = [...questions];

    // 尝试用更低难度的题目替换
    const hardQuestions = result.filter(q => q.difficulty === 'hard');
    const mediumQuestions = result.filter(q => q.difficulty === 'medium');

    for (const hardQ of hardQuestions) {
      if (diff <= 0) break;

      // 找一个更低难度的题目
      const bestMedium = mediumQuestions.find(mq => {
        const hardScore = parseFloat(hardQ.score);
        const mediumScore = parseFloat(mq.score);
        return mediumScore < hardScore && (hardScore - mediumScore) <= diff + 1;
      });

      if (bestMedium) {
        const index = result.indexOf(hardQ);
        result[index] = bestMedium;
        diff -= parseFloat(hardQ.score) - parseFloat(bestMedium.score);
      }
    }

    return result;
  }

  /**
   * 检查问题
   */
  private checkIssues(
    issues: string[],
    easyCount: number,
    mediumCount: number,
    hardCount: number,
    mode: AssessmentMode
  ): void {
    const requiredEasy = Math.ceil(mode.questionCount * mode.distribution.easy.percentage / 2);
    const requiredMedium = Math.ceil(mode.questionCount * mode.distribution.medium.percentage / 2);
    const requiredHard = Math.ceil(mode.questionCount * mode.distribution.hard.percentage / 2);

    if (easyCount < requiredEasy) {
      issues.push(`Easy题目不足（需要${requiredEasy}道，实际${easyCount}道）`);
    }
    if (mediumCount < requiredMedium) {
      issues.push(`Medium题目不足（需要${requiredMedium}道，实际${mediumCount}道）`);
    }
    if (hardCount < requiredHard) {
      issues.push(`Hard题目不足（需要${requiredHard}道，实际${hardCount}道）`);
    }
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
          medium: { count: 7, scoreRange: [6, 10] as [number, number], percentage: 0.35 },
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

export const optimizedQuestionAllocator = new OptimizedQuestionAllocator();
