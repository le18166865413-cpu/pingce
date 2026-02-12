/**
 * 题目质量评分系统
 * 对题目进行多维度质量评估
 */

export interface QualityScore {
  totalScore: number; // 总分（0-100）
  contentQuality: number; // 内容质量（0-20）
  difficultyRationality: number; // 难度合理性（0-20）
  scoreRationality: number; // 分值合理性（0-20）
  knowledgeCoverage: number; // 知识点覆盖（0-20）
  answerQuality: number; // 答案质量（0-20）
  issues: string[]; // 发现的问题
  suggestions: string[]; // 改进建议
  grade: 'A' | 'B' | 'C' | 'D' | 'E'; // 综合等级
}

export interface QuestionForScoring {
  id: string;
  subject: string;
  content: string;
  options: string[];
  difficulty: 'easy' | 'medium' | 'hard';
  score: number;
  category: string;
  correctAnswer?: string;
  explanation?: string;
  knowledgePoints?: string[];
}

export class QuestionQualityScorer {
  // 各科目的标准分值范围
  private readonly STANDARD_SCORE_RANGES: Record<string, Record<string, [number, number]>> = {
    '数学': { easy: [4, 5], medium: [5, 10], hard: [10, 17] },
    '物理': { easy: [4, 6], medium: [6, 8], hard: [8, 15] },
    '化学': { easy: [4, 6], medium: [6, 10], hard: [8, 15] },
    '英语': { easy: [1, 2], medium: [1.5, 3], hard: [2, 25] },
    '语文': { easy: [3, 5], medium: [6, 10], hard: [10, 60] },
  };

  /**
   * 评分主函数
   */
  score(question: QuestionForScoring): QualityScore {
    const issues: string[] = [];
    const suggestions: string[] = [];

    // 1. 内容质量评分（0-20分）
    const contentQuality = this.scoreContentQuality(question, issues, suggestions);

    // 2. 难度合理性评分（0-20分）
    const difficultyRationality = this.scoreDifficultyRationality(question, issues, suggestions);

    // 3. 分值合理性评分（0-20分）
    const scoreRationality = this.scoreScoreRationality(question, issues, suggestions);

    // 4. 知识点覆盖评分（0-20分）
    const knowledgeCoverage = this.scoreKnowledgeCoverage(question, issues, suggestions);

    // 5. 答案质量评分（0-20分）
    const answerQuality = this.scoreAnswerQuality(question, issues, suggestions);

    // 计算总分
    const totalScore = contentQuality + difficultyRationality + scoreRationality + knowledgeCoverage + answerQuality;

    // 确定等级
    const grade = this.determineGrade(totalScore);

    return {
      totalScore,
      contentQuality,
      difficultyRationality,
      scoreRationality,
      knowledgeCoverage,
      answerQuality,
      issues,
      suggestions,
      grade,
    };
  }

  /**
   * 内容质量评分
   */
  private scoreContentQuality(question: QuestionForScoring, issues: string[], suggestions: string[]): number {
    let score = 20;

    // 检查题目内容
    if (!question.content || question.content.trim().length < 10) {
      score -= 10;
      issues.push('题目内容过短或为空');
    }

    // 检查题目长度
    if (question.content.length > 500) {
      score -= 2;
      issues.push('题目内容过长，建议精简');
      suggestions.push('题目长度应控制在300字以内');
    }

    // 检查题目完整性
    if (!question.content.includes('？') && !question.content.includes('?') && !question.content.includes('（）') && !question.content.includes('( )')) {
      score -= 5;
      issues.push('题目缺少问题表述');
    }

    // 检查是否有图片
    if (!question.options || question.options.length === 0) {
      score -= 10;
      issues.push('缺少选项设置');
    }

    // 检查选项质量
    if (question.options.length > 0) {
      const optionLengths = question.options.map(opt => opt.length);
      const avgLength = optionLengths.reduce((a, b) => a + b, 0) / optionLengths.length;

      if (avgLength < 3) {
        score -= 3;
        issues.push('选项过短，不够明确');
      }

      // 检查选项是否有重复
      const uniqueOptions = new Set(question.options.map(opt => opt.trim()));
      if (uniqueOptions.size < question.options.length) {
        score -= 10;
        issues.push('存在重复选项');
      }
    }

    return Math.max(0, score);
  }

  /**
   * 难度合理性评分
   */
  private scoreDifficultyRationality(question: QuestionForScoring, issues: string[], suggestions: string[]): number {
    let score = 20;

    // 基础检查：难度标记必须存在
    if (!['easy', 'medium', 'hard'].includes(question.difficulty)) {
      score -= 10;
      issues.push('难度标记无效');
      suggestions.push('难度必须是 easy、medium 或 hard');
      return Math.max(0, score);
    }

    // 根据难度判断题目复杂度
    const contentComplexity = this.assessContentComplexity(question.content, question.options);

    // Easy题目应该是基础概念或简单计算
    if (question.difficulty === 'easy') {
      if (contentComplexity > 3) {
        score -= 5;
        issues.push('Easy题目复杂度过高');
        suggestions.push('Easy题目应为基础概念或简单应用');
      }
    }

    // Medium题目应该需要一定推理
    if (question.difficulty === 'medium') {
      if (contentComplexity < 2) {
        score -= 5;
        issues.push('Medium题目复杂度过低');
        suggestions.push('Medium题目应包含一定推理或综合运用');
      }
    }

    // Hard题目应该有较高复杂度
    if (question.difficulty === 'hard') {
      if (contentComplexity < 4) {
        score -= 5;
        issues.push('Hard题目复杂度不足');
        suggestions.push('Hard题目应包含深度分析或多步推理');
      }
    }

    return Math.max(0, score);
  }

  /**
   * 分值合理性评分
   */
  private scoreScoreRationality(question: QuestionForScoring, issues: string[], suggestions: string[]): number {
    let score = 20;

    const subjectRanges = this.STANDARD_SCORE_RANGES[question.subject];
    if (!subjectRanges) {
      score -= 10;
      issues.push('未找到该科目的标准分值范围');
      return Math.max(0, score);
    }

    const [minScore, maxScore] = subjectRanges[question.difficulty];
    const currentScore = question.score;

    // 检查分值是否在合理范围内
    if (currentScore < minScore) {
      score -= 8;
      issues.push(`分值过低（当前${currentScore}，建议${minScore}-${maxScore}）`);
      suggestions.push(`建议将分值调整到${minScore}-${maxScore}之间`);
    } else if (currentScore > maxScore) {
      score -= 5;
      issues.push(`分值过高（当前${currentScore}，建议${minScore}-${maxScore}）`);
      suggestions.push(`建议将分值调整到${minScore}-${maxScore}之间`);
    }

    // 检查分值是否为0.5的倍数
    if (currentScore * 2 !== Math.floor(currentScore * 2)) {
      score -= 2;
      issues.push('分值不是0.5的倍数，不利于评分');
      suggestions.push('建议分值设为0.5的倍数');
    }

    return Math.max(0, score);
  }

  /**
   * 知识点覆盖评分
   */
  private scoreKnowledgeCoverage(question: QuestionForScoring, issues: string[], suggestions: string[]): number {
    let score = 20;

    // 检查是否有知识点标记
    if (!question.category || question.category.trim().length === 0) {
      score -= 10;
      issues.push('缺少知识点分类');
      suggestions.push('请为题目添加知识点分类');
    }

    // 检查知识点是否合理
    const validCategories = {
      '数学': ['函数与导数', '立体几何', '解析几何', '数列', '三角函数', '概率与统计', '集合与逻辑', '复数', '不等式', '平面向量'],
      '物理': ['运动学', '力学', '圆周运动与万有引力', '机械振动与机械波', '热学', '电磁学', '光学', '原子物理'],
      '化学': ['物质的量与化学计量', '化学反应与能量', '化学反应速率与化学平衡', '电解质溶液', '电化学基础', '元素周期律', '元素化合物', '化学实验基础'],
      '英语': ['词汇与语法', '阅读理解', '完形填空', '书面表达', '听力理解', '短文改错'],
    };

    const subjectCategories = validCategories[question.subject as keyof typeof validCategories];
    if (subjectCategories && !subjectCategories.includes(question.category)) {
      score -= 5;
      issues.push(`知识点分类不属于标准列表`);
      suggestions.push(`建议使用标准知识点分类: ${subjectCategories.join('、')}`);
    }

    return Math.max(0, score);
  }

  /**
   * 答案质量评分
   */
  private scoreAnswerQuality(question: QuestionForScoring, issues: string[], suggestions: string[]): number {
    let score = 20;

    // 检查是否有正确答案
    if (!question.correctAnswer) {
      score -= 10;
      issues.push('缺少正确答案');
      suggestions.push('请添加正确答案标记');
    }

    // 检查正确答案格式
    if (question.correctAnswer && !['A', 'B', 'C', 'D'].includes(question.correctAnswer.toUpperCase())) {
      score -= 5;
      issues.push('正确答案格式不正确，应为A、B、C或D');
    }

    // 检查是否有解析
    if (!question.explanation || question.explanation.trim().length < 10) {
      score -= 5;
      issues.push('缺少或解析过短');
      suggestions.push('建议添加详细的解析说明');
    }

    // 检查选项数量
    if (question.options.length !== 4) {
      score -= 5;
      issues.push('选择题应有4个选项');
      suggestions.push('请确保选择题有4个完整选项');
    }

    return Math.max(0, score);
  }

  /**
   * 评估内容复杂度（1-5分）
   */
  private assessContentComplexity(content: string, options: string[]): number {
    let complexity = 1;

    // 根据内容长度
    if (content.length > 200) complexity += 1;
    if (content.length > 400) complexity += 1;

    // 根据关键词
    const complexKeywords = ['证明', '推导', '综合', '分析', '计算', '讨论', '求解'];
    if (complexKeywords.some(kw => content.includes(kw))) complexity += 1;

    // 根据公式数量（简单判断）
    const formulaPattern = /[a-zA-Z]+\s*[=<>≤≥±]+\s*[^,\s]+/g;
    const formulas = content.match(formulaPattern);
    if (formulas && formulas.length > 1) complexity += 1;
    if (formulas && formulas.length > 3) complexity += 1;

    // 根据选项复杂度
    const avgOptionLength = options.reduce((sum, opt) => sum + opt.length, 0) / options.length;
    if (avgOptionLength > 20) complexity += 1;

    return Math.min(5, complexity);
  }

  /**
   * 确定等级
   */
  private determineGrade(totalScore: number): 'A' | 'B' | 'C' | 'D' | 'E' {
    if (totalScore >= 90) return 'A';
    if (totalScore >= 80) return 'B';
    if (totalScore >= 70) return 'C';
    if (totalScore >= 60) return 'D';
    return 'E';
  }

  /**
   * 批量评分
   */
  batchScore(questions: QuestionForScoring[]): QualityScore[] {
    return questions.map(q => this.score(q));
  }
}

export const questionQualityScorer = new QuestionQualityScorer();
