/**
 * 学习计划生成器
 * 根据评测结果和高考剩余天数生成个性化学习计划
 */

interface QuestionAnswer {
  category: string;
  difficulty: string;
  isCorrect: boolean;
  score: number;
  earnedScore: number;
}

interface AssessmentResult {
  totalScore: number;
  earnedScore: number;
  correctRate: number;
  weakCategories: string[];
  strongCategories: string[];
  answers: QuestionAnswer[];
}

export interface StudyStage {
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

export interface StudyPlanData {
  assessmentId: string;
  daysToGaokao: number;
  totalStages: number;
  currentStage: number;
  stages: StudyStage[];
  summary: {
    totalPoints: number;
    currentLevel: string;
    targetLevel: string;
    estimatedImprovement: number;
    keyRecommendations: string[];
  };
  subject: string;
}

export class StudyPlanGenerator {
  // 各科目知识点难度映射
  private subjectConfigs: Record<string, {
    categoryDifficulty: Record<string, 'easy' | 'medium' | 'hard'>;
    categoryWeights: Record<string, number>;
    subCategories: Record<string, string[]>;
    totalPoints: number;
  }> = {
    '数学': {
      categoryDifficulty: {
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
      categoryWeights: {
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
      subCategories: {
        '集合与逻辑': ['集合的含义与表示', '集合间的基本关系', '集合的运算', '韦恩图表示'],
        '复数': ['复数的概念', '复数的几何意义', '复数的四则运算', '复数方程'],
        '不等式': ['不等式的性质', '一元二次不等式', '线性规划', '基本不等式'],
        '平面向量': ['向量的概念与运算', '向量的数量积', '向量的应用'],
        '三角函数': ['三角函数的概念', '三角函数的图像与性质', '和差角公式', '解三角形'],
        '数列': ['等差数列', '等比数列', '数列求和', '数列的应用'],
        '概率与统计': ['概率计算', '随机变量', '统计图表', '回归分析'],
        '函数与导数': ['函数的概念与性质', '导数的计算', '导数的应用', '函数模型'],
        '立体几何': ['空间几何体', '点线面位置关系', '空间向量', '立体几何应用'],
        '解析几何': ['直线与圆', '椭圆', '双曲线', '抛物线'],
      },
      totalPoints: 150,
    },
    '物理': {
      categoryDifficulty: {
        '运动学': 'easy',
        '热学': 'easy',
        '机械振动与机械波': 'medium',
        '光学': 'medium',
        '原子物理': 'medium',
        '力学': 'medium',
        '电磁学': 'hard',
        '圆周运动与万有引力': 'hard',
      },
      categoryWeights: {
        '力学': 30,
        '电磁学': 25,
        '运动学': 15,
        '圆周运动与万有引力': 15,
        '机械振动与机械波': 8,
        '光学': 5,
        '热学': 4,
        '原子物理': 3,
      },
      subCategories: {
        '运动学': ['参考系', '位移、速度、加速度', '匀变速直线运动', '运动图像'],
        '力学': ['力的合成与分解', '牛顿运动定律', '动量守恒', '功和能'],
        '圆周运动与万有引力': ['圆周运动', '万有引力定律', '天体运动'],
        '机械振动与机械波': ['简谐运动', '机械波', '波的图像'],
        '热学': ['分子动理论', '热力学定律', '理想气体状态方程'],
        '电磁学': ['静电场', '恒定电流', '磁场', '电磁感应'],
        '光学': ['光的反射与折射', '光的干涉与衍射', '光的波粒二象性'],
        '原子物理': ['原子结构', '原子核', '核反应', '量子物理基础'],
      },
      totalPoints: 110,
    },
    '化学': {
      categoryDifficulty: {
        '物质的量与化学计量': 'easy',
        '元素化合物': 'medium',
        '化学实验基础': 'medium',
        '化学反应与能量': 'medium',
        '化学反应速率与化学平衡': 'hard',
        '电解质溶液': 'hard',
        '电化学基础': 'hard',
        '元素周期律': 'medium',
      },
      categoryWeights: {
        '化学反应与能量': 20,
        '化学反应速率与化学平衡': 18,
        '电解质溶液': 15,
        '电化学基础': 12,
        '元素化合物': 15,
        '元素周期律': 10,
        '物质的量与化学计量': 5,
        '化学实验基础': 5,
      },
      subCategories: {
        '物质的量与化学计量': ['物质的量', '摩尔质量', '气体摩尔体积', '物质的量浓度'],
        '元素化合物': ['金属及其化合物', '非金属及其化合物', '常见无机物'],
        '化学反应与能量': ['焓变', '热化学方程式', '盖斯定律'],
        '化学反应速率与化学平衡': ['反应速率', '化学平衡', '平衡移动'],
        '电解质溶液': ['弱电解质电离', '水的电离', '盐类水解', '离子浓度比较'],
        '电化学基础': ['原电池', '电解池', '金属腐蚀与防护'],
        '元素周期律': ['元素周期表', '元素性质递变规律'],
        '化学实验基础': ['实验基本操作', '物质的分离提纯', '实验设计与评价'],
      },
      totalPoints: 100,
    },
    '英语': {
      categoryDifficulty: {
        '词汇与语法': 'easy',
        '听力理解': 'medium',
        '完形填空': 'medium',
        '阅读理解': 'medium',
        '书面表达': 'hard',
        '短文改错': 'medium',
      },
      categoryWeights: {
        '阅读理解': 30,
        '书面表达': 25,
        '听力理解': 20,
        '完形填空': 15,
        '词汇与语法': 5,
        '短文改错': 5,
      },
      subCategories: {
        '词汇与语法': ['词汇积累', '时态语态', '从句', '非谓语动词'],
        '听力理解': ['短对话', '长对话', '独白'],
        '完形填空': ['词汇辨析', '上下文理解', '逻辑推理'],
        '阅读理解': ['细节理解', '推理判断', '主旨大意', '词义猜测'],
        '书面表达': ['应用文写作', '读后续写', '概要写作'],
        '短文改错': ['词法错误', '句法错误', '逻辑错误'],
      },
      totalPoints: 150,
    },
  };

  /**
   * 生成学习计划
   */
  generate(
    assessmentResult: AssessmentResult,
    assessmentId: string,
    daysToGaokao: number,
    subject: string = '数学'
  ): StudyPlanData {
    // 获取科目配置
    const config = this.subjectConfigs[subject] || this.subjectConfigs['数学'];

    // 1. 分析学生水平
    const studentLevel = this.analyzeStudentLevel(assessmentResult.correctRate, assessmentResult.earnedScore);

    // 2. 确定学习重点
    const learningPriorities = this.determineLearningPriorities(
      assessmentResult.answers,
      assessmentResult.weakCategories,
      assessmentResult.strongCategories,
      studentLevel,
      config
    );

    // 3. 划分学习阶段
    const stages = this.createStages(
      daysToGaokao,
      learningPriorities,
      studentLevel,
      config
    );

    // 4. 生成总结和建议
    const summary = this.generateSummary(
      assessmentResult,
      studentLevel,
      stages,
      config
    );

    return {
      assessmentId,
      daysToGaokao,
      totalStages: stages.length,
      currentStage: 1,
      stages,
      summary,
      subject,
    };
  }

  /**
   * 分析学生水平
   */
  private analyzeStudentLevel(correctRate: number, earnedScore: number): string {
    if (correctRate >= 0.8 || earnedScore >= 100) return '优秀';
    if (correctRate >= 0.6 || earnedScore >= 80) return '良好';
    if (correctRate >= 0.4 || earnedScore >= 60) return '中等';
    if (correctRate >= 0.2 || earnedScore >= 40) return '及格';
    return '薄弱';
  }

  /**
   * 确定学习优先级
   */
  private determineLearningPriorities(
    answers: QuestionAnswer[],
    weakCategories: string[],
    strongCategories: string[],
    studentLevel: string,
    config: any
  ): Array<{ category: string; priority: number; reason: string }> {
    const priorities: Array<{ category: string; priority: number; reason: string }> = [];

    // 按知识点统计正确率
    const categoryStats = new Map<string, { total: number; correct: number }>();
    answers.forEach(answer => {
      if (!categoryStats.has(answer.category)) {
        categoryStats.set(answer.category, { total: 0, correct: 0 });
      }
      const stats = categoryStats.get(answer.category)!;
      stats.total++;
      if (answer.isCorrect) stats.correct++;
    });

    // 为每个知识点计算优先级
    categoryStats.forEach((stats, category) => {
      const correctRate = stats.correct / stats.total;
      const difficulty = config.categoryDifficulty[category] || 'medium';
      const weight = config.categoryWeights[category] || 5;

      let priority = 0;
      let reason = '';

      // 高优先级：答错率高且分值大的知识点
      if (correctRate < 0.4 && weight >= 10) {
        priority = 100;
        reason = '高频考点，掌握度低，急需提升';
      }
      // 中高优先级：答错率较高的知识点
      else if (correctRate < 0.6 && weight >= 8) {
        priority = 80;
        reason = '重要考点，需要加强练习';
      }
      // 中等优先级：答错率中等的知识点
      else if (correctRate < 0.7) {
        priority = 60;
        reason = '基础不够扎实，需要巩固';
      }
      // 低优先级：已掌握的知识点
      else if (correctRate >= 0.8) {
        priority = 10;
        reason = '已掌握，可减少投入';
      }

      // 根据学生水平调整优先级
      if (studentLevel === '薄弱' || studentLevel === '及格') {
        // 薄弱学生优先学习简单知识点
        if (difficulty === 'easy' && correctRate < 0.6) {
          priority += 20;
          reason = '基础题型，容易得分';
        }
        // 排除极难知识点
        if (difficulty === 'hard') {
          priority = Math.max(priority - 30, 0);
          reason = '超出当前能力范围，暂不学习';
        }
      } else if (studentLevel === '优秀') {
        // 优秀学生重点攻克难题
        if (difficulty === 'hard' && correctRate < 0.7) {
          priority += 30;
          reason = '冲击高分，重点突破';
        }
      }

      // 排除已完全掌握的知识点
      if (correctRate >= 0.9) {
        priority = 0;
        reason = '已完全掌握，无需再学';
      }

      priorities.push({ category, priority, reason });
    });

    // 按优先级排序
    return priorities
      .filter(p => p.priority > 0)
      .sort((a, b) => b.priority - a.priority);
  }

  /**
   * 创建学习阶段
   */
  private createStages(
    daysToGaokao: number,
    priorities: Array<{ category: string; priority: number; reason: string }>,
    studentLevel: string,
    config: any
  ): StudyStage[] {
    const stages: StudyStage[] = [];

    // 根据剩余天数划分阶段
    if (daysToGaokao <= 30) {
      // 紧急冲刺期：1个阶段
      stages.push(this.createStage(1, daysToGaokao, priorities.slice(0, 3), '冲刺阶段', 'high'));
    } else if (daysToGaokao <= 60) {
      // 短期提升期：2个阶段
      const stage1Days = Math.floor(daysToGaokao * 0.6);
      const stage2Days = daysToGaokao - stage1Days;
      stages.push(this.createStage(1, stage1Days, priorities.slice(0, 4), '巩固基础', 'high'));
      stages.push(this.createStage(2, stage2Days, priorities.slice(4, 8), '强化提升', 'medium'));
    } else if (daysToGaokao <= 120) {
      // 中期规划期：3个阶段
      const stage1Days = Math.floor(daysToGaokao * 0.4);
      const stage2Days = Math.floor(daysToGaokao * 0.35);
      const stage3Days = daysToGaokao - stage1Days - stage2Days;
      stages.push(this.createStage(1, stage1Days, priorities.slice(0, 3), '夯实基础', 'high'));
      stages.push(this.createStage(2, stage2Days, priorities.slice(3, 7), '重点突破', 'high'));
      stages.push(this.createStage(3, stage3Days, priorities.slice(7, 10), '综合提升', 'medium'));
    } else {
      // 长期规划期：4个阶段
      const stage1Days = Math.floor(daysToGaokao * 0.25);
      const stage2Days = Math.floor(daysToGaokao * 0.25);
      const stage3Days = Math.floor(daysToGaokao * 0.25);
      const stage4Days = daysToGaokao - stage1Days - stage2Days - stage3Days;
      stages.push(this.createStage(1, stage1Days, priorities.slice(0, 2), '基础入门', 'high'));
      stages.push(this.createStage(2, stage2Days, priorities.slice(2, 5), '核心巩固', 'high'));
      stages.push(this.createStage(3, stage3Days, priorities.slice(5, 8), '能力提升', 'medium'));
      stages.push(this.createStage(4, stage4Days, priorities.slice(8, 11), '冲刺强化', 'medium'));
    }

    // 计算每个阶段的起止日期
    let currentDate = new Date();
    currentDate.setDate(currentDate.getDate() + 1); // 从明天开始

    stages.forEach((stage, index) => {
      stage.startDate = currentDate.toISOString().split('T')[0];
      currentDate.setDate(currentDate.getDate() + stage.days);
      stage.endDate = currentDate.toISOString().split('T')[0];
    });

    return stages;
  }

  /**
   * 创建单个阶段
   */
  private createStage(
    stageNumber: number,
    days: number,
    priorities: Array<{ category: string; priority: number; reason: string }>,
    stageName: string,
    priority: 'high' | 'medium' | 'low'
  ): StudyStage {
    const categories = priorities.map(p => p.category);

    // 生成每日任务
    const dailyTasks = this.generateDailyTasks(categories, days);

    return {
      stageNumber,
      name: stageName,
      days,
      startDate: '',
      endDate: '',
      categories,
      goals: [
        `掌握 ${categories.join('、')} 等知识点`,
        `完成相关题型练习，正确率达到 70% 以上`,
        `总结错题，形成知识体系`,
      ],
      priority,
      dailyTasks,
    };
  }

  /**
   * 生成每日任务
   */
  private generateDailyTasks(categories: string[], days: number): string[] {
    const tasks: string[] = [];
    const tasksPerCategory = 3;

    categories.forEach(category => {
      tasks.push(`复习 ${category} 基础概念和公式`);
      tasks.push(`完成 ${category} 相关练习题 10-15 道`);
      tasks.push(`整理 ${category} 错题，分析错误原因`);
    });

    tasks.push('每天复盘当日学习内容，标记薄弱点');
    tasks.push('每周进行一次综合测试，检验学习效果');

    return tasks;
  }

  /**
   * 生成总结和建议
   */
  private generateSummary(
    assessmentResult: AssessmentResult,
    studentLevel: string,
    stages: StudyStage[],
    config: any
  ): StudyPlanData['summary'] {
    const totalPoints = config.totalPoints;
    const currentLevel = studentLevel;
    const targetLevel = this.getTargetLevel(studentLevel);
    const estimatedImprovement = this.estimateImprovement(studentLevel, stages.length, totalPoints);

    const keyRecommendations: string[] = [];

    // 根据不同水平给出建议
    if (studentLevel === '薄弱' || studentLevel === '及格') {
      keyRecommendations.push('重点学习基础题型，提高正确率');
      keyRecommendations.push('避免刷难题，专注于简单题和中等题');
      keyRecommendations.push('每天保证至少 2 小时学习时间');
    } else if (studentLevel === '中等' || studentLevel === '良好') {
      keyRecommendations.push('平衡基础题和提高题的练习');
      keyRecommendations.push('加强对薄弱知识点的专项训练');
      keyRecommendations.push('每周进行一次模拟测试');
    } else {
      keyRecommendations.push('重点攻克压轴题和高难度题型');
      keyRecommendations.push('总结解题技巧和方法');
      keyRecommendations.push('保持每日练习，维持手感');
    }

    keyRecommendations.push('坚持错题整理和复盘');
    keyRecommendations.push('合理安排休息时间，保持良好状态');

    return {
      totalPoints,
      currentLevel,
      targetLevel,
      estimatedImprovement,
      keyRecommendations,
    };
  }

  /**
   * 获取目标水平
   */
  private getTargetLevel(currentLevel: string): string {
    const levelMap: Record<string, string> = {
      '薄弱': '及格',
      '及格': '中等',
      '中等': '良好',
      '良好': '优秀',
      '优秀': '顶尖',
    };
    return levelMap[currentLevel] || '优秀';
  }

  /**
   * 估算提升分数
   */
  private estimateImprovement(studentLevel: string, stages: number, totalPoints: number): number {
    const baseImprovements: Record<string, number> = {
      '薄弱': 0.2,
      '及格': 0.15,
      '中等': 0.12,
      '良好': 0.08,
      '优秀': 0.05,
    };
    const stageBonus = stages * 0.02;
    return Math.round(totalPoints * (baseImprovements[studentLevel] || 0.15 + stageBonus));
  }
}

export const studyPlanGenerator = new StudyPlanGenerator();
