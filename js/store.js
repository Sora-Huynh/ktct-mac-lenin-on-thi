// Progress, wrong answers and notes, kept in this browser (localStorage, guarded).
const KEY = 'ktct_web_v1';
const blank = () => ({ st: {}, notes: {}, qnote: {}, hist: [], sess: null, secTry: {} });
let S = blank();
let ok = true;

try {
  const raw = localStorage.getItem(KEY);
  if (raw) S = Object.assign(blank(), JSON.parse(raw));
} catch (e) { ok = false; }

export const storageOk = () => ok;
export const state = () => S;

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); ok = true; } catch (e) { ok = false; }
}

/** record one answer for a bank question (generated questions only count toward their section) */
export function record(q, correct) {
  const now = Date.now();
  if (q.id && !String(q.id).startsWith('g')) {
    const r = S.st[q.id] || (S.st[q.id] = { n: 0, w: 0, streak: 0, last: 0, lastWrong: 0 });
    r.n++; r.last = now;
    if (correct) r.streak++; else { r.w++; r.streak = 0; r.lastWrong = now; }
  }
  const s = S.secTry[q.sec] || (S.secTry[q.sec] = [0, 0]);
  s[0]++; if (!correct) s[1]++;
}

/** a question is "still wrong" when it has been missed and not answered right twice in a row since */
export const isOpenWrong = id => { const r = S.st[id]; return !!r && r.w > 0 && r.streak < 2; };
export const stat = id => S.st[id];

export function addHistory(h) { S.hist.unshift(h); S.hist = S.hist.slice(0, 60); save(); }
export function setNote(sec, txt) { if (txt.trim()) S.notes[sec] = txt; else delete S.notes[sec]; save(); }
export function setQNote(id, txt) { if (txt.trim()) S.qnote[id] = txt; else delete S.qnote[id]; save(); }
export function setSession(x) { S.sess = x; save(); }

export function exportText() { return JSON.stringify(S); }
export function importText(t) {
  const d = JSON.parse(t);
  if (!d || typeof d !== 'object' || !d.st) throw new Error('Không đúng định dạng sao lưu');
  S = Object.assign(blank(), d); save();
}
export function resetAll() { S = blank(); save(); }
