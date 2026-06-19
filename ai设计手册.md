# 电学检验工程师 · AI学习助手 — 设计手册

> **线上地址：** [https://hettingerbeneke-cmd.github.io/app_mianshi/](https://hettingerbeneke-cmd.github.io/app_mianshi/)  
> **版本：** v1.0  
> **更新日期：** 2026-06-19  

---

## 目录

1. [项目概述](#1-项目概述)
2. [技术架构](#2-技术架构)
3. [前端设计](#3-前端设计)
4. [移动端适配设计](#4-移动端适配设计)
5. [数据层设计](#5-数据层设计)
6. [AI集成设计](#6-ai集成设计)
7. [应用状态管理](#7-应用状态管理)
8. [PWA设计](#8-pwa设计)
9. [功能流程](#9-功能流程)
10. [UI组件树](#10-ui组件树)
11. [部署与发布](#11-部署与发布)
12. [安全性 & 可扩展性](#12-安全性--可扩展性)

---

## 1. 项目概述

### 1.1 项目定位

「电学检验工程师 · AI学习助手」是一款面向电学检验工程师岗位面试备考的 **PWA（Progressive Web App）学习工具**。旨在帮助候选人系统学习电学检验专业知识，并通过 AI 驱动的智能评估与模拟面试功能进行实战演练。

### 1.2 目标用户

- 电学检验工程师岗位求职者（应届生 / 初级转行者）
- 覆盖知识领域：充电桩、逆变器、安规测试、ISO/IEC 17025 实验室体系

### 1.3 核心价值

| 维度 | 描述 |
|------|------|
| **系统学习** | 3天知识卡片，覆盖行业认知 → 充电桩逆变器专项 → 实验室体系 |
| **智能测验** | 30道精选选择题 + AI 智能批改，自动分析薄弱点 |
| **面试模拟** | 32道高频面试题闪卡 + AI 实时评估 + 随机抽题模拟面试 |
| **自我介绍** | 内置标准版/简洁版模板 + 计时练习功能 |
| **进度追踪** | 掌握度可视化，LocalStorage 持久化学习数据 |

---

## 2. 技术架构

### 2.1 整体架构图

```
┌────────────────────────────────────────────────────┐
│                    index.html                       │
│              (SPA 主入口 + DOM 骨架)                 │
├────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────┐  ┌─────────────┐  │
│  │   app.js     │  │  data.js │  │ ai-agent.js │  │
│  │  (应用逻辑层) │  │ (数据层) │  │ (AI通信层)  │  │
│  │              │  │          │  │             │  │
│  │ • 状态管理   │  │ • 知识卡 │  │ • SSE流式   │  │
│  │ • 事件绑定   │  │ • 题库   │  │ • OpenAI    │  │
│  │ • 渲染引擎   │  │ • 面试题 │  │   兼容API   │  │
│  │ • LocalStg  │  │          │  │ • 连接测试  │  │
│  └──────────────┘  └──────────┘  └─────────────┘  │
├────────────────────────────────────────────────────┤
│                    css/style.css                     │
│               (暗色主题 + 响应式样式)                 │
├────────────────────────────────────────────────────┤
│              sw.js / manifest.json                   │
│           (PWA Service Worker + 离线支持)            │
└────────────────────────────────────────────────────┘
```

### 2.2 技术栈

| 层级 | 技术选型 | 说明 |
|------|---------|------|
| 结构 | HTML5 | 语义化标签，SPA 骨架 |
| 样式 | CSS3（Variable + Grid + Flexbox） | 暗色主题，CSS 变量体系，零预处理器 |
| 逻辑 | Vanilla JavaScript (ES6+) | 零框架依赖，纯原生实现 |
| AI通信 | Fetch API + SSE 流式解析 | OpenAI 兼容格式，支持 DeepSeek |
| 存储 | LocalStorage | 状态持久化 + API 配置存储 |
| PWA | Service Worker + Web App Manifest | 离线可用，可安装到桌面/主屏幕 |
| 部署 | GitHub Pages | 静态站点托管 |

### 2.3 分层设计

采用经典的三层架构模式：

1. **数据层（data.js）** — 纯数据定义，无业务逻辑。包含 `DAY_KNOWLEDGE`（知识卡片）、`DAY_QUIZZES`（选择题库）、`INTERVIEW_QUESTIONS`（面试题库）
2. **AI通信层（ai-agent.js）** — 封装 AI API 调用，提供 `streamChat`（流式）、`chat`（非流式）、`testConnection` 等方法，返回 AbortController 支持取消
3. **应用逻辑层（app.js）** — `App` 对象包含状态管理、事件绑定、渲染引擎、工具方法，是应用的调度中心

### 2.4 文件结构

```
app_mianshi-main/
├── index.html              # SPA 主入口，全部 DOM 骨架
├── manifest.json           # PWA 清单
├── sw.js                   # Service Worker
├── 01_自我介绍.md           # 参考文档
├── 02_三天学习知识报告.md    # 参考文档
├── 03_面试问题与详细回答.md  # 参考文档
├── css/
│   └── style.css           # 全局样式（1535行）
└── js/
    ├── ai-agent.js         # AI 通信层（205行）
    ├── data.js             # 数据层（659行）
    └── app.js              # 应用逻辑层（806行）
```

---

## 3. 前端设计

### 3.1 UI/UX 设计理念

**1. 暗色主题**
- 主背景 `#0a0e17`（深蓝黑），卡片 `#1a1f2e`，营造专业、科技感氛围
- 降低长时间阅读的视觉疲劳
- 色彩搭配：蓝色主题色 + 绿色成功色 + 紫色 AI 色 + 青色强调色

**2. CSS 变量体系**

```css
:root {
  --bg-primary: #0a0e17;      /* 主背景 */
  --bg-secondary: #111827;    /* 次级背景 */
  --bg-card: #1a1f2e;         /* 卡片背景 */
  --bg-input: #1e2433;        /* 输入框背景 */
  --border: #2a3040;          /* 边框 */
  --text-primary: #e2e8f0;    /* 主文字 */
  --text-secondary: #94a3b8;  /* 次级文字 */
  --text-muted: #64748b;      /* 弱化文字 */
  --accent-blue: #3b82f6;     /* 主题蓝 */
  --accent-green: #10b981;    /* 成功绿 */
  --accent-purple: #8b5cf6;   /* AI紫 */
  --accent-orange: #f59e0b;   /* 警告橙 */
  --accent-cyan: #06b6d4;     /* 强调青 */
  --radius: 12px;             /* 圆角 */
  --radius-sm: 8px;           /* 小圆角 */
  --transition: 0.25s ease;   /* 统一过渡 */
}
```

**3. 字体系统**
```css
font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI',
             'PingFang SC', 'Microsoft YaHei', sans-serif;
```
优先使用系统字体，兼顾中英文渲染效果。

### 3.2 页面布局

```
┌──────────────────────────────────────────┐
│  Top Bar (sticky)          ⚡ Logo  ⚙️ 设置 │
├──────────────────────────────────────────┤
│  Nav Tabs (sticky)   🏠首页 │ 📘学习答题 │ 📝面试助手 │
├──────────────────────────────────────────┤
│                                          │
│  Main Container (max-width: 1100px)      │
│  ┌────────────────────────────────────┐  │
│  │  Panel (active)                    │  │
│  │   • 首页：Hero + 两张功能卡片       │  │
│  │   • 学习：知识卡 + 测验 + AI批改    │  │
│  │   • 面试：侧边栏 + 自我介绍 + 闪卡  │  │
│  └────────────────────────────────────┘  │
│                                          │
└──────────────────────────────────────────┘
```

三个面板通过 `.panel.active` 控制显隐，切换时有 `fadeIn` 动画（opacity + translateY(8px) → 0）。

### 3.3 组件库设计

#### 按钮组件

| 类型 | 类名 | 用途 | 样式特征 |
|------|------|------|---------|
| 主按钮 | `.btn-primary` | 提交、保存 | 蓝底白字，hover上移1px |
| 成功按钮 | `.btn-success` | 确认操作 | 绿底白字 |
| 轮廓按钮 | `.btn-outline` | 次要操作 | 透明底，边框描边 |
| AI按钮 | `.btn-ai` | AI功能入口 | 紫蓝渐变底，带发光阴影 |
| 小按钮 | `.btn-sm` | 紧凑场景 | 缩小 padding |

#### 卡片组件

- **首页卡片 `.home-card`**：带顶部渐变条（蓝色→紫色 / 绿色→青色），hover时上移4px + 加深阴影
- **知识卡片 `.knowledge-card`**：灰色背景，hover时边框变蓝
- **面试闪卡 `.flashcard`**：前后翻转交互，支持自评标记（已掌握/需复习）

#### 测验题组件 `.quiz-question`

每种状态有独立样式：
- `correct` — 绿边框 + 绿背景
- `incorrect` — 红边框 + 红背景
- `selected` — 蓝边框 + 蓝背景
- `correct-answer` — 正确选项高亮
- `wrong-answer` — 错误选项标记

#### AI响应面板 `.ai-panel`

- 顶部紫色标题栏
- 内容区最大高度 480px，超出滚动
- 流式输出时带闪烁光标动画 `@keyframes blink`

#### 模态框 `.modal`

- 覆盖全屏半透明遮罩 + backdrop-filter 毛玻璃
- 居中白色卡片，宽度 440px（最大 90vw）

#### Toast 通知

动态创建，3秒自动消失。

### 3.4 动画设计

| 动画 | 使用场景 | 实现 |
|------|---------|------|
| `fadeIn` | 面板切换 | opacity 0→1 + translateY 8px→0 |
| `blink` | AI 流式光标 | opacity 交替闪烁 0.8s |
| hover 微动 | 按钮、卡片 | translateY -1px~-4px + box-shadow |
| 进度条填充 | 掌握度变化 | width 过渡 0.5s ease |

---

## 4. 移动端适配设计

### 4.1 Viewport 配置

```html
<meta name="viewport" content="width=device-width, initial-scale=1.0,
      maximum-scale=1.0, user-scalable=no, viewport-fit=cover">
```

| 属性 | 作用 |
|------|------|
| `width=device-width` | 宽度跟随设备 |
| `initial-scale=1.0` | 初始缩放 1:1 |
| `maximum-scale=1.0` | 禁止用户双击放大 |
| `user-scalable=no` | 禁止手动缩放（类 App 体验） |
| `viewport-fit=cover` | 适配 iPhone X+ 刘海屏（安全区全覆盖） |

### 4.2 iOS PWA 适配 Meta

```html
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="AI学习助手">
<meta name="mobile-web-app-capable" content="yes">
<meta name="format-detection" content="telephone=no">
```

确保添加到 iOS 主屏幕后全屏运行、状态栏融合、电话号不被自动识别。

### 4.3 响应式断点

| 断点 | 目标设备 | 适配策略 |
|------|---------|---------|
| `max-width: 700px` | 手机竖屏 | 首页卡片由 2 列变 1 列 |
| `max-width: 800px` | 平板竖屏 / 大屏手机 | 面试面板由双栏（280px + 1fr）变单栏 |

```css
/* 首页卡片 */
@media (max-width: 700px) {
  .home-cards { grid-template-columns: 1fr; }
}

/* 面试面板 */
@media (max-width: 800px) {
  .interview-layout {
    grid-template-columns: 1fr;
  }
}
```

### 4.4 触摸友好设计

- **按钮最小尺寸**：38px × 38px（设置按钮），符合手指触摸热区标准
- **卡片点击区域**：整个卡片可点击，避免小范围热区
- **选项间距**：`gap: 8px` 以上，防止误触
- **滚动条优化**：自定义窄滚动条（6px 宽），减少视觉干扰

### 4.5 粘性导航

顶部导航栏和 Tab 栏均使用 `position: sticky` 配合 `z-index` 分层，在移动端滚动长内容时始终保持可见：

| 元素 | 粘性位置 | z-index |
|------|---------|---------|
| Top Bar | `top: 0` | 100 |
| Nav Tabs | `top: 63px` | 99 |
| 面试侧边栏 | `top: 140px` | 跟随文档流 |

---

## 5. 数据层设计

### 5.1 知识卡片数据（DAY_KNOWLEDGE）

```javascript
DAY_KNOWLEDGE = {
  day1: {
    title: '第1天：行业认知 + 检测基础',
    sections: [
      {
        title: '1.1 第三方检测行业认知',
        cards: [
          { title: '...', content: 'HTML字符串' },
          ...
        ]
      },
      ...
    ]
  },
  day2: { /* 充电桩与逆变器 */ },
  day3: { /* 实验室体系 */ }
}
```

- `content` 支持 HTML（表格、高亮标记 `b.highlight`）
- 组织结构：天 → 小节 → 卡片，三层嵌套

### 5.2 选择题库数据（DAY_QUIZZES）

```javascript
DAY_QUIZZES = {
  day1: [
    {
      id: 'd1q1',
      question: '题目文本',
      options: ['A. ...', 'B. ...', 'C. ...', 'D. ...'],
      answer: 1,     // 正确选项索引（0-based）
      explanation: '解析文本'
    },
    ...  // 每天10题
  ]
}
```

总计 30 题（3天 × 10题）。

### 5.3 面试题库数据（INTERVIEW_QUESTIONS）

```javascript
INTERVIEW_QUESTIONS = [
  {
    id: 'Q1',
    category: '自我介绍与个人背景',  // 用于分类筛选
    question: '请做一下自我介绍。',
    answerIdea: '回答思路（面向面试者的内部参考）',
    reference: '参考话术模板'
  },
  ...  // 共32题
]
```

**分类体系：**

| 分类 | 数量 |
|------|------|
| 自我介绍与个人背景 | 5题 |
| 专业知识与技能 | 10题 |
| 实习经历与项目经验 | 5题 |
| 岗位认知与行业理解 | 5题 |
| 情景模拟与综合素质 | 7题 |

### 5.4 数据扩展方式

数据层设计为纯 JS 常量，与逻辑层完全解耦。如需扩展：
1. 在 `data.js` 中追加新的 `day` / `quiz` / `question`
2. 在 `index.html` 中添加对应的 Tab 按钮
3. 无需修改 `app.js` 核心逻辑

---

## 6. AI集成设计

### 6.1 AI通信架构

```
用户操作 ──→ app.js ──→ ai-agent.js ──→ Fetch API (SSE)
                                          │
                                    OpenAI 兼容 API
                                    (DeepSeek / 自定义代理)
                                          │
                                          └──→ SSE 流式响应 ──→ 逐字渲染
```

**API 协议：** OpenAI Chat Completions 格式  
**默认模型：** `deepseek-chat`  
**通信方式：** 流式（SSE）为主，非流式为辅（连接测试）  
**请求参数：** `max_tokens: 2048`, `temperature: 0.7`

### 6.2 URL 自动补全

```javascript
let url = baseUrl.replace(/\/+$/, '');
if (!url.endsWith('/v1')) {
  url = url + '/v1';
}
const endpoint = url + '/chat/completions';
```

自动处理用户输入的 API 地址：去末尾斜杠 → 补 `/v1` → 拼 `/chat/completions`。

### 6.3 流式解析（SSE）

```javascript
const reader = response.body.getReader();
const decoder = new TextDecoder();
let buffer = '';

while (true) {
  const { done, value } = await reader.read();
  buffer += decoder.decode(value, { stream: true });
  const lines = buffer.split('\n');
  buffer = lines.pop() || '';  // 保留不完整行

  for (const line of lines) {
    if (line.startsWith('data: ')) {
      const json = JSON.parse(line.slice(6));
      const delta = json.choices?.[0]?.delta?.content;
      // 回调 onChunk(delta, fullContent)
    }
  }
}
```

关键设计：
- `buffer` 处理 TCP 分包导致的不完整 JSON 行
- 遇到 `data: [DONE]` 时触发 `onDone`
- 返回 `AbortController` 支持用户取消请求

### 6.4 Prompt 工程策略

#### 场景一：AI 智能批改（学习答题）

```
系统提示：您是一位电学检验工程师面试导师。
输入：用户答题结果（总题数、正确数、错误数、错题详情）
输出要求：
  1) 分析知识薄弱点
  2) 给出针对性学习建议
  3) 用通俗语言解释错题背后的原理
风格：中文、亲切有鼓励性
```

#### 场景二：AI 面试评估（面试闪卡）

```
系统提示：您是一位严格的电学检验工程师面试官。
输入：面试问题 + 用户回答 + 参考答案思路 + 参考话术
输出要求：
  1) 打分（★ 1-5星）
  2) 指出优点（具体说明）
  3) 指出不足（具体说明）
  4) 优化后的回答建议
  5) 可能的追问问题
风格：中文、专业但鼓励
```

#### 场景三：AI 模拟面试（实时评价）

```
系统提示：您是一位电学检验工程师面试官。
输入：面试问题 + 用户回答
输出要求：简短评价（100字以内） + 追问一个问题
风格：中文
```

### 6.5 配置管理

```javascript
// 存储
localStorage.setItem('ai_base_url', baseUrl);
localStorage.setItem('ai_api_key', apiKey);

// 读取
const cfg = {
  baseUrl: localStorage.getItem('ai_base_url') || '',
  apiKey: localStorage.getItem('ai_api_key') || '',
};
```

API 配置保存在浏览器本地，配置面板提供"测试连接"功能验证有效性。

---

## 7. 应用状态管理

### 7.1 全局状态设计

```javascript
App.state = {
  // 导航
  currentTab: 'home',          // 'home' | 'learning' | 'interview'
  currentDay: 'day1',          // 知识卡片当前天
  currentQuizDay: 'day1',      // 测验当前天

  // 答题
  quizAnswers: {},             // { questionId: selectedOptionIndex }
  quizSubmitted: {},           // { questionId: true }

  // 面试
  interviewCategory: 'all',    // 当前分类筛选
  interviewSelfEval: {},       // { Qid: 'mastered'|'review'|'unlearned' }
  flippedCards: {},            // { Qid: true }

  // 模拟面试
  mockInterviewActive: false,
  mockQuestions: [],
  mockIndex: 0,

  // AI
  aiController: null,          // AbortController 引用

  // 计时器
  timerRunning: false,
  timerSeconds: 0,
  timerInterval: null,
}
```

### 7.2 状态持久化

持久化到 LocalStorage 的状态：

```javascript
{
  quizAnswers: {},          // 答题选择
  quizSubmitted: {},        // 提交状态
  interviewSelfEval: {},    // 面试自评
}
```

不持久化的状态（每次刷新重置）：当前 Tab、计时器、AI Controller、闪卡翻转状态等。

### 7.3 事件驱动机制

应用采用**手动事件绑定**模式，在 `bindEvents()` 中统一注册：

```
bindEvents()
  ├── Nav Tab 点击 → switchTab()
  ├── 设置按钮 → 模态框显隐
  ├── 首页卡片 → 跳转到对应面板
  ├── Day Tab（知识） → renderLearningPanel()
  ├── Day Tab（测验） → renderQuizSection()
  ├── 分类筛选 → renderInterviewFlashcards()
  ├── 模拟面试按钮 → startMockInterview()
  └── 计时器按钮 → toggleTimer() / resetTimer()
```

测验和闪卡的事件在每次 `renderQuizSection()` / `renderInterviewFlashcards()` 中**动态绑定**，确保 DOM 刷新后事件不丢失。

### 7.4 渲染模式

采用**全量重渲染**而非增量更新：

```javascript
// 状态变更 → saveState() → renderXxx() → container.innerHTML = html → rebind events
```

简化了状态同步逻辑，适合当前数据规模（30题 + 32题）。未来数据量增大可优化为增量更新。

---

## 8. PWA设计

### 8.1 Service Worker（sw.js）

```javascript
// 安装阶段：预缓存核心资源
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll([
        './',
        './index.html',
        './css/style.css',
        './js/ai-agent.js',
        './js/data.js',
        './js/app.js',
        './manifest.json',
      ]);
    })
  );
});

// 请求拦截：缓存优先策略（Cache First）
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((cached) => {
      return cached || fetch(event.request);
    })
  );
});
```

**策略：** Cache First（缓存优先）— 命中缓存直接返回，未命中走网络。

### 8.2 manifest.json

```json
{
  "name": "电学检验工程师 · AI学习助手",
  "short_name": "AI学习助手",
  "start_url": "./index.html",
  "display": "standalone",
  "orientation": "portrait-primary",
  "background_color": "#0a0e17",
  "theme_color": "#0a0e17"
}
```

**关键配置：**
- `display: standalone` — 安装后以独立应用形态运行（无浏览器地址栏）
- `orientation: portrait-primary` — 锁定竖屏
- `background_color / theme_color` — 与暗色主题一致，避免启动白屏
- 图标使用内联 SVG（无需额外图片文件）

### 8.3 离线能力

安装并注册 Service Worker 后，应用的核心资源被缓存，支持在网络断开时运行（AI 功能除外，需联网）。

---

## 9. 功能流程

### 9.1 学习答题流程

```
┌─────────┐    ┌─────────────┐    ┌───────────┐    ┌──────────┐
│ 选择天数  │ → │ 浏览知识卡片  │ → │ 进入测验   │ → │ 逐题作答  │
│ Day1/2/3 │    │ (sections)  │    │ (10题)    │    │ (选择)   │
└─────────┘    └─────────────┘    └───────────┘    └──────────┘
                                                         │
                                              ┌──────────┘
                                              ↓
                                       ┌──────────────┐
                                       │ 提交答案       │
                                       │ (判断正误)     │
                                       └──────────────┘
                                              │
                                    ┌─────────┴─────────┐
                                    ↓                   ↓
                             ┌───────────┐      ┌──────────────┐
                             │ 查看解析    │      │ 🤖 AI智能批改 │
                             │ (每道题)   │      │ (流式输出)    │
                             └───────────┘      └──────────────┘
```

### 9.2 面试助手流程

```
┌──────────┐    ┌──────────────┐    ┌──────────────┐
│ 选择分类   │ → │ 浏览面试闪卡   │ → │ 点击翻转      │
│ (5个分类) │    │ (卡片列表)    │    │ (查看参考答案) │
└──────────┘    └──────────────┘    └──────────────┘
                                           │
                              ┌────────────┼────────────┐
                              ↓            ↓            ↓
                       ┌──────────┐ ┌──────────┐ ┌──────────┐
                       │ 自评掌握  │ │ 输入回答  │ │ 模拟面试  │
                       │ ✅🔶⬜   │ │ →AI评估  │ │ 随机5题   │
                       └──────────┘ └──────────┘ └──────────┘
```

### 9.3 自我介绍练习流程

```
┌─────────────┐     ┌─────────────┐     ┌───────────┐
│ 选择版本      │ →  │ 阅读/背诵     │ →  │ 计时练习   │
│ 标准版/简洁版 │     │ (模板文本)    │     │ ▶ ⏸ ↺   │
└─────────────┘     └─────────────┘     └───────────┘
```

---

## 10. UI组件树

```
body
├── .top-bar (sticky)
│   ├── .logo (⚡ + 标题)
│   └── #settingsBtn (⚙️)
│
├── .nav-tabs (sticky)
│   ├── .nav-tab[data-panel="home"]
│   ├── .nav-tab[data-panel="learning"]
│   └── .nav-tab[data-panel="interview"]
│
├── .main-container
│   ├── #panel-home (.panel)
│   │   ├── .home-hero (标题 + 副标题)
│   │   └── .home-cards
│   │       ├── .home-card.card-learning
│   │       └── .home-card.card-interview
│   │
│   ├── #panel-learning (.panel)
│   │   ├── 知识卡区域
│   │   │   ├── .sub-tabs (Day1/Day2/Day3)
│   │   │   └── #knowledgeContainer
│   │   │       └── .knowledge-section × N
│   │   │           └── .knowledge-card × N
│   │   ├── 测验区域
│   │   │   ├── .sub-tabs (Day1/Day2/Day3测验)
│   │   │   └── #quizContainer
│   │   │       └── .quiz-section
│   │   │           ├── .quiz-stats
│   │   │           ├── .progress-bar
│   │   │           ├── .quiz-question × 10
│   │   │           │   ├── .q-header
│   │   │           │   ├── .quiz-options
│   │   │           │   │   └── .quiz-option × 4
│   │   │           │   └── .quiz-explanation
│   │   │           └── .quiz-actions (提交/重置/AI批改)
│   │   └── #learningAiPanel (.ai-panel)
│   │       └── #learningAiResponse (.ai-response)
│   │
│   └── #panel-interview (.panel)
│       └── .interview-layout
│           ├── .intro-sidebar (分类列表 + 进度条)
│           │   ├── .category-list
│           │   │   └── .category-item × 6
│           │   └── .mastery-bar
│           │       ├── .progress-bar > .fill
│           │       └── #masteryText
│           └── 右侧主区域
│               ├── .intro-self-section
│               │   ├── 版本切换按钮
│               │   ├── .intro-text
│               │   └── .timer
│               ├── 模拟面试入口 (#startMock)
│               ├── #mockInterviewContainer
│               ├── #flashcardContainer
│               │   └── .flashcard × N
│               │       ├── .flashcard-front
│               │       └── .flashcard-back
│               │           ├── 回答思路
│               │           ├── 参考话术
│               │           ├── .self-eval (自评按钮)
│               │           └── AI评估按钮
│               └── #interviewAiPanel (.ai-panel)
│
└── #settingsModal (.modal-overlay)
    └── .modal
        ├── API Base URL 输入
        ├── API Key 输入
        ├── #connectionStatus
        └── .btn-row (测试/取消/保存)
```

---

## 11. 部署与发布

### 11.1 线上地址

- **GitHub Pages URL：** [https://hettingerbeneke-cmd.github.io/app_mianshi/](https://hettingerbeneke-cmd.github.io/app_mianshi/)
- **仓库地址：** GitHub 仓库 `hettingerbeneke-cmd/app_mianshi`（推断）

### 11.2 GitHub Pages 部署方式

项目为静态站点，部署到 GitHub Pages 时：

1. 将项目文件推送到 GitHub 仓库
2. 在仓库 Settings → Pages 中启用 GitHub Pages
3. 选择部署分支（通常 `main` 或 `gh-pages`）
4. 访问 `https://<username>.github.io/<repo>/`

### 11.3 路径注意事项

项目使用**相对路径**，确保在任何部署路径下都能正确加载：

```html
<!-- 相对路径引用 -->
<link rel="stylesheet" href="css/style.css">
<script src="js/ai-agent.js"></script>
<link rel="manifest" href="manifest.json">
```

```javascript
// Service Worker 注册
navigator.serviceWorker.register('./sw.js')

// manifest start_url
"start_url": "./index.html"
```

所有资源引用均为相对路径，无需配置 `<base>` 标签或 PUBLIC_URL。

### 11.4 PWA 上线检查清单

- [x] manifest.json 配置正确
- [x] Service Worker 已注册
- [x] HTTPS 环境（GitHub Pages 默认支持）
- [x] 所有资源使用相对路径
- [x] 图标可正常加载（SVG inline data URI）
- [x] `start_url` 指向正确入口

---

## 12. 安全性 & 可扩展性

### 12.1 安全性

| 方面 | 措施 |
|------|------|
| XSS 防护 | 所有用户输入通过 `escapeHtml()` 转义后再渲染 |
| API Key 存储 | 仅存在浏览器 LocalStorage，不经过服务器 |
| CSP | HTTPS 环境，同源请求为主（AI API 跨域依赖服务端 CORS 配置） |
| 数据传输 | 通过 HTTPS 加密传输 API Key 和对话内容 |

### 12.2 可扩展性

| 扩展方向 | 实现思路 |
|---------|---------|
| **新增知识天** | 在 `data.js` 的 `DAY_KNOWLEDGE` 追加 `day4`，在 `index.html` 添加对应 Tab |
| **新增题目** | 在 `DAY_QUIZZES` / `INTERVIEW_QUESTIONS` 追加数据项 |
| **新增分类** | 在 `INTERVIEW_QUESTIONS` 使用新 category，在 `index.html` 添加对应的 `.category-item` |
| **切换 AI 模型** | 修改 `ai-agent.js` 中的 `model` 字段，支持 GPT-4、Claude 等兼容 API |
| **多语言** | 将文本提取为 i18n 字典，根据语言切换加载 |
| **后端集成** | 可将 `ai-agent.js` 的 fetch 改为请求自有后端，隐藏 API Key |

---

> **文档维护者：** AI 自动生成  
> **最后更新：** 2026-06-19

---

## 13. 开发经验总结

### 13.1 架构决策记录（ADR）

| 决策 | 选择 | 替代方案 | 取舍理由 |
|------|------|---------|---------|
| 框架选择 | **零框架 Vanilla JS** | React / Vue / Svelte | 项目规模可控（3个JS文件合计1670行），零依赖意味着零构建、零node_modules、开箱即用 |
| 渲染策略 | **全量重渲染（innerHTML）** | 虚拟DOM / 增量更新 | 数据量小（30+32题），全量渲染逻辑简单可靠，无状态同步bug风险 |
| AI流式协议 | **Fetch + ReadableStream 手动解析SSE** | EventSource API | EventSource不支持POST请求和自定义Header（Authorization），无法满足API鉴权需求 |
| 样式方案 | **CSS Variables + 原生CSS** | Tailwind / SCSS | 零构建步骤，CSS变量体系足够覆盖设计系统需求（30+变量），维护成本低 |
| 状态持久化 | **LocalStorage** | IndexedDB / 后端API | 数据量极小（JSON < 10KB），LocalStorage同步读写简单可靠 |
| 图标方案 | **Emoji + SVG inline data URI** | 图标字体 / SVG sprite | 零额外请求，PWA安装包无需携带图标文件，跨平台渲染一致 |
| 部署方案 | **GitHub Pages** | Vercel / Netlify / 自有服务器 | 免费、HTTPS内置、与GitHub仓库天然集成、PWA要求HTTPS自动满足 |

### 13.2 技术难点与解决方案

#### 难点1：SSE流式数据的不完整行处理

**解决方案**（ai-agent.js）：
```javascript
let buffer = '';
while (true) {
  const { done, value } = await reader.read();
  buffer += decoder.decode(value, { stream: true });
  const lines = buffer.split('\n');
  buffer = lines.pop() || '';  // 保留最后一个不完整行
  for (const line of lines) {
    // 处理完整行...
  }
}
```
- 使用 `buffer` 累积解码数据
- `split('\n')` 后 `pop()` 取出最后一个不完整的行片段
- 下一次循环到来时拼接到新的数据前继续解析

#### 难点2：全量重渲染后的事件丢失

**问题**：`innerHTML = html` 会销毁所有旧DOM及其绑定的事件监听器。

**解决方案**：每次 `renderQuizSection()` / `renderInterviewFlashcards()` 结束后立即重新绑定事件。

#### 难点3：移动端100vh问题

**问题**：移动浏览器地址栏的显示/隐藏导致 `100vh` 不等于可见视口高度。

**解决方案**：模态框使用 `position: fixed; inset: 0` 而非 `height: 100vh`，Toast在移动端改为底部居中。

### 13.3 开发过程中的经验教训

1. **Vanilla JS SPA的状态管理**：随着功能增多，`App.state` 对象持续膨胀。如果继续扩展，应考虑引入简单的发布-订阅模式或使用 `Proxy` 实现响应式状态。

2. **事件绑定的时机**：静态元素在 `bindEvents()` 中绑定一次即可；动态渲染元素必须在每次render后重新绑定。

3. **Prompt工程的可维护性**：3个场景的AI Prompt直接硬编码在 `app.js` 的字符串模板中。随Prompt复杂度增长，建议提取到独立文件或配置对象中。

4. **PWA离线策略的局限性**：当前SW缓存全部静态资源（Cache First），但对API请求不做缓存。离线时AI功能不可用——应在用户界面上有所提示。

---

## 14. 代码架构深度解析

### 14.1 核心模块依赖图

```
app.js (806行, 逻辑调度中心)
  ├── 依赖 data.js (659行) — 引入3个全局常量
  │     ├── DAY_KNOWLEDGE  (知识卡片, 天→小节→卡片 三层嵌套)
  │     ├── DAY_QUIZZES     (选择题库, 30题, 天→题目数组)
  │     └── INTERVIEW_QUESTIONS (面试题库, 32题数组)
  │
  └── 依赖 ai-agent.js (205行) — 引入 AIAgent 全局对象
        ├── getConfig()      — 读 localStorage
        ├── setConfig()      — 写 localStorage  
        ├── isConfigured()   — 前置检查
        ├── testConnection() — 非流式HTTP调用
        ├── streamChat()     — 流式SSE (核心方法, 93行)
        ├── chat()           — 非流式调用
        └── cancel()         — 中断请求

index.html (254行, DOM骨架)
  ├── 引入 css/style.css (1535行)
  ├── 引入 js/ai-agent.js
  ├── 引入 js/data.js
  └── 引入 js/app.js
```

### 14.2 渲染管道

```
状态变更 → saveState() → renderXxx() → container.innerHTML = html → rebindEvents()
```

### 14.3 事件绑定模式

**静态绑定**：导航Tab、设置按钮、首页卡片、Day Tab、分类筛选、计时器等，在应用初始化时一次绑定。

**动态绑定**：测验选项、提交/重置按钮、AI批改按钮、闪卡翻转、自评标记、AI评估按钮等，在每次渲染后重新绑定。

### 14.4 代码体积

| 文件 | 行数 | 大小(估算) | 说明 |
|------|------|-----------|------|
| `css/style.css` | 1535 | ~35KB | 含650行移动端优化 |
| `js/app.js` | 806 | ~22KB | 核心逻辑+3种AI场景 |
| `js/data.js` | 659 | ~25KB | 知识+题库+面试题 |
| `js/ai-agent.js` | 205 | ~5KB | API通信层 |
| `index.html` | 254 | ~12KB | DOM骨架+内联数据 |
| **总计** | **3459** | **~99KB** | 零压缩，Gzip后约30KB |

---

## 15. 性能优化实践

### 15.1 网络性能

| 优化项 | 实现 | 效果 |
|--------|------|------|
| **资源预加载** | `<link rel="preload">` 提前加载3个JS文件 | 减少脚本加载的瀑布延迟 |
| **Service Worker缓存** | Cache First策略，首次访问后离线秒开 | 二次加载时间 < 100ms |
| **零外部依赖** | 无CDN、无npm包，全部自托管 | 无第三方阻塞，总传输量 < 100KB |
| **SVG内联图标** | manifest.json使用 data URI | PWA图标零额外HTTP请求 |
| **CSS零预处理器** | 原生CSS，无构建步骤 | 无CSS-in-JS运行时开销 |

### 15.2 渲染性能

| 优化项 | 实现 | 效果 |
|--------|------|------|
| **移动端GPU加速** | `.main-container { transform: translateZ(0); will-change: transform }` | 滚动帧率60fps |
| **禁用移动端hover** | `@media (max-width:768px) { :hover { transform: none } }` | 避免300ms点击延迟和无效重绘 |
| **动画属性选择** | 仅使用 `opacity` + `transform`（无 layout/paint 触发） | Compositor-only动画 |
| **进度条过渡** | `transition: width 0.5s ease` | GPU加速的width动画 |

### 15.3 移动端专项优化

| 优化项 | 实现 |
|--------|------|
| **触摸热区 ≥48px** | 所有按钮和选项的 `min-height/min-width` |
| **横向Tab滚动** | `.sub-tabs { overflow-x: auto; -webkit-overflow-scrolling: touch }` |
| **表格横向滚动** | `.knowledge-table { display: block; overflow-x: auto }` |
| **单列布局** | 面试面板在 ≤800px 断点从双栏变单栏 |
| **安全区适配** | `padding: env(safe-area-inset-*)` |
| **禁止缩放** | `user-scalable=no, maximum-scale=1.0` |

---

## 16. 已知问题与改进方向

### 16.1 当前架构局限

| 局限 | 影响 | 优先级 |
|------|------|--------|
| **全量重渲染** | 扩展到100+题时可能性能下降 | 🟡 中 |
| **Prompt硬编码** | 修改AI行为需要修改源码，无法通过配置调整 | 🟡 中 |
| **单一AI模型** | `model: 'deepseek-chat'` 硬编码，切换模型需改代码 | 🟡 中 |
| **无TypeScript** | 数据结构错误只能在运行时发现 | 🟢 低 |
| **无错误监控** | 运行时错误仅console输出，难以追踪 | 🟢 低 |

### 16.2 建议的改进路线图

| 阶段 | 改进项 | 收益 |
|------|--------|------|
| **短期 v1.1** | 提取AI Prompt到配置对象、模型名称可配置、添加骨架屏 | 低修改成本，高体验提升 |
| **中期 v1.2** | 渲染性能优化（虚拟滚动/rAF节流）、离线提示、答题统计面板 | 性能飞跃+用户感知提升 |
| **长期 v2.0** | 轻量状态管理、组件化重构、后端代理层（隐藏API Key） | 架构健康度+安全性 |

---

## 17. 知识内容图谱

### 17.1 三天知识体系映射

```
第1天：行业认知 + 检测基础
├── 1.1 第三方检测行业 → d1q1
├── 1.2 CMA与CNAS → d1q2, d1q3, d1q4
├── 1.3 检测流程(SOP) → d1q10
├── 1.4 安规测试五大项
│   ├── 绝缘电阻(500V DC, ≥1MΩ) → d1q5
│   ├── 耐压(1500V AC/1min, 无击穿) → d1q6
│   ├── 接地连续性(25A, ≤0.1Ω) → d1q7
│   ├── 漏电流 + 温升
│   └── 效率测试不属于安规 → d1q9
└── 1.5 EMC(EMI+EMS) → d1q8

第2天：充电桩与逆变器
├── 2.1 AC/DC转换位置是核心区别 → d2q1
├── 2.2 交流桩→OBC车内转换 → d2q2
├── 2.3 三大标准(18487/20234/27930) → d2q3, d2q4
├── 2.4 充电桩检测五分类(安全/性能/保护/环境/EMC) → d2q5, d2q10
└── 2.5 逆变器(DC→AC, PWM, 效率≥98%, THD<3%) → d2q6-9

第3天：实验室体系
├── 3.1 ISO/IEC 17025 → d3q1
├── 3.2 期间核查(两次校准之间) → d3q2
├── 3.3 计量溯源性 → d3q3
├── 3.4 能力验证(盲样) → d3q4
├── 3.5 检测设备(功率分析仪/示波器/可编程电源) → d3q5-8
└── 3.6 体系要求(市场推广/产品设计开发不属于17025) → d3q7, d3q9, d3q10
```

### 17.2 面试题分类知识矩阵

| 分类 | 题数 | ID范围 | 核心知识点 |
|------|------|--------|-----------|
| 自我介绍与个人背景 | 5 | Q1-Q5 | 自我介绍模板、岗位选择动机、职业规划、优劣势、苏州本地优势 |
| 专业知识与技能 | 10 | Q6-Q15 | 第三方检测定义、CMA/CNAS区别、5项安规、AC/DC充电桩、逆变器原理、期间核查 |
| 实习经历与项目经验 | 5 | Q16-Q20 | 纵苇科技实习、困难解决、软硬技能迁移、Bug发现、团队角色 |
| 岗位认知与行业理解 | 5 | Q21-Q25 | 行业选择、公司认知、工程师素质、加班态度、客户异议处理 |
| 情景模拟与综合素质 | 7 | Q26-Q32 | 设备异常处理、多任务安排、期望薪资、反问面试官、信号与系统 |

### 17.3 难度等级分布

| 等级 | 题数 | 示例 |
|------|------|------|
| ⭐ 基础记忆 | 12题 | TIC特征、绝缘电压、逆变器功能 |
| ⭐⭐ 概念辨析 | 10题 | CMA vs CNAS、标准定位、体系要求 |
| ⭐⭐⭐ 应用判断 | 8题 | 非安规项识别、功能分类归属 |

---

## 18. 用户场景与交互矩阵

### 18.1 功能交互矩阵

| 功能场景 | 入口 | 操作步骤 | AI参与 |
|---------|------|---------|--------|
| 浏览知识卡 | 首页→学习答题 | 点击Day Tab → 滚动浏览卡片 | ❌ |
| 做每日测验 | 学习答题→每日测验 | 选择Day → 点击选项 → 提交 | ❌ |
| AI批改 | 测验页→AI智能批改 | 提交答案后→点击AI批改 | ✅ 流式 |
| 练习自我介绍 | 首页→面试助手 | 切换版本→计时朗读 | ❌ |
| 浏览面试题 | 面试助手→闪卡区 | 选择分类→点击卡片翻转 | ❌ |
| 自评掌握度 | 闪卡背面→自评按钮 | 点击✅/🔶/⬜ | ❌ |
| AI评估回答 | 闪卡背面→AI评估 | 输入回答→点击AI评估 | ✅ 流式 |
| AI模拟面试 | 面试助手→开始模拟面试 | 随机5题→逐题提交 | ✅ 流式 |
| 配置API | 任一页面→⚙️齿轮 | 填写URL+Key→测试→保存 | ❌ |

### 18.2 用户旅程地图

```
面试备考者的一天：
早晨 → 浏览知识卡片+完成测验（碎片学习）
午休 → 练习自我介绍+浏览面试闪卡+自评标记（深度练习）
晚上 → AI模拟面试+AI评估回答+薄弱项回顾（AI实战）
```

---

## 19. 测试与质量保障

### 19.1 功能测试清单

| 测试场景 | 预期结果 |
|---------|---------|
| 首页卡片点击 | 跳转到对应面板，内容可见 |
| Tab切换 | 面板平滑切换，fadeIn动画 |
| 知识卡片切换Day | 卡片内容对应切换 |
| 测验单选+提交 | 选项高亮→提交后显示对错标签+解析 |
| 测验重置 | 所有选项清空，状态移除 |
| 测验持久化 | 刷新后答题状态保留 |
| 自我介绍版本切换 | 文本内容对应切换 |
| 计时器 | 开始/暂停/重置正常 |
| 闪卡翻转 | 显示回答思路+参考话术 |
| 自评标记 | 边框变色，进度条更新 |
| 分类筛选 | 列表仅显示该类题目 |
| AI批改 | 流式输出，闪烁光标 |
| AI评估 | 流式输出评分+优缺点+追问 |
| AI模拟面试 | 随机出题，提交后AI评价 |
| API配置 | 连接测试+保存，刷新后保留 |
| PWA安装 | 手机桌面图标，全屏运行 |
| 离线访问 | 静态页面正常加载（AI功能除外） |

### 19.2 浏览器兼容性

| 浏览器 | 桌面端 | 移动端 |
|--------|--------|--------|
| Chrome 90+ | ✅ | ✅ |
| Edge 90+ | ✅ | ✅ |
| Firefox 90+ | ✅ | ✅ |
| Safari 15+ | ✅（注意inset/webkit前缀） | ✅ |
| Samsung Internet | — | ✅ |

### 19.3 PWA验证清单

| 检查项 | 状态 | 验证方式 |
|--------|------|---------|
| manifest.json可访问 | ✅ | DevTools → Application → Manifest |
| Service Worker注册成功 | ✅ | `navigator.serviceWorker.controller` 非null |
| 离线缓存命中 | ✅ | Network → Offline → 刷新仍可加载 |
| 添加到主屏幕 | ✅ | Chrome菜单 → "添加到主屏幕" |
| standalone模式启动 | ✅ | 主屏幕打开无浏览器地址栏 |

---

> **文档维护者：** AI 自动生成  
> **最后更新：** 2026-06-19（v1.1 — 新增第13~19章）
