/**
 * 评测模式配置
 * 150分/100分体系：语数外150分，其他科目100分
 */

export interface AssessmentMode {
  id: string;
  name: string;
  description: string;
  totalScore: number;
  subject: string;
  questionCount: number;
  distribution: DifficultyDistribution;
  timeLimit?: number; // 分钟
}

export interface DifficultyDistribution {
  easy: {
    count: number;
    scoreRange: [number, number]; // [最小分值, 最大分值]
    percentage: number;
  };
  medium: {
    count: number;
    scoreRange: [number, number];
    percentage: number;
  };
  hard: {
    count: number;
    scoreRange: [number, number];
    percentage: number;
  };
}

/**
 * 语数外科目（满分150分）
 * 参考新高考全国卷：选择题+填空题+解答题
 */
export const SUBJECT_150_MODES: AssessmentMode[] = [
  // 数学 150分
  {
    id: 'math-150-standard',
    name: '数学标准测试（150分）',
    description: '包含选择题、填空题和解答题，覆盖所有高中数学知识点',
    totalScore: 150,
    subject: '数学',
    questionCount: 22,
    distribution: {
      easy: {
        count: 8,   // 选择题前8道（基础）
        scoreRange: [4, 5],
        percentage: 0.4, // 60分
      },
      medium: {
        count: 10,  // 选择题后4道+填空题3道+解答题前3道
        scoreRange: [5, 10],
        percentage: 0.35, // 52.5分
      },
      hard: {
        count: 4,   // 填空题1道+解答题后3道（压轴）
        scoreRange: [10, 17],
        percentage: 0.25, // 37.5分
      },
    },
    timeLimit: 120,
  },
  // 语文 150分
  {
    id: 'chinese-150-standard',
    name: '语文标准测试（150分）',
    description: '包含选择题和主观题，覆盖阅读理解、古诗文、写作等',
    totalScore: 150,
    subject: '语文',
    questionCount: 22,
    distribution: {
      easy: {
        count: 10,  // 基础选择题
        scoreRange: [3, 5],
        percentage: 0.3, // 45分
      },
      medium: {
        count: 8,   // 阅读理解、古诗文
        scoreRange: [6, 10],
        percentage: 0.4, // 60分
      },
      hard: {
        count: 4,   // 难度较高的阅读和作文
        scoreRange: [10, 60], // 作文60分
        percentage: 0.3, // 45分
      },
    },
    timeLimit: 150,
  },
  // 英语 150分
  {
    id: 'english-150-standard',
    name: '英语标准测试（150分）',
    description: '包含听力、阅读、完形、语法填空和写作',
    totalScore: 150,
    subject: '英语',
    questionCount: 75, // 英语题目数量多但分值小
    distribution: {
      easy: {
        count: 40,  // 听力、基础阅读、语法
        scoreRange: [1, 2],
        percentage: 0.45, // 67.5分
      },
      medium: {
        count: 25,  // 中等阅读、完形填空
        scoreRange: [1.5, 3],
        percentage: 0.35, // 52.5分
      },
      hard: {
        count: 10,  // 高难度阅读和写作
        scoreRange: [2, 25], // 写作25分
        percentage: 0.2, // 30分
      },
    },
    timeLimit: 120,
  },
];

/**
 * 理科科目（满分100分）
 * 参考新高考全国卷：选择题+实验题+解答题
 */
export const SUBJECT_100_MODES: AssessmentMode[] = [
  // 物理 100分
  {
    id: 'physics-100-standard',
    name: '物理标准测试（100分）',
    description: '包含选择题、实验题和计算题，覆盖力热光电等模块',
    totalScore: 100,
    subject: '物理',
    questionCount: 15,
    distribution: {
      easy: {
        count: 5,   // 选择题前5道（基础概念）
        scoreRange: [4, 6],
        percentage: 0.4, // 40分
      },
      medium: {
        count: 7,   // 选择题后3道+实验题+计算题前3道
        scoreRange: [6, 8],
        percentage: 0.35, // 35分
      },
      hard: {
        count: 3,   // 计算题后2道（压轴）
        scoreRange: [8, 15],
        percentage: 0.25, // 25分
      },
    },
    timeLimit: 90,
  },
  // 化学 100分
  {
    id: 'chemistry-100-standard',
    name: '化学标准测试（100分）',
    description: '包含选择题、实验题和推断题，覆盖所有化学模块',
    totalScore: 100,
    subject: '化学',
    questionCount: 14,
    distribution: {
      easy: {
        count: 5,   // 选择题前5道（基础）
        scoreRange: [4, 6],
        percentage: 0.4, // 40分
      },
      medium: {
        count: 6,   // 选择题后2道+实验题+推断题
        scoreRange: [6, 10],
        percentage: 0.35, // 35分
      },
      hard: {
        count: 3,   // 推断题+计算题（压轴）
        scoreRange: [8, 15],
        percentage: 0.25, // 25分
      },
    },
    timeLimit: 90,
  },
  // 地理 100分
  {
    id: 'geography-100-standard',
    name: '地理标准测试（100分）',
    description: '包含选择题和综合题，覆盖自然地理、人文地理、区域地理等模块',
    totalScore: 100,
    subject: '地理',
    questionCount: 25,
    distribution: {
      easy: {
        count: 11,  // 选择题前11道（基础）
        scoreRange: [3, 4],
        percentage: 0.4, // 40分
      },
      medium: {
        count: 10,  // 选择题后4道+综合题前6道
        scoreRange: [4, 6],
        percentage: 0.35, // 35分
      },
      hard: {
        count: 4,   // 综合题后4道（压轴）
        scoreRange: [6, 12],
        percentage: 0.25, // 25分
      },
    },
    timeLimit: 90,
  },
];

/**
 * 练习模式（简化的题目数量）
 */
export const PRACTICE_MODES: AssessmentMode[] = [
  {
    id: 'practice-easy',
    name: '基础练习',
    description: '以基础题为主，适合巩固知识点',
    totalScore: 100,
    subject: '通用',
    questionCount: 30,
    distribution: {
      easy: { count: 20, scoreRange: [2, 4], percentage: 0.7 },
      medium: { count: 8, scoreRange: [3, 5], percentage: 0.25 },
      hard: { count: 2, scoreRange: [5, 8], percentage: 0.05 },
    },
    timeLimit: 45,
  },
  {
    id: 'practice-standard',
    name: '标准练习',
    description: '难度均衡的练习模式',
    totalScore: 100,
    subject: '通用',
    questionCount: 30,
    distribution: {
      easy: { count: 12, scoreRange: [2, 4], percentage: 0.4 },
      medium: { count: 12, scoreRange: [3, 6], percentage: 0.4 },
      hard: { count: 6, scoreRange: [5, 8], percentage: 0.2 },
    },
    timeLimit: 60,
  },
  {
    id: 'practice-hard',
    name: '提升练习',
    description: '以中难题为主，适合冲刺高分',
    totalScore: 100,
    subject: '通用',
    questionCount: 30,
    distribution: {
      easy: { count: 6, scoreRange: [2, 3], percentage: 0.2 },
      medium: { count: 15, scoreRange: [4, 6], percentage: 0.5 },
      hard: { count: 9, scoreRange: [6, 10], percentage: 0.3 },
    },
    timeLimit: 90,
  },
];

/**
 * 40题标准评测模式（完整评测）
 * 适用于所有科目的完整测评，全面覆盖知识点
 */
export const FULL_ASSESSMENT_MODE: AssessmentMode = {
  id: 'full-assessment-40',
  name: '完整测评（40题）',
  description: '40道精选题目，全面覆盖核心知识点，科学评估学习水平，快速定位薄弱环节',
  totalScore: 200,  // 调整为200分以适应实际题目分值
  subject: '通用',
  questionCount: 40,
  distribution: {
    easy: {
      count: 16,  // 40%基础题
      scoreRange: [3, 6],
      percentage: 0.4, // 80分
    },
    medium: {
      count: 14,  // 35%中等题
      scoreRange: [4, 10],
      percentage: 0.35, // 70分
    },
    hard: {
      count: 10,  // 25%难题
      scoreRange: [6, 15],
      percentage: 0.25, // 50分
    },
  },
  timeLimit: 120,
};

/**
 * 根据科目获取标准模式
 */
export function getStandardModeForSubject(subject: string): AssessmentMode | null {
  const is150Subject = ['数学', '语文', '英语'].includes(subject);
  const modes = is150Subject ? SUBJECT_150_MODES : SUBJECT_100_MODES;
  return modes.find(m => m.subject === subject) || null;
}

/**
 * 获取所有可用模式
 */
export function getAllModes(): AssessmentMode[] {
  return [...SUBJECT_150_MODES, ...SUBJECT_100_MODES, ...PRACTICE_MODES, FULL_ASSESSMENT_MODE];
}

/**
 * 根据模式ID获取模式
 */
export function getModeById(id: string): AssessmentMode | null {
  return getAllModes().find(m => m.id === id) || null;
}
