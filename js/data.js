// Loads chapters + questions and offers lookups and question pools.
export let CH = [];      // chapters with sections
export let LESSONS = {};   // chapter -> fixed review quizzes [{name, ids}]
export let QS = [];      // all questions
export const SEC = {};   // section id -> {id,no,title,chap}
export const QID = {};   // question id -> question

export const SETS = {
  kho1: { name: 'Đề khó số 1', desc: '40 câu theo tỷ lệ đề 251, đã giảm độ khó, 5 câu tính nằm xen kẽ', min: 50, ids: [2002, 6034, 6015, 6089, 2012, 6026, 6052, 6086, 6234, 6223, 6079, 6094, 6077, 6080, 6070, 6046, 6011, 6016, 6067, 6047, 6218, 6027, 6049, 6088, 6020, 6222, 6097, 6029, 1052, 6231, 1080, 6235, 6045, 6051, 1048, 6072, 6032, 6024, 1000, 2022] },
  kho2: { name: 'Đề khó số 2', desc: '40 câu theo tỷ lệ đề 251, đã giảm độ khó, 4 câu tính nằm xen kẽ', min: 50, ids: [6073, 6084, 6065, 6074, 6009, 6010, 2007, 6225, 6025, 6098, 6078, 6090, 6236, 2010, 6021, 6044, 6221, 6240, 6012, 6066, 6043, 6048, 6207, 2037, 6224, 2026, 6096, 6083, 6239, 6082, 6019, 6091, 2020, 6018, 6214, 2023, 6028, 2019, 6217, 6036] },
  kho3: { name: 'Đề khó số 3', desc: '40 câu theo tỷ lệ đề 251, đã giảm độ khó, 4 câu tính nằm xen kẽ', min: 50, ids: [2025, 2027, 1008, 6230, 6093, 6033, 6216, 6030, 6238, 6085, 6095, 6076, 2040, 6220, 2001, 6237, 6075, 2038, 6068, 2021, 6017, 6022, 6233, 6071, 6215, 6069, 6042, 6232, 6035, 6099, 6092, 6208, 6050, 6205, 6031, 6087, 6023, 6219, 6081, 6014] },
  k251: { name: 'Đề thi cuối kỳ 251', desc: '27/40 câu đọc được, gồm 4 câu tính', min: 34 },
  bkel: { name: 'Quiz BKEL (LMS trường)', desc: '33 câu, đã bỏ câu hỏi tên người, tác phẩm, mốc năm', min: 41 },
  e203: { name: 'Đề thi mẫu số 1', desc: '40 câu, gồm cụm 10 câu tính', min: 50 },
  eot: { name: 'Đề thi mẫu số 2', desc: '39 câu, gồm cụm 10 câu tính', min: 50 },
};

// share of each chapter in a 40-question paper (ước lượng theo đề 251)
export const WEIGHT = { 1: 0, 2: 24, 3: 9, 4: 3, 5: 3, 6: 1 };

export async function load(onProgress) {
  const get = async (u) => {
    const r = await fetch(u + '?v=21');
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
