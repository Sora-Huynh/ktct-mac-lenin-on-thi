// Loads chapters + questions and offers lookups and question pools.
export let CH = [];      // chapters with sections
export let QS = [];      // all questions
export const SEC = {};   // section id -> {id,no,title,chap}
export const QID = {};   // question id -> question

export const SETS = {
  k251: { name: 'Đề thi cuối kỳ 251', desc: '27/40 câu đọc được, gồm 4 câu tính', min: 34 },
  bkel: { name: 'Quiz BKEL (LMS trường)', desc: '41 câu, đủ 6 chương', min: 50 },
  e203: { name: 'Đề thi mẫu số 1', desc: '30 câu lý thuyết (đã bỏ cụm bài tính)', min: 38 },
  eot: { name: 'Đề thi mẫu số 2', desc: '29 câu lý thuyết (đã bỏ cụm bài tính)', min: 36 },
};

// share of each chapter in a 40-question paper (chương 3 nặng nhất)
export const WEIGHT = { 1: 3, 2: 8, 3: 12, 4: 6, 5: 6, 6: 5 };

export async function load(onProgress) {
  const get = async (u) => {
    const r = await fetch(u + '?v=10');
    if (!r.ok) throw new Error(u + ' ' + r.status);
    return r.json();
  };
  onProgress && onProgress('Đang tải lý thuyết…');
  CH = await get('data/chapters.json');
  onProgress && onProgress('Đang tải bộ câu hỏi…');
  QS = await get('data/questions.json');
  for (const c of CH) for (const s of c.sections) SEC[s.id] = { ...s, chap: c.n };
  for (const q of QS) QID[q.id] = q;
}

export const secLabel = id => { const s = SEC[id]; return s ? (s.no ? s.no + '. ' : '') + s.title : id; };
export const chapOf = n => CH.find(c => c.n === +n);

/** questions usable for practice/exams: no rote items, no calc-cluster items (those come generated) */
export const pool = (filter = () => true) => QS.filter(q => !q.rote && !q.grp && !q.only && filter(q));

export function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** pick n questions spread over sections (round-robin on shuffled section buckets) */
export function spread(list, n, prefer) {
  const by = {};
  for (const q of shuffle(list)) (by[q.sec] ||= []).push(q);
  if (prefer) for (const k in by) by[k].sort((a, b) => prefer(b) - prefer(a));
  const keys = shuffle(Object.keys(by));
  const out = [];
  while (out.length < n && keys.some(k => by[k].length)) {
    for (const k of keys) { if (out.length >= n) break; const q = by[k].shift(); if (q) out.push(q); }
  }
  return out;
}

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
