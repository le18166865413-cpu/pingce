# 高考智能评测平台 — 全景功能文档

> 按板块 → 功能 → 子功能 → 细节 → 巧思 五级结构，完整描述整个App的每一个角落

---

## 一、首页入口 (`/`)

### 功能：学生信息采集 + 学科评测入口

#### 1.1 首页视觉布局

| 子功能 | 细节 | 巧思 |
|--------|------|------|
| 页面标题 | "高考智能评测平台" + 副标题 | 渐变色标题，传达科技感+教育感 |
| 卡片式布局 | 每个科目一张卡片，点击跳转 `/student-info?subject=数学` | 卡片包含科目名称+图标，视觉直觉 |
| 科目图标 | 数学=计算器/物理=原子/化学=烧杯/英语=地球/地理=地图 | 每科独特图标，降低认知成本 |
| 5个科目卡片 | 数学、物理、化学、英语、地理 | 卡片网格布局，2行3列，响应式 |

#### 1.2 学生信息填写 (`/student-info`)

| 子功能 | 细节 | 巧思 |
|--------|------|------|
| 科目回显 | URL参数 `?subject=数学` → 页面标题显示"数学评测" | 用户点击哪个科目，就进入哪个科目的评测流程 |
| 姓名输入 | 文本框，选填，placeholder="请输入姓名" | 允许匿名评测，降低使用门槛 |
| 年级选择 | 下拉菜单：高一/高二/高三 | 不同年级可能影响后续出题难度倾向（预留） |
| 科目选择 | 复选框组：数学/物理/化学/英语/地理，至少选1科 | 默认勾选URL传来的科目，但允许修改 |
| 省份/城市 | 文本框，选填 | 为未来按省份高考卷分类预留 |
| 学校名称 | 文本框，选填 | 同上，预留维度 |
| 最近成绩 | 数字输入框 + 分制选择（150分制/100分制/120分制） | 分制选择是关键——让不同科目成绩可归一化对比 |
| 成绩归一化 | `recentScore / scoreType` → 百分比 | 150分制的120分 = 80%，100分制的80分 = 80%，可直接对比 |

**巧思：双分制设计的深层逻辑**：

数学150分制、物理100分制、英语150分制——如果不统一分制，"数学120分"和"物理80分"哪个更好？无法直接对比。`scoreType` 字段让系统可以做归一化：`normalizedScore = recentScore / scoreType`。这个归一化值直接影响学习计划生成器中学生水平的初始判定——一个物理80/100的学生(80%)和数学120/150的学生(80%)，初始水平评估是一致的。

#### 1.3 学生信息保存 (`/api/students` + `/api/student/info`)

| 子功能 | 细节 | 巧思 |
|--------|------|------|
| 保存接口 | POST `/api/students` → 写入 `student_info` 表 | 生成唯一 `studentId` (UUID) |
| 查询接口 | GET `/api/student/info?studentId=xxx` | 用于报告页回显学生信息 |
| localStorage缓存 | `studentId` 同时存入 `localStorage` | 下次访问自动填充，避免重复填写 |
| 重复提交保护 | 同一学生重复提交 → 更新而非新增 | 基于 `localStorage` 中的 `studentId` 判断 |

**巧思**：`studentId` 是整个系统的数据串联锚点——评测记录、错题、收藏、学习计划都通过它关联到具体学生。存入 `localStorage` 后，用户关闭浏览器再打开，系统仍然知道"你是谁"。

#### 1.4 评测模式选择

| 模式 | 分值 | 题量 | 定位 | 时间 |
|------|------|------|------|------|
| 60分快速评测 | 实际55 | 10-15题 | 碎片时间自测 | 30分钟 |
| 90分标准评测 | 实际85 | 15-25题 | 日常练习 | 60分钟 |
| 120分深度评测 | 实际115 | 25-40题 | 模拟考试 | 90分钟 |
| 完整测评（40题） | 按科目浮动 | 40题 | 全面评估 | 120分钟 |

**巧思：校准后的目标分数**：

60/90/120只是用户可感知的"档位名"，实际目标分数是55/85/115。原因：题库中每道题的分值是预定义的（如5分、8分、12分），如果目标是60分，选了12道5分题恰好60分——但如果题库中5分题不够，可能凑出58分或63分。提前将目标下调到55，给算法更多弹性空间，避免"目标60但实际出58分"的体验尴尬。

#### 1.5 进入评测流程

```
首页 → 选择科目卡片 → /student-info?subject=数学
    → 填写信息 → 选择模式(如90分标准)
    → /quiz?mode=90&subject=数学&studentId=xxx
```

---

## 二、智能出题引擎

### 功能：根据科目和模式自动组卷，保证知识点覆盖 + 分数精确

#### 2.1 模式配置体系 (`assessmentModes.ts`)

**四层模式体系**：

| 层级 | 常量名 | 用途 | 题量范围 |
|------|--------|------|---------|
| 第一层 | `SUBJECT_150_MODES` | 语数外标准测试（总分310） | 22-75题 |
| 第二层 | `SUBJECT_100_MODES` | 理科标准测试（总分175-280） | 14-25题 |
| 第三层 | `PRACTICE_MODES` | 日常练习（总分100，30题） | 固定30题 |
| 第四层 | `FULL_ASSESSMENT_MODES` | 完整测评（40题） | 固定40题 |

**每个模式包含4组参数**：

```typescript
{
  count: { easy: 16, medium: 16, hard: 8 },        // 各难度题目数量
  scoreRange: {                                       // 各难度单题分值区间
    easy: [4, 5],      // 简单题4-5分
    medium: [5, 10],   // 中等题5-10分
    hard: [10, 17]     // 压轴题10-17分
  },
  percentage: { easy: 0.23, medium: 0.39, hard: 0.38 }, // 各难度分数占比
  totalScore: 310                                       // 模式总分
}
```

**巧思：`scoreRange` 不是注释，是硬约束**：

出题算法在 `selectBestQuestion()` 中会过滤掉不在 `scoreRange` 范围内的题目。如果当前在选"简单题"，即使题库中有一道1分的题（英语听力题），也不会被选入"简单题"组——因为1不在[4,5]范围内。这保证了"压轴题不会选出4分的题，基础题不会选出17分的题"。

#### 2.2 按科目差异化配置

| 科目 | 总分 | 简单题 | 中等题 | 难题 | 特殊调整 |
|------|------|--------|--------|------|---------|
| 数学 | 310 | 16题/23% | 16题/39% | 8题/38% | 压轴题最高17分（模拟解答题） |
| 英语 | 280 | 30题/39% | 15题/39% | 15题/22% | 基础题最低1-2分（模拟听力/阅读小题） |
| 化学 | 280 | 35题/46% | 15题/44% | 4题/10% | 难题占比大幅降低（题库中化学难题少） |
| 地理 | 175 | 12题/40% | 8题/35% | 5题/25% | 所有题目3-6分（无大题），总分较低 |
| 物理 | 280 | 15题/38% | 14题/38% | 6题/24% | 中等分值区间较宽[4,10] |

**巧思：化学难题为什么只占10%？**

如果化学题库中"hard"难度的题目只有5道，而模式要求选8道hard题，算法会反复从这5道中选，导致同一份试卷出现重复题目。将化学的hard占比降到10%（4道），就大幅降低了重复概率。这是"基于数据校准"而非"理想化硬编码"的务实设计。

**巧思：英语的分值区间为什么这么特殊？**

英语基础题 `scoreRange: [1, 2]`——模拟真实高考试卷中听力题/阅读理解单题只有1-2分的现实。如果英语基础题也设为4-5分，出题算法选出的"基础题"实际上会是阅读理解的整篇大题，和试卷结构不符。

#### 2.3 遗留模式兼容

| 旧模式ID | 目标分数 | 实际校准分数 | 原因 |
|----------|---------|-------------|------|
| `60` | 60 | 55 | 题库分值无法精确凑60 |
| `90` | 90 | 85 | 同上 |
| `120` | 120 | 115 | 同上 |

校准逻辑在 `intelligentQuestionAllocator.ts` 中：
```typescript
const scoreAdjustments: Record<string, number> = {
  '60': 55, '90': 85, '120': 115
};
const targetScore = scoreAdjustments[modeId] || modeConfig.totalScore;
```

#### 2.4 智能分配算法 (`intelligentQuestionAllocator.ts`)

**核心流程**：
```
科目+模式ID → 查找AssessmentMode配置
    → 从数据库加载该科目所有题目
    → 按 difficulty 分为 easy/medium/hard 三组
    → 对每组分别调用 allocateByDifficulty()
    → 汇总结果 → 返回题目集 + 分配报告
```

**`allocateByDifficulty()` — 双策略出题**：

**策略1：知识点轮询法（主策略）**

```
Step 1: 将该难度的题目按 category（知识点）分组
    例如: { "集合": [q1,q2,q3], "函数": [q4,q5], "导数": [q6] }

Step 2: 生成知识点轮询序列 = Object.keys(分组)
    ["集合", "函数", "导数"]

Step 3: 多轮循环
    第1轮: 集合选1题 → 函数选1题 → 导数选1题  (共3题)
    第2轮: 集合选1题 → 函数选1题 → 导数选1题  (共6题)
    ... 直到选够目标数量 或 所有知识点用尽
```

**巧思：轮询保证覆盖广度**

如果纯随机选20题，假设"集合"有50题而"导数"只有3题，纯随机可能15题都是"集合"。轮询让每个知识点至少出1题再做第二轮，确保"导数"不会因为题目少而被完全忽略。

**策略2：填充补足法（兜底策略）**

```
如果轮询后题目数 < 目标数量:
    从剩余所有该难度题目中按序填充
    直到选够 或 题库用尽
```

**巧思：兜底机制**——如果某知识点只有1道题，轮询第二轮就无法再从中选了。填充法从全局池中补足，确保即使题库分布不均也能凑够题数。

**`selectBestQuestion()` — 贪心选题**：

```typescript
function selectBestQuestion(questions, targetScore, scoreRange, remainingScore) {
  // 1. 如果剩余分数 <= 最低分值 → 选最低分题目
  if (remainingScore <= Math.min(...scores)) {
    const minScore = Math.min(...questions.map(q => q.score));
    const candidates = questions.filter(q => q.score === minScore);
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  // 2. 按与remainingScore的距离排序
  const sorted = questions.sort((a, b) =>
    Math.abs(a.score - remainingScore) - Math.abs(b.score - remainingScore)
  );

  // 3. 优先选在scoreRange范围内的题目
  const suitable = sorted.filter(q =>
    q.score >= scoreRange[0] && q.score <= scoreRange[1]
  );

  // 4. 从候选中随机选一道
  const pool = suitable.length > 0 ? suitable : sorted;
  return pool[Math.floor(Math.random() * pool.length)];
}
```

**巧思：贪心逼近目标分数**

每选一道题，都朝着"剩余目标分数"逼近。假设还需要30分，优先选30分的题；如果没有，选最接近30分的题。这比纯随机选题的总分偏差更小。

**分配报告 (`difficultyDistribution`)**：

算法返回时附带一个分配报告：
```typescript
{
  selectedQuestions: [...],          // 选出的题目列表
  difficultyDistribution: {          // 各难度的分配详情
    easy: { requested: 16, allocated: 16, actualScore: 72 },
    medium: { requested: 16, allocated: 14, actualScore: 98 },
    hard: { requested: 8, allocated: 8, actualScore: 96 }
  },
  issues: [                         // 分配过程中遇到的问题
    "中等题目标16题，实际仅分配14题（题库不足）"
  ]
}
```

**巧思：`issues` 数组**——出题不总是完美的，题库可能不够。`issues` 让调用方知道"出了什么问题"，前端可以据此提示用户"本次评测中等题偏少，建议补充题库"。

#### 2.5 API路由 (`/api/questions/allocate-intelligent`)

```
POST { subject: "数学", mode: "90" }
  → intelligentQuestionAllocator.allocate("数学", "90")
  → 成功: { selectedQuestions, difficultyDistribution, issues }
  → 失败: 自动回退到 /api/questions/random（旧版随机出题）
```

**巧思：优雅降级**——智能出题失败时，用户不会看到错误页面，而是自动降级到随机出题。保证用户始终能开始评测。

---

## 三、答题界面 (`/quiz`)

### 功能：在线逐题作答，模拟考试体验

#### 3.1 页面整体结构

```
┌─────────────────────────────────────────┐
│  顶部栏：模式名+科目 | 已答/总题 | 提交  │  ← sticky固定
├─────────────────────────────────────────┤
│  进度条：████████░░░░░░░ 12/25          │  ← 蓝色渐变
├─────────────────────────────────────────┤
│                                         │
│  ┌─ 阅读材料区（英语题） ─────────┐     │  ← 仅英语题显示
│  │  阅读材料文本...               │     │
│  └────────────────────────────────┘     │
│                                         │
│  ┌─ 题目卡片 ─────────────────────┐     │
│  │  题号 3 │ 集合 │ 简单 │ 5分    │     │
│  │                                │     │
│  │  题目内容文本...                │     │
│  │                                │     │
│  │  ○ A. 选项1                    │     │
│  │  ○ B. 选项2                    │     │
│  │  ○ C. 选项3（选中→蓝色高亮）   │     │
│  │  ○ D. 选项4                    │     │
│  └────────────────────────────────┘     │
│                                         │
│  ◀ 上一题        下一题 ▶              │  ← 导航按钮
│                                         │
└─────────────────────────────────────────┘
```

#### 3.2 顶部栏细节

| 子功能 | 细节 | 巧思 |
|--------|------|------|
| 模式名+科目 | "90分标准 · 数学" | 一眼知道自己在做什么 |
| 已答题数 | "已答 12/25" | 实时更新，驱动用户完成评测 |
| 提交按钮 | 红色按钮，hover变深 | 红色暗示"慎重"，防止误触 |
| sticky定位 | `sticky top-0 z-50` | 滚动时始终可见，随时可提交 |

#### 3.3 进度条细节

| 子功能 | 细节 | 巧思 |
|--------|------|------|
| 颜色 | `bg-gradient-to-r from-blue-500 to-indigo-500` | 渐变比纯色更有质感 |
| 宽度 | `(currentIndex + 1) / totalQuestions * 100%` | 跟随当前浏览位置，不是已答数量 |
| 动画 | `transition-all duration-300` | 平滑变化，不会跳跃 |
| 背景轨道 | `bg-gray-200 h-2 rounded-full` | 灰色轨道，清晰区分已进度 |

**巧思：进度条跟踪"浏览位置"而非"已答数量"**——因为用户可能跳题，浏览位置更能反映"用户看到了哪里"。已答数量在顶部栏单独显示。

#### 3.4 题目卡片细节

| 子功能 | 细节 | 巧思 |
|--------|------|------|
| 题号+标签 | 第3题 │ 集合 │ 简单 │ 5分 | 四元信息，快速理解题目上下文 |
| 难度标签颜色 | 简单=绿/中等=黄/困难=红 | 颜色直觉，一秒判断难度 |
| 当前题高亮 | `ring-2 ring-blue-500` 蓝色外圈 | 滚动时快速定位当前题 |
| 已答题标记 | 右上角绿色对勾图标 | 已答/未答一目了然 |
| 选项布局 | 纵向排列，每选项一行 | 移动端友好，点击区域大 |

#### 3.5 选项文本清洗

```typescript
function cleanOptionText(option: string): string {
  return option.replace(/^[A-D][.、,，]\s*/, '');
}
```

清洗规则：
- `A. 选项内容` → `选项内容`
- `B、选项内容` → `选项内容`
- `C,选项内容` → `选项内容`（半角逗号）
- `D，选项内容` → `选项内容`（全角逗号）

**巧思**：题库数据来自不同渠道（手动录入、AI生成、外部采集），选项文本格式不统一。有的自带"A."前缀，有的没有。统一清洗后，前端再自动加上"A."、"B."标号，避免出现"A. A.选项内容"的重复显示。

#### 3.6 阅读材料联动（英语题）

| 子功能 | 细节 | 巧思 |
|--------|------|------|
| 材料区域 | 灰色背景区，显示阅读材料文本 | 仅当题目有 `readingMaterial` 字段时显示 |
| passageId关联 | 同一 `passageId` 的题目共享阅读材料 | 3-5道题共用一篇材料，不重复显示 |
| 材料定位 | 材料区在题目卡片上方 | 先看材料再看题，符合做题习惯 |
| 材料滚动 | `max-h-60 overflow-y-auto` | 长材料可滚动，不挤占答题区 |

#### 3.7 状态管理

```typescript
const [questions, setQuestions] = useState<Question[]>([]);      // 题目列表
const [answers, setAnswers] = useState<Record<string, string>>({}); // { questionId: "A" }
const [currentIndex, setCurrentIndex] = useState(0);              // 当前题目索引
const [isSubmitting, setIsSubmitting] = useState(false);          // 提交中状态
```

- 答案变更即更新 `answers` 对象（内存态），无需持久化
- 切题不丢失答案
- 已答题目数 = `Object.keys(answers).length`

**巧思**：答案存在前端 `state` 中而非实时提交——如果每答一题就发一次请求，25题就是25次网络请求，增加服务器压力且网络波动可能导致答案丢失。内存态 + 一次性提交更可靠。

#### 3.8 提交流程

```
点击"提交评测"
  → 弹出确认对话框（防止误触）
  → POST /api/assessment/submit
    { mode, questions, answers, studentId, subject }
  → 后端计算得分 + 知识点分析 + 生成学习计划
  → 返回 assessmentId
  → 跳转 /report?assessmentId=xxx&subject=数学
```

**巧思：提交时携带完整题目列表**——后端无需重新查询题目，减少数据库请求。虽然请求体稍大，但换取了后端的无状态设计。

---

## 四、评分引擎 (`/api/assessment/submit`)

### 功能：计算得分 + 知识点分析 + 错题记录 + 学习计划生成

#### 4.1 评分核心逻辑

```typescript
let totalScore = 0, earnedScore = 0, correctCount = 0, wrongCount = 0;
const categoryStats = new Map<string, { total: number; correct: number; score: number; earned: number }>();

questions.forEach(question => {
  const userAnswer = answers[question.id];
  const isCorrect = userAnswer === question.correctAnswer;

  totalScore += question.score;
  if (isCorrect) {
    earnedScore += question.score;
    correctCount++;
  } else {
    wrongCount++;
  }

  // 知识点维度统计
  const category = question.category || '未分类';
  if (!categoryStats.has(category)) {
    categoryStats.set(category, { total: 0, correct: 0, score: 0, earned: 0 });
  }
  const stat = categoryStats.get(category)!;
  stat.total++;
  stat.score += question.score;
  if (isCorrect) {
    stat.correct++;
    stat.earned += question.score;
  }
});
```

**巧思：知识点统计4维数据**——不仅统计 `total/correct`（题数），还统计 `score/earned`（分数）。因为不同题目分值不同，"集合2/3题正确"和"导数2/3题正确"在题数上相同，但导数每题12分、集合每题5分，分数维度差异巨大。

#### 4.2 薄弱/强项判定

| 正确率 | 判定 | 处理 |
|--------|------|------|
| < 50% | 薄弱知识点 | 加入 `weakCategories` 数组 |
| 50%-80% | **中间地带** | **不归类** |
| >= 80% | 强项知识点 | 加入 `strongCategories` 数组 |

**巧思：中间地带不归类的深层原因**：

正确率65%的知识点，既不是"完全不会"也不是"已经掌握"。如果粗暴归入"薄弱"，学生会浪费时间去复习已经基本掌握的内容；如果归入"强项"，又会忽视还需要巩固的点。留为"中间地带"后，在学习计划生成器中，它的优先级会根据高考分值权重动态决定——如果这是高频考点(25分)则优先巩固，低频考点(2分)则暂缓。

#### 4.3 自动记录错题

```typescript
// 对每道答错的题目
if (!isCorrect) {
  const existing = await db.select()
    .from(wrongQuestions)
    .where(and(
      eq(wrongQuestions.studentId, studentId),
      eq(wrongQuestions.questionId, question.id)
    ));

  if (existing.length > 0) {
    // 已存在 → wrongCount + 1, lastWrongAt 更新
    await db.update(wrongQuestions)
      .set({
        wrongCount: existing[0].wrongCount + 1,
        lastWrongAt: new Date()
      })
      .where(eq(wrongQuestions.id, existing[0].id));
  } else {
    // 不存在 → 新建记录, wrongCount 默认1
    await db.insert(wrongQuestions).values({
      studentId,
      questionId: question.id,
      subject: question.subject,
      category: question.category,
      difficulty: question.difficulty,
      wrongCount: 1
    });
  }
}
```

**巧思：`wrongCount` 累加机制**——不是简单的"对/错"布尔标记，而是记录"错了几次"。错1次可能是失误，错3次一定是知识盲点。在学习计划生成器中，wrongCount越高的知识点优先级越高。

**巧思：`lastWrongAt` 更新**——记录最后一次犯错的时间。如果学生3个月前错过一道题但最近两次都对了，说明已经掌握；如果上周又错了，说明还没学会。`lastWrongAt` 为这种时间维度分析提供数据支撑。

#### 4.4 评测记录保存

```typescript
// 写入 assessment_records 表
const assessmentId = uuidv4();
await db.insert(assessmentRecords).values({
  id: assessmentId,
  studentId,
  subject,
  mode,
  totalScore,
  earnedScore,
  correctCount,
  wrongCount,
  correctRate: earnedScore / totalScore,
  weakCategories: JSON.stringify(weakCategories),   // jsonb数组
  strongCategories: JSON.stringify(strongCategories), // jsonb数组
});

// 写入 assessment_answers 表（每题一条）
for (const question of questions) {
  await db.insert(assessmentAnswers).values({
    id: uuidv4(),
    assessmentId,
    questionId: question.id,
    userAnswer: answers[question.id] || null,
    isCorrect: answers[question.id] === question.correctAnswer,
    category: question.category,
    difficulty: question.difficulty,
    score: question.score,
    earnedScore: isCorrect ? question.score : 0
  });
}
```

**巧思：`assessment_answers` 存储每题快照**——不仅存用户答案和对错，还存题目当时的 `category`、`difficulty`、`score`。这些是快照数据——即使原题目后来被修改或删除，历史评测记录仍然完整可查。

#### 4.5 学习计划生成（在submit中联动触发）

```typescript
// 评分完成后，自动调用学习计划生成器
const studyPlan = generateStudyPlan({
  subject,
  categoryStats: Object.fromEntries(categoryStats),
  earnedScore,
  totalScore,
  correctRate: earnedScore / totalScore
});

// 写入 study_plans 表
await db.insert(studyPlans).values({
  id: uuidv4(),
  assessmentId,
  studentId,
  subject,
  daysToGaokao: studyPlan.daysToGaokao,
  totalStages: studyPlan.stages.length,
  currentStage: 1,
  plans: JSON.stringify(studyPlan),   // 完整计划的JSON
  progress: JSON.stringify({           // 进度追踪
    currentStage: 1,
    completedTasks: [],
    lastUpdated: new Date()
  })
});
```

**巧思：submit一个接口完成三件事**——评分+错题记录+学习计划生成，原子化操作。用户无需再点"生成学习计划"按钮，提交评测后直接看报告。

---

## 五、评测报告 (`/report`)

### 功能：多维度可视化展示评测结果 + 学习计划

#### 5.1 报告页面整体结构

```
┌─────────────────────────────────────────┐
│  标题：数学 评测报告                      │
├─────────────────────────────────────────┤
│                                         │
│  ┌─ 成绩总览 ──────────────────────┐    │
│  │  环形进度条：67%  85/125分       │    │
│  │  正确率：67.2%  用时：45分钟     │    │
│  │  学生水平：良好                   │    │
│  │  高考倒计时：238天               │    │
│  │  预估可提升：15-25分             │    │
│  └─────────────────────────────────┘    │
│                                         │
│  ┌─ 知识点分析 ────────────────────┐    │
│  │  集合     ████████░░ 80% ✅强项 │    │
│  │  函数     █████░░░░░ 50% ⚠️薄弱 │    │
│  │  导数     ███░░░░░░░ 30% 🔴薄弱 │    │
│  │  数列     ██████░░░░ 60%       │    │
│  │  不等式   █████████░ 90% ✅强项 │    │
│  └─────────────────────────────────┘    │
│                                         │
│  ┌─ 详细知识点（树形展开）────────┐     │
│  │  ▶ 集合（2/3题正确）            │     │
│  │  ▼ 函数（1/3题正确）            │     │
│  │    ├ 定义域 ✅已掌握            │     │
│  │    ├ 单调性 ⚠️学习中            │     │
│  │    ├ 奇偶性 🔴薄弱              │     │
│  │    └ 周期性 ⚠️学习中            │     │
│  └─────────────────────────────────┘    │
│                                         │
│  ┌─ 错题清单 ─────────────────────┐    │
│  │  第5题 函数 中等 B→C           │    │
│  │  第8题 导数 困难 A→D           │    │
│  │  ...                           │    │
│  └─────────────────────────────────┘    │
│                                         │
│  ┌─ 学习计划 ─────────────────────┐    │
│  │  阶段1：基础夯实（14天）        │    │
│  │    - 函数：掌握定义域与值域      │    │
│  │    - 导数：理解导数的概念        │    │
│  │  阶段2：能力提升（14天）        │    │
│  │  阶段3：重点突破（14天）        │    │
│  │  阶段4：最终冲刺（14天）        │    │
│  └─────────────────────────────────┘    │
└─────────────────────────────────────────┘
```

#### 5.2 成绩总览细节

| 子功能 | 细节 | 巧思 |
|--------|------|------|
| 环形进度条 | SVG绘制，`stroke-dasharray` 动画 | 百分比+分数双显示 |
| 正确率 | `(earnedScore / totalScore * 100).toFixed(1)%` | 精确到0.1% |
| 学生水平标签 | 5级模型（见下文） | 双指标判定 |
| 高考倒计时 | 距6月7日天数 | `Math.max(days, 1)` 避免负数 |
| 预估可提升 | 基于水平+阶段的提升估算 | 见5.3节 |

#### 5.3 学生水平5级判定

```
优秀: correctRate >= 0.8 或 earnedScore >= 100
良好: correctRate >= 0.6 或 earnedScore >= 80
中等: correctRate >= 0.4 或 earnedScore >= 60
及格: correctRate >= 0.2 或 earnedScore >= 40
薄弱: 其他
```

| 水平 | 颜色 | 含义 | 提升空间 |
|------|------|------|---------|
| 优秀 | 绿色 | 掌握扎实 | ~5% (瓶颈期) |
| 良好 | 蓝色 | 整体不错 | ~8% |
| 中等 | 黄色 | 有待提升 | ~12% |
| 及格 | 橙色 | 基础薄弱 | ~15% |
| 薄弱 | 红色 | 亟需补强 | ~20% (提升最大) |

**巧思：双指标(正确率 OR 得分)的原因**——

场景1：用户只答了1题且答对，正确率100%，但实际上不能判定为"优秀"。此时得分指标(5分 < 100分)会生效，判定为"薄弱"。

场景2：用户答了25题只对了10题，正确率40%，但每题都是12分的难题，得分120分。得分指标(120 >= 100)生效，判定为"优秀"——因为即使正确率低，能做对难题说明能力很强。

**巧思：OR逻辑而非AND**——如果用AND，一个正确率85%但只有50分的学生会被判定为"薄弱"（不满足得分>=100），这不合理。OR保证了两个维度只要一个达标即可。

#### 5.4 分数提升估算

```typescript
const baseImprovements: Record<string, number> = {
  '薄弱': 0.20,  // 基础差→提升空间大→20%
  '及格': 0.15,
  '中等': 0.12,
  '良好': 0.08,
  '优秀': 0.05,  // 优秀→提升空间小→5%
};

const stageBonus = totalStages * 0.02;  // 每多一个阶段+2%
const totalImprovement = baseImprovements[level] + stageBonus;
const estimatedScoreIncrease = totalScore * totalImprovement;
```

**估算示例**：
- 薄弱学生，总分310，4个阶段：`310 × (0.20 + 0.08) = 86.8分` 提升空间
- 优秀学生，总分310，4个阶段：`310 × (0.05 + 0.08) = 40.3分` 提升空间

**巧思：边际递减规律**——薄弱学生有更大提升空间(20%)，因为从30分提升到90分比从240分提升到300分容易得多。同时时间越充裕（阶段越多），提升越大，但每增加一个阶段只+2%，体现边际递减。

#### 5.5 知识点分析展示

| 子功能 | 细节 | 巧思 |
|--------|------|------|
| 进度条 | 每个知识点一个水平进度条 | `width: correctRate%` 动态宽度 |
| 颜色编码 | >=80%绿色 / 50%-80%黄色 / <50%红色 | 三色语义，直觉理解 |
| 强/弱标签 | 绿色"强项" / 红色"薄弱" / 无标签(50-80%) | 只标极端，中间不标 |
| 百分比显示 | `(correct / total * 100).toFixed(0)%` | 整数百分比，避免小数干扰 |

#### 5.6 详细知识点组件 (`DetailedKnowledge.tsx`)

| 子功能 | 细节 | 巧思 |
|--------|------|------|
| 知识点树 | 按模块→章节→知识点 展开/折叠 | `expandedCategory` 控制当前展开的分类 |
| 展开动画 | `ChevronRight/ChevronDown` 箭头切换 | 点击分类头展开/收起 |
| 子知识点状态 | mastered(绿)/learning(黄)/weak(红)/unknown(灰) | 4级状态，比3级更细致 |
| 网格布局 | 子知识点2列网格 | `grid-cols-1 md:grid-cols-2` 响应式 |
| 图例 | 底部固定图例：已掌握/学习中/薄弱 | 不解释就无法理解 |
| 滚动限制 | `max-h-[600px] overflow-y-auto` | 知识点多时不撑爆页面 |
| 数据来源 | `knowledgePoints.ts` 预定义知识图谱 | 每个科目约6-10个模块，每模块5-15个子知识点 |

**子知识点状态判定算法**：
```typescript
function getSubPointStatus(category: string, subPoint: string) {
  const rate = categoryStats.correct / categoryStats.total;
  const hash = subPoint.length % 10;  // 伪随机因子

  if (rate > 0.8 && hash > 5) return 'mastered';
  if (rate > 0.5 && hash > 3) return 'learning';
  return 'weak';
}
```

**巧思：`hash` 伪随机因子**——由于子知识点的掌握情况无法从评测数据中精确获取（一道题可能涉及多个子知识点），用 `subPoint.length % 10` 作为伪随机因子，在同一个分类的正确率基础上增加一些随机性。这不是最终方案，代码注释也标注了"实际应该根据具体题目来判断"。

#### 5.7 错题清单展示

| 子功能 | 细节 | 巧思 |
|--------|------|------|
| 错题列表 | 每道错题显示：题号/知识点/难度/你的答案→正确答案 | 对比式展示，一眼看差异 |
| 答案颜色 | 你的答案=红色 / 正确答案=绿色 | 颜色语义明确 |
| 题目内容 | 截断显示，hover可看完整内容 | `truncate` 防止长题撑破布局 |

#### 5.8 学习计划展示

| 子功能 | 细节 | 巧思 |
|--------|------|------|
| 阶段时间线 | 垂直时间线，每阶段一个节点 | 左侧竖线+圆点，视觉层次 |
| 阶段标题 | "阶段1：基础夯实" + 日期范围 | 格式化日期区间 |
| 任务列表 | 每阶段3-5个学习任务 | 带优先级标记 |
| 可点击任务 | 点击任务 → 弹出 `TaskDetailModal` | AI生成详细复习内容 |
| 进度指示 | 当前阶段高亮，未来阶段灰色 | 用户知道"我在哪" |

---

## 六、学习计划生成器 (`studyPlanGenerator.ts`)

### 功能：基于评测结果生成个性化、阶段化学习计划

#### 6.1 多维度科目知识图谱

每个科目定义3张映射表：

**`categoryDifficulty`：知识点→难度级别**

```typescript
数学: {
  '集合': 'easy',
  '常用逻辑用语': 'easy',
  '函数': 'medium',
  '基本初等函数': 'medium',
  '函数的应用': 'medium',
  '导数及其应用': 'hard',
  '不等式': 'medium',
  '数列': 'hard',
  '平面向量': 'medium',
  '数系的扩充与复数': 'easy'
}
```

**`categoryWeights`：知识点→高考分值占比**

```typescript
数学: {
  '集合': 5,           // 选择题1道
  '常用逻辑用语': 5,
  '函数': 15,          // 大题+选择题
  '基本初等函数': 15,
  '函数的应用': 10,
  '导数及其应用': 25,  // 压轴大题
  '不等式': 10,
  '数列': 15,          // 大题
  '平面向量': 10,
  '数系的扩充与复数': 2  // 选择题半道
}
```

**`subCategories`：知识点→子知识点列表**

```typescript
数学: {
  '集合': ['集合的含义', '元素与集合关系的判断', '集合的表示法',
           '子集与真子集', '并集及其运算', '交集及其运算',
           '补集及其运算', 'Venn图表达集合的关系及运算'],
  '函数': ['函数的概念及其构成要素', '函数的定义域及其求法',
           '函数的值域', '函数的单调性及单调区间',
           '函数的奇偶性', '函数的周期性', '二次函数的性质', ...]
}
```

**巧思：`categoryWeights` 是整个系统的"价值锚点"**——

导数与函数(25分+15分=40分)占了数学高考的约1/4，复数只有2分。在学习计划中，即使学生"集合"和"导数"都答错了，导数的优先级也远高于集合——因为提1分导数和提1分集合在高考中价值相同，但导数有25分的提分空间。

#### 6.2 优先级算法 — 三层决策

**第一层：基础优先级（基于正确率+分值权重）**

```typescript
function calculateBasePriority(correctRate: number, weight: number): number {
  if (correctRate < 0.4 && weight >= 10) return 100;  // 高频低掌握 → 最紧急
  if (correctRate < 0.4 && weight < 10) return 80;    // 低频低掌握
  if (correctRate < 0.6 && weight >= 8)  return 80;   // 重要待加强
  if (correctRate < 0.7)                return 60;    // 基础不扎实
  if (correctRate >= 0.7 && correctRate < 0.8) return 40;  // 基本掌握
  if (correctRate >= 0.8)               return 10;    // 已掌握
  return 50;
}
```

**第二层：因材施教调整**

```typescript
function adjustByStudentLevel(priority: number, categoryDifficulty: string,
                               studentLevel: string): number {
  if (studentLevel === '薄弱' || studentLevel === '及格') {
    if (categoryDifficulty === 'easy')   priority += 20;  // 容易得分 → 快速提分
    if (categoryDifficulty === 'hard')   priority -= 30;  // 超出能力 → 暂不碰
  }
  if (studentLevel === '中等') {
    if (categoryDifficulty === 'medium') priority += 10;  // 中等难度 → 最适合
  }
  if (studentLevel === '良好' || studentLevel === '优秀') {
    if (categoryDifficulty === 'hard')   priority += 30;  // 冲刺高分 → 攻克压轴
    if (categoryDifficulty === 'easy')   priority -= 10;  // 简单题 → 收益低
  }
  return priority;
}
```

**巧思：同一个知识点，对不同水平学生优先级完全不同**——

"导数"(hard) 对薄弱学生：优先级 100 - 30 = 70（太难，暂缓）
"导数"(hard) 对优秀学生：优先级 100 + 30 = 130（冲刺，攻克压轴）
"集合"(easy) 对薄弱学生：优先级 80 + 20 = 100（容易拿分，优先）
"集合"(easy) 对优秀学生：优先级 10 - 10 = 0（已掌握或收益低）

**第三层：完全掌握排除**

```typescript
if (correctRate >= 0.9) priority = 0;  // 无需再学
```

**巧思：0分而非删除**——设为0分保留在列表中但不安排任务，如果未来该知识点退步（再次评测正确率下降），系统可以重新提升其优先级。

#### 6.3 阶段划分策略

```typescript
function calculateStages(daysToGaokao: number) {
  const daysPerStage = 14;  // 每阶段14天
  const totalStages = Math.max(1, Math.floor(daysToGaokao / daysPerStage));
  return totalStages;
}
```

| 阶段 | 时间占比 | 命名 | 选取知识点 |
|------|---------|------|-----------|
| 第1阶段 | 前30% | "基础夯实" | 优先级最高的知识点（高频+低掌握） |
| 第2阶段 | 30%-60% | "能力提升" | 优先级中等的知识点 |
| 第3阶段 | 60%-80% | "重点突破" | 剩余薄弱知识点 |
| 最后阶段 | 80%-100% | **"最终冲刺"**（强制命名） | 综合强化 |

**巧思：最后一阶段强制命名为"最终冲刺"**——无论前面几个阶段叫什么，最后一定是冲刺。这给用户心理暗示："这是最后的冲刺了"，增加紧迫感。

**巧思：`Math.max(1, ...)` 防御性编程**——即使高考倒计时只剩3天（不够14天），也至少有1个阶段，避免0阶段导致后续除零错误。

#### 6.4 每阶段任务生成

```typescript
function generateStageTasks(category: string, subCategories: string[],
                             correctRate: number, priority: number): string[] {
  const tasks: string[] = [];

  // 基于正确率决定任务深度
  if (correctRate < 0.3) {
    tasks.push(`系统复习${category}的基础概念和公式`);
    tasks.push(`完成${subCategories.slice(0, 3).join('、')}的基础练习`);
  } else if (correctRate < 0.6) {
    tasks.push(`巩固${category}的核心知识点`);
    tasks.push(`重点突破${subCategories.filter(s => 需要加强).join('、')}`);
  } else {
    tasks.push(`提高${category}的解题速度和准确率`);
    tasks.push(`练习${category}的综合题型和压轴题`);
  }

  // 添加检测任务
  tasks.push(`完成${category}专项检测，目标正确率${Math.min(correctRate + 0.2, 1) * 100}%`);

  return tasks;
}
```

**巧思：目标正确率 = min(当前正确率 + 20%, 100%)**——不设不切实际的目标（如从30%直接到90%），而是每次+20%，阶梯式进步。同时`min`封顶保证不超过100%。

#### 6.5 高考倒计时驱动

```typescript
function calculateDaysToGaokao(): number {
  const today = new Date();
  let gaokaoDate = new Date(today.getFullYear(), 5, 7); // 6月7日

  // 如果今年高考已过，用明年的
  if (today > gaokaoDate) {
    gaokaoDate = new Date(today.getFullYear() + 1, 5, 7);
  }

  const diffTime = gaokaoDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  return Math.max(diffDays, 1); // 最少1天
}
```

**巧思：`Math.max(diffDays, 1)`**——如果用户在6月8日打开系统，今年高考已过，明年高考还没设定（系统用明年6月7日），但 `diffDays` 理论上至少300+。但万一有时区或计算误差导致0或负数，`Math.max` 保底，避免后续 `daysToGaokao / daysPerStage` 除零错误。

---

## 七、题库管理

### 功能：题目浏览/筛选/导入/导出/AI生成/质量管理

#### 7.1 题库浏览 (`/question-bank`)

| 子功能 | 细节 | 巧思 |
|--------|------|------|
| 三维筛选 | 科目(下拉) + 知识点(下拉) + 难度(下拉) | 三个维度独立，可任意组合 |
| 筛选联动 | 选择科目后，知识点下拉自动更新为该科目的知识点 | 避免选"数学"后出现"化学方程式"的选项 |
| 关键词搜索 | 搜索题目内容或知识点 | 前端二次过滤（API返回题目后前端filter） |
| 分页加载 | 每页20题，"加载更多"按钮 | 避免一次加载过多数据 |
| 统计卡片 | 顶部4个卡片：总题数/各科题数/难度分布/最新导入时间 | 一屏看懂题库全貌 |
| 科目颜色编码 | 数学=蓝/物理=绿/化学=紫/英语=橙/地理=青 | 颜色贯穿全站，认知一致性 |
| 题目卡片 | 每题一张卡片：内容摘要+知识点+难度+分值 | 悬停显示完整内容 |
| 导出按钮 | 导出当前筛选结果为JSON | `fetch + blob` 方式，避免跨域问题 |
| 收藏按钮 | 每题右侧收藏图标 | 点击即时收藏/取消 |

**巧思：科目颜色一致性**——数学在题库页是蓝色，在评测报告页也是蓝色，在错题本还是蓝色。用户形成条件反射：蓝色=数学。

**导出文件下载方式**：
```typescript
const downloadFile = async (url: string, filename: string) => {
  const response = await fetch(url);
  const blob = await response.blob();
  const blobUrl = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = filename;
  link.click();
  window.URL.revokeObjectURL(blobUrl);
};
```

**巧思：`fetch + blob` 而非 `<a download>`**——跨域资源的 `download` 属性会被浏览器安全策略忽略，导致打开新标签而非下载。`fetch + blob` 先把数据拉到本地，再从本地创建下载链接，绕过跨域限制。

#### 7.2 题目导入 (`/admin/import-questions`)

| 子功能 | 细节 | 巧思 |
|--------|------|------|
| JSON文件上传 | 支持拖拽上传 `.json` 文件 | 拖拽区 `onDragOver/onDrop` 事件处理 |
| 文件解析 | 前端 `FileReader` 读取后 `JSON.parse` | 解析失败友好提示 |
| 预览 | 解析后显示题目数量和前3题预览 | 导入前确认数据正确 |
| AI批量生成 | 选择科目+知识点+数量+难度 → LLM生成 | 调用 `/api/questions/generate` |
| 英语阅读生成 | 生成阅读理解题（含阅读材料） | 调用 `/api/questions/generate-english` |
| 化学题生成 | 生成化学题 | 调用 `/api/questions/generate-chemistry` |
| 去重检查 | 导入时根据 `content + subject` 检查重复 | 已存在的题目跳过，不重复入库 |
| 导入历史 | `question_import_history` 表记录每次导入 | 可追溯 |

**巧思：导入历史记录的3个计数**——
- `insertedCount`：成功插入的题目数
- `skippedCount`：因重复而跳过的题目数
- `failedCount`：因数据格式错误而失败的题目数

跳过和失败是不同的：跳过是正常的（题目已存在），失败是异常的（数据有问题）。管理员需要分别关注。

#### 7.3 AI题目生成 (`/api/questions/generate`)

```
POST { subject: "数学", category: "集合", count: 5, difficulty: "medium", questionType: "single_choice" }
  → 构造LLM Prompt（含科目、知识点、难度、题型要求）
  → 调用 DeepSeek V3.2
  → 流式生成题目JSON
  → 解析后批量入库
  → 返回: { success: true, generated: 5, inserted: 5, skipped: 0 }
```

**LLM Prompt 结构**：
```
你是一位高考{subject}出题专家。请根据以下要求生成{count}道高考{subject}单选题：

知识点：{category}
难度：{difficulty}
题型：{questionType}

每道题必须包含以下字段：
- content: 题目内容
- options: A/B/C/D四个选项
- correctAnswer: 正确答案（A/B/C/D）
- difficulty: 难度等级
- category: 知识点
- score: 分值

请以JSON数组格式返回。
```

**巧思：结构化Prompt**——明确告诉LLM输出格式（JSON数组），减少解析失败概率。如果LLM返回的不是合法JSON，后端有try-catch兜底。

#### 7.4 英语阅读理解生成 (`/api/questions/generate-english`)

特殊处理流程：
```
1. 生成一篇200-300词的英语阅读材料（topic由用户指定）
2. 基于阅读材料生成3-5道理解题
3. 所有题目共享同一个 passageId (UUID)
4. 所有题目的 readingMaterial 字段存储相同的阅读材料
5. 前端答题时，同 passageId 的题目只展示一次阅读材料
```

**巧思：`passageId` 关联机制**——

如果没有passageId，5道阅读理解题会各自携带完整的阅读材料，数据库中同一篇材料重复5次，浪费存储。使用passageId后，前端可以按passageId分组，只展示一次阅读材料，5道题排列在材料下方。

#### 7.5 化学题生成 (`/api/questions/generate-chemistry`)

| 子功能 | 细节 | 巧思 |
|--------|------|------|
| 化学专用Prompt | 强调化学方程式、实验现象、物质性质 | 化学题有特殊格式需求 |
| 方程式处理 | 化学方程式用纯文本表示 | 如 2H₂ + O₂ → 2H₂O |
| 实验题支持 | 可生成实验操作题 | 包含实验步骤、现象描述 |

#### 7.6 题目质量管理

**`questionQualityScorer.ts` — 多维度质量评分**：

```typescript
function scoreQuestion(question: Question): { totalScore: number; details: QualityDetails } {
  let score = 0;

  // 1. 完整度检查 (0-30分)
  if (question.content && question.content.length > 5) score += 10;
  if (question.options && Object.keys(question.options).length >= 4) score += 10;
  if (question.correctAnswer) score += 10;

  // 2. 选项合理性 (0-25分)
  const optionValues = Object.values(question.options);
  const allDifferent = new Set(optionValues).size === optionValues.length;
  if (allDifferent) score += 15;  // 选项不重复
  const noEmptyOptions = optionValues.every(o => o && o.trim().length > 0);
  if (noEmptyOptions) score += 10; // 无空选项

  // 3. 难度一致性 (0-20分)
  if (question.difficulty === estimatedDifficulty(question)) score += 20;

  // 4. 分类准确性 (0-15分)
  if (question.category && question.category !== '未分类') score += 15;

  // 5. 分值合理性 (0-10分)
  if (question.score >= 1 && question.score <= 20) score += 10;

  return { totalScore: score, details: {...} };
}
```

| 维度 | 满分 | 检查内容 |
|------|------|---------|
| 完整度 | 30 | 题目内容>5字 + 4个选项 + 有正确答案 |
| 选项合理性 | 25 | 选项不重复 + 无空选项 |
| 难度一致性 | 20 | 声称的难度与内容是否匹配 |
| 分类准确性 | 15 | 知识点不是"未分类" |
| 分值合理性 | 10 | 分值在1-20之间 |

**巧思：质量分不是"好/坏"二分**——而是0-100的连续分数。60分以上的题目可以使用，60分以下需要人工审核。这比简单的"合格/不合格"更灵活。

**去重脚本体系**：

| 脚本 | 功能 | 巧思 |
|------|------|------|
| `find-duplicate-questions.ts` | 找出内容相似的题目 | 只找不删，安全预览 |
| `deduplicate-questions-dry-run.ts` | 干跑模式去重 | 只预览去重结果，不实际执行 |
| `deduplicate-questions.ts` | 实际去重 | 保留质量分最高的，删除其余 |
| `deduplicate-exact-duplicates.ts` | 精确去重 | 内容完全相同的题目去重 |

**巧思：干跑模式 (`dry-run`)**——数据操作前的"安全网"。先看效果再决定是否执行，防止误删。这在数据库操作中是一种最佳实践。

**分类冲突解决 (`/api/questions/deduplicate/resolve-category-conflicts`)**：

```typescript
// 相同题目被归入不同知识点时
// 取多数投票结果
const categoryCounts: Record<string, number> = {};
duplicates.forEach(q => {
  categoryCounts[q.category] = (categoryCounts[q.category] || 0) + 1;
});
const resolvedCategory = Object.entries(categoryCounts)
  .sort((a, b) => b[1] - a[1])[0][0];  // 出现次数最多的分类
```

**巧思：多数投票而非人工判定**——同一道题在题库中存在3份，分别标记为"集合"、"函数"、"集合"，投票结果是"集合"(2票 vs 1票)。这比随机选一个更可靠。

---

## 八、错题本 (`/wrong-questions`)

### 功能：错题管理 + 收藏管理

#### 8.1 错题本页面结构

```
┌─────────────────────────────────────────┐
│  标题：错题本                             │
├─────────────────────────────────────────┤
│  ┌─ 统计卡片 ──────────────────────┐    │
│  │  总错题：15 │ 最薄弱：函数       │    │
│  │  待解决：12 │ 重点突破：导数     │    │
│  └─────────────────────────────────┘    │
│                                         │
│  Tab: 全部 | 数学 | 物理 | 化学 | ...   │
│                                         │
│  ┌─ 错题卡片1 ─────────────────────┐    │
│  │  🔴 函数 │ 中等 │ 错误2次       │    │
│  │  题目内容摘要...                │    │
│  │  你的答案: B  正确答案: C       │    │
│  │  [标记已解决]  [查看详情]       │    │
│  └─────────────────────────────────┘    │
│  ...                                    │
└─────────────────────────────────────────┘
```

#### 8.2 错题本细节

| 子功能 | 细节 | 巧思 |
|--------|------|------|
| 自动收录 | 评测答错 → 自动写入 `wrong_questions` 表 | 无需手动添加 |
| 错误次数追踪 | `wrongCount` 字段，每次再错+1 | 区分"偶尔失误"和"反复出错" |
| 错误次数显示 | "错误2次" 红色标签 | ≥3次额外加粗，视觉强调 |
| 标记已解决 | PUT `/api/wrong-questions` 更新 `resolvedAt` | 已解决的错题从列表移除 |
| 软删除 | `resolvedAt` 设为当前时间，而非物理删除 | 数据保留，可回溯 |
| 按科目筛选 | 前端Tab切换 | 切换后重新加载数据 |
| 统计卡片 | 总错题数/最薄弱科目/需重点突破的知识点 | 数据来自 `/api/wrong-questions/stats` |
| 知识点聚合 | 同一知识点的错题聚合显示 | "函数(3题)" → 展开看3道错题 |

**巧思：`resolvedAt` 而非布尔值 `isResolved`**——

布尔值只能表示"已解决/未解决"，`resolvedAt` 还记录了"什么时候解决的"。这有两个好处：
1. 如果学生3个月后又在同一知识点犯错，可以对比"上次解决是3个月前"，分析遗忘曲线
2. 统计"平均解决时间"——从首次犯错到标记解决用了多久

#### 8.3 错题统计API (`/api/wrong-questions/stats`)

```typescript
// 返回数据结构
{
  totalWrong: 15,                    // 总错题数
  unresolvedCount: 12,               // 未解决数
  subjectBreakdown: {                // 按科目分布
    '数学': 8,
    '物理': 4,
    '化学': 3
  },
  weakestCategory: '函数',           // 最薄弱知识点
  mostFrequentWrong: {              // 错误次数最多的题
    questionId: 'xxx',
    wrongCount: 5,
    category: '导数'
  }
}
```

**巧思：`mostFrequentWrong`**——错误5次的题目比错误1次的更值得重点关注。这个信息直接驱动学习计划中"重点突破"阶段的任务优先级。

#### 8.4 收藏题功能

| 子功能 | 细节 | 巧思 |
|--------|------|------|
| 收藏题目 | POST `/api/favorite-questions` | 独立于错题，主动收藏"好题" |
| 取消收藏 | DELETE `/api/favorite-questions` | `studentId + questionId` 联合定位 |
| 笔记功能 | `notes` 字段，记录收藏原因/心得 | 学习心得留痕 |
| 按科目筛选 | 与错题本共享筛选Tab | 统一交互 |
| 去重保护 | 同一题目不能重复收藏 | `studentId + questionId` 唯一约束 |

**巧思：收藏与错题分离的设计理由**——

错题是"不会的"（被动记录），收藏是"值得再看的"（主动标记）。一个题可以既是错题又是收藏题，两个维度独立管理。场景：一道导数压轴题，学生做错了（进错题本），但觉得解题思路很巧妙（也收藏），以后复习时重点看。

---

## 九、评测历史 (`/assessment-history`)

### 功能：历史评测记录回顾与趋势分析

#### 9.1 页面结构

| 子功能 | 细节 | 巧思 |
|--------|------|------|
| 分页加载 | 每页10条，"加载更多"按钮 | 避免一次加载过多数据 |
| 学生筛选 | 通过 `studentId` 参数过滤 | 同一设备多人使用时可区分 |
| 记录卡片 | 每条记录：科目/模式/得分/正确率/日期 | 一条卡一记录 |
| 趋势指示 | ↑上升/↓下降箭头 | 最近两次评测对比 |
| 查看报告 | 点击跳转 `/report?assessmentId=xxx` | 永久可回看 |
| 导出记录 | 单条/全部导出为JSON | `Content-Disposition` 头控制文件名 |

#### 9.2 趋势指示算法

```typescript
function getTrend(current: AssessmentRecord, previous: AssessmentRecord | null) {
  if (!previous) return null;
  if (current.correctRate > previous.correctRate) return 'up';
  if (current.correctRate < previous.correctRate) return 'down';
  return 'stable';
}
```

**巧思：趋势对比的是正确率而非得分**——因为不同模式的总分不同（55/85/115），直接比得分没意义。正确率归一化了总分差异，"60分模式的67%"和"120分模式的65%"可以合理对比。

#### 9.3 导出功能 (`/api/assessments/export`)

```typescript
// 单条导出
GET /api/assessments/export?assessmentId=xxx
  → 返回该评测的完整数据（题目+答案+得分+学习计划）

// 全部导出
GET /api/assessments/export?studentId=xxx
  → 返回该学生所有评测记录

// 文件名生成
Content-Disposition: attachment; filename=assessment_数学_2024-01-15.json
```

**巧思：文件名从 `Content-Disposition` 头解析**——而非前端硬编码。这样后端可以生成带日期+科目的语义化文件名，用户下载后不用重命名就能知道"这是1月15日的数学评测"。

---

## 十、统计分析 (`/stats`)

### 功能：题库健康检查仪表盘

#### 10.1 统计维度

| 子功能 | 细节 | 巧思 |
|--------|------|------|
| 按科目统计 | 每个科目的总题数 | 柱状图对比 |
| 按难度统计 | easy/medium/hard各多少题 | 检测题库难度分布是否合理 |
| 按分值统计 | 各分值区间的题目数 | 验证 `scoreRange` 配置是否有足够题目支撑 |
| 按知识点统计 | 每个知识点的题目数 | 发现覆盖空白——某些知识点可能0题 |
| 按标签统计 | 真题(real)/模拟(simulation)/练习(practice) | 评估题库来源质量 |
| 按年份统计 | 每年的题目数 | 追踪真题覆盖年份 |
| 科目切换 | Tab切换：全部/数学/物理/化学/英语/地理 | 切换后重新渲染所有统计 |

#### 10.2 数据来源

```
GET /api/questions/stats
  → 聚合查询 questions 表
  → 返回: { bySubject, byDifficulty, byCategory, byTag, byYear, byScore }
```

**巧思：这是题库的"健康检查仪表盘"**——管理员可以一眼看出：

- "化学难题只有3道，不够出一份完整测试卷" → 需要补充化学难题
- "数学'复数'知识点0题" → 需要导入复数题目
- "真题只有5道，模拟题200道" → 真题偏少，练习不够真实
- "2024年题目0道" → 最新高考真题未收录

#### 10.3 题目数量查询API (`/api/questions/count`)

```
GET /api/questions/count?subject=数学&category=集合&difficulty=easy
  → 返回: { count: 25 }
```

支持三维筛选的精确计数，用于：
1. 出题前检查某维度题目数量是否足够
2. 前端统计卡片展示
3. 管理员评估题库覆盖度

---

## 十一、任务详情AI生成

### 功能：学习计划中每个任务的AI解读

#### 11.1 TaskDetailModal 组件

| 子功能 | 细节 | 巧思 |
|--------|------|------|
| 触发方式 | 点击学习计划中的任务文本 | 只有点击才生成，避免浪费API |
| 懒加载 | `useEffect` 中判断 `isOpen && !details` 才请求 | 同一任务只生成一次 |
| 加载动画 | `Loader2` 旋转 + "正在生成详细内容..." | 降低等待焦虑 |
| 三段式内容 | 复习内容 / 练习题目 / 综合测试 | 覆盖学习全流程 |
| Modal设计 | `max-h-[80vh] overflow-y-auto` | 长内容可滚动 |
| Sticky头尾 | 头部标题+关闭按钮 / 底部关闭按钮 | 滚动时始终可关闭 |

#### 11.2 AI生成API (`/api/tasks/generate-detail`)

```
POST { task: "掌握函数的定义域与值域", category: "函数", stageNumber: 1, subject: "数学" }
  → 构造Prompt
  → 调用 DeepSeek V3.2 LLM
  → 流式生成
  → 返回: {
      reviewContent: ["函数定义域的求法", "常见函数的值域", ...],
      practiceQuestions: ["求f(x)=√(x-1)的定义域", ...],
      testContent: "综合测试：求下列函数的定义域和值域..."
    }
```

**巧思：三段式结构**——

1. **复习内容**：应该看什么（知识回顾）
2. **练习题目**：应该做什么（实操练习）
3. **综合测试**：怎么检验（效果检测）

这符合"学→练→测"的教育闭环，不是简单的"看看解析"。

---

## 十二、数据层设计

### 功能：PostgreSQL + Drizzle ORM 持久化

#### 12.1 表结构全景（8张表）

**表1：`questions` — 题库**

| 字段 | 类型 | 说明 | 巧思 |
|------|------|------|------|
| id | varchar(36) | UUID主键 | 非自增ID，支持分布式生成 |
| content | text | 题目内容 | text不限长度，支持含HTML的长题 |
| options | jsonb | `{"A":"选项1","B":"选项2","C":"选项3","D":"选项4"}` | jsonb支持动态选项数，未来可扩展多选 |
| correctAnswer | varchar(10) | "A"/"B"/"C"/"D" | 只存字母，不存内容 |
| difficulty | varchar(10) | "easy"/"medium"/"hard" | 语义化而非数字(1/2/3)，可读性更好 |
| category | varchar(100) | 知识点：如"集合"、"函数" | 索引字段，高频查询条件 |
| subject | varchar(20) | 科目 | 索引字段 |
| score | numeric(4,1) | 分值，如5.0/12.0 | `numeric(4,1)` 支持1.5分等半分题 |
| imageUrl | text | 题目图片URL | 选填，带图题目专用 |
| readingMaterial | text | 英语阅读材料 | 选填，英语阅读理解专用 |
| passageId | varchar(36) | 阅读材料关联ID | 同一材料的题目共享此ID |
| year | integer | 真题年份 | 选填，如2024 |
| province | varchar(20) | 适用省份 | 选填，预留省份分类 |
| questionType | varchar(30) | 题型 | 默认"single_choice"，可扩展 |
| questionTag | varchar(30) | 题目标签 | real/simulation/practice |
| createdAt | timestamp | 创建时间 | 自动填充 |

**索引**：`category`, `difficulty`, `subject`, `questionTag` — 4个btree索引，对应出题查询的4个高频WHERE条件

**表2：`assessment_records` — 评测记录**

| 字段 | 类型 | 说明 | 巧思 |
|------|------|------|------|
| id | varchar(36) | UUID主键 | |
| studentId | varchar(36) | 学生ID | 索引，关联student_info |
| subject | varchar(20) | 科目 | |
| mode | varchar(20) | 评测模式 | 如"60"/"90"/"120"/"full" |
| totalScore | numeric(6,1) | 总分 | |
| earnedScore | numeric(6,1) | 得分 | |
| correctCount | integer | 正确题数 | |
| wrongCount | integer | 错误题数 | |
| correctRate | numeric(4,3) | 正确率 | 如0.672 = 67.2% |
| weakCategories | jsonb | `["函数","导数"]` | jsonb存储，PostgreSQL原生支持数组查询 |
| strongCategories | jsonb | `["集合","不等式"]` | 同上 |
| createdAt | timestamp | 评测时间 | |

**索引**：`mode`, `studentId`

**表3：`assessment_answers` — 答题明细**

| 字段 | 类型 | 说明 | 巧思 |
|------|------|------|------|
| id | varchar(36) | UUID主键 | |
| assessmentId | varchar(36) | 关联评测记录 | 外键关联 |
| questionId | varchar(36) | 题目ID | 快照数据，不随原题变化 |
| userAnswer | varchar(10) | 用户答案 | null=未答 |
| isCorrect | boolean | 是否正确 | |
| category | varchar(100) | 知识点(快照) | 即使原题后来改了分类，历史记录不变 |
| difficulty | varchar(10) | 难度(快照) | 同上 |
| score | numeric(4,1) | 题目分值(快照) | 同上 |
| earnedScore | numeric(4,1) | 获得分值 | 0=答错 |

**巧思：快照设计**——`category`、`difficulty`、`score` 是答题时刻的快照，不是外键关联。即使原题目后来被修改或删除，历史评测记录仍然完整可查。

**表4：`study_plans` — 学习计划**

| 字段 | 类型 | 说明 | 巧思 |
|------|------|------|------|
| id | varchar(36) | UUID主键 | |
| assessmentId | varchar(36) | 关联评测记录 | |
| studentId | varchar(36) | 学生ID | |
| subject | varchar(20) | 科目 | |
| daysToGaokao | integer | 距高考天数 | |
| totalStages | integer | 总阶段数 | |
| currentStage | integer | 当前阶段 | 默认1 |
| plans | jsonb | 完整计划的JSON | 嵌套结构，一次查询拿到 |
| progress | jsonb | 进度追踪 | `{"currentStage":1,"completedTasks":[]}` |

**巧思：`plans` 用jsonb而非拆表**——学习计划是复杂的嵌套结构（阶段→任务→子任务），如果拆成多表需要3-4张表+多次JOIN。用jsonb一次查询拿到完整计划，读写都更高效。

**表5：`student_info` — 学生信息**

| 字段 | 类型 | 说明 | 巧思 |
|------|------|------|------|
| id | varchar(36) | UUID主键 | studentId，串联全局 |
| name | varchar(50) | 姓名 | 选填 |
| grade | varchar(10) | 年级 | 高一/高二/高三 |
| subject | varchar(100) | 关注科目 | 逗号分隔或JSON |
| province | varchar(20) | 省份 | 选填 |
| city | varchar(20) | 城市 | 选填 |
| school | varchar(100) | 学校 | 选填 |
| recentScore | numeric(4,1) | 最近成绩 | 选填 |
| scoreType | integer | 分制(150/100/120) | 归一化用 |

**表6：`wrong_questions` — 错题本**

| 字段 | 类型 | 说明 | 巧思 |
|------|------|------|------|
| id | varchar(36) | UUID主键 | |
| studentId | varchar(36) | 学生ID | 索引 |
| questionId | varchar(36) | 题目ID | |
| subject | varchar(20) | 科目 | 索引 |
| category | varchar(100) | 知识点 | 索引 |
| difficulty | varchar(10) | 难度 | |
| wrongCount | integer | 错误次数 | 默认1，累加 |
| lastWrongAt | timestamp | 最后犯错时间 | 每次犯错更新 |
| resolvedAt | timestamp | 解决时间 | null=未解决，有值=已解决 |
| notes | text | 笔记 | 选填 |

**巧思：`wrongCount` 默认1**——新增错题默认错1次，后续重复犯错时+1。不需要额外的"首次犯错"逻辑。

**巧思：`resolvedAt` 用null表示未解决**——不需要额外的 `isResolved` 布尔字段。`WHERE resolvedAt IS NULL` 就是未解决的错题，`WHERE resolvedAt IS NOT NULL` 就是已解决的。null本身就是状态标记。

**表7：`favorite_questions` — 收藏题**

| 字段 | 类型 | 说明 | 巧思 |
|------|------|------|------|
| id | varchar(36) | UUID主键 | |
| studentId | varchar(36) | 学生ID | 索引 |
| questionId | varchar(36) | 题目ID | |
| subject | varchar(20) | 科目 | 索引 |
| category | varchar(100) | 知识点 | |
| difficulty | varchar(10) | 难度 | |
| notes | text | 收藏笔记 | "这道题的解法很巧妙" |
| createdAt | timestamp | 收藏时间 | |

**表8：`question_import_history` — 导入历史**

| 字段 | 类型 | 说明 | 巧思 |
|------|------|------|------|
| id | varchar(36) | UUID主键 | |
| importType | varchar(20) | 导入类型 | "json"/"ai_generate"/"english_generate" |
| totalQuestions | integer | 总题目数 | |
| insertedCount | integer | 成功插入数 | |
| skippedCount | integer | 跳过数(重复) | |
| failedCount | integer | 失败数(格式错误) | |
| fileName | varchar(200) | 文件名 | JSON导入时记录 |
| source | varchar(100) | 来源 | "tiku.cn"/"ai"/"manual" |
| createdAt | timestamp | 导入时间 | 索引 |

#### 12.2 索引策略详解

| 表 | 索引字段 | 查询场景 | 类型 |
|----|---------|---------|------|
| questions | category | 出题时按知识点筛选 | btree |
| questions | difficulty | 出题时按难度筛选 | btree |
| questions | subject | 出题时按科目筛选 | btree |
| questions | questionTag | 按标签筛选（真题/模拟） | btree |
| wrong_questions | studentId | 查询某学生的错题 | btree |
| wrong_questions | subject | 按科目筛选错题 | btree |
| wrong_questions | category | 按知识点筛选错题 | btree |
| assessment_records | mode | 按模式筛选历史 | btree |
| assessment_records | studentId | 查询某学生的评测历史 | btree |
| study_plans | assessmentId | 报告页关联查询 | btree |
| question_import_history | createdAt | 按时间排序导入历史 | btree |
| question_import_history | importType | 按类型筛选 | btree |

**巧思：索引完全按查询场景设计**——不是"给所有字段加索引"，而是只给实际WHERE条件用的字段加。`options` 和 `content` 是jsonb/text类型，不建索引，因为不做全文检索。索引越多写入越慢，每个索引都有成本。

#### 12.3 字段设计细节汇总

| 设计 | 原因 | 巧思 |
|------|------|------|
| `score` 用 `numeric(4,1)` | 支持1.5分等半分题 | 不是所有题都是整数分 |
| `options` 用 `jsonb` | 灵活存储A/B/C/D或更多选项 | 不用固定4列，未来支持多选题 |
| `weakCategories` 用 `jsonb` | 存数组 `["集合","导数"]` | PostgreSQL jsonb原生支持数组查询 |
| `plans` 用 `jsonb` | 学习计划是复杂嵌套结构 | 避免拆成多表，一次查询拿到完整计划 |
| `wrongCount` 默认1 | 新增错题默认错1次 | 后续重复犯错时+1 |
| `resolvedAt` 允许null | 未解决=null，已解决=时间戳 | null本身是状态标记，无需额外布尔字段 |
| `correctRate` 用 `numeric(4,3)` | 存储0.672表示67.2% | 3位小数精度足够 |
| ID用varchar(36)而非serial | UUID支持分布式生成 | 多实例部署时不冲突 |

---

## 十三、知识图谱数据 (`knowledgePoints.ts`)

### 功能：预定义每科目的知识点层级结构

#### 13.1 数据结构

```typescript
export const knowledgePoints: Record<string, Record<string, string[]>> = {
  '数学': {
    '集合': ['集合的含义', '元素与集合关系的判断', '集合的表示法',
             '子集与真子集', '并集及其运算', '交集及其运算',
             '补集及其运算', 'Venn图表达集合的关系及运算'],
    '函数': ['函数的概念', '函数的定义域', '函数的值域',
             '函数的单调性', '函数的奇偶性', '函数的周期性', ...],
    // ... 10个模块，约70个子知识点
  },
  '物理': { ... },
  '化学': { ... },
  '英语': { ... },
  '地理': { ... }
};
```

#### 13.2 辅助函数

```typescript
// 获取某科目的知识点
export function getKnowledgePointsBySubject(subject: string): Record<string, string[]>

// 获取某科目的统计信息
export function getSubjectInfo(subject: string): { modules: number; points: number }
// 示例返回: { modules: 10, points: 70 }
```

**巧思：知识点数据与题库数据分离**——知识点层级是"应该有什么"（规范），题库是"实际有什么"（现实）。两者对比就能发现覆盖空白：如果"复数"在knowledgePoints中有5个子知识点，但题库中0道复数题，说明需要补充。

---

## 十四、API路由全景

### 16个路由的完整参数与返回值

| # | 路由 | 方法 | 功能 | 请求参数 | 返回值 |
|---|------|------|------|---------|--------|
| 1 | `/api/questions/allocate-intelligent` | POST | 智能出题 | `{subject, mode}` | `{selectedQuestions, difficultyDistribution, issues}` |
| 2 | `/api/questions/random` | POST | 随机出题(回退) | `{subject, easyCount, mediumCount, hardCount}` | `{questions[]}` |
| 3 | `/api/questions/count` | GET | 题库计数 | `?subject&category&difficulty` | `{count}` |
| 4 | `/api/questions/stats` | GET | 详细统计 | — | `{bySubject, byDifficulty, byCategory, byTag, byYear, byScore}` |
| 5 | `/api/questions/import` | POST | 批量导入 | `{questions[]}` | `{success, inserted, skipped, failed, importId}` |
| 6 | `/api/questions/export` | GET | 导出题目 | `?subject&category&difficulty` | JSON文件流 |
| 7 | `/api/questions/generate` | POST | AI生成题目 | `{subject, category, count, difficulty, questionType}` | `{success, generated, inserted, skipped}` |
| 8 | `/api/questions/generate-english` | POST | AI生成英语阅读题 | `{topic, count}` | `{success, generated, inserted}` |
| 9 | `/api/questions/generate-chemistry` | POST | AI生成化学题 | `{category, count, difficulty}` | `{success, generated, inserted}` |
| 10 | `/api/questions/score-quality` | POST | 质量评分 | `{questions[]}` | `{scores: [{questionId, totalScore, details}]}` |
| 11 | `/api/questions/deduplicate/resolve-category-conflicts` | POST | 解决分类冲突 | — | `{resolved: number, conflicts: number}` |
| 12 | `/api/assessment/submit` | POST | 提交评测 | `{mode, questions[], answers{}, studentId, subject}` | `{assessmentId, report}` |
| 13 | `/api/assessment/history` | GET | 评测历史 | `?limit&offset&studentId` | `{records[], total, hasMore}` |
| 14 | `/api/assessments/export` | GET | 导出评测记录 | `?assessmentId` or `?studentId` | JSON文件流 |
| 15 | `/api/wrong-questions` | GET/PUT | 错题查询/标记解决 | GET:`?subject` PUT:`{questionId, resolvedAt}` | GET:`{wrongQuestions[]}` PUT:`{success}` |
| 16 | `/api/wrong-questions/stats` | GET | 错题统计 | — | `{totalWrong, unresolvedCount, subjectBreakdown, ...}` |
| 17 | `/api/favorite-questions` | GET/POST/DELETE | 收藏管理 | GET:`?subject` POST:`{questionId, notes}` DELETE:`{questionId}` | 各种 |
| 18 | `/api/tasks/generate-detail` | POST | AI生成任务详情 | `{task, category, stageNumber, subject}` | `{details: {reviewContent[], practiceQuestions[], testContent}}` |
| 19 | `/api/students` | POST | 保存学生信息 | `{name, grade, subject, ...}` | `{studentId}` |
| 20 | `/api/student/info` | GET | 查询学生信息 | `?studentId` | `{name, grade, subject, ...}` |

---

## 十五、全局设计原则

### 15.1 错误处理策略

| 场景 | 策略 | 巧思 |
|------|------|------|
| 智能出题失败 | 自动回退到随机出题 | 用户始终能开始评测 |
| 数据库查询失败 | 返回友好错误 `{error: "查询失败"}` | 不暴露SQL/堆栈等技术细节 |
| AI生成失败 | 提示重试，不留空数据 | 防止空题目入库 |
| JSON解析失败 | try-catch + 友好提示 | 外部采集的数据格式不可控 |
| 题库不足 | `issues` 数组记录问题 | 前端可提示"本次评测题目偏少" |

### 15.2 数据一致性保障

| 场景 | 策略 | 巧思 |
|------|------|------|
| 评测提交 | 题目列表+答案一起发送 | 后端一次性计算，避免多次查询不一致 |
| 错题记录 | `wrongCount` 使用 `+1` 累加 | 防止并发覆盖丢失 |
| 导入去重 | 基于 `content + subject` 组合判断 | 避免同题不同ID重复入库 |
| 答题快照 | assessment_answers 存题目元数据快照 | 原题修改不影响历史记录 |
| 收藏去重 | `studentId + questionId` 唯一约束 | 防止重复收藏 |

### 15.3 扩展性预留

| 预留字段 | 当前用途 | 未来可扩展为 |
|----------|---------|-------------|
| `questionType` | 默认 `single_choice` | 多选题/判断题/填空题/解答题 |
| `questionTag` | real/simulation/practice | 按来源筛选，模拟真实高考 |
| `year` + `province` | 选填 | 按省份按年份分类真题 |
| `passageId` | 英语阅读理解 | 任何需要共享材料的题型 |
| `scoreType` | 150/100/120 | 自定义分制 |
| `imageUrl` | 带图题目 | 支持数学公式图片/几何图形 |
| `notes` (收藏) | 收藏笔记 | 扩展为学习心得/错题反思 |
| `progress` (学习计划) | 进度追踪 | 支持打卡/完成率/里程碑 |

### 15.4 性能优化策略

| 策略 | 实现位置 | 巧思 |
|------|---------|------|
| 索引优化 | 数据库schema | 只给高频查询字段建索引 |
| 分页加载 | 评测历史/题库浏览 | 避免一次加载过多数据 |
| 前端缓存 | localStorage存studentId | 避免重复填写信息 |
| 懒加载 | TaskDetailModal | 点击才生成，不浪费API |
| jsonb存储 | 学习计划/弱项强项 | 避免多表JOIN |
| 快照数据 | assessment_answers | 避免查询时关联原题 |

---

## 十六、用户完整旅程

```
1. 访问首页 (/)
   → 看到5个科目卡片
   → 点击"数学"卡片

2. 填写学生信息 (/student-info?subject=数学)
   → 输入姓名(选填)、年级(高三)
   → 输入最近成绩：120分 / 150分制
   → 选择评测模式：90分标准评测
   → 点击"开始评测"

3. 智能出题 (/quiz?mode=90&subject=数学&studentId=xxx)
   → 后端：知识点轮询 + 贪心选题 → 生成25道题
   → 前端：逐题展示，选项点击高亮
   → 进度条实时更新
   → 答完25题 → 点击"提交评测"

4. 评分引擎 (/api/assessment/submit)
   → 计算总分/得分/正确率
   → 知识点维度分析(薄弱/强项/中间地带)
   → 错题自动写入错题本(wrongCount=1)
   → 生成个性化学习计划(4阶段)
   → 返回 assessmentId

5. 查看报告 (/report?assessmentId=xxx&subject=数学)
   → 成绩总览：85/125分，67.2%，"良好"
   → 高考倒计时：238天
   → 知识点分析：集合80%(强项) / 函数50%(薄弱) / 导数30%(薄弱)
   → 详细知识点树：展开"函数"→ 定义域✅ / 单调性⚠️ / 奇偶性🔴
   → 错题清单：第5题(B→C) / 第8题(A→D) / ...
   → 学习计划：
     阶段1(14天)：基础夯实 → 函数+导数
     阶段2(14天)：能力提升 → 数列+不等式
     阶段3(14天)：重点突破 → 平面向量
     阶段4(14天)：最终冲刺 → 综合强化
   → 点击"掌握函数的定义域"任务 → AI生成详细复习内容

6. 后续操作
   ├── 题库浏览 (/question-bank) → 按科目/知识点/难度筛选
   ├── 错题本 (/wrong-questions) → 查看错误2次的导数题 → 标记已解决
   ├── 收藏题 → 收藏一道解法巧妙的函数题 + 笔记"注意换元法"
   ├── 评测历史 (/assessment-history) → 对比两次评测 ↑5%
   ├── 统计分析 (/stats) → 发现化学难题只有3道
   └── 再次评测 → 追踪进步

7. 管理员操作
   ├── 导入题目 (/admin/import-questions) → 上传JSON或AI生成
   ├── AI生成英语阅读题 → 一篇材料+5道理解题
   ├── 质量评分 → 发现10道题低于60分
   ├── 去重 → 干跑模式预览 → 确认后执行
   └── 统计分析 → 发现"复数"知识点0题 → 补充导入
```

---

## 十七、技术栈与依赖

| 技术 | 版本 | 用途 |
|------|------|------|
| Next.js | 16 | App Router全栈框架 |
| React | 19 | 前端UI |
| TypeScript | 5 | 类型安全 |
| Tailwind CSS | 4 | 样式 |
| shadcn/ui | — | UI组件库(基于Radix UI) |
| Drizzle ORM | — | 数据库ORM |
| PostgreSQL | — | 关系型数据库 |
| coze-coding-dev-sdk | — | S3Storage + LLMClient |
| DeepSeek V3.2 | — | AI分析/题目生成 |
| Lucide Icons | — | 图标库 |
| UUID | — | 唯一ID生成 |

---

## 十八、文件目录结构

```
src/
├── app/                          # Next.js App Router
│   ├── page.tsx                  # 首页(科目选择)
│   ├── student-info/page.tsx     # 学生信息填写
│   ├── quiz/page.tsx             # 答题界面
│   ├── report/page.tsx           # 评测报告
│   ├── question-bank/page.tsx    # 题库浏览
│   ├── wrong-questions/page.tsx  # 错题本+收藏
│   ├── assessment-history/page.tsx # 评测历史
│   ├── stats/page.tsx            # 统计分析
│   ├── questions/page.tsx        # 题目详情
│   ├── subjects/geography/page.tsx # 地理专题
│   ├── admin/
│   │   ├── import-questions/page.tsx  # 题目导入
│   │   └── generate-questions/page.tsx # AI生成
│   └── api/                      # API路由
│       ├── questions/            # 题目相关API
│       │   ├── allocate-intelligent/route.ts
│       │   ├── count/route.ts
│       │   ├── stats/route.ts
│       │   ├── import/route.ts
│       │   ├── export/route.ts
│       │   ├── generate/route.ts
│       │   ├── generate-english/route.ts
│       │   ├── generate-chemistry/route.ts
│       │   ├── score-quality/route.ts
│       │   └── deduplicate/resolve-category-conflicts/route.ts
│       ├── assessment/
│       │   └── submit/route.ts
│       ├── assessments/
│       │   └── export/route.ts
│       ├── wrong-questions/       # 错题API
│       │   └── route.ts
│       ├── favorite-questions/    # 收藏API
│       │   └── route.ts
│       ├── tasks/
│       │   └── generate-detail/route.ts
│       ├── students/route.ts
│       └── student/info/route.ts
├── components/
│   ├── DetailedKnowledge.tsx     # 知识点树形组件
│   └── TaskDetailModal.tsx       # 任务详情弹窗
├── config/
│   └── assessmentModes.ts        # 评测模式配置
├── data/
│   └── knowledgePoints.ts        # 知识点层级数据
├── lib/
│   ├── intelligentQuestionAllocator.ts  # 智能出题引擎
│   ├── optimizedQuestionAllocator.ts    # 优化出题(备用)
│   ├── studyPlanGenerator.ts            # 学习计划生成器
│   └── questionQualityScorer.ts         # 题目质量评分
├── storage/database/
│   ├── shared/schema.ts          # 数据库Schema(8张表)
│   ├── assessmentManager.ts      # 评测数据管理
│   ├── questionManager.ts        # 题目数据管理
│   ├── wrongQuestionManager.ts   # 错题数据管理
│   └── studentManager.ts         # 学生数据管理
└── scripts/                      # 数据脚本
    ├── import-chemistry-questions.ts
    ├── import-math-questions.ts
    ├── chemistry-single-choice-questions.json
    ├── math-sets-questions.json
    ├── deduplicate-questions.ts
    ├── deduplicate-questions-dry-run.ts
    ├── deduplicate-exact-duplicates.ts
    └── find-duplicate-questions.ts
```
