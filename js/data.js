// Loads chapters + questions and offers lookups and question pools.
export let CH = [];      // chapters with sections
export let LESSONS = {};   // chapter -> fixed review quizzes [{name, ids}]
export let QS = [];      // all questions
export const SEC = {};   // section id -> {id,no,title,chap}
export const QID = {};   // question id -> question

export const SETS = {
  mix1: { name: 'Đề tổng hợp số 1', desc: '40 câu lấy từ đề thi, quiz GV và BKEL, chia chương theo đề 251', min: 50, ids: [3206, 3209, 1036, 2003, 1024, 1012, 1068, 1076, 1000, 505, 468, 494, 1022, 1054, 3306, 1052, 1040, 472, 1042, 1058, 2040, 444, 1080, 1020, 448, 3214, 2024, 1034, 3208, 1088, 516, 3501, 1026, 509, 1038, 1092, 466, 2027, 1064, 495] },
  mix2: { name: 'Đề tổng hợp số 2', desc: '40 câu lấy từ đề thi, quiz GV và BKEL, chia chương theo đề 251', min: 50, ids: [1014, 1010, 1032, 3406, 1030, 455, 3213, 1016, 2039, 2004, 511, 2001, 458, 504, 1072, 1082, 449, 3311, 465, 1078, 3407, 1008, 1094, 1056, 3215, 3309, 513, 499, 467, 2007, 469, 470, 1048, 446, 2009, 515, 454, 3212, 447, 2020] },
  k251: { name: 'Đề thi cuối kỳ 251', desc: '27/40 câu đọc được, gồm 4 câu tính', min: 34 },
  bkel: { name: 'Quiz BKEL (LMS trường)', desc: '33 câu, đã bỏ câu hỏi tên người, tác phẩm, mốc năm', min: 41 },
  e203: { name: 'Đề thi mẫu số 1', desc: '40 câu, gồm cụm 10 câu tính', min: 50 },
  eot: { name: 'Đề thi mẫu số 2', desc: '39 câu, gồm cụm 10 câu tính', min: 50 },
};

// share of each chapter in a 40-question paper (ước lượng theo đề 251)
export const WEIGHT = { 1: 0, 2: 24, 3: 9, 4: 3, 5: 3, 6: 1 };

export async function load(onProgress) {
  const get = async (u) => {
    const r = await fetch(u + '?v=22');
    if (!r.ok) throw new Error(u + ' ' + r.status);
    return r.json();
  };
  onProgress && onProgress('Đang tải lý thuyết…');
  CH = await get('data/chapters.json');
  onProgress && onProgress('Đang tải bộ câu hỏi…');
  QS = await get('data/questions.json');
  LESSONS = await get('data/quizzes.json');
  for (const c of CH) for (const s of c.sections) SEC[s.id] = { ...s, chap: c.n };
  for (const q of QS) QID[q.id] = q;       // retired questions stay here so a paper in progress still opens
  QS = QS.filter(q => !q.old);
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
