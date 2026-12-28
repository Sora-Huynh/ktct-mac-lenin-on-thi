// Progress, wrong answers and notes. Three layers, newest wins and counts are merged:
// localStorage (instant) + IndexedDB (second copy on this device) + the viewer's Claude account when the page runs on claude.ai.
const KEY = 'ktct_web_v1';
const blank = () => ({ st: {}, notes: {}, qnote: {}, hist: [], sess: null, secTry: {}, vid: {}, ts: 0, resetAt: 0 });
let S = blank();
let ok = true;
let cloud = null;            // { ref, state: 'on' | 'err' }
const isState = d => !!d && typeof d === 'object' && !!d.st;

try {
  const raw = localStorage.getItem(KEY);
  if (raw) S = Object.assign(blank(), JSON.parse(raw));
} catch (e) { ok = false; }
// video positions used to live in separate keys
try { for (let n = 1; n <= 6; n++) { const v = +localStorage.getItem('ktct_vid_c' + n); if (v && !S.vid[n]) S.vid[n] = v; } } catch (e) {}

export const storageOk = () => ok;
export const cloudState = () => cloud ? cloud.state : 'off';
export const state = () => S;

/* ---------------------------------------------------------------- merge */
function merge(a, b) {
  if (!isState(b)) return a;
  a = Object.assign(blank(), a); b = Object.assign(blank(), b);
  const cut = Math.max(a.resetAt || 0, b.resetAt || 0);       // "xóa toàn bộ" beats every older copy
  if (cut && (b.ts || 0) < cut) return a;
  if (cut && (a.ts || 0) < cut) return b;
  const [hi, lo] = (a.ts || 0) >= (b.ts || 0) ? [a, b] : [b, a];
  const out = Object.assign(blank(), hi);
  out.st = { ...lo.st };
  for (const k in hi.st) { const l = lo.st[k]; out.st[k] = l && l.n > hi.st[k].n ? l : hi.st[k]; }
  out.secTry = { ...lo.secTry };
  for (const k in hi.secTry) { const l = lo.secTry[k]; out.secTry[k] = l && l[0] > hi.secTry[k][0] ? l : hi.secTry[k]; }
  out.notes = { ...lo.notes, ...hi.notes };
  out.qnote = { ...lo.qnote, ...hi.qnote };
  out.vid = { ...lo.vid, ...hi.vid };
  const seen = new Set();
  out.hist = [...hi.hist, ...lo.hist].filter(h => !seen.has(h.t) && seen.add(h.t)).sort((x, y) => y.t - x.t).slice(0, 60);
  out.resetAt = cut;
  return out;
}

/* ---------------------------------------------------------------- IndexedDB copy */
const idb = () => new Promise((res, rej) => {
  const r = indexedDB.open('ktct_web', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('blocked'));
});
const idbDo = async (mode, f) => {
  const d = await idb();
  return new Promise((res, rej) => { const t = d.transaction('kv', mode), q = f(t.objectStore('kv')); t.oncomplete = () => { d.close(); res(q.result); }; t.onerror = t.onabort = () => { d.close(); rej(t.error); }; });
};
const limit = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);

/** call once before the first render */
export async function init() {
  try { S = merge(S, await limit(idbDo('readonly', s => s.get(KEY)), 1500)); writeLocal(); } catch (e) {}
  try { navigator.storage?.persist?.().catch(() => {}); } catch (e) {}
}

/** on claude.ai: keep a private copy in the viewer's account; onChange runs when that copy brought something newer */
export async function connectCloud(onChange) {
  try {
    if (!window.claude?.use) return;
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    if (!db || !user) return;
    const id = await user.id();
    if (!id) return;
    const ref = db.doc('data/users/' + id + '/progress');
    const snap = await ref.get();
    if (!snap.exists && snap.metadata?.fromCache) return;     // unknown: never overwrite what may be stored
    const before = JSON.stringify(S);
    if (snap.exists) { const d = snap.data(); if (d && d.json) S = merge(S, JSON.parse(d.json)); }
    cloud = { ref, state: 'on' };
    const changed = JSON.stringify(S) !== before;
    writeLocal(); mirror(); pushCloud(0);
    onChange && onChange(changed);
  } catch (e) { cloud = null; }
}

let tI = 0, tC = 0, busy = false, again = false;
function writeLocal() { try { localStorage.setItem(KEY, JSON.stringify(S)); ok = true; } catch (e) { ok = false; } }
function mirror() { clearTimeout(tI); tI = setTimeout(() => { idbDo('readwrite', s => s.put(JSON.parse(JSON.stringify(S)), KEY)).catch(() => {}); }, 150); }
function pushCloud(wait = 2500) {
  if (!cloud) return;
  clearTimeout(tC);
  tC = setTimeout(async () => {
    if (busy) { again = true; return; }
    busy = true;
    try { await cloud.ref.set({ json: JSON.stringify(S), ts: S.ts }); cloud.state = 'on'; } catch (e) { cloud.state = 'err'; }
    busy = false;
    if (again) { again = false; pushCloud(500); }
  }, wait);
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && cloud) pushCloud(0); });

export function save() { S.ts = Date.now(); writeLocal(); mirror(); pushCloud(); }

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
export function setNote(sec, txt) { S.notes[sec] = txt.trim() ? txt : ''; save(); }
export function setQNote(id, txt) { S.qnote[id] = txt.trim() ? txt : ''; save(); }
export function setSession(x) { S.sess = x; save(); }
export const getVid = k => S.vid[k] || 0;
export function setVid(k, t) { S.vid[k] = Math.floor(t); save(); }

export function exportText() { return JSON.stringify(S); }
/** adds a backup to what is already here; nothing done on this device is lost */
export function importText(t) {
  let d; try { d = JSON.parse(t); } catch (e) { throw new Error('Mã hoặc tệp sao lưu không đọc được'); }
  if (!isState(d)) throw new Error('Không đúng định dạng sao lưu');
  delete d.resetAt; const r = S.resetAt; S.resetAt = 0;
  S = merge(S, d); S.resetAt = r; save();
}
export function resetAll() { const now = Date.now(); S = blank(); S.resetAt = now; save(); try { for (let n = 1; n <= 6; n++) localStorage.removeItem('ktct_vid_c' + n); } catch (e) {} }
