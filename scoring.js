/**
 * 圣诞树人格测试 · 计分引擎 (试测版 1.0)
 * 严格对应 Obsidian《圣诞树人格 · 心理依据与计分》
 * 支持浏览器全局变量 window.ChristmasTreeScoring 与 CommonJS/ESM 复用
 */
(function (globalScope) {
  'use strict';

  const QUIZ_VERSION = '1.0-pilot';

  // Q01–Q12 逐题分值表（严格按文档核对）
  // 顺排 (+3, +1, -1, -3): Q01, Q02, Q03, Q06, Q07, Q11
  // 倒排 (-3, -1, +1, +3): Q04, Q05, Q08, Q09, Q10, Q12
  const QUESTION_RULES = [
    { id: 'Q01', dim: 'S', weights: { A: 3, B: 1, C: -1, D: -3 } },
    { id: 'Q02', dim: 'E', weights: { A: 3, B: 1, C: -1, D: -3 } },
    { id: 'Q03', dim: 'O', weights: { A: 3, B: 1, C: -1, D: -3 } },
    { id: 'Q04', dim: 'S', weights: { A: -3, B: -1, C: 1, D: 3 } },
    { id: 'Q05', dim: 'E', weights: { A: -3, B: -1, C: 1, D: 3 } },
    { id: 'Q06', dim: 'O', weights: { A: 3, B: 1, C: -1, D: -3 } },
    { id: 'Q07', dim: 'S', weights: { A: 3, B: 1, C: -1, D: -3 } },
    { id: 'Q08', dim: 'E', weights: { A: -3, B: -1, C: 1, D: 3 } },
    { id: 'Q09', dim: 'O', weights: { A: -3, B: -1, C: 1, D: 3 } },
    { id: 'Q10', dim: 'S', weights: { A: -3, B: -1, C: 1, D: 3 } },
    { id: 'Q11', dim: 'E', weights: { A: 3, B: 1, C: -1, D: -3 } },
    { id: 'Q12', dim: 'O', weights: { A: -3, B: -1, C: 1, D: 3 } }
  ];

  // 平分默认封面参考题
  const TIE_BREAK_QUESTIONS = {
    S: 'Q07', // A、B 热闹 (+), C、D 静谧 (-)
    E: 'Q08', // C、D 探索 (+), A、B 眷恋 (-)
    O: 'Q06'  // A、B 有序 (+), C、D 随性 (-)
  };

  // 八种方向组合 -> tree_id
  const COMBO_TO_TREE_ID = {
    '+++': 'neon',
    '++-': 'sea',
    '+-+': 'clock',
    '+--': 'market',
    '-++': 'aurora',
    '-+-': 'roam',
    '--+': 'hearth',
    '---': 'pine'
  };

  const TREE_META_MIN = {
    neon:   { id: 'neon',   name: '霓虹树', combo: '+++' },
    sea:    { id: 'sea',    name: '海风树', combo: '++-' },
    clock:  { id: 'clock',  name: '钟楼树', combo: '+-+' },
    market: { id: 'market', name: '微醺树', combo: '+--' },
    aurora: { id: 'aurora', name: '极光树', combo: '-++' },
    roam:   { id: 'roam',   name: '漫游树', combo: '-+-' },
    hearth: { id: 'hearth', name: '壁炉树', combo: '--+' },
    pine:   { id: 'pine',   name: '原野松', combo: '---' }
  };

  /**
   * 标准化答案输入，支持：
   * 1. 字符串，如 "DAB BDA DCC BAB"
   * 2. 数组，如 ["D","A","B",...]
   * 3. 对象，如 { Q01: "D", Q02: "A", ... }
   */
  function normalizeAnswers(input) {
    const map = {};
    if (typeof input === 'string') {
      const cleaned = input.replace(/\s+/g, '').toUpperCase();
      if (cleaned.length !== 12) {
        throw new Error('需要完整的 12 道题答案，当前长度：' + cleaned.length);
      }
      for (let i = 0; i < 12; i++) {
        map[QUESTION_RULES[i].id] = cleaned[i];
      }
    } else if (Array.isArray(input)) {
      if (input.length !== 12) {
        throw new Error('需要完整的 12 道题答案数组，当前长度：' + input.length);
      }
      for (let i = 0; i < 12; i++) {
        map[QUESTION_RULES[i].id] = String(input[i] || '').trim().toUpperCase();
      }
    } else if (input && typeof input === 'object') {
      for (let i = 0; i < 12; i++) {
        const qid = QUESTION_RULES[i].id;
        const val = input[qid];
        if (!val) {
          throw new Error('缺少题目答案：' + qid);
        }
        map[qid] = String(val).trim().toUpperCase();
      }
    } else {
      throw new Error('无效的答案格式');
    }

    // 校验所有 12 题的选项都在 A-D 内
    for (let i = 0; i < QUESTION_RULES.length; i++) {
      const rule = QUESTION_RULES[i];
      const letter = map[rule.id];
      if (!Object.prototype.hasOwnProperty.call(rule.weights, letter)) {
        throw new Error('题目 ' + rule.id + ' 选项无效：' + letter);
      }
    }
    return map;
  }

  function getQuestionWeight(qid, letter) {
    const rule = QUESTION_RULES.find(function (r) { return r.id === qid; });
    if (!rule) return 0;
    return rule.weights[letter] || 0;
  }

  /**
   * 计算人格结果
   */
  function score(answersInput) {
    const answers = normalizeAnswers(answersInput);
    const scores = { S: 0, E: 0, O: 0 };

    for (let i = 0; i < QUESTION_RULES.length; i++) {
      const rule = QUESTION_RULES[i];
      scores[rule.dim] += rule.weights[answers[rule.id]];
    }

    const tied = [];
    const primarySigns = {};
    const candidateSigns = {};
    const tieBreakInfo = {};

    ['S', 'E', 'O'].forEach(function (dim) {
      if (scores[dim] > 0) {
        primarySigns[dim] = '+';
        candidateSigns[dim] = ['+'];
      } else if (scores[dim] < 0) {
        primarySigns[dim] = '-';
        candidateSigns[dim] = ['-'];
      } else {
        tied.push(dim);
        const tbQid = TIE_BREAK_QUESTIONS[dim];
        const tbLetter = answers[tbQid];
        const tbWeight = getQuestionWeight(tbQid, tbLetter);
        const dir = tbWeight > 0 ? '+' : '-';
        primarySigns[dim] = dir;
        candidateSigns[dim] = dir === '+' ? ['+', '-'] : ['-', '+'];
        tieBreakInfo[dim] = {
          qid: tbQid,
          letter: tbLetter,
          direction: dir
        };
      }
    });

    const primaryKey = primarySigns.S + primarySigns.E + primarySigns.O;
    const primaryId = COMBO_TO_TREE_ID[primaryKey];

    // 生成全部候选（保证默认封面排在第一位）
    const candidateIds = [];
    candidateSigns.S.forEach(function (s) {
      candidateSigns.E.forEach(function (e) {
        candidateSigns.O.forEach(function (o) {
          const id = COMBO_TO_TREE_ID[s + e + o];
          if (candidateIds.indexOf(id) === -1) {
            candidateIds.push(id);
          }
        });
      });
    });

    // 确保 primaryId 在第一位
    const orderedCandidateIds = [primaryId].concat(
      candidateIds.filter(function (id) { return id !== primaryId; })
    );

    const primary = TREE_META_MIN[primaryId];
    const candidates = orderedCandidateIds.map(function (id) {
      return TREE_META_MIN[id];
    });

    return {
      version: QUIZ_VERSION,
      answers: answers,
      scores: scores,
      tied: tied,
      tieBreakInfo: tieBreakInfo,
      primaryId: primaryId,
      primary: primary,
      candidateIds: orderedCandidateIds,
      candidates: candidates
    };
  }

  /**
   * 为 R2 挑选每个维度的代表性真实选择（严格按 PRD 规则）
   * - 默认看 Q07 (S), Q08 (E), Q06 (O)
   * - 若例子与合计方向相反，换成该组中与合计方向一致、绝对值最高的选项，同值取题号靠前者
   * - 若平分 (0)，并列展示一正一负两个选择（各取该方向绝对值最高、同值取题号靠前者）
   */
  function pickEvidenceChoices(answersInput, scores) {
    const answers = normalizeAnswers(answersInput);
    const defaultQidByDim = { S: 'Q07', E: 'Q08', O: 'Q06' };
    const evidence = {};

    ['S', 'E', 'O'].forEach(function (dim) {
      const dimRules = QUESTION_RULES.filter(function (r) { return r.dim === dim; });
      const items = dimRules.map(function (r) {
        const letter = answers[r.id];
        return { qid: r.id, letter: letter, weight: r.weights[letter] };
      });

      const total = scores[dim];
      if (total === 0) {
        // 平分：找一个正分绝对值最大 + 一个负分绝对值最大（同值取题号靠前）
        const pos = items
          .filter(function (it) { return it.weight > 0; })
          .sort(function (a, b) { return b.weight - a.weight || a.qid.localeCompare(b.qid); })[0];
        const neg = items
          .filter(function (it) { return it.weight < 0; })
          .sort(function (a, b) { return Math.abs(b.weight) - Math.abs(a.weight) || a.qid.localeCompare(b.qid); })[0];
        evidence[dim] = {
          tied: true,
          primaryItems: [pos, neg].filter(Boolean),
          allItems: items
        };
      } else {
        const sign = total > 0 ? 1 : -1;
        const defQid = defaultQidByDim[dim];
        const defItem = items.find(function (it) { return it.qid === defQid; });
        let chosen = defItem;
        if (!defItem || (defItem.weight * sign) <= 0) {
          chosen = items
            .filter(function (it) { return (it.weight * sign) > 0; })
            .sort(function (a, b) {
              return Math.abs(b.weight) - Math.abs(a.weight) || a.qid.localeCompare(b.qid);
            })[0];
        }
        evidence[dim] = {
          tied: false,
          primaryItems: chosen ? [chosen] : [],
          allItems: items
        };
      }
    });

    return evidence;
  }

  const api = {
    QUIZ_VERSION: QUIZ_VERSION,
    QUESTION_RULES: QUESTION_RULES,
    TIE_BREAK_QUESTIONS: TIE_BREAK_QUESTIONS,
    COMBO_TO_TREE_ID: COMBO_TO_TREE_ID,
    normalizeAnswers: normalizeAnswers,
    getQuestionWeight: getQuestionWeight,
    score: score,
    pickEvidenceChoices: pickEvidenceChoices
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (globalScope) {
    globalScope.ChristmasTreeScoring = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
