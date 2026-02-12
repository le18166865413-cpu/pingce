import { NextRequest, NextResponse } from 'next/server';
import { questionManager } from '@/storage/database';

// 化学知识点体系
const chemistryCategories = [
  '化学反应与能量',
  '化学反应速率与化学平衡',
  '电解质溶液',
  '电化学基础',
  '元素化合物',
  '元素周期律',
  '物质的量与化学计量',
  '化学实验基础',
];

// 化学题目模板（基于知识点）
const chemistryQuestionTemplates = {
  '化学反应与能量': [
    {
      content: '下列反应中，反应热ΔH<0的是（）',
      options: ['A. C(s)+H₂O(g)=CO(g)+H₂(g)', 'B. NH₄Cl(s)=NH₃(g)+HCl(g)', 'C. 2H₂(g)+O₂(g)=2H₂O(l)', 'D. CaCO₃(s)=CaO(s)+CO₂(g)'],
      correctAnswer: 'C',
      difficulty: 'easy'
    },
    {
      content: '已知：①C(s)+O₂(g)=CO₂(g) ΔH₁=-393.5kJ/mol ②C(s)+O₂(g)=CO(g) ΔH₂=-110.5kJ/mol 则反应CO(g)+½O₂(g)=CO₂(g)的ΔH为（）',
      options: ['A. -504.0kJ/mol', 'B. -283.0kJ/mol', 'C. +283.0kJ/mol', 'D. +504.0kJ/mol'],
      correctAnswer: 'B',
      difficulty: 'medium'
    },
    {
      content: '下列说法正确的是（）',
      options: ['A. 反应热ΔH的大小与反应物的用量无关', 'B. 放热反应的ΔH<0，吸热反应的ΔH>0', 'C. 需要加热才能发生的反应一定是吸热反应', 'D. 化学反应中的能量变化全部以热能形式放出'],
      correctAnswer: 'B',
      difficulty: 'easy'
    },
  ],

  '化学反应速率与化学平衡': [
    {
      content: '在密闭容器中，反应2SO₂(g)+O₂(g)⇌2SO₃(g)达到平衡后，保持温度不变，缩小容器体积，下列叙述正确的是（）',
      options: ['A. 正反应速率增大，逆反应速率减小', 'B. 平衡向正反应方向移动', 'C. SO₂的转化率降低', 'D. 平衡常数增大'],
      correctAnswer: 'B',
      difficulty: 'medium'
    },
    {
      content: '在恒温恒容条件下，反应2A(g)+B(g)⇌3C(g)达到平衡后，将A和B的浓度各增大一倍，达到新平衡时，C的浓度是原来的（）',
      options: ['A. 2倍', 'B. 小于2倍', 'C. 大于2倍', 'D. 4倍'],
      correctAnswer: 'C',
      difficulty: 'hard'
    },
    {
      content: '下列措施能加快反应速率的是（）',
      options: ['A. 铁与稀硫酸反应制氢气时，改用浓硫酸', 'B. 锌与稀硫酸反应时，加入少量硫酸铜溶液', 'C. 碳酸钙与稀盐酸反应时，加水稀释', 'D. H₂O₂溶液分解制氧气时，加入MnO₂粉末'],
      correctAnswer: 'D',
      difficulty: 'easy'
    },
  ],

  '电解质溶液': [
    {
      content: '下列关于电解质溶液的说法正确的是（）',
      options: ['A. 常温下，pH=7的醋酸溶液和NaCl溶液中，水的电离程度相同', 'B. pH相等的CH₃COOH溶液和NH₃·H₂O溶液，水的电离程度相同', 'C. 将0.1mol/L的CH₃COOH溶液加水稀释，溶液中所有离子的浓度都减小', 'D. NaHCO₃溶液中：c(Na⁺)+c(H⁺)=c(HCO₃⁻)+c(OH⁻)'],
      correctAnswer: 'B',
      difficulty: 'hard'
    },
    {
      content: '常温下，浓度均为0.1mol/L的下列溶液：①NaClO ②CH₃COONa ③NaHCO₃，pH由大到小的顺序是（）',
      options: ['A. ①>②>③', 'B. ②>③>①', 'C. ③>①>②', 'D. ②>①>③'],
      correctAnswer: 'B',
      difficulty: 'medium'
    },
    {
      content: '下列物质中属于强电解质的是（）',
      options: ['A. 醋酸', 'B. NH₃·H₂O', 'C. H₂SO₄', 'D. 蔗糖'],
      correctAnswer: 'C',
      difficulty: 'easy'
    },
  ],

  '电化学基础': [
    {
      content: '关于如图所示的装置，下列说法正确的是（）',
      options: ['A. 该装置将电能转化为化学能', 'B. 铜片是负极，锌片是正极', 'C. 电子从锌片经导线流向铜片', 'D. 溶液中的H⁺向锌片移动'],
      correctAnswer: 'C',
      difficulty: 'easy'
    },
    {
      content: '钢铁在潮湿的空气中容易发生电化学腐蚀，下列说法正确的是（）',
      options: ['A. 负极反应为：Fe-3e⁻=Fe³⁺', 'B. 铁锈的主要成分是Fe₂O₃', 'C. 正极反应为：O₂+2H₂O+4e⁻=4OH⁻', 'D. 钢铁发生的是化学腐蚀'],
      correctAnswer: 'C',
      difficulty: 'medium'
    },
    {
      content: '用惰性电极电解下列溶液，电解过程中溶液pH不变的是（）',
      options: ['A. NaOH溶液', 'B. CuSO₄溶液', 'C. Na₂SO₄溶液', 'D. HCl溶液'],
      correctAnswer: 'C',
      difficulty: 'medium'
    },
  ],

  '元素化合物': [
    {
      content: '下列关于钠及其化合物的说法正确的是（）',
      options: ['A. Na在空气中燃烧生成Na₂O₂', 'B. Na₂O₂与水反应生成NaOH和O₂', 'C. Na₂CO₃的热稳定性比NaHCO₃差', 'D. Na与水反应时，钠浮在水面上'],
      correctAnswer: 'A',
      difficulty: 'easy'
    },
    {
      content: '下列关于氯气的说法正确的是（）',
      options: ['A. 氯气可用于自来水消毒，说明氯气无毒', 'B. 氯气与水反应生成盐酸和次氯酸', 'C. 实验室制取氯气可用向上排空气法收集', 'D. 氯气与铁反应生成FeCl₂'],
      correctAnswer: 'B',
      difficulty: 'easy'
    },
    {
      content: '下列离子方程式书写正确的是（）',
      options: ['A. Fe与稀盐酸反应：Fe+2H⁺=Fe²⁺+H₂↑', 'B. Na与水反应：Na+H₂O=Na⁺+OH⁻+H₂↑', 'C. Ba(OH)₂与H₂SO₄反应：Ba²⁺+SO₄²⁻=BaSO₄↓', 'D. CaCO₃与稀盐酸反应：CO₃²⁻+2H⁺=CO₂↑+H₂O'],
      correctAnswer: 'A',
      difficulty: 'medium'
    },
  ],

  '元素周期律': [
    {
      content: '短周期主族元素X、Y、Z、W的原子序数依次增大，X的原子最外层电子数是次外层电子数的一半，Y是地壳中含量最高的金属元素，Z的单质是空气的主要成分之一，W的单质是一种黄绿色有毒气体。下列说法正确的是（）',
      options: ['A. X的氢化物沸点一定高于Y的氢化物', 'B. Y的最高价氧化物对应的水化物是强碱', 'C. Z的单质与W的单质在常温下可发生化合反应', 'D. W的简单氢化物的热稳定性比Z的强'],
      correctAnswer: 'C',
      difficulty: 'hard'
    },
    {
      content: '下列说法正确的是（）',
      options: ['A. 同一主族元素，从上到下原子半径逐渐减小', 'B. 同一周期元素，从左到右非金属性逐渐增强', 'C. 元素周期表中，第IA族元素全部是金属元素', 'D. 元素周期表中，第VIIA族元素的单质都是气体'],
      correctAnswer: 'B',
      difficulty: 'easy'
    },
    {
      content: '原子序数小于20的元素X、Y、Z，X的最高正价与最低负价代数和为4，Y的原子最外层电子数是其内层电子数的2倍，Z的离子半径在同周期元素中最小。下列说法正确的是（）',
      options: ['A. X的气态氢化物的稳定性比Y的强', 'B. Y的单质能与X的最高价氧化物对应的水化物反应', 'C. Z的单质与Y的单质在常温下可发生化合反应', 'D. X、Y、Z的原子半径依次减小'],
      correctAnswer: 'D',
      difficulty: 'hard'
    },
  ],

  '物质的量与化学计量': [
    {
      content: '下列说法正确的是（）',
      options: ['A. 1mol H₂的质量是2g', 'B. 标准状况下，1mol水的体积约为22.4L', 'C. 1mol O₂和1mol O₃的质量相等', 'D. 1mol任何物质都含有阿伏加德罗常数个微粒'],
      correctAnswer: 'A',
      difficulty: 'easy'
    },
    {
      content: '设NA为阿伏加德罗常数的值，下列说法正确的是（）',
      options: ['A. 标准状况下，22.4L水中含有NA个水分子', 'B. 1mol Fe与足量Cl₂反应，转移2NA个电子', 'C. 1mol/L的NaCl溶液中含有NA个Cl⁻', 'D. 16g O₂和O₃的混合气体中含有NA个O原子'],
      correctAnswer: 'D',
      difficulty: 'medium'
    },
    {
      content: '配制100mL 0.5mol/L的NaCl溶液，下列操作正确的是（）',
      options: ['A. 将11.7g NaCl溶解在100mL水中', 'B. 将11.7g NaCl溶解在适量水中，加水稀释至100mL', 'C. 将5.85g NaCl溶解在100mL水中', 'D. 将5.85g NaCl溶解在适量水中，加水稀释至100mL'],
      correctAnswer: 'D',
      difficulty: 'easy'
    },
  ],

  '化学实验基础': [
    {
      content: '下列实验操作正确的是（）',
      options: ['A. 用酒精萃取碘水中的碘', 'B. 用稀盐酸洗涤银镜反应后的试管', 'C. 稀释浓硫酸时，将水沿烧杯内壁缓缓注入浓硫酸中', 'D. 用四氯化碳分离碘水和酒精'],
      correctAnswer: 'B',
      difficulty: 'easy'
    },
    {
      content: '下列物质鉴别方法正确的是（）',
      options: ['A. 用酚酞溶液鉴别NaOH溶液和NaCl溶液', 'B. 用BaCl₂溶液鉴别Na₂CO₃溶液和Na₂SO₄溶液', 'C. 用Ba(NO₃)₂溶液鉴别稀盐酸和稀硫酸', 'D. 用AgNO₃溶液鉴别NaCl溶液和Na₂CO₃溶液'],
      correctAnswer: 'D',
      difficulty: 'medium'
    },
    {
      content: '下列关于实验安全的说法正确的是（）',
      options: ['A. 实验室着火时，可用湿毛巾或湿布覆盖灭火', 'B. 浓硫酸溅到皮肤上，立即用大量水冲洗', 'C. 加热试管中的液体时，试管口可以对着人', 'D. 稀释浓硫酸时，将水倒入酸中'],
      correctAnswer: 'A',
      difficulty: 'easy'
    },
  ],
};

// 生成化学题目
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { count = 100, category, difficulty } = body;

    const questions: any[] = [];
    const usedIds = new Set<string>();

    // 为每个知识点生成题目
    for (const cat of chemistryCategories) {
      const templates = chemistryQuestionTemplates[cat as keyof typeof chemistryQuestionTemplates] || [];

      // 限制每个知识点的题目数量
      const maxQuestionsPerCategory = Math.ceil(count / chemistryCategories.length);
      let questionCount = 0;

      for (const template of templates) {
        if (questionCount >= maxQuestionsPerCategory) break;

        // 检查难度过滤
        if (difficulty && template.difficulty !== difficulty) continue;

        // 检查类别过滤
        if (category && category !== cat) continue;

        const questionId = `chemistry-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

        questions.push({
          id: questionId,
          questionNumber: questions.length + 1,
          content: template.content,
          options: template.options,
          correctAnswer: template.correctAnswer,
          difficulty: template.difficulty,
          category: cat,
          subject: '化学',
          score: difficulty === 'hard' ? '3' : (difficulty === 'medium' ? '2' : '1.5'),
          questionType: 'single_choice',
          year: 2025,
          province: '模拟题',
        });

        questionCount++;
      }
    }

    // 如果还需要更多题目，复制并修改现有题目
    while (questions.length < count) {
      const templateIndex = Math.floor(Math.random() * chemistryCategories.length);
      const cat = chemistryCategories[templateIndex];
      const templates = chemistryQuestionTemplates[cat as keyof typeof chemistryQuestionTemplates] || [];
      const template = templates[Math.floor(Math.random() * templates.length)];

      if (template) {
        const questionId = `chemistry-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

        questions.push({
          id: questionId,
          questionNumber: questions.length + 1,
          content: template.content,
          options: template.options,
          correctAnswer: template.correctAnswer,
          difficulty: template.difficulty,
          category: cat,
          subject: '化学',
          score: template.difficulty === 'hard' ? '3' : (template.difficulty === 'medium' ? '2' : '1.5'),
          questionType: 'single_choice',
          year: 2025,
          province: '模拟题',
        });
      }
    }

    // 批量插入题目
    const result = await questionManager.createBatchQuestions(questions);

    return NextResponse.json({
      success: true,
      message: '化学题目生成成功',
      questions: result,
      total: result.length,
    });
  } catch (error: any) {
    console.error('生成化学题目失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message,
        details: error.toString()
      },
      { status: 500 }
    );
  }
}
