/**
 * 主应用逻辑 - 华虹半导体研发岗AI学习助手
 */

const App = {
  // 当前状态
  state: {
    currentTab: 'home',
    currentDay: 'day1',
    currentQuizDay: 'day1',
    quizAnswers: {},       // { questionId: selectedOptionIndex }
    quizSubmitted: {},     // { questionId: true }
    interviewCategory: 'all',
    interviewSelfEval: {}, // { Qid: 'mastered'|'review'|'unlearned' }
    flippedCards: {},
    aiController: null,
    mockInterviewActive: false,
    mockQuestions: [],
    mockIndex: 0,
    timerRunning: false,
    timerSeconds: 0,
    timerInterval: null,
  },

  init() {
    this.loadState();
    this.bindEvents();
    this.renderHome();
    this.renderSettingsForm();
  },

  // ===== LocalStorage =====
  loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem('app_state') || '{}');
      if (saved.quizAnswers) this.state.quizAnswers = saved.quizAnswers;
      if (saved.quizSubmitted) this.state.quizSubmitted = saved.quizSubmitted;
      if (saved.interviewSelfEval) this.state.interviewSelfEval = saved.interviewSelfEval;
    } catch (e) { /* ignore */ }
  },

  saveState() {
    localStorage.setItem('app_state', JSON.stringify({
      quizAnswers: this.state.quizAnswers,
      quizSubmitted: this.state.quizSubmitted,
      interviewSelfEval: this.state.interviewSelfEval,
    }));
  },

  // ===== Event Binding =====
  bindEvents() {
    // Nav tabs
    document.querySelectorAll('.nav-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.panel;
        this.switchTab(target);
      });
    });

    // Settings
    document.getElementById('settingsBtn').addEventListener('click', () => {
      document.getElementById('settingsModal').classList.add('show');
    });
    document.getElementById('closeSettings').addEventListener('click', () => {
      document.getElementById('settingsModal').classList.remove('show');
    });
    document.getElementById('settingsModal').addEventListener('click', (e) => {
      if (e.target.id === 'settingsModal') {
        document.getElementById('settingsModal').classList.remove('show');
      }
    });
    document.getElementById('saveSettings').addEventListener('click', () => this.saveAISettings());
    document.getElementById('testConnection').addEventListener('click', () => this.testAIConnection());

    // Home cards
    document.querySelectorAll('.home-card').forEach(card => {
      card.addEventListener('click', () => {
        const target = card.dataset.target;
        this.switchTab(target);
      });
    });

    // Day tabs (learning - knowledge)
    document.querySelectorAll('.sub-tab.day-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        this.state.currentDay = tab.dataset.day;
        this.renderLearningPanel();
      });
    });

    // Day tabs (quiz)
    document.querySelectorAll('.sub-tab.quiz-day-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        this.state.currentQuizDay = tab.dataset.day;
        this.renderQuizSection();
      });
    });

    // Interview category filter
    document.querySelectorAll('.category-item').forEach(item => {
      item.addEventListener('click', () => {
        this.state.interviewCategory = item.dataset.category;
        this.renderInterviewFlashcards();
      });
    });

    // Mock interview
    document.getElementById('startMock')?.addEventListener('click', () => this.startMockInterview());
    document.getElementById('nextMock')?.addEventListener('click', () => this.nextMockQuestion());
    document.getElementById('endMock')?.addEventListener('click', () => this.endMockInterview());

    // Timer
    document.getElementById('startTimer')?.addEventListener('click', () => this.toggleTimer());
    document.getElementById('resetTimer')?.addEventListener('click', () => this.resetTimer());
  },

  // ===== Navigation =====
  switchTab(tab) {
    this.state.currentTab = tab;
    document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
    document.querySelector(`.nav-tab[data-panel="${tab}"]`).classList.add('active');

    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    document.getElementById(`panel-${tab}`).classList.add('active');

    if (tab === 'learning') {
      this.renderLearningPanel();
    } else if (tab === 'interview') {
      this.renderInterviewPanel();
    }
  },

  // ===== Home =====
  renderHome() {
    // Static HTML in index.html, no dynamic rendering needed
  },

  // ===== Learning Panel =====
  renderLearningPanel() {
    this.renderKnowledgeCards();
    this.renderQuizSection();
  },

  renderKnowledgeCards() {
    const container = document.getElementById('knowledgeContainer');
    if (!container) return;

    const day = this.state.currentDay;
    const data = DAY_KNOWLEDGE[day];
    if (!data) return;

    // Update day tabs
    document.querySelectorAll('.sub-tab.day-tab').forEach(t => {
      t.classList.toggle('active', t.dataset.day === day);
    });

    let html = '';
    for (const section of data.sections) {
      html += `<div class="knowledge-section"><h3>${this.escapeHtml(section.title)}</h3>`;
      for (const card of section.cards) {
        html += `<div class="knowledge-card">
          <h4>${this.escapeHtml(card.title)}</h4>
          <div>${card.content}</div>
        </div>`;
      }
      html += '</div>';
    }
    container.innerHTML = html;
  },

  renderQuizSection() {
    const container = document.getElementById('quizContainer');
    if (!container) return;

    const day = this.state.currentQuizDay;
    const quizzes = DAY_QUIZZES[day] || [];

    // Update quiz day tabs
    document.querySelectorAll('.sub-tab.quiz-day-tab').forEach(t => {
      t.classList.toggle('active', t.dataset.day === day);
    });

    const total = quizzes.length;
    const answers = this.state.quizAnswers;
    let correctCount = 0;
    let answeredCount = 0;

    quizzes.forEach(q => {
      if (this.state.quizSubmitted[q.id]) {
        answeredCount++;
        if (answers[q.id] === q.answer) correctCount++;
      }
    });

    const pct = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;

    let html = `
      <div class="quiz-section">
        <h3>📝 ${this.getDayName(day)} 知识测验</h3>
        <div class="quiz-stats">
          已答 ${answeredCount} / ${total} 题
          ${answeredCount > 0 ? ` | 正确 ${correctCount} 题 | 正确率 ${pct}%` : ''}
        </div>
        <div class="progress-bar"><div class="fill" style="width:${answeredCount > 0 ? (answeredCount/total*100) : 0}%"></div></div>
    `;

    quizzes.forEach((q, idx) => {
      const submitted = this.state.quizSubmitted[q.id];
      const selected = answers[q.id];
      const isCorrect = submitted && selected === q.answer;
      const isIncorrect = submitted && selected !== undefined && selected !== q.answer;
      const qClass = isCorrect ? 'correct' : (isIncorrect ? 'incorrect' : '');

      html += `<div class="quiz-question ${qClass}" id="q-${q.id}">
        <div class="q-header">
          <span class="q-num">#${idx + 1}</span>
          <span class="q-text">${this.escapeHtml(q.question)}</span>
          ${submitted ? `<span class="q-result ${isCorrect ? 'correct' : 'incorrect'}">${isCorrect ? '✓ 正确' : '✗ 错误'}</span>` : ''}
        </div>
        <div class="quiz-options">`;

      q.options.forEach((opt, oi) => {
        let optClass = '';
        if (submitted) {
          if (oi === q.answer) optClass = 'correct-answer';
          else if (oi === selected && selected !== q.answer) optClass = 'wrong-answer';
        } else if (selected === oi) {
          optClass = 'selected';
        }
        html += `<div class="quiz-option ${optClass}" data-qid="${q.id}" data-opt="${oi}">
          <input type="radio" name="${q.id}" value="${oi}" ${selected === oi ? 'checked' : ''} ${submitted ? 'disabled' : ''}>
          <label>${this.escapeHtml(opt)}</label>
        </div>`;
      });

      html += `</div>
        <div class="quiz-explanation ${submitted ? 'show' : ''}">
          💡 <strong>解析：</strong>${this.escapeHtml(q.explanation)}
        </div>
      </div>`;
    });

    html += `
      <div class="quiz-actions">
        <button class="btn btn-primary" id="submitQuiz" ${this.areAllAnswered(day) ? '' : 'disabled'}>
          提交答案 (${this.getAnsweredCount(day)}/${total})
        </button>
        <button class="btn btn-outline" id="resetQuiz">🔄 重新答题</button>
        <button class="btn btn-ai" id="aiGradeQuiz">🤖 AI 智能批改</button>
      </div>
    `;

    html += '</div>';
    container.innerHTML = html;

    // Bind quiz events
    this.bindQuizEvents(day, quizzes);
  },

  bindQuizEvents(day, quizzes) {
    // Option selection
    document.querySelectorAll('.quiz-option').forEach(opt => {
      opt.addEventListener('click', () => {
        const qid = opt.dataset.qid;
        const oi = parseInt(opt.dataset.opt);
        if (this.state.quizSubmitted[qid]) return;
        this.state.quizAnswers[qid] = oi;
        this.renderQuizSection();
      });
    });

    // Submit
    const submitBtn = document.getElementById('submitQuiz');
    if (submitBtn) {
      submitBtn.addEventListener('click', () => {
        quizzes.forEach(q => {
          if (this.state.quizAnswers[q.id] !== undefined) {
            this.state.quizSubmitted[q.id] = true;
          }
        });
        this.saveState();
        this.renderQuizSection();
        this.showToast('答案已提交！', 'success');
      });
    }

    // Reset
    const resetBtn = document.getElementById('resetQuiz');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        quizzes.forEach(q => {
          delete this.state.quizAnswers[q.id];
          delete this.state.quizSubmitted[q.id];
        });
        this.saveState();
        this.renderQuizSection();
        this.showToast('已重置', 'info');
      });
    }

    // AI Grade
    const aiBtn = document.getElementById('aiGradeQuiz');
    if (aiBtn) {
      aiBtn.addEventListener('click', () => {
        if (!AIAgent.isConfigured()) {
          this.showToast('请先在设置中配置 AI API', 'error');
          document.getElementById('settingsModal').classList.add('show');
          return;
        }
        this.runAIGrading(day, quizzes);
      });
    }
  },

  getAnsweredCount(day) {
    return DAY_QUIZZES[day].filter(q => this.state.quizAnswers[q.id] !== undefined).length;
  },

  areAllAnswered(day) {
    return this.getAnsweredCount(day) === DAY_QUIZZES[day].length;
  },

  getDayName(day) {
    const map = { day1: '第1天：半导体器件物理', day2: '第2天：CMOS工艺与模拟电路', day3: '第3天：华虹特色工艺与版图' };
    return map[day] || day;
  },

  // ===== AI Grading =====
  runAIGrading(day, quizzes) {
    const aiPanel = document.getElementById('learningAiResponse');
    const aiPanelContainer = document.getElementById('learningAiPanel');
    aiPanelContainer.style.display = 'block';
    aiPanel.innerHTML = '<span class="cursor-blink"></span> AI 正在分析您的答题情况...';

    const answered = quizzes.filter(q => this.state.quizSubmitted[q.id]);
    const correct = answered.filter(q => this.state.quizAnswers[q.id] === q.answer);
    const incorrect = answered.filter(q => this.state.quizAnswers[q.id] !== q.answer);

    let prompt = `您是一位华虹半导体研发岗面试导师，专注于半导体器件物理、CMOS工艺和模拟电路设计方向。用户刚完成了"${this.getDayName(day)}"的知识测验，结果如下：\n\n`;
    prompt += `总题数: ${quizzes.length}，已答: ${answered.length}，正确: ${correct.length}，错误: ${incorrect.length}\n\n`;
    
    if (incorrect.length > 0) {
      prompt += '答错的题目：\n';
      incorrect.forEach(q => {
        const userAns = this.state.quizAnswers[q.id];
        prompt += `- ${q.question}\n  用户选择: ${q.options[userAns]} | 正确答案: ${q.options[q.answer]}\n`;
      });
    }

    if (answered.length === 0) {
      prompt += '用户还没有提交任何答案。请鼓励用户先完成答题。';
    }

    prompt += '\n请针对以上情况：1) 分析知识薄弱点 2) 给出针对性学习建议 3) 用通俗的语言解释错题背后的半导体物理或工艺原理。请用中文回答，语言亲切有鼓励性。';

    let aiContent = '';
    document.getElementById('learningAiCancel')?.addEventListener('click', () => {
      AIAgent.cancel(this.state.aiController);
      aiPanel.innerHTML = aiContent || '已取消';
    });

    this.state.aiController = AIAgent.streamChat(
      [{ role: 'user', content: prompt }],
      {
        onChunk: (delta, full) => {
          aiContent = full;
          aiPanel.innerHTML = this.escapeHtml(full) + '<span class="cursor-blink"></span>';
          aiPanel.scrollTop = aiPanel.scrollHeight;
        },
        onDone: (full) => {
          aiPanel.innerHTML = this.escapeHtml(full);
          this.state.aiController = null;
          this.showToast('AI 批改完成', 'success');
        },
        onError: (err) => {
          aiPanel.innerHTML = `❌ 错误: ${err.message}`;
          this.state.aiController = null;
          this.showToast('AI 请求失败', 'error');
        }
      }
    );
  },

  // ===== Interview Panel =====
  renderInterviewPanel() {
    this.renderIntroSection();
    this.renderInterviewFlashcards();
    this.updateCategoryCounts();
    this.updateMasteryBar();
  },

  renderIntroSection() {
    const container = document.getElementById('introContent');
    if (!container) return;
    // The intro content is static in HTML
  },

  renderInterviewFlashcards() {
    const container = document.getElementById('flashcardContainer');
    if (!container) return;

    const category = this.state.interviewCategory;
    // Update category tabs
    document.querySelectorAll('.category-item').forEach(item => {
      item.classList.toggle('active', item.dataset.category === category);
    });

    let questions = INTERVIEW_QUESTIONS;
    if (category !== 'all') {
      questions = questions.filter(q => q.category === category);
    }

    let html = '';
    questions.forEach(q => {
      const isFlipped = this.state.flippedCards[q.id];
      const evalStatus = this.state.interviewSelfEval[q.id] || '';
      let cardClass = '';
      if (evalStatus === 'mastered') cardClass = 'self-mastered';
      else if (evalStatus === 'review') cardClass = 'self-review';

      html += `<div class="flashcard ${isFlipped ? 'flipped' : ''} ${cardClass}" id="fc-${q.id}">
        <div class="flashcard-front" data-qid="${q.id}">
          <span class="flashcard-q">${this.escapeHtml(q.question)}</span>
          <span class="flashcard-meta">
            <span class="badge-cat">${this.escapeHtml(q.category)}</span>
            <span>🔽</span>
          </span>
        </div>
        <div class="flashcard-back">
          <h4>💡 回答思路</h4>
          <p>${this.escapeHtml(q.answerIdea)}</p>
          <div class="reference">📖 <strong>参考话术：</strong>${this.escapeHtml(q.reference)}</div>
          <div class="self-eval">
            <button class="self-eval-btn ${evalStatus === 'mastered' ? 'mastered' : ''}" data-qid="${q.id}" data-eval="mastered">✅ 已掌握</button>
            <button class="self-eval-btn ${evalStatus === 'review' ? 'review' : ''}" data-qid="${q.id}" data-eval="review">🔶 需复习</button>
            <button class="self-eval-btn" data-qid="${q.id}" data-eval="unlearned">⬜ 未学习</button>
          </div>
          <button class="btn btn-ai btn-sm" data-qid="${q.id}" style="margin-top:8px" id="aiEval-${q.id}">🤖 AI 评估我的回答</button>
        </div>
      </div>`;
    });

    container.innerHTML = html;

    // Bind flashcard flip
    container.querySelectorAll('.flashcard-front').forEach(front => {
      front.addEventListener('click', () => {
        const qid = front.dataset.qid;
        this.state.flippedCards[qid] = !this.state.flippedCards[qid];
        this.renderInterviewFlashcards();
      });
    });

    // Bind self-eval
    container.querySelectorAll('.self-eval-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const qid = btn.dataset.qid;
        const evalVal = btn.dataset.eval;
        this.state.interviewSelfEval[qid] = evalVal;
        this.saveState();
        this.renderInterviewFlashcards();
        this.updateMasteryBar();
        this.updateCategoryCounts();
        this.showToast('学习状态已更新', 'info');
      });
    });

    // Bind AI evaluation
    container.querySelectorAll('[id^="aiEval-"]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const qid = btn.dataset.qid;
        const q = INTERVIEW_QUESTIONS.find(iq => iq.id === qid);
        if (!q) return;

        if (!AIAgent.isConfigured()) {
          this.showToast('请先在设置中配置 AI API', 'error');
          document.getElementById('settingsModal').classList.add('show');
          return;
        }

        // Show input to collect user's answer
        const aiPanel = document.getElementById('interviewAiResponse');
        const aiPanelContainer = document.getElementById('interviewAiPanel');
        aiPanelContainer.style.display = 'block';
        aiPanel.innerHTML = `<div class="ai-input-row">
          <textarea id="userAnswerInput" placeholder="请在此输入您对该问题的回答（模拟面试回答），然后点击"AI评估"..." rows="3"></textarea>
        </div>
        <div style="padding:0 18px 14px">
          <button class="btn btn-ai btn-sm" id="submitForAI">🤖 AI 评估</button>
          <button class="btn btn-outline btn-sm" id="cancelAiEval">取消</button>
        </div>
        <div style="padding: 0 18px;"><small style="color:var(--text-muted)">面试问题：${this.escapeHtml(q.question)}</small></div>`;

        document.getElementById('submitForAI').addEventListener('click', () => {
          const userAnswer = document.getElementById('userAnswerInput').value.trim();
          if (!userAnswer) {
            this.showToast('请先输入您的回答', 'error');
            return;
          }
          this.runInterviewAI(q, userAnswer);
        });

        document.getElementById('cancelAiEval').addEventListener('click', () => {
          aiPanelContainer.style.display = 'none';
        });
      });
    });
  },

  runInterviewAI(question, userAnswer) {
    const aiPanel = document.getElementById('interviewAiResponse');
    const aiPanelContainer = document.getElementById('interviewAiPanel');
    aiPanelContainer.style.display = 'block';
    aiPanel.innerHTML = '<span class="cursor-blink"></span> AI 正在评估您的回答...';

    const prompt = `您是一位严格的华虹半导体研发岗面试官，有10年以上FAB厂工艺或设计经验。面试者刚刚回答了以下问题：

【问题】${question.question}

【面试者的回答】${userAnswer}

【参考答案思路】${question.answerIdea}

【参考话术】${question.reference}

请从面试官的角度进行评估：
1) 给这个回答打分（1-5星，用★表示）
2) 指出回答中的优点（具体说明哪里好）
3) 指出不足（具体说明哪里需要改进）
4) 给出优化后的回答建议
5) 如果这是真实面试，面试官可能会追问什么半导体技术问题？

请用中文回答，语气专业但鼓励性强。格式清晰易读。`;

    let aiContent = '';
    document.getElementById('interviewAiCancel')?.addEventListener('click', () => {
      AIAgent.cancel(this.state.aiController);
      aiPanel.innerHTML = aiContent || '已取消';
    });

    this.state.aiController = AIAgent.streamChat(
      [{ role: 'user', content: prompt }],
      {
        onChunk: (delta, full) => {
          aiContent = full;
          aiPanel.innerHTML = this.escapeHtml(full) + '<span class="cursor-blink"></span>';
          aiPanel.scrollTop = aiPanel.scrollHeight;
        },
        onDone: (full) => {
          aiPanel.innerHTML = this.escapeHtml(full);
          this.state.aiController = null;
          this.showToast('AI 评估完成', 'success');
        },
        onError: (err) => {
          aiPanel.innerHTML = `❌ 错误: ${err.message}`;
          this.state.aiController = null;
          this.showToast('AI 请求失败', 'error');
        }
      }
    );
  },

  updateCategoryCounts() {
    const counts = {};
    INTERVIEW_QUESTIONS.forEach(q => {
      counts[q.category] = (counts[q.category] || 0) + 1;
    });
    counts['all'] = INTERVIEW_QUESTIONS.length;

    document.querySelectorAll('.category-item .count').forEach(el => {
      const cat = el.closest('.category-item').dataset.category;
      el.textContent = counts[cat] || 0;
    });
  },

  updateMasteryBar() {
    const total = INTERVIEW_QUESTIONS.length;
    let mastered = 0;
    Object.values(this.state.interviewSelfEval).forEach(v => {
      if (v === 'mastered') mastered++;
    });

    const fill = document.getElementById('masteryFill');
    const text = document.getElementById('masteryText');
    if (fill) {
      fill.style.width = total > 0 ? (mastered / total * 100) + '%' : '0%';
    }
    if (text) {
      text.textContent = `已掌握 ${mastered} / ${total} 题`;
    }
  },

  // ===== Mock Interview =====
  startMockInterview() {
    const container = document.getElementById('mockInterviewContainer');
    if (!container) return;

    if (!AIAgent.isConfigured()) {
      this.showToast('请先在设置中配置 AI API', 'error');
      document.getElementById('settingsModal').classList.add('show');
      return;
    }

    // Pick 5 random questions
    const shuffled = [...INTERVIEW_QUESTIONS].sort(() => Math.random() - 0.5);
    this.state.mockQuestions = shuffled.slice(0, 5);
    this.state.mockIndex = 0;
    this.state.mockInterviewActive = true;

    container.style.display = 'block';
    container.innerHTML = `
      <div class="mock-interview">
        <h3>🤖 AI 模拟面试进行中</h3>
        <div class="mock-question" id="mockQ"></div>
        <div class="ai-input-row">
          <textarea id="mockAnswer" placeholder="请输入您的回答..." rows="3"></textarea>
        </div>
        <div style="padding:0 18px 14px; display:flex; gap:10px;">
          <button class="btn btn-ai btn-sm" id="submitMock">✅ 提交回答</button>
          <button class="btn btn-outline btn-sm" id="skipMock">⏭ 跳过</button>
          <button class="btn btn-outline btn-sm" id="endMock">⏹ 结束面试</button>
        </div>
        <div id="mockAiFeedback" class="ai-response"></div>
      </div>
    `;

    this.showMockQuestion();

    document.getElementById('submitMock').addEventListener('click', () => this.submitMockAnswer());
    document.getElementById('skipMock').addEventListener('click', () => this.nextMockQuestion());
    document.getElementById('endMock').addEventListener('click', () => this.endMockInterview());
  },

  showMockQuestion() {
    const idx = this.state.mockIndex;
    const questions = this.state.mockQuestions;
    const qEl = document.getElementById('mockQ');
    const feedbackEl = document.getElementById('mockAiFeedback');

    if (idx >= questions.length) {
      this.endMockInterview();
      return;
    }

    qEl.textContent = `Q${idx + 1}: ${questions[idx].question}`;
    if (feedbackEl) feedbackEl.innerHTML = '';
    const answerEl = document.getElementById('mockAnswer');
    if (answerEl) answerEl.value = '';
  },

  submitMockAnswer() {
    const answer = document.getElementById('mockAnswer')?.value.trim();
    if (!answer) {
      this.showToast('请输入您的回答', 'error');
      return;
    }

    const q = this.state.mockQuestions[this.state.mockIndex];
    const feedbackEl = document.getElementById('mockAiFeedback');
    feedbackEl.innerHTML = '<span class="cursor-blink"></span> AI 面试官正在评价...';

    const prompt = `您是一位华虹半导体研发岗面试官，负责校招技术面。面试者回答了以下问题：

【问题】${q.question}

【面试者回答】${answer}

请简短评价（100字以内），指出半导体技术相关亮点和需要改进的地方，然后追问一个相关的半导体技术问题。用中文。`;

    let aiContent = '';
    this.state.aiController = AIAgent.streamChat(
      [{ role: 'user', content: prompt }],
      {
        onChunk: (delta, full) => {
          aiContent = full;
          feedbackEl.innerHTML = this.escapeHtml(full) + '<span class="cursor-blink"></span>';
        },
        onDone: (full) => {
          feedbackEl.innerHTML = this.escapeHtml(full);
          this.state.aiController = null;
          this.showToast('回答已提交', 'success');
        },
        onError: (err) => {
          feedbackEl.innerHTML = `❌ 错误: ${err.message}`;
        }
      }
    );
  },

  nextMockQuestion() {
    this.state.mockIndex++;
    this.showMockQuestion();
  },

  endMockInterview() {
    const container = document.getElementById('mockInterviewContainer');
    container.innerHTML = '';
    container.style.display = 'none';
    this.state.mockInterviewActive = false;
    this.state.mockQuestions = [];
    this.showToast('模拟面试已结束', 'info');

    const feedbackEl = document.getElementById('mockAiFeedback');
    if (feedbackEl) feedbackEl.innerHTML = '';
  },

  // ===== Timer =====
  toggleTimer() {
    if (this.state.timerRunning) {
      clearInterval(this.state.timerInterval);
      this.state.timerRunning = false;
      document.getElementById('startTimer').textContent = '▶ 开始计时';
    } else {
      this.state.timerRunning = true;
      document.getElementById('startTimer').textContent = '⏸ 暂停';
      this.state.timerInterval = setInterval(() => {
        this.state.timerSeconds++;
        this.updateTimerDisplay();
      }, 1000);
    }
  },

  resetTimer() {
    clearInterval(this.state.timerInterval);
    this.state.timerRunning = false;
    this.state.timerSeconds = 0;
    document.getElementById('startTimer').textContent = '▶ 开始计时';
    this.updateTimerDisplay();
  },

  updateTimerDisplay() {
    const display = document.getElementById('timerDisplay');
    if (!display) return;
    const m = Math.floor(this.state.timerSeconds / 60);
    const s = this.state.timerSeconds % 60;
    display.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  },

  // ===== Settings =====
  renderSettingsForm() {
    const cfg = AIAgent.getConfig();
    document.getElementById('baseUrlInput').value = cfg.baseUrl;
    document.getElementById('apiKeyInput').value = cfg.apiKey;
  },

  saveAISettings() {
    const baseUrl = document.getElementById('baseUrlInput').value.trim();
    const apiKey = document.getElementById('apiKeyInput').value.trim();

    if (!baseUrl || !apiKey) {
      this.showToast('请填写完整的 API 配置', 'error');
      return;
    }

    AIAgent.setConfig(baseUrl, apiKey);
    document.getElementById('settingsModal').classList.remove('show');
    this.showToast('API 配置已保存', 'success');
  },

  async testAIConnection() {
    const baseUrl = document.getElementById('baseUrlInput').value.trim();
    const apiKey = document.getElementById('apiKeyInput').value.trim();

    if (!baseUrl || !apiKey) {
      this.showToast('请先填写 Base URL 和 API Key', 'error');
      return;
    }

    const statusEl = document.getElementById('connectionStatus');
    statusEl.textContent = '正在测试连接...';
    statusEl.className = 'status-msg';

    const result = await AIAgent.testConnection(baseUrl, apiKey);
    statusEl.textContent = result.message;
    statusEl.className = 'status-msg ' + (result.success ? 'success' : 'error');
  },

  // ===== Utilities =====
  escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  },

  showToast(message, type) {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 3000);
  }
};

// Initialize when DOM ready
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});