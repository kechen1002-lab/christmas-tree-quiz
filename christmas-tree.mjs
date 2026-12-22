/**
 * 圣诞树人格测试 · ES Module 计分模块 (试测版 1.0)
 * 方便在 Node.js / Vitest / Vite 中直接 `import { score } from "./christmas-tree.mjs"`
 */
export const QUIZ_VERSION = '1.0-pilot';

export const QUESTION_RULES = [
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

const TIE_BREAK_QUESTIONS = { S: 'Q07', E: 'Q08', O: 'Q06' };

const COMBO_TO_TREE = {
  '+++': { id: 'neon', name: '霓虹树' },
  '++-': { id: 'sea', name: '海风树' },
  '+-+': { id: 'clock', name: '钟楼树' },
  '+--': { id: 'market', name: '微醺树' },
  '-++': { id: 'aurora', name: '极光树' },
  '-+-': { id: 'roam', name: '漫游树' },
  '--+': { id: 'hearth', name: '壁炉树' },
  '---': { id: 'pine', name: '原野松' }
};

export function score(input) {
  const answers = {};
  if (typeof input === 'string') {
    const cleaned = input.replace(/\s+/g, '').toUpperCase();
    if (cleaned.length !== 12) throw new Error('Expected 12 answers');
    QUESTION_RULES.forEach((r, i) => { answers[r.id] = cleaned[i]; });
  } else if (Array.isArray(input)) {
    if (input.length !== 12) throw new Error('Expected 12 answers');
    QUESTION_RULES.forEach((r, i) => { answers[r.id] = String(input[i]).toUpperCase(); });
  } else {
    QUESTION_RULES.forEach((r) => { answers[r.id] = String(input[r.id]).toUpperCase(); });
  }

  const scores = { S: 0, E: 0, O: 0 };
  for (const r of QUESTION_RULES) {
    const w = r.weights[answers[r.id]];
    if (typeof w !== 'number') throw new Error(`Invalid answer for ${r.id}`);
    scores[r.dim] += w;
  }

  const tied = [];
  const primarySigns = {};
  const candidateSigns = {};

  for (const dim of ['S', 'E', 'O']) {
    if (scores[dim] > 0) {
      primarySigns[dim] = '+';
      candidateSigns[dim] = ['+'];
    } else if (scores[dim] < 0) {
      primarySigns[dim] = '-';
      candidateSigns[dim] = ['-'];
    } else {
      tied.push(dim);
      const qid = TIE_BREAK_QUESTIONS[dim];
      const rule = QUESTION_RULES.find((r) => r.id === qid);
      const dir = rule.weights[answers[qid]] > 0 ? '+' : '-';
      primarySigns[dim] = dir;
      candidateSigns[dim] = dir === '+' ? ['+', '-'] : ['-', '+'];
    }
  }

  const primary = COMBO_TO_TREE[primarySigns.S + primarySigns.E + primarySigns.O];
  const candidates = [];
  for (const s of candidateSigns.S) {
    for (const e of candidateSigns.E) {
      for (const o of candidateSigns.O) {
        const t = COMBO_TO_TREE[s + e + o];
        if (!candidates.some((c) => c.id === t.id)) candidates.push(t);
      }
    }
  }

  return { version: QUIZ_VERSION, scores, tied, primary, candidates };
}
