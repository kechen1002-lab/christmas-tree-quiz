/**
 * 测测你是哪一棵圣诞树？ · 暖夜圣诞流动交互与画册主控制器
 * 交互升级重点：
 *  - 移动端：还原极简呼吸感胶囊答题、顶部发光进度条、底部下一题微隐预览 + 悬浮向上圆钮、
 *           以及 P03 有机错落飘浮星泡云 + 已选胶囊标签 (×)
 *  - PC 端：双栏圣诞夜书房（左侧可点击 12 盏灯串与四幕时间轴 / 实时发光树影预览，右侧聚焦流动卡片栈），
 *           首页与结果页采用美术馆画册双栏开页排版，海报弹层采用双栏画室导出视图
 */
(function () {
  'use strict';

  const Scoring = window.ChristmasTreeScoring;
  const Data = window.ChristmasTreeData;
  const Art = window.ChristmasTreeArt;
  const Poster = window.ChristmasTreePoster;

  const STORAGE_KEY = 'christmas_tree_quiz_v1';
  const EXPIRE_MS = 7 * 24 * 60 * 60 * 1000;

  const appEl = document.getElementById('app');
  const modalRoot = document.getElementById('modal-root');
  const revealRoot = document.getElementById('reveal-root');
  const toastEl = document.getElementById('toast');

  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const state = {
    answers: {},
    starId: null,
    selectedTreeId: null,
    hasRevealed: false,
    updatedAt: 0,
    storageOk: true,

    friendTreeId: null,
    friendSource: null,
    activeNeighborDim: 'O',
    expandedDims: {},
    pilotDrawerOpen: false,

    isAdvancing: false,
    quizDirection: 'next',
    lastQuizIndex: null,
    activeModal: null,
    posterHideWish: false,
    posterTheme: 'ivory',
    latestPoster: null,

    parallaxCleanup: null
  };

  /* ==========================================================================
   * 1. 存储与状态
   * ========================================================================== */
  function loadState() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;
      if (parsed.version !== Scoring.QUIZ_VERSION) {
        window.localStorage.removeItem(STORAGE_KEY);
        showToast('题库已更新，已为你准备全新答卷');
        return;
      }
      if (parsed.updatedAt && Date.now() - parsed.updatedAt > EXPIRE_MS) {
        window.localStorage.removeItem(STORAGE_KEY);
        return;
      }
      state.answers = parsed.answers && typeof parsed.answers === 'object' ? parsed.answers : {};
      state.starId = parsed.starId || null;
      state.selectedTreeId = parsed.selectedTreeId || null;
      state.hasRevealed = Boolean(parsed.hasRevealed);
      state.updatedAt = parsed.updatedAt || Date.now();
    } catch (e) {
      state.storageOk = false;
    }
  }

  function saveState() {
    state.updatedAt = Date.now();
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        version: Scoring.QUIZ_VERSION,
        answers: state.answers,
        starId: state.starId,
        selectedTreeId: state.selectedTreeId,
        hasRevealed: state.hasRevealed,
        updatedAt: state.updatedAt
      }));
    } catch (e) {
      if (state.storageOk) {
        state.storageOk = false;
        showToast('当前浏览器无法保留进度，本次作答仍可正常完成');
      }
    }
  }

  function clearQuizProgress() {
    state.answers = {};
    state.starId = null;
    state.selectedTreeId = null;
    state.hasRevealed = false;
    state.expandedDims = {};
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      // ignore
    }
  }

  function answeredCount() {
    let n = 0;
    for (let i = 0; i < Data.QUESTIONS.length; i++) {
      if (state.answers[Data.QUESTIONS[i].id]) n++;
    }
    return n;
  }

  function firstUnansweredIndex() {
    for (let i = 0; i < Data.QUESTIONS.length; i++) {
      if (!state.answers[Data.QUESTIONS[i].id]) return i + 1;
    }
    return null;
  }

  function computeResult() {
    if (answeredCount() < 12) return null;
    try {
      const res = Scoring.score(state.answers);
      if (!state.selectedTreeId || res.candidateIds.indexOf(state.selectedTreeId) === -1) {
        state.selectedTreeId = res.primaryId;
      }
      return res;
    } catch (e) {
      return null;
    }
  }

  function getStarById(id) {
    return Data.STARS.find(function (s) { return s.id === id; }) || null;
  }

  /* ==========================================================================
   * 2. 动态暖夜圣诞氛围光与工具函数
   * ========================================================================== */
  function applyTheme(treeId) {
    const root = document.documentElement;
    if (!treeId || !Data.TREES[treeId]) {
      root.style.setProperty('--bg-top', '#140F0D');
      root.style.setProperty('--bg-mid', '#1D1612');
      root.style.setProperty('--bg-bottom', '#110C0A');
      root.style.setProperty('--accent', '#E2B878');
      root.style.setProperty('--accent-bright', '#ECC88E');
      root.style.setProperty('--accent-soft', 'rgba(226, 184, 120, 0.12)');
      root.style.setProperty('--accent-glow', 'rgba(226, 184, 120, 0.11)');
      root.style.setProperty('--horizon-glow', 'rgba(196, 114, 72, 0.10)');
      root.style.setProperty('--pine-glow', 'rgba(34, 58, 44, 0.18)');
      return;
    }
    const p = Data.TREES[treeId].palette;
    root.style.setProperty('--bg-top', p.bgTop);
    root.style.setProperty('--bg-mid', p.bgBottom);
    root.style.setProperty('--bg-bottom', '#120D0B');
    root.style.setProperty('--accent', p.accent);
    root.style.setProperty('--accent-bright', p.accent);
    root.style.setProperty('--accent-soft', p.accentSoft);
    root.style.setProperty('--accent-glow', 'rgba(226, 184, 120, 0.08)');
    root.style.setProperty('--horizon-glow', 'rgba(196, 114, 72, 0.08)');
    root.style.setProperty('--pine-glow', 'rgba(34, 58, 44, 0.14)');
  }

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('is-visible');
    }, 2400);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function teardownParallax() {
    if (typeof state.parallaxCleanup === 'function') {
      state.parallaxCleanup();
      state.parallaxCleanup = null;
    }
  }

  /* ==========================================================================
   * 3. 路由解析
   * ========================================================================== */
  function parseQueryFriend() {
    try {
      const params = new URLSearchParams(window.location.search);
      const t = params.get('t');
      const from = params.get('from');
      if (t && Data.TREES[t]) {
        state.friendTreeId = t;
        state.friendSource = from || 'friend';
      }
    } catch (e) {
      // ignore
    }
  }

  function navigate(hash, replace) {
    const target = hash.startsWith('#') ? hash : '#' + hash;
    if (replace) {
      window.location.replace(target);
    } else if (window.location.hash !== target) {
      window.location.hash = target;
    } else {
      renderRoute();
    }
  }

  function parseRoute() {
    const raw = (window.location.hash || '#/').replace(/^#/, '');
    const parts = raw.split('/').filter(Boolean);
    if (parts.length === 0) {
      return state.friendTreeId ? { page: 'friend' } : { page: 'home' };
    }
    if (parts[0] === 'home') return { page: 'home' };
    if (parts[0] === 'friend' && state.friendTreeId) return { page: 'friend' };
    if (parts[0] === 'quiz') {
      const num = parseInt(parts[1], 10);
      if (num >= 1 && num <= 12) return { page: 'quiz', index: num };
      return { page: 'quiz', index: firstUnansweredIndex() || 1 };
    }
    if (parts[0] === 'wish') return { page: 'wish' };
    if (parts[0] === 'result') return { page: 'result', anchor: parts[1] || null };
    return { page: 'home' };
  }

  function renderRoute(preserveScroll) {
    state.isAdvancing = false;
    const route = parseRoute();

    appEl.classList.toggle('is-home-page', route.page === 'home');
    appEl.classList.toggle('is-flow-page', route.page === 'quiz' || route.page === 'wish');

    if (route.page !== 'result') {
      teardownParallax();
    }
    if (route.page !== 'quiz') {
      state.lastQuizIndex = null;
    }

    if (route.page === 'home') {
      applyTheme(null);
      renderHome();
      if (!preserveScroll) window.scrollTo({ top: 0 });
    } else if (route.page === 'friend') {
      applyTheme(state.friendTreeId);
      renderFriendLanding();
      if (!preserveScroll) window.scrollTo({ top: 0 });
    } else if (route.page === 'quiz') {
      applyTheme(null);
      renderQuiz(route.index);
      if (!preserveScroll) window.scrollTo({ top: 0 });
    } else if (route.page === 'wish') {
      const missing = firstUnansweredIndex();
      if (missing !== null) {
        navigate('#/quiz/' + String(missing).padStart(2, '0'), true);
        return;
      }
      const previewRes = computeResult();
      if (previewRes) {
        Art.preloadImage(previewRes.primaryId);
        previewRes.candidateIds.forEach(function (cid) { Art.preloadImage(cid); });
      }
      applyTheme(null);
      renderWish();
      if (!preserveScroll) window.scrollTo({ top: 0 });
    } else if (route.page === 'result') {
      const res = computeResult();
      if (!res) {
        navigate('#/', true);
        return;
      }
      if (!state.starId) {
        navigate('#/wish', true);
        return;
      }
      applyTheme(state.selectedTreeId);
      renderResult(res);
      if (!preserveScroll) {
        if (route.anchor === 'r4') {
          setTimeout(function () {
            const el = document.getElementById('layer-r4');
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 90);
        } else {
          window.scrollTo({ top: 0 });
        }
      }
    }
  }

  /* ==========================================================================
   * 4. P01 · 首页（圣诞夜油画信笺：移动端竖版卡片 / PC 端美术馆双栏开页）
   * ========================================================================== */
  function renderHome() {
    const count = answeredCount();
    const hasResult = count === 12 && Boolean(state.starId);
    const hasDraft = count > 0;

    let primaryLabel = '开始测试';
    let primaryAction = 'start';
    if (hasResult) {
      primaryLabel = '看我的树';
      primaryAction = 'goto-result';
    } else if (count === 12) {
      primaryLabel = '去选树顶星';
      primaryAction = 'goto-wish';
    } else if (hasDraft) {
      primaryLabel = '继续测试 · 已答 ' + count + '/12';
      primaryAction = 'continue';
    }

    let dotsHtml = '';
    for (let i = 0; i < 12; i++) {
      dotsHtml += '<span class="cover-dot ' + (i < count ? 'is-lit' : '') + '"></span>';
    }

    appEl.innerHTML =
      '<div class="view-stage">' +
      '  <section class="home-h1">' +
      '    <div class="letter-frame">' +
      '      <div class="cover-art-stage">' +
      '        <img class="cover-art-img" src="' + Art.getAssetSrc('cover') + '" alt="冬日暮色雪原与松枝" />' +
      '        <div class="cover-art-fade"></div>' +
      '        <div class="cover-dots-row" aria-hidden="true">' + dotsHtml + '</div>' +
      '      </div>' +
      '      <div class="letter-body">' +
      '        <h1 class="serif-title home-title">测测你是哪一棵圣诞树？</h1>' +
      '        <p class="home-subtitle">如果你是一棵圣诞树，<br/>你会长在哪里，为谁亮起？</p>' +
      '        <div class="home-meta">' +
      '          <span>12 道题</span><span class="home-meta-dot"></span>' +
      '          <span>约 90 秒</span>' +
      '        </div>' +
      '        <div class="home-cta-wrap">' +
      '          <button type="button" class="btn btn-primary" data-action="' + primaryAction + '">' + primaryLabel + '</button>' +
      '        </div>' +
               (hasDraft
                 ? '<div class="home-secondary-actions"><button type="button" class="btn-text" data-action="ask-reset">重新开始</button></div>'
                 : '') +
      '      </div>' +
      '    </div>' +
      '  </section>' +
      '</div>';

    bindCommonEvents();
  }

  /* ==========================================================================
   * 5. P05 · 好友落地页
   * ========================================================================== */
  function renderFriendLanding() {
    const fTree = Data.TREES[state.friendTreeId];
    if (!fTree) {
      state.friendTreeId = null;
      navigate('#/', true);
      return;
    }
    const count = answeredCount();
    const myDone = count === 12 && Boolean(state.starId);

    let ctaLabel = '我也测一棵';
    let ctaAction = 'start-from-friend';
    if (myDone) {
      ctaLabel = '看我们两棵树';
      ctaAction = 'goto-friend-compare';
    } else if (count === 12) {
      ctaLabel = '选完树顶星，看我们两棵树';
      ctaAction = 'goto-wish';
    } else if (count > 0) {
      ctaLabel = '继续点灯 · 已答 ' + count + '/12';
      ctaAction = 'continue';
    }

    appEl.innerHTML =
      '<div class="view-stage friend-stage-grid">' +
      '  <section class="result-layer">' +
      '    <div class="card-panel r1-card">' +
      '      <div class="r1-art-box">' +
               Art.renderTreeSceneHTML(fTree.id, null, { hideStar: true }) +
      '      </div>' +
      '      <div class="r1-body">' +
      '        <div class="eyebrow">A TREE FROM A FRIEND</div>' +
      '        <p style="margin:8px 0 4px;font-size:13.5px;color:var(--text-secondary);">朋友发来了一棵</p>' +
      '        <h1 class="serif-title r1-tree-name">' + escapeHtml(fTree.name) + '</h1>' +
      '        <div class="r1-tree-sub">' + escapeHtml(fTree.enName) + ' · ' + escapeHtml(fTree.archetype) + '</div>' +
      '        <p class="r1-signature">「' + escapeHtml(fTree.signature) + '」</p>' +
      '        <div class="tags-row">' +
                 fTree.tags.map(function (t) { return '<span class="tag-pill">' + escapeHtml(t) + '</span>'; }).join('') +
      '        </div>' +
      '      </div>' +
      '    </div>' +
      '  </section>' +

      '  <section class="card-panel friend-invite-card">' +
      '    <div class="eyebrow" style="margin-bottom:8px;">TWO TREES TONIGHT</div>' +
      '    <h2 class="serif-title" style="font-size:24px;margin-bottom:14px;">两个人的圣诞夜会怎么过？</h2>' +
      '    <p style="margin:0 0 26px;font-size:14.5px;color:var(--text-secondary);line-height:1.85;">测完就能把你和朋友的树放在一起对照，看看你们的冬夜默契。（仅展示公开树型，看不到彼此答卷与心愿）</p>' +
      '    <button type="button" class="btn btn-accent" data-action="' + ctaAction + '">' + ctaLabel + '</button>' +
      '    <div style="margin-top:12px;">' +
      '      <button type="button" class="btn-text" style="padding-left:0;" data-action="exit-friend">只看这张卡 · 返回首页</button>' +
      '    </div>' +
      '  </section>' +
      '</div>';

    bindCommonEvents();
  }

  /* ==========================================================================
   * 6. P02 · 点灯答题页（还原参考图流动交互 + PC 双栏暖夜书房）
   * ========================================================================== */
  function buildAsideActsHtml(currentActId) {
    return Data.ACTS.map(function (a) {
      const isActive = a.id === currentActId;
      let dots = '';
      for (let i = a.range[0]; i <= a.range[1]; i++) {
        const qid = 'Q' + String(i).padStart(2, '0');
        dots += '<span class="aside-act-dot ' + (state.answers[qid] ? 'is-lit' : '') + '"></span>';
      }
      return (
        '<button type="button" class="aside-act-item ' + (isActive ? 'is-active' : '') + '" data-action="jump-quiz" data-index="' + a.range[0] + '">' +
        '  <span class="aside-act-left">' + Art.renderActMotifSVG(a.motif) + '<span>' + escapeHtml(a.label) + '</span></span>' +
        '  <span class="aside-act-right"><span>' + escapeHtml(a.time) + '</span><span class="aside-act-dots">' + dots + '</span></span>' +
        '</button>'
      );
    }).join('');
  }

  function getNextPeekText(index) {
    if (index < 12) {
      return Data.QUESTIONS[index].prompt;
    }
    return '把哪颗星星带去明年？';
  }

  function buildQuizCardInnerHtml(q, index, act, direction) {
    const chosen = state.answers[q.id] || null;
    const animClass = direction === 'prev' ? 'quiz-card-enter-down' : 'quiz-card-enter-up';
    const hintText = index === 1 ? '选平时更常做的那个就好' : act.hint;

    return (
      '<article class="' + animClass + '">' +
      '  <h1 class="quiz-prompt">' + escapeHtml(q.prompt) + '</h1>' +
      '  <div class="options-list" role="radiogroup" aria-label="' + escapeHtml(q.shortTitle) + '">' +
           q.options.map(function (opt) {
             const isSel = chosen === opt.letter;
             return (
               '<button type="button" class="option-pill ' + (isSel ? 'is-selected' : '') + '" ' +
               'role="radio" aria-checked="' + (isSel ? 'true' : 'false') + '" ' +
               'data-action="choose-option" data-qid="' + q.id + '" data-letter="' + opt.letter + '" data-index="' + index + '">' +
               '  <span class="option-pill-key">' + opt.letter + '</span>' +
               '  <span class="option-pill-text">' + escapeHtml(opt.text) + '</span>' +
               '</button>'
             );
           }).join('') +
      '  </div>' +
      '  <p class="quiz-mobile-hint">' + escapeHtml(hintText) + '</p>' +
      '</article>'
    );
  }

  function renderQuiz(index) {
    const q = Data.QUESTIONS[index - 1];
    if (!q) {
      navigate('#/quiz/01', true);
      return;
    }
    const act = Data.ACTS.find(function (a) { return a.id === q.act; }) || Data.ACTS[0];
    const litCount = answeredCount();
    const chosen = Boolean(state.answers[q.id]);
    const progressPct = ((index / 13) * 100).toFixed(1);
    const hintText = index === 1 ? '选平时更常做的那个就好' : act.hint;
    const nextPeekText = getNextPeekText(index);

    const direction = state.lastQuizIndex !== null
      ? (index < state.lastQuizIndex ? 'prev' : 'next')
      : state.quizDirection;
    state.lastQuizIndex = index;

    const existingShell = appEl.querySelector('.quiz-shell');

    if (existingShell) {
      // 原地丝滑更新：不重绘灯串与外框，保留进度条与卡片的连续动效
      existingShell.querySelectorAll('[data-action="quiz-back"]').forEach(function (btn) {
        btn.setAttribute('data-index', index);
        if (btn.classList.contains('flow-back-link')) {
          btn.innerHTML = '<span class="flow-back-arrow">←</span><span class="flow-back-label">' + (index === 1 ? '首页' : '上一题') + '</span>';
        } else if (btn.classList.contains('aside-back-btn')) {
          btn.innerHTML = '<span>←</span><span>' + (index === 1 ? '首页' : '上一题') + '</span>';
        } else if (btn.classList.contains('flow-orb-prev')) {
          btn.classList.toggle('is-hidden', index === 1);
        }
      });

      const stepCounter = existingShell.querySelector('.flow-step-counter');
      if (stepCounter) {
        stepCounter.innerHTML = '第 ' + index + ' 题 · 已亮 <strong>' + litCount + '</strong>/12 盏';
      }
      const asideCount = existingShell.querySelector('.aside-garland-count');
      if (asideCount) {
        asideCount.innerHTML = '已亮 <strong>' + litCount + '</strong>/12 盏';
      }

      const emblemBtn = existingShell.querySelector('.flow-emblem-btn');
      if (emblemBtn) {
        emblemBtn.innerHTML = Art.renderEmblemSVG(Math.max(0.25, litCount / 12));
      }

      const stageTitle = existingShell.querySelector('.flow-stage-title');
      if (stageTitle) stageTitle.textContent = act.label;
      const stageTime = existingShell.querySelector('.flow-stage-time');
      if (stageTime) stageTime.textContent = q.time;

      const progTrack = existingShell.querySelector('.flow-progress-track');
      if (progTrack) progTrack.setAttribute('aria-valuenow', String(index));
      const progFill = existingShell.querySelector('.flow-progress-fill');
      if (progFill) progFill.style.width = progressPct + '%';

      Art.updateLampGarlandInPlace(existingShell.querySelector('.lamp-garland-svg'), state.answers, index);

      const asideActs = existingShell.querySelector('.aside-acts');
      if (asideActs) {
        asideActs.innerHTML = buildAsideActsHtml(act.id);
        bindCommonEvents(asideActs);
      }

      const asideHint = existingShell.querySelector('.aside-hint');
      if (asideHint) asideHint.textContent = hintText;

      const peekBtn = existingShell.querySelector('.flow-next-peek');
      if (peekBtn) {
        peekBtn.setAttribute('data-index', index);
        peekBtn.classList.toggle('is-ready', chosen);
        const peekSpan = peekBtn.querySelector('.flow-next-peek-text');
        if (peekSpan) peekSpan.textContent = nextPeekText;
      }

      const nextOrb = existingShell.querySelector('.flow-orb-next');
      if (nextOrb) {
        nextOrb.setAttribute('data-index', index);
        nextOrb.classList.toggle('is-muted', !chosen);
        const label = index === 12 ? '去选树顶星' : '下一题';
        nextOrb.setAttribute('aria-label', label);
        nextOrb.setAttribute('title', label);
      }

      const slot = existingShell.querySelector('.quiz-card-slot');
      if (slot) {
        slot.innerHTML = buildQuizCardInnerHtml(q, index, act, direction);
        bindCommonEvents(slot);
      }
      return;
    }

    // 首次进入答题页构建常驻双栏/移动流动外壳
    appEl.innerHTML =
      '<div class="view-stage quiz-shell">' +
      '  <aside class="flow-aside" aria-label="点灯进度与冬夜篇章">' +
      '    <div>' +
      '      <div class="flow-aside-top">' +
      '        <button type="button" class="aside-back-btn" data-action="quiz-back" data-index="' + index + '">' +
      '          <span>←</span><span>' + (index === 1 ? '首页' : '上一题') + '</span>' +
      '        </button>' +
      '      </div>' +
      '      <div class="aside-garland-card">' +
      '        <div class="aside-garland-head">' +
      '          <span class="aside-garland-title">十二盏冬夜灯串</span>' +
      '          <span class="aside-garland-count">已亮 <strong>' + litCount + '</strong>/12 盏</span>' +
      '        </div>' +
      '        <div class="lamp-garland-wrap">' + Art.renderLampGarlandSVG(state.answers, index) + '</div>' +
      '        <p class="aside-garland-note">点击任意灯泡可随时回看或修改</p>' +
      '      </div>' +
      '      <nav class="aside-acts" aria-label="冬夜四幕">' +
               buildAsideActsHtml(act.id) +
      '      </nav>' +
      '    </div>' +
      '    <div class="aside-footer">' +
      '      <p class="aside-hint">' + escapeHtml(hintText) + '</p>' +
      '      <div class="aside-kbd-tip">快捷键：A–D / 1–4 点灯 · ↑ ↓ 切题</div>' +
      '    </div>' +
      '  </aside>' +

      '  <section class="flow-deck-wrap">' +
      '    <div class="flow-card">' +
      '      <header class="flow-topbar">' +
      '        <button type="button" class="flow-back-link" data-action="quiz-back" data-index="' + index + '">' +
      '          <span class="flow-back-arrow">←</span><span class="flow-back-label">' + (index === 1 ? '首页' : '上一题') + '</span>' +
      '        </button>' +
      '        <div class="flow-topbar-right">' +
      '          <span class="flow-step-counter">第 ' + index + ' 题 · 已亮 <strong>' + litCount + '</strong>/12 盏</span>' +
      '          <button type="button" class="flow-emblem-btn" data-action="go-home" title="返回首页" aria-label="返回首页">' +
                   Art.renderEmblemSVG(Math.max(0.25, litCount / 12)) +
      '          </button>' +
      '        </div>' +
      '      </header>' +

      '      <div class="flow-stage-head">' +
      '        <div class="flow-stage-title-row">' +
      '          <h2 class="flow-stage-title">' + escapeHtml(act.label) + '</h2>' +
      '          <span class="flow-stage-time">' + escapeHtml(q.time) + '</span>' +
      '        </div>' +
      '        <div class="flow-progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="13" aria-valuenow="' + index + '">' +
      '          <div class="flow-progress-fill" style="width:' + progressPct + '%;"></div>' +
      '        </div>' +
      '      </div>' +

      '      <div class="quiz-card-slot">' + buildQuizCardInnerHtml(q, index, act, direction) + '</div>' +

      '      <footer class="flow-bottom-dock">' +
      '        <button type="button" class="flow-next-peek ' + (chosen ? 'is-ready' : '') + '" data-action="quiz-next-orb" data-index="' + index + '">' +
      '          <span class="flow-next-peek-text">' + escapeHtml(nextPeekText) + '</span>' +
      '        </button>' +
      '        <div class="flow-dock-controls">' +
      '          <button type="button" class="flow-orb-btn flow-orb-prev ' + (index === 1 ? 'is-hidden' : '') + '" data-action="quiz-back" data-index="' + index + '" aria-label="上一题" title="上一题">' +
                   Art.renderChevronSVG('down') +
      '          </button>' +
      '          <button type="button" class="flow-orb-btn flow-orb-next ' + (chosen ? '' : 'is-muted') + '" data-action="quiz-next-orb" data-index="' + index + '" aria-label="' + (index === 12 ? '去选树顶星' : '下一题') + '" title="' + (index === 12 ? '去选树顶星' : '下一题') + '">' +
                   Art.renderChevronSVG('up') +
      '          </button>' +
      '        </div>' +
      '      </footer>' +
      '    </div>' +
      '  </section>' +
      '</div>';

    bindCommonEvents();
  }

  function advanceQuizFrom(index) {
    if (state.isAdvancing) return;
    state.isAdvancing = true;
    state.quizDirection = 'next';

    const card = appEl.querySelector('.quiz-card-slot > article');
    if (card) card.classList.add('quiz-card-exit-up');

    const navDelay = prefersReducedMotion ? 50 : 210;
    setTimeout(function () {
      state.isAdvancing = false;
      if (index < 12) {
        navigate('#/quiz/' + String(index + 1).padStart(2, '0'));
      } else {
        const missing = firstUnansweredIndex();
        if (missing !== null) {
          showToast('还有第 ' + missing + ' 盏灯未点亮');
          navigate('#/quiz/' + String(missing).padStart(2, '0'));
        } else {
          navigate('#/wish');
        }
      }
    }, navDelay);
  }

  function handleOptionSelect(qid, letter, index) {
    if (state.isAdvancing) return;
    state.isAdvancing = true;
    state.quizDirection = 'next';

    state.answers[qid] = letter;
    saveState();

    // 立即柔和点亮选中胶囊、对应灯泡与右下圆钮
    const btns = appEl.querySelectorAll('.option-pill');
    btns.forEach(function (b) {
      const active = b.getAttribute('data-letter') === letter;
      b.classList.toggle('is-selected', active);
      b.setAttribute('aria-checked', active ? 'true' : 'false');
    });

    const lit = answeredCount();
    Art.updateLampGarlandInPlace(appEl.querySelector('.lamp-garland-svg'), state.answers, index);
    const stepCounter = appEl.querySelector('.flow-step-counter');
    if (stepCounter) stepCounter.innerHTML = '第 ' + index + ' 题 · 已亮 <strong>' + lit + '</strong>/12 盏';
    const asideCount = appEl.querySelector('.aside-garland-count');
    if (asideCount) asideCount.innerHTML = '已亮 <strong>' + lit + '</strong>/12 盏';

    const nextOrb = appEl.querySelector('.flow-orb-next');
    if (nextOrb) nextOrb.classList.remove('is-muted');
    const peekBtn = appEl.querySelector('.flow-next-peek');
    if (peekBtn) peekBtn.classList.add('is-ready');

    const exitDelay = prefersReducedMotion ? 40 : 180;
    const navDelay = prefersReducedMotion ? 90 : 380;

    setTimeout(function () {
      const card = appEl.querySelector('.quiz-card-slot > article');
      if (card) card.classList.add('quiz-card-exit-up');
    }, exitDelay);

    setTimeout(function () {
      state.isAdvancing = false;
      if (index < 12) {
        navigate('#/quiz/' + String(index + 1).padStart(2, '0'));
      } else {
        const missing = firstUnansweredIndex();
        if (missing !== null) {
          showToast('还有第 ' + missing + ' 盏灯未点亮');
          navigate('#/quiz/' + String(missing).padStart(2, '0'));
        } else {
          navigate('#/wish');
        }
      }
    }, navDelay);
  }

  /* ==========================================================================
   * 7. P03 · 选一颗树顶星（还原参考图图3：有机星泡云 + 已选胶囊标签 + 悬浮圆钮）
   * ========================================================================== */
  function buildSelectedStarChipHtml(selectedStar) {
    if (!selectedStar) {
      return '<span class="selected-star-placeholder">点选上方一颗星放上树顶</span>';
    }
    return (
      '<button type="button" class="selected-star-chip" style="--star-color:' + selectedStar.color + ';" data-action="clear-wish-star" aria-label="取消选择 ' + escapeHtml(selectedStar.name) + '">' +
        Art.renderStarSVG(selectedStar, 18) +
      '  <span>' + escapeHtml(selectedStar.name) + ' · ' + escapeHtml(selectedStar.short) + '</span>' +
      '  <span class="chip-x" aria-hidden="true">×</span>' +
      '</button>'
    );
  }

  function renderWish() {
    const selectedStar = getStarById(state.starId);
    const quoteText = selectedStar ? ('「' + selectedStar.wish + '」') : '点选下方任意一颗星，放上树顶预览愿望';

    appEl.innerHTML =
      '<div class="view-stage wish-shell">' +
      '  <aside class="flow-aside wish-aside" aria-label="实时树顶星预览">' +
      '    <div class="flow-aside-top">' +
      '      <button type="button" class="aside-back-btn" data-action="wish-back">' +
      '        <span>←</span><span>返回第 12 题</span>' +
      '      </button>' +
      '    </div>' +
      '    <div class="wish-aside-tree-stage">' +
      '      <div class="wish-silhouette-wrap" id="wish-sil-wrap-pc">' + Art.renderWishSilhouetteSVG(selectedStar) + '</div>' +
      '      <p class="wish-aside-quote ' + (selectedStar ? 'has-star' : '') + '" id="wish-quote-pc">' + escapeHtml(quoteText) + '</p>' +
      '    </div>' +
      '    <div class="aside-footer">' +
      '      <p class="aside-hint">树顶星不参与计分，只承载你对明年的心愿。</p>' +
      '    </div>' +
      '  </aside>' +

      '  <section class="flow-deck-wrap">' +
      '    <div class="flow-card wish-flow-card">' +
      '      <header class="flow-topbar">' +
      '        <button type="button" class="flow-back-link" data-action="wish-back">' +
      '          <span class="flow-back-arrow">←</span><span class="flow-back-label">返回第 12 题</span>' +
      '        </button>' +
      '        <div class="flow-topbar-right">' +
      '          <span class="flow-step-counter">12 盏灯已点亮</span>' +
      '          <button type="button" class="flow-emblem-btn" data-action="go-home" title="返回首页" aria-label="返回首页">' +
                   Art.renderEmblemSVG(1) +
      '          </button>' +
      '        </div>' +
      '      </header>' +

      '      <div class="flow-stage-head" style="margin-bottom:24px;">' +
      '        <div class="flow-stage-title-row">' +
      '          <h2 class="flow-stage-title">12 盏灯已点亮</h2>' +
      '          <span class="flow-stage-time">✦ 树顶星</span>' +
      '        </div>' +
      '        <div class="flow-progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="13" aria-valuenow="13">' +
      '          <div class="flow-progress-fill is-complete" style="width:100%;"></div>' +
      '        </div>' +
      '      </div>' +

      '      <div class="wish-prompt-block">' +
      '        <h1 class="wish-prompt-title">把哪颗星星带去明年？</h1>' +
      '        <p class="wish-prompt-sub">你已经点亮了十二盏灯。这一次，选你想成为的自己。</p>' +
      '        <p class="wish-preview-line ' + (selectedStar ? 'has-star' : '') + '" id="wish-quote-box">' + escapeHtml(quoteText) + '</p>' +
      '      </div>' +

      '      <div class="star-bubbles-field" role="radiogroup" aria-label="选择树顶星">' +
               Data.STARS.map(function (star, idx) {
                 const isSel = state.starId === star.id;
                 return (
                   '<button type="button" class="star-bubble star-bubble-' + idx + ' ' + (isSel ? 'is-selected' : '') + '" ' +
                   'style="--star-color:' + star.color + ';--star-glow:' + star.glow + ';" role="radio" aria-checked="' + (isSel ? 'true' : 'false') + '" ' +
                   'data-action="pick-wish-star" data-star="' + star.id + '">' +
                   '  <span class="star-bubble-icon">' + Art.renderStarSVG(star, 26) + '</span>' +
                   '  <span class="star-bubble-name">' + escapeHtml(star.name) + '</span>' +
                   '  <span class="star-bubble-short">' + escapeHtml(star.short) + '</span>' +
                   '</button>'
                 );
               }).join('') +
      '      </div>' +

      '      <div class="star-selected-chips" id="wish-selected-chips">' +
               buildSelectedStarChipHtml(selectedStar) +
      '      </div>' +

      '      <footer class="flow-bottom-dock wish-bottom-dock">' +
      '        <div class="wish-dock-left">' +
      '          <button type="button" class="wish-reveal-pill" id="wish-reveal-btn" data-action="reveal-tree" ' + (selectedStar ? '' : 'disabled') + '>' +
                   (selectedStar ? '点亮我的树' : '先选一颗星放上树顶') +
      '          </button>' +
      '          <p class="wish-dock-note">树顶星不参与计分，只承载你对明年的心愿。</p>' +
      '        </div>' +
      '        <button type="button" class="flow-orb-btn flow-orb-next ' + (selectedStar ? '' : 'is-muted') + '" id="wish-reveal-orb" data-action="reveal-tree" ' + (selectedStar ? '' : 'disabled') + ' aria-label="点亮我的树" title="点亮我的树">' +
                 Art.renderChevronSVG('up') +
      '        </button>' +
      '      </footer>' +
      '    </div>' +
      '  </section>' +
      '</div>';

    bindCommonEvents();
  }

  function updateWishSelectionInPlace(starId) {
    state.starId = starId || null;
    saveState();
    const star = getStarById(state.starId);
    const quoteText = star ? ('「' + star.wish + '」') : '点选下方任意一颗星，放上树顶预览愿望';

    const silPc = document.getElementById('wish-sil-wrap-pc');
    if (silPc) silPc.innerHTML = Art.renderWishSilhouetteSVG(star);

    ['wish-quote-box', 'wish-quote-pc'].forEach(function (id) {
      const box = document.getElementById(id);
      if (box) {
        box.classList.toggle('has-star', Boolean(star));
        box.textContent = quoteText;
      }
    });

    const chipsWrap = document.getElementById('wish-selected-chips');
    if (chipsWrap) {
      chipsWrap.innerHTML = buildSelectedStarChipHtml(star);
      bindCommonEvents(chipsWrap);
    }

    const revealBtn = document.getElementById('wish-reveal-btn');
    if (revealBtn) {
      revealBtn.disabled = !star;
      revealBtn.textContent = star ? '点亮我的树' : '先选一颗星放上树顶';
    }
    const revealOrb = document.getElementById('wish-reveal-orb');
    if (revealOrb) {
      revealOrb.disabled = !star;
      revealOrb.classList.toggle('is-muted', !star);
    }

    appEl.querySelectorAll('.star-bubble').forEach(function (bubble) {
      const active = Boolean(star) && bubble.getAttribute('data-star') === state.starId;
      bubble.classList.toggle('is-selected', active);
      bubble.setAttribute('aria-checked', active ? 'true' : 'false');
    });
  }

  function playRevealTransition(treeId, star, onDone) {
    if (prefersReducedMotion || state.hasRevealed) {
      state.hasRevealed = true;
      saveState();
      onDone();
      return;
    }
    const isPine = treeId === 'pine';
    let finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      state.hasRevealed = true;
      saveState();
      const overlay = revealRoot.querySelector('.reveal-overlay');
      if (overlay) {
        overlay.classList.add('is-leaving');
        setTimeout(function () {
          revealRoot.innerHTML = '';
          onDone();
        }, 360);
      } else {
        revealRoot.innerHTML = '';
        onDone();
      }
    }

    revealRoot.innerHTML =
      '<div class="reveal-overlay" role="status" aria-live="polite">' +
        (isPine ? '<div class="reveal-moonbeam"></div>' : '') +
      '  <button type="button" class="reveal-skip" id="btn-skip-reveal">跳过</button>' +
      '  <div class="reveal-visual">' + Art.renderWishSilhouetteSVG(star) + '</div>' +
      '  <div class="reveal-caption">' + (isPine ? '月光正悄悄落满雪原……' : '十二盏灯正顺着枝桠亮起……') + '</div>' +
      '</div>';

    const skipBtn = document.getElementById('btn-skip-reveal');
    if (skipBtn) skipBtn.addEventListener('click', finish);
    setTimeout(finish, 1180);
  }

  /* ==========================================================================
   * 8. P04 · 结果页六层 (R1–R6：移动端顺滑画册 / PC 端双栏展陈)
   * ========================================================================== */
  function buildR2LeadSentence(evidence, scores) {
    const snippets = [];
    ['E', 'O', 'S'].forEach(function (dim) {
      const ev = evidence[dim];
      if (!ev || ev.tied || !ev.primaryItems.length) return;
      const item = ev.primaryItems[0];
      const q = Data.QUESTIONS.find(function (x) { return x.id === item.qid; });
      const opt = q && q.options.find(function (o) { return o.letter === item.letter; });
      if (opt && snippets.length < 2) {
        snippets.push(opt.phrase);
      }
    });
    if (snippets.length === 0) {
      return '在这次十二道情境题里，你的三组偏好恰好都很均衡——你既能融入热闹，也保留了独处与留白。';
    }
    const oTail = scores.O > 0
      ? '你喜欢把向往的瞬间提前安排妥当。'
      : (scores.O < 0 ? '你更愿意为当下和偶遇留一点自由空间。' : '你在提前规划与临场随心之间保持着微妙平衡。');
    return '你' + snippets.join('，也') + '。' + oTail;
  }

  function renderResult(res) {
    teardownParallax();
    const tree = Data.TREES[state.selectedTreeId] || Data.TREES[res.primaryId];
    const star = getStarById(state.starId) || Data.STARS[0];
    const evidence = Scoring.pickEvidenceChoices(res.answers, res.scores);
    const hasTie = res.candidates.length > 1;
    const allTied = res.tied.length === 3;

    const isFriendCompare = Boolean(state.friendTreeId && Data.TREES[state.friendTreeId]);
    const otherTreeId = isFriendCompare
      ? state.friendTreeId
      : (tree.neighbors[state.activeNeighborDim] || tree.neighbors.O);
    const otherTree = Data.TREES[otherTreeId];
    const duo = Data.getDuoComparison(tree.id, otherTree.id);
    const isNeighborAlsoTied = !isFriendCompare && res.candidateIds.indexOf(otherTree.id) !== -1;

    Art.preloadImage(otherTree.id);

    const dimsHtml = ['S', 'E', 'O'].map(function (dimKey) {
      const dim = Data.DIMENSIONS[dimKey];
      const val = res.scores[dimKey];
      const isTied = val === 0;
      const dirLabel = isTied ? '两边都有' : (val > 0 ? dim.posLabel : dim.negLabel);
      const pct = ((val + 12) / 24) * 100;
      const fillLeft = Math.min(50, pct);
      const fillWidth = Math.abs(pct - 50);
      const ev = evidence[dimKey];
      const isExpanded = Boolean(state.expandedDims[dimKey]);

      let evText = '';
      if (isTied) {
        const pItems = ev.primaryItems.map(function (it) {
          const q = Data.QUESTIONS.find(function (x) { return x.id === it.qid; });
          const o = q.options.find(function (x) { return x.letter === it.letter; });
          return '「' + o.phrase + '」';
        });
        const tb = res.tieBreakInfo[dimKey];
        const tbSide = tb && tb.direction === '+' ? dim.posLabel : dim.negLabel;
        evText = '你同时选了' + pItems.join('，也选了') + '。默认封面参考了' + dim.tieRefName + '（偏向' + tbSide + '），你也可以在顶部自由换树。';
      } else {
        const it = ev.primaryItems[0];
        const q = Data.QUESTIONS.find(function (x) { return x.id === it.qid; });
        const o = q.options.find(function (x) { return x.letter === it.letter; });
        evText = '在「' + q.shortTitle + '」里，你' + o.phrase + '——' + (val > 0 ? dim.posDesc : dim.negDesc) + '。';
      }

      const detailItemsHtml = ev.allItems.map(function (it) {
        const q = Data.QUESTIONS.find(function (x) { return x.id === it.qid; });
        const o = q.options.find(function (x) { return x.letter === it.letter; });
        return '<li><strong>' + q.id + ' ' + escapeHtml(q.shortTitle) + '</strong>：' + escapeHtml(o.text) + '</li>';
      }).join('');

      return (
        '<div class="dim-row ' + (isExpanded ? 'is-expanded' : '') + '">' +
        '  <div class="dim-row-top">' +
        '    <span>' + dim.name + '</span>' +
        '    <span class="dim-badge">' + dirLabel + '</span>' +
        '  </div>' +
        '  <div class="spectrum-bar">' +
        '    <span style="text-align:left;' + (val < 0 ? 'color:var(--text-primary);' : '') + '">' + dim.negLabel + '</span>' +
        '    <div class="spectrum-track">' +
        '      <div class="spectrum-center"></div>' +
        '      <div class="spectrum-fill" style="left:' + fillLeft + '%;width:' + Math.max(fillWidth, 1.5) + '%;"></div>' +
        '      <div class="spectrum-dot" style="left:' + pct + '%;"></div>' +
        '    </div>' +
        '    <span style="text-align:right;' + (val > 0 ? 'color:var(--text-primary);' : '') + '">' + dim.posLabel + '</span>' +
        '  </div>' +
        '  <p class="dim-evidence-line">' + escapeHtml(evText) + '</p>' +
        '  <button type="button" class="dim-expand-btn" data-action="toggle-dim" data-dim="' + dimKey + '">' +
             (isExpanded ? '收起这 4 题选择 ▴' : '展开这 4 题的选择 ▾') +
        '  </button>' +
        '  <ul class="dim-detail-list">' + detailItemsHtml + '</ul>' +
        '</div>'
      );
    }).join('');

    let tieSwitcherHtml = '';
    if (hasTie) {
      const tieHeading = allTied
        ? '这次三组选择都很均衡，8 棵树都可以作为你的封面：'
        : '还有同样适合你的树（共 ' + res.candidates.length + ' 棵并列，可点击切换封面）：';
      tieSwitcherHtml =
        '<div class="tie-switcher">' +
        '  <div class="tie-switcher-title">✦ ' + tieHeading + '</div>' +
        '  <div class="tie-pills">' +
             res.candidates.map(function (c) {
               const active = c.id === tree.id;
               return '<button type="button" class="tie-pill ' + (active ? 'is-active' : '') + '" data-action="switch-tied-tree" data-tree="' + c.id + '">' + escapeHtml(c.name) + '</button>';
             }).join('') +
        '  </div>' +
        '</div>';
    }

    const friendBannerHtml = isFriendCompare
      ? '<div class="result-banner-friend">' +
        '  <span>正与朋友的 <strong>' + escapeHtml(otherTree.name) + '</strong> 对照</span>' +
        '  <button type="button" class="btn-text" style="min-height:34px;color:var(--accent-bright);" data-action="scroll-r4">看我和朋友 ↓</button>' +
        '</div>'
      : '';

    const neighborTabsHtml = !isFriendCompare
      ? '<div class="neighbor-tabs">' +
          [
            { dim: 'O', label: '换节奏 · ' + Data.TREES[tree.neighbors.O].name },
            { dim: 'E', label: '换体验 · ' + Data.TREES[tree.neighbors.E].name },
            { dim: 'S', label: '换温度 · ' + Data.TREES[tree.neighbors.S].name }
          ].map(function (tb) {
            return '<button type="button" class="neighbor-tab ' + (state.activeNeighborDim === tb.dim ? 'is-active' : '') + '" data-action="switch-neighbor" data-dim="' + tb.dim + '">' + escapeHtml(tb.label) + '</button>';
          }).join('') +
        '</div>'
      : '';

    appEl.innerHTML =
      '<div class="view-stage">' +
      friendBannerHtml +

      '  <section class="result-layer" id="layer-r1">' +
      '    <div class="card-panel r1-card">' +
      '      <div class="r1-art-box" id="r1-parallax-box">' +
               Art.renderTreeSceneHTML(tree.id, star) +
      '      </div>' +
      '      <div class="r1-body">' +
      '        <div class="eyebrow">YOUR CHRISTMAS TREE · ' + escapeHtml(tree.code || 'NO. 01') + '</div>' +
      '        <h1 class="serif-title r1-tree-name">' + escapeHtml(tree.name) + '</h1>' +
      '        <div class="r1-tree-sub">' + escapeHtml(tree.enName) + ' · ' + escapeHtml(tree.archetype) + '</div>' +
      '        <p class="r1-location">' + escapeHtml(tree.locationLine) + '</p>' +
      '        <p class="r1-signature">「' + escapeHtml(tree.signature) + '」</p>' +
      '        <div class="tags-row">' +
                 tree.tags.map(function (t) { return '<span class="tag-pill">' + escapeHtml(t) + '</span>'; }).join('') +
      '        </div>' +
      '        <div class="r1-star-pill">' +
                 Art.renderStarSVG(star, 18) +
      '          <span>' + escapeHtml(star.name) + ' · ' + escapeHtml(star.short) + '</span>' +
      '        </div>' +
               tieSwitcherHtml +
      '        <div class="r1-actions">' +
      '          <button type="button" class="btn btn-accent" data-action="open-poster">生成我的油画圣诞卡</button>' +
      '          <div class="r1-scroll-link" style="margin-top:8px;">' +
      '            <button type="button" class="btn-text" data-action="scroll-r2">看看为什么 ↓</button>' +
      '          </div>' +
      '        </div>' +
      '      </div>' +
      '    </div>' +
      '  </section>' +

      '  <div class="result-grid-row">' +
      '    <section class="result-layer card-panel" id="layer-r2">' +
      '      <div class="layer-eyebrow">02 · WHY THIS TREE</div>' +
      '      <h2 class="layer-title">为什么是这棵树</h2>' +
      '      <p class="r2-lead">' + escapeHtml(buildR2LeadSentence(evidence, res.scores)) + '</p>' +
             dimsHtml +
      '    </section>' +

      '    <section class="result-layer card-panel" id="layer-r3">' +
      '      <div class="layer-eyebrow">03 · QUIET NOTES</div>' +
      '      <h2 class="layer-title">和你相处的小发现</h2>' +
      '      <div class="insight-block">' +
      '        <div class="insight-label">性格底色与魅力</div>' +
      '        <p class="insight-text">' + escapeHtml(tree.insights.charm) + '</p>' +
      '      </div>' +
      '      <div class="insight-block">' +
      '        <div class="insight-label">不太愿意承认的小习惯</div>' +
      '        <p class="insight-text">' + escapeHtml(tree.insights.habit) + '</p>' +
      '      </div>' +
      '      <div class="insight-block">' +
      '        <div class="insight-label">让你最舒服的相处方式</div>' +
      '        <p class="insight-text">' + escapeHtml(tree.insights.comfort) + '</p>' +
      '      </div>' +
      '    </section>' +
      '  </div>' +

      '  <div class="result-grid-row">' +
      '    <section class="result-layer card-panel" id="layer-r4">' +
      '      <div class="layer-eyebrow">04 · CHRISTMAS EVE DUO</div>' +
      '      <h2 class="layer-title">' + (isFriendCompare ? '你和朋友的两棵树' : (isNeighborAlsoTied ? '你的另一种样子' : '谁会陪你过圣诞')) + '</h2>' +
             neighborTabsHtml +
      '      <div class="duo-visual-pair">' +
      '        <div class="duo-mini-card">' +
      '          <div class="duo-mini-art">' + Art.renderTreeSceneHTML(tree.id, star, { compact: true }) + '</div>' +
      '          <div class="duo-mini-name">我 · ' + escapeHtml(tree.name) + '</div>' +
      '        </div>' +
      '        <div class="duo-cross">×</div>' +
      '        <div class="duo-mini-card">' +
      '          <div class="duo-mini-art">' + Art.renderTreeSceneHTML(otherTree.id, null, { hideStar: true, compact: true }) + '</div>' +
      '          <div class="duo-mini-name">' + (isFriendCompare ? '朋友 · ' : '') + escapeHtml(otherTree.name) + '</div>' +
      '        </div>' +
      '      </div>' +
      '      <div class="duo-quote-box">' +
      '        <span class="duo-tag">✦ ' + escapeHtml(duo.tag) + '</span>' +
      '        <p class="duo-line">' + escapeHtml(duo.line) + '</p>' +
      '      </div>' +
      '      <div class="btn-row">' +
      '        <button type="button" class="btn btn-ghost" data-action="share-link">发我的树给朋友</button>' +
               (isFriendCompare ? '<button type="button" class="btn btn-ghost btn-fit" data-action="exit-friend-keep-result">退出对照</button>' : '') +
      '      </div>' +
      '    </section>' +

      '    <div class="result-right-stack">' +
      '      <section class="result-layer card-panel r5-card" id="layer-r5">' +
      '        <div class="layer-eyebrow">05 · STAR FOR NEXT YEAR</div>' +
      '        <h2 class="layer-title">写给明年的你</h2>' +
      '        <div class="r5-star-header">' +
      '          <div class="r5-star-info">' +
                   Art.renderStarSVG(star, 38) +
      '            <div>' +
      '              <div style="font-size:17px;">' + escapeHtml(star.name) + '</div>' +
      '              <div style="font-size:13px;color:var(--text-muted);">树讲平时的你，星星讲想成为的自己</div>' +
      '            </div>' +
      '          </div>' +
      '          <button type="button" class="btn-text" style="border:1px solid var(--border-pill);padding:0 15px;flex-shrink:0;white-space:nowrap;" data-action="open-star-modal">换一颗星</button>' +
      '        </div>' +
      '        <p class="r5-wish-line">「' + escapeHtml(star.wish) + '」</p>' +
      '        <p class="r5-reply-line">' + escapeHtml(star.reply) + '</p>' +
      '      </section>' +

      '      <section class="result-layer card-panel r6-card" id="layer-r6">' +
      '        <div class="layer-eyebrow">06 · TAKE IT HOME</div>' +
      '        <h2 class="layer-title">带走这棵树</h2>' +
      '        <div class="btn-row" style="margin-bottom:14px;">' +
      '          <button type="button" class="btn btn-accent" data-action="open-poster">保存圣诞卡</button>' +
      '          <button type="button" class="btn btn-ghost" data-action="share-link">复制树卡链接</button>' +
      '        </div>' +
      '        <p class="closing-poem">有的树站在万人中央，有的树只为一扇窗亮起。<br/><strong>愿你喜欢自己生长的模样。</strong></p>' +
      '        <div class="footer-links">' +
      '          <button type="button" class="btn-text" data-action="ask-reset">再测一次</button>' +
      '          <button type="button" class="btn-text" data-action="open-basis">测试依据</button>' +
      '          <button type="button" class="btn-text" data-action="clear-local">清除本机记录</button>' +
      '        </div>' +
      '      </section>' +
      '    </div>' +
      '  </div>' +

      renderPilotDrawerHtml() +
      '</div>';

    bindCommonEvents();
    bindSmoothParallax();
  }

  /* ==========================================================================
   * 9. Demo 试测工具箱
   * ========================================================================== */
  function renderPilotDrawerHtml() {
    if (!state.pilotDrawerOpen) {
      return (
        '<div class="pilot-drawer-wrap">' +
        '  <button type="button" class="btn-text" style="font-size:12px;color:var(--text-muted);" data-action="toggle-pilot">✦ Demo 试测工具箱（预览全部八棵油画树 / 计分样例）</button>' +
        '</div>'
      );
    }
    return (
      '<div class="pilot-drawer-wrap">' +
      '  <button type="button" class="btn-text" style="font-size:12px;color:var(--accent);" data-action="toggle-pilot">收起 Demo 试测工具箱 ▴</button>' +
      '  <div class="pilot-drawer">' +
      '    <div class="eyebrow" style="margin-bottom:6px;">PRD 计分验收样例（一键注入答卷）</div>' +
      '    <div class="pilot-grid">' +
             Data.PILOT_PRESETS.map(function (p) {
               return '<button type="button" class="pilot-chip" data-action="run-preset" data-code="' + p.code + '">' + escapeHtml(p.label) + '</button>';
             }).join('') +
      '    </div>' +
      '    <div class="eyebrow" style="margin-bottom:6px;">直接预览全部 8 棵油画树</div>' +
      '    <div class="pilot-grid">' +
             Data.TREE_LIST.map(function (tid) {
               return '<button type="button" class="pilot-chip" data-action="preview-tree" data-tree="' + tid + '">' + escapeHtml(Data.TREES[tid].name) + '</button>';
             }).join('') +
      '    </div>' +
      '    <div class="eyebrow" style="margin-bottom:6px;">好友落地页 P05 预览</div>' +
      '    <div class="pilot-grid" style="margin-bottom:0;">' +
      '      <button type="button" class="pilot-chip" data-action="preview-friend" data-tree="sea">模拟朋友发来「海风树」</button>' +
      '      <button type="button" class="pilot-chip" data-action="preview-friend" data-tree="pine">模拟朋友发来「原野松」</button>' +
      '    </div>' +
      '  </div>' +
      '</div>'
    );
  }

  function buildSampleAnswersForTree(treeId) {
    const t = Data.TREES[treeId];
    const map = {};
    Scoring.QUESTION_RULES.forEach(function (r) {
      const wantPos = t.prefs[r.dim] === '+';
      let bestLetter = 'A';
      Object.keys(r.weights).forEach(function (letter) {
        const w = r.weights[letter];
        if ((wantPos && w === 3) || (!wantPos && w === -3)) {
          bestLetter = letter;
        }
      });
      map[r.id] = bestLetter;
    });
    return map;
  }

  /* ==========================================================================
   * 10. 弹层管理（PC 双栏画室海报弹层 / 换星 / 依据 / 重测）
   * ========================================================================== */
  function closeModal() {
    state.activeModal = null;
    modalRoot.innerHTML = '';
  }

  function refreshPosterImage(tree, star) {
    const imgEl = document.getElementById('poster-img-el');
    if (imgEl) imgEl.style.opacity = '0.55';

    Poster.renderPosterAsync(tree, star, {
      hideWish: state.posterHideWish,
      theme: state.posterTheme
    }).then(function (result) {
      state.latestPoster = result;
      const el = document.getElementById('poster-img-el');
      if (el) {
        el.src = result.dataUrl;
        el.style.opacity = '1';
      }
    });
  }

  function openPosterModal() {
    const res = computeResult();
    if (!res) return;
    const tree = Data.TREES[state.selectedTreeId] || Data.TREES[res.primaryId];
    const star = getStarById(state.starId) || Data.STARS[0];

    state.activeModal = 'poster';
    modalRoot.innerHTML =
      '<div class="modal-backdrop" data-modal-close-bg>' +
      '  <div class="modal-sheet modal-sheet--poster" role="dialog" aria-modal="true" aria-label="我的油画圣诞卡">' +
      '    <div class="modal-head">' +
      '      <h3>我的圣诞画册卡 · 3:4</h3>' +
      '      <button type="button" class="modal-close" data-action="close-modal" aria-label="关闭">✕</button>' +
      '    </div>' +
      '    <div class="poster-modal-grid">' +
      '      <div class="poster-preview-frame">' +
      '        <img class="poster-preview-img" id="poster-img-el" alt="' + escapeHtml(tree.name) + '油画圣诞卡" />' +
      '      </div>' +
      '      <div class="poster-modal-controls">' +
      '        <div class="poster-theme-switch" role="tablist" aria-label="卡片纸张风格">' +
      '          <button type="button" class="poster-theme-btn ' + (state.posterTheme === 'ivory' ? 'is-active' : '') + '" data-poster-theme="ivory">暖白画纸</button>' +
      '          <button type="button" class="poster-theme-btn ' + (state.posterTheme === 'twilight' ? 'is-active' : '') + '" data-poster-theme="twilight">暮色画布</button>' +
      '        </div>' +
      '        <label class="toggle-row">' +
      '          <span>隐藏我的愿望（同时隐藏星名与树顶星）</span>' +
      '          <input type="checkbox" id="toggle-hide-wish" ' + (state.posterHideWish ? 'checked' : '') + ' />' +
      '        </label>' +
      '        <div class="btn-row">' +
      '          <button type="button" class="btn btn-accent" data-action="download-poster">下载高清原图</button>' +
      '          <button type="button" class="btn btn-ghost" data-action="copy-share-text">复制分享文案</button>' +
      '        </div>' +
      '        <p class="poster-hint">1080 × 1440 高清画册竖图 · 微信内可直接长按图片保存</p>' +
      '      </div>' +
      '    </div>' +
      '  </div>' +
      '</div>';

    bindModalEvents();
    refreshPosterImage(tree, star);

    modalRoot.querySelectorAll('[data-poster-theme]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.posterTheme = btn.getAttribute('data-poster-theme');
        modalRoot.querySelectorAll('[data-poster-theme]').forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
        });
        refreshPosterImage(tree, star);
      });
    });

    const toggle = document.getElementById('toggle-hide-wish');
    if (toggle) {
      toggle.addEventListener('change', function () {
        state.posterHideWish = toggle.checked;
        refreshPosterImage(tree, star);
      });
    }
  }

  function openStarModal() {
    state.activeModal = 'star';
    modalRoot.innerHTML =
      '<div class="modal-backdrop" data-modal-close-bg>' +
      '  <div class="modal-sheet" role="dialog" aria-modal="true" aria-label="换一颗树顶星">' +
      '    <div class="modal-head">' +
      '      <h3>换一颗明年的星星</h3>' +
      '      <button type="button" class="modal-close" data-action="close-modal" aria-label="关闭">✕</button>' +
      '    </div>' +
      '    <p style="margin:0 0 16px;font-size:13.5px;color:var(--text-secondary);">更换星星不会影响你的测试分数与圣诞树，只更新树顶与明年的祝福。</p>' +
      '    <div class="stars-modal-grid">' +
             Data.STARS.map(function (star) {
               const isSel = state.starId === star.id;
               return (
                 '<button type="button" class="star-card ' + (isSel ? 'is-selected' : '') + '" ' +
                 'style="--star-color:' + star.color + ';" data-action="change-star-now" data-star="' + star.id + '">' +
                   Art.renderStarSVG(star, 28) +
                 '  <div>' +
                 '    <div class="star-card-name">' + escapeHtml(star.name) + '</div>' +
                 '    <div class="star-card-short">' + escapeHtml(star.short) + '</div>' +
                 '  </div>' +
                 '</button>'
               );
             }).join('') +
      '    </div>' +
      '  </div>' +
      '</div>';
    bindModalEvents();
  }

  function openBasisModal() {
    state.activeModal = 'basis';
    modalRoot.innerHTML =
      '<div class="modal-backdrop" data-modal-close-bg>' +
      '  <div class="modal-sheet" role="dialog" aria-modal="true" aria-label="测试依据与说明">' +
      '    <div class="modal-head">' +
      '      <h3>测试依据与隐私说明</h3>' +
      '      <button type="button" class="modal-close" data-action="close-modal" aria-label="关闭">✕</button>' +
      '    </div>' +
      '    <p style="font-size:13.5px;color:var(--text-secondary);margin-top:0;">本测试参考大五人格（BFI-2 / IPIP）中的三个日常侧面：<strong>合群性（社交 S）</strong>、<strong>新体验偏好（探索 E）</strong>与<strong>有序/计划性（秩序 O）</strong>，并借鉴 Markus & Nurius 的「可能自我」概念设计树顶星许愿环节。</p>' +
      '    <p style="font-size:13.5px;color:var(--text-secondary);">每个维度由 4 道生活情境题观察，组合为 8 棵圣诞树；任一维度为 0 分时保留全部并列候选树供你自由选择。原创题库为节日趣味体验，不作为心理评估或诊断。</p>' +
      '    <p style="font-size:13px;color:var(--text-muted);margin-bottom:18px;">答卷与心愿仅保存在当前浏览器，7 天后自动清理，不上传服务器。</p>' +
      '    <button type="button" class="btn btn-ghost" data-action="close-modal">知道了</button>' +
      '  </div>' +
      '</div>';
    bindModalEvents();
  }

  function openResetConfirmModal() {
    state.activeModal = 'confirm-reset';
    modalRoot.innerHTML =
      '<div class="modal-backdrop" data-modal-close-bg>' +
      '  <div class="modal-sheet" role="dialog" aria-modal="true" aria-label="确认重新开始">' +
      '    <div class="modal-head">' +
      '      <h3>重新点亮 12 盏灯？</h3>' +
      '      <button type="button" class="modal-close" data-action="close-modal" aria-label="关闭">✕</button>' +
      '    </div>' +
      '    <p style="margin:0 0 18px;font-size:13.5px;color:var(--text-secondary);">这会清除本次保存的答卷、树顶星与当前封面。取消则完整保留现有记录。</p>' +
      '    <div class="btn-row">' +
      '      <button type="button" class="btn btn-ghost" data-action="close-modal">先留着</button>' +
      '      <button type="button" class="btn btn-primary" data-action="confirm-reset">确认重测</button>' +
      '    </div>' +
      '  </div>' +
      '</div>';
    bindModalEvents();
  }

  /* ==========================================================================
   * 11. 复制与分享
   * ========================================================================== */
  function copyText(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast(successMsg);
      }).catch(function () {
        fallbackCopy(text, successMsg);
      });
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(successMsg);
    } catch (e) {
      showToast('请手动复制链接');
    }
    document.body.removeChild(ta);
  }

  function shareCurrentTree() {
    const tree = Data.TREES[state.selectedTreeId] || Data.TREES.aurora;
    const url = Poster.buildShareUrl(tree.id, 'friend');
    const text = '我是' + tree.name + '。你觉得像我吗？也想看看你是哪一棵：' + url;

    if (navigator.share) {
      navigator.share({
        title: '测测你是哪一棵圣诞树？',
        text: '我是' + tree.name + '。你觉得像我吗？也想看看你是哪一棵。',
        url: url
      }).catch(function () {});
      return;
    }
    copyText(text, '已复制树卡分享文案与链接');
  }

  /* ==========================================================================
   * 12. 阻尼丝滑油画微视差 + 事件绑定
   * ========================================================================== */
  function bindSmoothParallax() {
    if (prefersReducedMotion) return;
    const box = document.getElementById('r1-parallax-box');
    if (!box) return;
    const img = box.querySelector('.oil-scene-img');
    if (!img) return;

    let targetX = 0, targetY = 0;
    let curX = 0, curY = 0;
    let rafId = null;

    function animate() {
      curX += (targetX - curX) * 0.08;
      curY += (targetY - curY) * 0.08;
      img.style.transform = 'scale(1.045) translate3d(' + curX.toFixed(2) + 'px,' + curY.toFixed(2) + 'px,0)';
      if (Math.abs(targetX - curX) > 0.03 || Math.abs(targetY - curY) > 0.03) {
        rafId = requestAnimationFrame(animate);
      } else {
        rafId = null;
      }
    }

    function kick() {
      if (!rafId) rafId = requestAnimationFrame(animate);
    }

    function onMove(e) {
      const rect = box.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      targetX = nx * -7;
      targetY = ny * -5;
      kick();
    }

    function onLeave() {
      targetX = 0;
      targetY = 0;
      kick();
    }

    box.addEventListener('pointermove', onMove);
    box.addEventListener('pointerleave', onLeave);
    state.parallaxCleanup = function () {
      box.removeEventListener('pointermove', onMove);
      box.removeEventListener('pointerleave', onLeave);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }

  function bindModalEvents() {
    const bg = modalRoot.querySelector('[data-modal-close-bg]');
    if (bg) {
      bg.addEventListener('click', function (e) {
        if (e.target === bg) closeModal();
      });
    }
    modalRoot.querySelectorAll('[data-action]').forEach(function (el) {
      el.addEventListener('click', function () {
        const act = el.getAttribute('data-action');
        if (act === 'close-modal') {
          closeModal();
        } else if (act === 'confirm-reset') {
          closeModal();
          clearQuizProgress();
          showToast('已清除上次记录，重新开始');
          navigate('#/quiz/01');
        } else if (act === 'change-star-now') {
          const sid = el.getAttribute('data-star');
          state.starId = sid;
          saveState();
          closeModal();
          showToast('已换上「' + getStarById(sid).name + '」');
          renderRoute(true);
        } else if (act === 'download-poster') {
          if (!state.latestPoster) return;
          const tree = Data.TREES[state.selectedTreeId] || Data.TREES.aurora;
          const filename = '我的圣诞树-' + tree.name + '.png';
          state.latestPoster.blobPromise.then(function (blob) {
            const link = document.createElement('a');
            if (blob && window.URL && URL.createObjectURL) {
              const url = URL.createObjectURL(blob);
              link.href = url;
              link.download = filename;
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
              setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
            } else {
              link.href = state.latestPoster.dataUrl;
              link.download = filename;
              link.click();
            }
            showToast('油画圣诞卡已开始保存');
          });
        } else if (act === 'copy-share-text') {
          const tree = Data.TREES[state.selectedTreeId] || Data.TREES.aurora;
          const url = Poster.buildShareUrl(tree.id, 'friend');
          copyText('我是' + tree.name + '。你觉得像我吗？也想看看你是哪一棵。 ' + url, '已复制分享文案与链接');
        }
      });
    });
  }

  function bindCommonEvents(rootScope) {
    const scope = rootScope || appEl;

    scope.querySelectorAll('[data-acc-btn]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const parent = btn.closest('[data-acc]');
        if (parent) parent.classList.toggle('is-open');
      });
    });

    scope.querySelectorAll('[data-action]').forEach(function (el) {
      el.addEventListener('click', function () {
        const action = el.getAttribute('data-action');

        if (action === 'go-home') {
          navigate('#/home');
        } else if (action === 'start' || action === 'start-from-friend') {
          state.quizDirection = 'next';
          navigate('#/quiz/01');
        } else if (action === 'continue') {
          state.quizDirection = 'next';
          const next = firstUnansweredIndex() || 1;
          navigate('#/quiz/' + String(next).padStart(2, '0'));
        } else if (action === 'goto-wish') {
          navigate('#/wish');
        } else if (action === 'goto-result') {
          navigate('#/result');
        } else if (action === 'goto-friend-compare') {
          navigate('#/result/r4');
        } else if (action === 'exit-friend') {
          state.friendTreeId = null;
          navigate('#/home');
        } else if (action === 'exit-friend-keep-result') {
          state.friendTreeId = null;
          showToast('已退出好友对照');
          renderRoute(true);
        } else if (action === 'scroll-h2') {
          const target = document.getElementById('home-h2');
          if (target) target.scrollIntoView({ behavior: 'smooth' });
        } else if (action === 'scroll-r2') {
          const target = document.getElementById('layer-r2');
          if (target) target.scrollIntoView({ behavior: 'smooth' });
        } else if (action === 'scroll-r4') {
          const target = document.getElementById('layer-r4');
          if (target) target.scrollIntoView({ behavior: 'smooth' });
        } else if (action === 'ask-reset') {
          openResetConfirmModal();
        } else if (action === 'clear-local') {
          clearQuizProgress();
          showToast('已清除本机记录');
          navigate('#/home');
        } else if (action === 'quiz-back') {
          const idx = parseInt(el.getAttribute('data-index'), 10);
          state.quizDirection = 'prev';
          if (idx <= 1) navigate('#/home');
          else navigate('#/quiz/' + String(idx - 1).padStart(2, '0'));
        } else if (action === 'quiz-next' || action === 'quiz-next-orb') {
          const idx = parseInt(el.getAttribute('data-index'), 10);
          const q = Data.QUESTIONS[idx - 1];
          if (q && !state.answers[q.id]) {
            showToast('先选一个最像平时的答案，点亮这盏灯吧');
            return;
          }
          advanceQuizFrom(idx);
        } else if (action === 'jump-quiz') {
          const targetIdx = parseInt(el.getAttribute('data-index'), 10);
          if (targetIdx >= 1 && targetIdx <= 12) {
            state.quizDirection = (state.lastQuizIndex && targetIdx < state.lastQuizIndex) ? 'prev' : 'next';
            navigate('#/quiz/' + String(targetIdx).padStart(2, '0'));
          }
        } else if (action === 'choose-option') {
          const qid = el.getAttribute('data-qid');
          const letter = el.getAttribute('data-letter');
          const idx = parseInt(el.getAttribute('data-index'), 10);
          handleOptionSelect(qid, letter, idx);
        } else if (action === 'wish-back') {
          state.quizDirection = 'prev';
          navigate('#/quiz/12');
        } else if (action === 'pick-wish-star') {
          updateWishSelectionInPlace(el.getAttribute('data-star'));
        } else if (action === 'clear-wish-star') {
          updateWishSelectionInPlace(null);
        } else if (action === 'reveal-tree') {
          const res = computeResult();
          const star = getStarById(state.starId);
          if (!res || !star) return;
          playRevealTransition(state.selectedTreeId || res.primaryId, star, function () {
            navigate('#/result');
          });
        } else if (action === 'switch-tied-tree') {
          state.selectedTreeId = el.getAttribute('data-tree');
          saveState();
          renderRoute(true);
        } else if (action === 'toggle-dim') {
          const d = el.getAttribute('data-dim');
          state.expandedDims[d] = !state.expandedDims[d];
          renderRoute(true);
        } else if (action === 'switch-neighbor') {
          state.activeNeighborDim = el.getAttribute('data-dim');
          renderRoute(true);
        } else if (action === 'open-poster') {
          openPosterModal();
        } else if (action === 'open-star-modal') {
          openStarModal();
        } else if (action === 'open-basis') {
          openBasisModal();
        } else if (action === 'share-link') {
          shareCurrentTree();
        } else if (action === 'toggle-pilot') {
          state.pilotDrawerOpen = !state.pilotDrawerOpen;
          renderRoute(true);
        } else if (action === 'run-preset') {
          const code = el.getAttribute('data-code');
          state.answers = Scoring.normalizeAnswers(code);
          state.starId = state.starId || 'freedom';
          state.selectedTreeId = null;
          state.hasRevealed = true;
          saveState();
          showToast('已载入样例：' + code);
          navigate('#/result');
        } else if (action === 'preview-tree') {
          const tid = el.getAttribute('data-tree');
          state.answers = buildSampleAnswersForTree(tid);
          state.starId = state.starId || 'freedom';
          state.selectedTreeId = tid;
          state.hasRevealed = true;
          saveState();
          navigate('#/result');
        } else if (action === 'preview-friend') {
          state.friendTreeId = el.getAttribute('data-tree');
          state.friendSource = 'friend';
          navigate('#/friend');
        }
      });
    });
  }

  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && state.activeModal) {
      closeModal();
      return;
    }
    if (state.activeModal) return;
    const route = parseRoute();
    if (route.page === 'quiz') {
      const keyMap = { '1': 'A', '2': 'B', '3': 'C', '4': 'D', 'a': 'A', 'b': 'B', 'c': 'C', 'd': 'D' };
      const letter = keyMap[String(e.key || '').toLowerCase()];
      if (letter) {
        const q = Data.QUESTIONS[route.index - 1];
        if (q) handleOptionSelect(q.id, letter, route.index);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        state.quizDirection = 'prev';
        if (route.index <= 1) navigate('#/home');
        else navigate('#/quiz/' + String(route.index - 1).padStart(2, '0'));
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        const q = Data.QUESTIONS[route.index - 1];
        if (q && state.answers[q.id]) {
          advanceQuizFrom(route.index);
        } else {
          showToast('先选一个最像平时的答案，点亮这盏灯吧');
        }
      }
    }
  });

  window.addEventListener('hashchange', function () {
    if (state.activeModal) {
      closeModal();
    }
    renderRoute();
  });

  /* ==========================================================================
   * 13. 温暖圣诞夜飘雪 + 远景暖金灯火虚化背景
   * ========================================================================== */
  function initSnowCanvas() {
    if (prefersReducedMotion) return;
    const canvas = document.getElementById('snow-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0;
    const flakes = [];
    const bokehs = [];
    const FLAKE_COUNT = 26;
    const BOKEH_COUNT = 6;

    function resize() {
      W = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    for (let i = 0; i < FLAKE_COUNT; i++) {
      flakes.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 0.7 + Math.random() * 1.4,
        vy: 0.14 + Math.random() * 0.28,
        vx: (Math.random() - 0.5) * 0.14,
        alpha: 0.14 + Math.random() * 0.24,
        phase: Math.random() * Math.PI * 2
      });
    }

    const bokehColors = [
      [245, 198, 122],
      [232, 152, 86],
      [252, 224, 168],
      [196, 102, 74]
    ];

    for (let i = 0; i < BOKEH_COUNT; i++) {
      const col = bokehColors[i % bokehColors.length];
      bokehs.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 36 + Math.random() * 58,
        vx: (Math.random() - 0.5) * 0.08,
        vy: -0.05 - Math.random() * 0.07,
        baseAlpha: 0.016 + Math.random() * 0.020,
        phase: Math.random() * Math.PI * 2,
        rgb: col
      });
    }

    function tick() {
      ctx.clearRect(0, 0, W, H);

      // 柔焦暖金圣诞灯火光斑
      for (let i = 0; i < bokehs.length; i++) {
        const b = bokehs[i];
        b.phase += 0.008;
        b.x += b.vx;
        b.y += b.vy;
        if (b.y < -b.r * 2) { b.y = H + b.r * 2; b.x = Math.random() * W; }
        if (b.x < -b.r * 2) b.x = W + b.r * 2;
        if (b.x > W + b.r * 2) b.x = -b.r * 2;
        const a = b.baseAlpha * (0.72 + 0.28 * Math.sin(b.phase));
        const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
        g.addColorStop(0, 'rgba(' + b.rgb[0] + ',' + b.rgb[1] + ',' + b.rgb[2] + ',' + a.toFixed(4) + ')');
        g.addColorStop(1, 'rgba(' + b.rgb[0] + ',' + b.rgb[1] + ',' + b.rgb[2] + ',0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 细轻暖雪
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.phase += 0.006;
        f.y += f.vy;
        f.x += f.vx + Math.sin(f.phase) * 0.12;
        if (f.y > H + 6) { f.y = -6; f.x = Math.random() * W; }
        if (f.x < -6) f.x = W + 6;
        if (f.x > W + 6) f.x = -6;
        ctx.fillStyle = 'rgba(252, 244, 232, ' + f.alpha + ')';
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* ==========================================================================
   * 14. 启动
   * ========================================================================== */
  loadState();
  parseQueryFriend();
  initSnowCanvas();
  renderRoute();
})();
