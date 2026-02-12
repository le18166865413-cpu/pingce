/**
 * 将options统一转换为数组格式
 * 支持两种输入格式：
 * 1. 数组: ["A. 选项内容", "B. 选项内容", "C. 选项内容", "D. 选项内容"]
 * 2. 对象: {"A": "选项内容", "B": "选项内容", "C": "选项内容", "D": "选项内容"}
 */
export function normalizeOptions(options: any): string[] {
  if (!options) return [];

  // 如果已经是数组，直接返回
  if (Array.isArray(options)) {
    return options;
  }

  // 如果是对象，转换为数组
  if (typeof options === 'object' && options !== null) {
    const result: string[] = [];
    ['A', 'B', 'C', 'D'].forEach(letter => {
      if (options[letter] !== undefined) {
        result.push(`${letter}. ${options[letter]}`);
      }
    });
    return result;
  }

  // 其他情况，返回空数组
  return [];
}

/**
 * 规范化题目数据，确保options字段是数组格式
 */
export function normalizeQuestion(question: any): any {
  if (!question) return question;

  return {
    ...question,
    options: normalizeOptions(question.options),
  };
}

/**
 * 批量规范化题目数据
 */
export function normalizeQuestions(questions: any[]): any[] {
  return questions.map(q => normalizeQuestion(q));
}
