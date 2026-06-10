# 高考智能评测平台 — 全景功能文档

> 按板块 → 功能 → 子功能 → 细节 → 巧思 五级结构，完整描述整个App

---

## 一、首页入口 (`/`)

### 功能：学生信息采集 + 学科评测入口

#### 1.1 学生信息填写

| 子功能 | 细节 | 巧思 |
|--------|------|------|
| 姓名输入 | 文本框，选填 | 允许匿名评测，降低使用门槛 |
| 年级选择 | 下拉菜单：高一/高二/高三 | 不同年级可能影响后续出题难度倾向 |
| 科目选择 | 多选：数学/物理/化学/英语/地理 | 至少选1科才能进入评测 |
| 省份/城市 | 文本框，选填 | 为未来按省份高考卷分类预留 |
| 学校名称 | 文本框，选填 | 同上，预留维度 |
| 最近成绩 | 数字输入 + 分制选择（150/100/120） | 分制选择是关键——让不同科目成绩可归一化对比 |
| 保存到数据库 | 写入 `student_info` 表，生成唯一 studentId | studentId 串联后续所有评测、错题、收藏数据 |

**巧思**：`recentScore` + `scoreType` 双字段设计——数学150分制、物理100分制，不统一分制就无法横向对比。用户输入"120分"时必须说明是"150分制的120"还是"100分制的120"。

#### 1.2 评测模式选择

| 模式 | 分值 | 题量 | 定位 |
|------|------|------|------|
| 60分快速评测 | 55 | 10-15题 | 碎片时间自测，快速定位薄弱点 |
| 90分标准评测 | 85 | 15-25题 | 日常练习标准配置 |
| 120分深度评测 | 115 | 25-40题 | 模拟考试体验 |
| 完整测评（40题） | 按科目浮动 | 40题 | 全面评估，生成详细学习计划 |

**巧思**：60/90/120只是用户可感知的"档位名"，实际目标分数是55/85/115——因为题库中题目分值无法精确凑到整数目标，提前做了校准避免"总分58分但目标是60分"的尴尬。

#### 1.3 进入评测流程

```
首页 → 填写信息 → 选择科目+模式 → /quiz?mode=60&subject=数学&studentId=xxx
```

---

## 二、智能出题引擎

### 功能：根据科目和模式自动组卷

#### 2.1 模式配置体系 (`assessmentModes.ts`)

| 层级 | 用途 | 示例 |
|------|------|------|
| SUBJECT_150_MODES | 语数外标准测试（总分310） | 数学基础/标准/提升 |
| SUBJECT_100_MODES | 理科标准测试（总分175-280） | 物理标准100分 |
| PRACTICE_MODES | 日常练习（总分100，30题） | 标准练习 |
| FULL_ASSESSMENT_MODES | 完整测评（40题） | 全面评估 |

每个模式包含4组参数：
- `count`：各难度题目数量
- `scoreRange`：各难度单题分值区间（如简单题4-5分，压轴题10-17分）
- `percentage`：各难度分数占比
- `totalScore`：模式总分

**巧思**：`scoreRange`不是装饰字段——出题算法用它做硬约束，保证"压轴题不会选出4分的题，基础题不会选出17分的题"。

#### 2.2 按科目差异化配置

| 科目 | 总分 | 简单题占比 | 难题占比 | 特殊调整 |
|------|------|-----------|---------|---------|
| 数学 | 310 | 23% | 38% | 压轴题最高17分（模拟解答题） |
| 英语 | 280 | 39% | 22% | 基础题最低1-2分（模拟听力/阅读小题） |
| 化学 | 280 | 46% | 10% | 难题占比大幅降低（题库中化学难题少） |
| 地理 | 175 | 40% | 25% | 所有题目3-6分（无大题） |
| 物理 | 280 | 38% | 24% | 中等分值区间较宽 |

**巧思**：化学难题只分配4道(10%)而非标准20%——这是根据实际题库校准的结果。如果理想化地按20%分配，可能根本选不出足够的化学难题。

#### 2.3 智能分配算法 (`intelligentQuestionAllocator.ts`)

**核心流程**：
```
科目+模式ID → 查找AssessmentMode配置
    → 题库按difficulty分为easy/medium/hard三组
    → 对每组调用 allocateByDifficulty()
    → 汇总 → 最终题目集
```

**策略1：知识点轮询法（主策略）**
1. 将该难度的题目按 `category`（知识点）分组
2. 生成知识点轮询序列：`[集合, 函数, 导数, 不等式, 数列, ...]`
3. 每轮从每个知识点选1题（调用 `selectBestQuestion()`）
4. 多轮循环直到选够目标数量

**巧思**：轮询保证知识点覆盖的均匀性——如果纯随机，20题可能15题都是"集合"，完全忽略"导数"。轮询让每个知识点至少出1题，再做第二轮。

**策略2：填充补足法（兜底策略）**
- 如果轮询后题目数不够（某些知识点题目不足），从剩余所有题目按序填充
- 保证即使题库分布不均也能凑够题数

**`selectBestQuestion()` 选题逻辑**：
```
计算剩余目标分数 remainingScore
if remainingScore <= 最低分值:
    → 随机选一道最低分题目
else:
    → 按与remainingScore的距离排序
    → 过滤出在scoreRange范围内的题目
    → 从中随机选一道
```

**巧思**：这是贪心算法——每一步都选"最接近剩余目标分值"的题目，使得最终总分尽可能贴近模式总分。

#### 2.4 API路由 (`/api/questions/allocate-intelligent`)

```
POST { subject, mode }
  → intelligentQuestionAllocator.allocate(subject, modeId)
  → 返回: { selectedQuestions, difficultyDistribution, issues }
```

- 失败时自动回退到 `/api/questions/random`（旧版随机出题）
- `issues` 数组记录分配过程中的问题（如某知识点题目不足）

---

## 三、答题界面 (`/quiz`)

### 功能：在线逐题作答

#### 3.1 页面结构

| 区域 | 细节 | 巧思 |
|------|------|------|
| 顶部栏 | 显示模式名+科目、已答题数/总题数、提交按钮 | sticky定位，滚动时始终可见 |
| 进度条 | 蓝色渐变进度条，实时反映当前浏览位置 | `transition-all duration-300` 平滑动画 |
| 题目卡片 | 每题一张卡片：题号+知识点+难度标签+分值 | 当前题目 `ring-2 ring-blue-500` 高亮 |
| 阅读材料 | 英语题显示灰色背景的阅读材料区 | `readingMaterial` + `passageId` 字段支持 |
| 选项按钮 | A/B/C/D四选一，点击即选中高亮 | 自动清洗选项文本中的"A."前缀 |

#### 3.2 选项文本清洗

```typescript
cleanOptionText(option: string): string {
  return option.replace(/^[A-D][.、,，]\s*/, '');
}
```

**巧思**：题库数据中选项文本可能自带"A."、"B、"等前缀，显示时再统一加上字母标号，避免出现"A. A.选项内容"的重复。

#### 3.3 状态管理

```
questions[] ← 从API加载的题目列表
answers{}   ← { questionId: "A" } 用户答案映射
currentIndex ← 当前聚焦的题目索引
```

- 答案变更即更新 `answers` 对象，无需持久化
- 切题不丢失答案（内存态保持）
- 已答题目显示绿色对勾图标

#### 3.4 提交流程

```
点击"提交评测" → POST /api/assessment/submit
  { mode, questions, answers, studentId, subject }
  → 返回 assessmentId
  → 跳转 /report?assessmentId=xxx&subject=数学
```

**巧思**：提交时把完整题目列表+答案一起发送，后端无需重新查询题目，减少数据库请求。

---

## 四、评分引擎 (`/api/assessment/submit`)

### 功能：计算得分 + 知识点分析 + 生成学习计划

#### 4.1 评分逻辑

```typescript
for each question:
  totalScore += question.score
  if (userAnswer === correctAnswer):
    earnedScore += score, correctCount++
  else:
    wrongCount++
  // 按知识点统计
  categoryStats[category].total++
  if (isCorrect) categoryStats[category].correct++
```

#### 4.2 薄弱/强项判定

| 正确率 | 判定 | 处理 |
|--------|------|------|
| < 50% | 薄弱知识点 | 加入 `weakCategories` |
| 50%-80% | 中等 | **不归类**（中间地带） |
| >= 80% | 强项 | 加入 `strongCategories` |

**巧思**：50%-80%的"中间地带"不做归类——避免"非强即弱"的粗暴二分法，为学习计划提供更细致的参考。一个正确率65%的知识点，既不是完全不会，也不是已经掌握，需要持续关注。

#### 4.3 自动记录错题

```typescript
// 答错的题目自动写入 wrong_questions 表
if (!isCorrect) {
  // 如果已存在 → wrongCount + 1, lastWrongAt 更新
  // 如果不存在 → 新建记录
}
```

**巧思**：`wrongCount` 累加机制——不是简单的"对/错"标记，而是记录"错了几次"。错3次的知识点比错1次的更值得重点关注。

#### 4.4 数据持久化

一次评测写入3张表：

| 表 | 内容 | 关联 |
|----|------|------|
| `assessment_records` | 总分/得分/正确率/薄弱/强项 | 主记录 |
| `assessment_answers` | 每题的答案/对错/得分 | 通过 assessmentId 关联 |
| `study_plans` | 生成的学习计划 | 通过 assessmentId 关联 |

---

## 五、评测报告 (`/report`)

### 功能：多维度可视化展示评测结果

#### 5.1 报告结构

| 板块 | 内容 | 巧思 |
|------|------|------|
| 成绩总览 | 总分/得分/正确率 + 环形进度条 | 大数字+视觉化，一秒看懂 |
| 高考倒计时 | 距离6月7日的天数 | 最少1天（避免0或负数） |
| 学生水平标签 | 优秀/良好/中等/及格/薄弱 | 双指标判定 |
| 知识点分析 | 每个知识点的正确率 + 强/弱标签 | 颜色编码：绿色强项/红色薄弱 |
| 错题清单 | 每道错题的题目/你的答案/正确答案 | 可跳转查看详情 |
| 学习计划 | 阶段化学习路径 + 优先级排序 | 详见第六板块 |

#### 5.2 学生水平5级判定

```
优秀: correctRate >= 0.8 或 earnedScore >= 100
良好: correctRate >= 0.6 或 earnedScore >= 80
中等: correctRate >= 0.4 或 earnedScore >= 60
及格: correctRate >= 0.2 或 earnedScore >= 40
薄弱: 其他
```

**巧思**：双指标（正确率 OR 得分）——防止"只答了1题且答对"导致正确率100%的极端情况。得分是更稳定的指标。

#### 5.3 分数提升估算

```typescript
baseImprovements = {
  薄弱: 0.2,  // 基础差 → 提升空间大 → 20%
  及格: 0.15,
  中等: 0.12,
  良好: 0.08,
  优秀: 0.05  // 优秀 → 提升空间小 → 5%
}
stageBonus = stages * 0.02  // 每多一个阶段+2%
```

**巧思**：提升估算体现边际递减——薄弱学生有更大提升空间(20%)，优秀学生提升空间有限(5%)。同时时间越充裕（阶段越多），提升越大。

---

## 六、学习计划生成器 (`studyPlanGenerator.ts`)

### 功能：基于评测结果生成个性化学习计划

#### 6.1 多维度科目知识图谱

每个科目有3张映射表：

| 映射 | 用途 | 示例 |
|------|------|------|
| `categoryDifficulty` | 知识点→难度级别 | 集合=easy, 导数=hard |
| `categoryWeights` | 知识点→高考分值占比 | 函数与导数=25分, 复数=2分 |
| `subCategories` | 知识点→子知识点列表 | 函数→[定义域,单调性,奇偶性,...] |

**巧思**：`categoryWeights` 是整个系统的"价值锚点"——函数与导数(25分)的优先级天然高于复数(2分)，这是高考现实决定的。

#### 6.2 优先级算法 — 三层决策

**第一层：基础优先级**
```
correctRate < 0.4 且 weight >= 10 → priority = 100 (高频低掌握，最紧急)
correctRate < 0.6 且 weight >= 8  → priority = 80  (重要待加强)
correctRate < 0.7                → priority = 60  (基础不扎实)
correctRate >= 0.8               → priority = 10  (已掌握)
```

**第二层：因材施教调整**
```
薄弱/及格学生:
  + 简单知识点 +20 (容易得分，快速提分)
  + 困难知识点 -30 (超出能力，暂不碰)

优秀学生:
  + 困难知识点 +30 (冲刺高分，攻克压轴)
```

**巧思**：同一个知识点，对不同水平学生优先级完全不同——薄弱学生先学容易拿分的，优秀学生攻克压轴题。这就是算法层面的"因材施教"。

**第三层：完全掌握排除**
```
correctRate >= 0.9 → priority = 0 (无需再学)
```

#### 6.3 阶段划分策略

| 阶段 | 时间占比 | 目标 | 选取知识点 |
|------|---------|------|-----------|
| 基础夯实 | 前30% | 补最短板 | 优先级最高的知识点 |
| 能力提升 | 30%-60% | 稳固中等 | 优先级中等的知识点 |
| 重点突破 | 60%-80% | 攻克难点 | 剩余薄弱知识点 |
| 最终冲刺 | 80%-100% | 综合提升 | 强制命名为"最终冲刺" |

**巧思**：最后一阶段强制命名为"最终冲刺"——无论前面阶段的命名逻辑如何，最后都是冲刺。每阶段默认14天，根据高考倒计时动态计算阶段数。

#### 6.4 高考倒计时驱动

```typescript
function calculateDaysToGaokao() {
  const gaokaoDate = new Date(今年, 5, 7); // 6月7日
  if (today > gaokaoDate) gaokaoDate.setFullYear(年+1);
  return Math.max(diffDays, 1); // 最少1天
}
```

**巧思**：`Math.max(diffDays, 1)`——避免倒计时为0或负数导致阶段数为0的除零错误。

---

## 七、题库管理

### 功能：题目浏览/筛选/导入/导出/质量管理

#### 7.1 题库浏览 (`/question-bank`)

| 子功能 | 细节 | 巧思 |
|--------|------|------|
| 三维筛选 | 科目/知识点/难度 独立下拉筛选 | 筛选条件变化自动触发重新加载 |
| 关键词搜索 | 搜索知识点或科目名 | 前端二次过滤（API返回100条，前端再筛选） |
| 统计卡片 | 总题数/各科题数/难度分布/年份分布 | 一屏看懂题库全貌 |
| 科目颜色编码 | 数学=蓝/物理=绿/化学=紫/英语=橙 | 视觉一致性，贯穿全站 |
| 导出功能 | 导出当前筛选结果为JSON | `fetch + blob` 方式下载，避免跨域问题 |
| 导入入口 | 跳转到 `/admin/import-questions` | 分离管理功能 |

#### 7.2 题目导入 (`/admin/import-questions`)

| 子功能 | 细节 | 巧思 |
|--------|------|------|
| JSON文件上传 | 支持拖拽上传 `.json` 文件 | 前端解析后调用 `/api/questions/import` |
| AI批量生成 | 选择科目+知识点+数量 → LLM生成 | 调用 `/api/questions/generate` |
| 英语阅读生成 | 生成阅读理解题（含阅读材料） | 调用 `/api/questions/generate-english` |
| 去重检查 | 导入时根据 content+subject 检查重复 | 避免同一道题重复入库 |
| 导入历史 | `question_import_history` 表记录每次导入 | 可追溯：什么时间导入了多少题、跳过了多少 |

**巧思**：导入历史的 `skippedCount` + `failedCount` 分开统计——跳过是因为重复，失败是因为数据格式错误，原因不同，处理方式不同。

#### 7.3 AI题目生成 (`/api/questions/generate`)

```
POST { subject, category, count, questionType, difficulty }
  → 调用 DeepSeek V3.2 LLM
  → 流式生成题目JSON
  → 解析后批量入库
```

**巧思**：使用LLM生成而非手动录入——适合题库中知识点覆盖不足时快速补充。

#### 7.4 英语阅读理解生成 (`/api/questions/generate-english`)

特殊处理：
- 生成一篇英语阅读材料
- 基于材料生成3-5道理解题
- 所有题目共享 `passageId` 和 `readingMaterial` 字段
- 前端答题时，同组题目共享阅读材料展示区

**巧思**：`passageId` 关联机制——同一篇阅读材料的所有题目通过相同的 passageId 串联，答题时只需展示一次阅读材料。

#### 7.5 题目质量管理

| 工具 | 功能 | 巧思 |
|------|------|------|
| `questionQualityScorer.ts` | 给每道题打质量分 | 多维度评分：完整度/选项合理性/难度一致性 |
| 去重脚本 | `deduplicate-questions.ts` | 按内容相似度去重，保留质量分最高的 |
| 分类冲突解决 | `resolve-category-conflicts` API | 相同题目被归入不同知识点时，取多数投票结果 |
| 干跑模式 | `deduplicate-questions-dry-run.ts` | 只预览去重结果，不实际执行 |

**巧思**：干跑模式——数据操作前的"安全网"。先看效果再决定是否执行，防止误删。

---

## 八、错题本 (`/wrong-questions`)

### 功能：错题管理 + 收藏管理

#### 8.1 错题本

| 子功能 | 细节 | 巧思 |
|--------|------|------|
| 自动收录 | 评测答错 → 自动写入 `wrong_questions` 表 | 无需手动添加 |
| 错误次数追踪 | `wrongCount` 字段，每次再错+1 | 区分"偶尔失误"和"反复出错" |
| 标记已解决 | PUT请求更新 `resolvedAt` 字段 | 已解决的错题从列表移除，但数据保留 |
| 按科目筛选 | 前端Tab切换 | 切换后重新加载数据 |
| 统计卡片 | 总错题数/最薄弱科目/需重点突破的知识点 | 一目了然的诊断 |

**巧思**：`resolvedAt` 而非删除——错题数据永远保留。学生可以回顾自己曾经的错题，即使已经"解决"了。这在学习分析中有价值。

#### 8.2 收藏题

| 子功能 | 细节 | 巧思 |
|--------|------|------|
| 收藏题目 | 写入 `favorite_questions` 表 | 独立于错题，主动收藏"好题" |
| 取消收藏 | DELETE请求删除记录 | 前端即时移除 |
| 笔记功能 | `notes` 字段，记录收藏原因 | 学习心得留痕 |
| 按科目筛选 | 与错题本共享筛选栏 | 统一交互 |

**巧思**：收藏与错题分离——错题是"不会的"，收藏是"值得再看的"。一个题可以既是错题又是收藏题，两个维度独立管理。

---

## 九、评测历史 (`/assessment-history`)

### 功能：历史评测记录回顾

| 子功能 | 细节 | 巧思 |
|--------|------|------|
| 分页加载 | 每页10条，支持翻页 | 避免一次加载过多数据 |
| 学生筛选 | 通过 `studentId` 参数过滤 | 同一设备多人使用时可区分 |
| 查看报告 | 点击跳转 `/report?assessmentId=xxx` | 永久可回看，评测数据不删除 |
| 导出记录 | 单条/全部导出为JSON | `Content-Disposition` 头控制文件名 |
| 趋势指示 | 上升箭头/下降箭头表示成绩趋势 | 最近两次评测对比 |

**巧思**：导出文件名从 `Content-Disposition` 头解析——而非前端硬编码。这样后端可以生成带日期/科目的语义化文件名。

---

## 十、统计分析 (`/stats`)

### 功能：题库数据的多维统计

| 子功能 | 细节 | 巧思 |
|--------|------|------|
| 按科目统计 | 每个科目的总题数 | 科目间横向对比 |
| 按难度统计 | easy/medium/hard各多少题 | 检测题库难度分布是否合理 |
| 按分值统计 | 各分值区间的题目数 | 验证 `scoreRange` 配置是否有足够题目支撑 |
| 按知识点统计 | 每个知识点的题目数 | 发现覆盖空白——某些知识点可能0题 |
| 按标签统计 | 真题(real)/模拟(simulation)/练习(practice) | 评估题库来源质量 |
| 科目切换 | 前端Tab切换，切换后重新渲染 | 全部/数学/物理/化学/英语/地理 |

**巧思**：这个页面本质上是题库的"健康检查仪表盘"——管理员可以一眼看出"化学难题只有3道，不够出一份完整测试卷"，然后针对性地补充题目。

---

## 十一、数据层设计

### 功能：PostgreSQL + Drizzle ORM 持久化

#### 11.1 表结构全景

| 表 | 主键 | 核心字段 | 索引 |
|----|------|---------|------|
| `questions` | id(36) | content, options, difficulty, category, subject, score, correctAnswer, imageUrl, readingMaterial, passageId, year, province, questionType, questionTag | category, difficulty, subject, tag |
| `assessment_records` | id(36) | mode, totalScore, earnedScore, correctCount, wrongCount, correctRate, weakCategories, strongCategories, studentId | mode, studentId |
| `assessment_answers` | id(36) | assessmentId, questionId, userAnswer, isCorrect, category, difficulty, score, earnedScore | — |
| `study_plans` | id(36) | assessmentId, daysToGaokao, totalStages, currentStage, plans(JSON), progress(JSON) | assessmentId |
| `student_info` | id(36) | name, grade, subject, province, city, school, recentScore, scoreType | — |
| `wrong_questions` | id(36) | studentId, questionId, subject, category, difficulty, wrongCount, lastWrongAt, resolvedAt, notes | studentId, subject, category |
| `favorite_questions` | id(36) | studentId, questionId, subject, category, difficulty, notes | studentId, subject |
| `question_import_history` | id(36) | importType, totalQuestions, insertedCount, skippedCount, failedCount, fileName, source | createdAt, importType |

#### 11.2 索引策略

- `questions`: 4个btree索引（category, difficulty, subject, tag）——出题查询的高频过滤条件
- `wrong_questions`: 3个索引（studentId, subject, category）——错题本查询的核心条件
- `assessment_records`: 2个索引（mode, studentId）——评测历史的过滤条件
- `study_plans`: 1个索引（assessmentId）——报告页关联查询

**巧思**：索引完全按查询场景设计——不是"给所有字段加索引"，而是只给实际WHERE条件用的字段加。`options` 和 `content` 是jsonb/text类型，不建索引，因为不做全文检索。

#### 11.3 字段设计细节

| 设计 | 原因 | 巧思 |
|------|------|------|
| `score` 用 `numeric(4,1)` | 支持1.5分等半分题 | 不是所有题都是整数分 |
| `options` 用 `jsonb` | 灵活存储A/B/C/D或更多选项 | 不用固定4列，未来支持多选题 |
| `weakCategories` 用 `jsonb` | 存数组 `["集合","导数"]` | PostgreSQL jsonb原生支持数组查询 |
| `plans` 用 `jsonb` | 学习计划是复杂嵌套结构 | 避免拆成多表，一次查询拿到完整计划 |
| `wrongCount` 默认1 | 新增错题默认错1次 | 后续重复犯错时+1 |
| `resolvedAt` 允许null | 未解决=null，已解决=时间戳 | null本身是状态标记，无需额外布尔字段 |

---

## 十二、API路由全景

| 路由 | 方法 | 功能 | 关键参数 |
|------|------|------|---------|
| `/api/questions/allocate-intelligent` | POST | 智能出题 | subject, mode |
| `/api/questions/random` | POST | 随机出题（回退） | subject, easyCount, mediumCount, hardCount |
| `/api/questions/count` | GET | 题库统计 | subject, category, difficulty(筛选) |
| `/api/questions/stats` | GET | 详细统计 | — |
| `/api/questions/import` | POST | 批量导入 | questions[] |
| `/api/questions/export` | GET | 导出题目 | subject, category, difficulty(筛选) |
| `/api/questions/generate` | POST | AI生成题目 | subject, category, count, difficulty |
| `/api/questions/generate-english` | POST | AI生成英语阅读题 | topic, count |
| `/api/questions/score-quality` | POST | 质量评分 | questions[] |
| `/api/questions/deduplicate/resolve-category-conflicts` | POST | 解决分类冲突 | — |
| `/api/assessment/submit` | POST | 提交评测 | mode, questions, answers, studentId, subject |
| `/api/assessment/history` | GET | 评测历史 | limit, offset, studentId |
| `/api/assessments/export` | GET | 导出评测记录 | assessmentId |
| `/api/wrong-questions` | GET/PUT | 错题查询/标记解决 | subject, questionId |
| `/api/wrong-questions/stats` | GET | 错题统计 | — |
| `/api/favorite-questions` | GET/POST/DELETE | 收藏管理 | subject, questionId |
| `/api/tasks/generate-detail` | POST | AI生成任务详情 | taskTitle |

---

## 十三、知识点评测详情组件

### 功能：知识点树形浏览 + AI解读

| 子功能 | 细节 | 巧思 |
|--------|------|------|
| 知识点树 | 按学科→模块→章节→知识点 四级展开 | `knowledgePoints.ts` 预定义完整知识图谱 |
| AI解读 | 点击知识点 → 调用LLM生成详细解析 | `/api/tasks/generate-detail` 路由 |
| 流式输出 | AI解读通过SSE流式返回 | 打字机效果，降低等待焦虑 |
| 任务详情弹窗 | `TaskDetailModal` 组件展示AI解读 | 支持Markdown渲染 |

**巧思**：知识点不是简单的标签列表，而是有层级结构的树。用户可以按需展开，从"函数"→"单调性"→"单调性判断方法"逐级深入。

---

## 十四、全局设计原则

### 14.1 错误处理策略

| 场景 | 策略 | 巧思 |
|------|------|------|
| 智能出题失败 | 自动回退到随机出题 | 保证用户始终能开始评测 |
| 数据库查询失败 | 返回友好错误提示 | 不暴露技术细节 |
| AI生成失败 | 提示重试 | 不留空数据 |

### 14.2 数据一致性

- 评测提交时：题目列表+答案一起发送，后端一次性计算，避免多次查询不一致
- 错题记录时：`wrongCount` 使用 `+1` 累加而非覆盖，防止并发丢失
- 导入去重时：基于 `content + subject` 组合判断，避免同题不同ID重复入库

### 14.3 扩展性预留

| 预留 | 实现 | 未来可扩展为 |
|------|------|-------------|
| `questionType` 字段 | 默认 `single_choice` | 多选题/判断题/填空题/解答题 |
| `questionTag` 字段 | real/simulation/practice | 按来源筛选，模拟真实高考 |
| `year` + `province` 字段 | 选填 | 按省份按年份分类真题 |
| `passageId` 字段 | 英语阅读理解 | 任何需要共享材料的题型（如综合题） |
| `scoreType` 字段 | 150/100/120 | 自定义分制 |

---

## 十五、用户完整旅程

```
1. 访问首页 → 填写学生信息 → 保存到数据库
2. 选择科目(数学) + 模式(90分) → 进入评测
3. 智能出题引擎 → 知识点轮询+贪心选题 → 生成25道题
4. 逐题作答 → 选项高亮 → 进度条实时更新
5. 提交评测 → 评分引擎计算
   ├── 总分/得分/正确率
   ├── 知识点维度分析(薄弱/强项)
   ├── 错题自动写入错题本
   └── 生成个性化学习计划
6. 查看报告 → 多维可视化
   ├── 成绩总览
   ├── 知识点分析
   ├── 错题清单
   └── 学习计划(4阶段)
7. 后续操作
   ├── 题库浏览 → 按科目/知识点/难度筛选
   ├── 错题本 → 标记已解决/查看错误次数
   ├── 收藏题 → 主动收藏好题+笔记
   ├── 评测历史 → 回看历史报告/导出数据
   ├── 统计分析 → 题库健康检查
   └── 再次评测 → 追踪进步
```
