// Loads chapters + questions and offers lookups and question pools.
export let CH = [];      // chapters with sections
export let QS = [];      // all questions
export const SEC = {};   // section id -> {id,no,title,chap}
export const QID = {};   // question id -> question

export const SETS = {
  kho1: { name: 'Đề khó số 1', desc: '40 câu theo tỷ lệ đề 251, 5 câu tính ở cuối', min: 50, ids: [6016, 6094, 6015, 6049, 6067, 6032, 1048, 1080, 6072, 6020, 6079, 6047, 6007, 6086, 6045, 2022, 6001, 6026, 6077, 1052, 6011, 6080, 6089, 6029, 6088, 6034, 1000, 6070, 6027, 6004, 2002, 6024, 6097, 6046, 2012, 6052, 6063, 6056, 6051, 6062] },
  kho2: { name: 'Đề khó số 2', desc: '40 câu theo tỷ lệ đề 251, 4 câu tính ở cuối', min: 50, ids: [6019, 2023, 6091, 2037, 6009, 6012, 6043, 6044, 6018, 6083, 6074, 6040, 2007, 6036, 6082, 6084, 2020, 6073, 6008, 2019, 6065, 6005, 6078, 6028, 6010, 6048, 6096, 6041, 6090, 2026, 6025, 2010, 6098, 6039, 6066, 6021, 6061, 6055, 6064, 6057] },
  kho3: { name: 'Đề khó số 3', desc: '40 câu theo tỷ lệ đề 251, 4 câu tính ở cuối', min: 50, ids: [6069, 6095, 6085, 6071, 6050, 6035, 2027, 6031, 6087, 6068, 6042, 6038, 6030, 6023, 6099, 6081, 2021, 6075, 6013, 2038, 6037, 6006, 2025, 6003, 6033, 6017, 6000, 2001, 6093, 2040, 6014, 1008, 6076, 6002, 6022, 6092, 6060, 6053, 6058, 6054] },
  k251: { name: 'Đề thi cuối kỳ 251', desc: '27/40 câu đọc được, gồm 4 câu tính', min: 34 },
  bkel: { name: 'Quiz BKEL (LMS trường)', desc: '41 câu, đủ 6 chương', min: 50 },
  e203: { name: 'Đề thi mẫu số 1', desc: '40 câu, gồm cụm 10 câu tính', min: 50 },
  eot: { name: 'Đề thi mẫu số 2', desc: '39 câu, gồm cụm 10 câu tính', min: 50 },
};

// share of each chapter in a 40-question paper (ước lượng theo đề 251)
export const WEIGHT = { 1: 0, 2: 24, 3: 9, 4: 3, 5: 3, 6: 1 };

export async function load(onProgress) {
  const get = async (u) => {
    const r = await fetch(u + '?v=14');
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
