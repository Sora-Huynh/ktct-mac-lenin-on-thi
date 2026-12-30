// Quiz sessions: practice (instant feedback), topic tests and timed papers, plus the result report.
import { QID, SEC, secLabel, shuffle, esc, chapOf } from './data.js?v=22';
import * as store from './store.js?v=22';
import { toast, modal, go } from './ui.js?v=22';

const LET = 'ABCD';
let tick = null;

const keepOrder = q => q.o.some(o => /(^|\s)(cả|tất cả|đều đúng|đều sai|a và b|b và c|a, b|cả a|cả b)(\s|$|,)/i.test(o) || /^(A|B|C|D)\s*(và|,)/.test(o));

/** item -> full question object */
const Qof = it => it.g || QID[it.id];

function mkItems(list) {
  return list.map(q => {
    const it = q.s === 'gen' ? { g: q } : { id: q.id };
    it.p = keepOrder(q) ? [0, 1, 2, 3] : shuffle([0, 1, 2, 3]);
    return it;
  });
}

const clusterKey = q => q.ctx || q.k || '';
/** questions that share one problem statement stay together, in exam order, where the first of them appears */
export function keepClusters(list) {
  const groups = new Map(), out = [];
  list.forEach(q => { const k = clusterKey(q); if (k) groups.has(k) ? groups.get(k).push(q) : groups.set(k, [q]); });
  list.forEach(q => {
    const k = clusterKey(q);
    if (!k) out.push(q);
    else if (groups.has(k)) { out.push(...(q.s === 'gen' ? groups.get(k) : groups.get(k).sort((a, b) => a.id - b.id))); groups.delete(k); }
  });
  return out;
}

/** " (dùng cho câu 5–8)" when neighbours share the same problem */
function clusterRange(s, i) {
  const c = Qof(s.items[i]).ctx; let a = i, b = i;
  while (a > 0 && Qof(s.items[a - 1])?.ctx === c) a--;
  while (b < s.items.length - 1 && Qof(s.items[b + 1])?.ctx === c) b++;
  return b > a ? ` (dùng cho câu ${a + 1}–${b + 1})` : '';
}

export function start({ list, title, mode = 'practice', minutes = 0, back = '#kiem-tra', kind = '' }) {
  if (!list.length) { toast('Không có câu hỏi phù hợp.'); return; }
  list = keepClusters(list);
  const s = {
    mode, title, kind, back, items: mkItems(list), ans: Array(list.length).fill(null),
    flags: [], cur: 0, start: Date.now(), limit: minutes * 60, done: false, recorded: [],
  };
  store.setSession(s);
  go('lam-bai', true);
}

export const current = () => {
  const x = store.state().sess;
  const gone = (it, k) => !Qof(it) || (x.mode === 'practice' && Qof(it).old && x.ans[k] == null);   // retired and not answered yet
  if (x && x.items && x.items.some(gone)) {
    // a site update removed some questions: drop only those, keep every other answer
    const keep = x.items.map((it, k) => k).filter(k => !gone(x.items[k], k));
    if (!keep.length) { store.setSession(null); return null; }
    const at = k => keep.indexOf(k);
    x.items = keep.map(k => x.items[k]); x.ans = keep.map(k => x.ans[k]);
    x.flags = x.flags.map(at).filter(k => k >= 0); x.recorded = x.recorded.map(at).filter(k => k >= 0);
    x.cur = Math.max(0, Math.min(at(x.cur), keep.length - 1));
    store.save();
  }
  return x;
};

/* ------------------------------------------------------------------ doing a session */
export function renderSession(view) {
  clearInterval(tick);
  const s = current();
  if (!s) { view.innerHTML = `<div class="empty" style="margin-top:30px">Chưa có bài đang làm. <a href="#kiem-tra">Chọn một bài kiểm tra</a> hoặc <a href="#on-tap">ôn tập theo chương</a>.</div>`; return; }
  if (s.done) { renderResult(view); return; }
  if (s.limit && remaining(s) <= 0) { finish(true); renderResult(view); return; }

  const practice = s.mode === 'practice';
  const n = s.items.length, i = s.cur, it = s.items[i], q = Qof(it);
  const chosen = s.ans[i];
  const shown = practice && chosen !== null;
  const answered = s.ans.filter(x => x !== null).length;

  const opts = it.p.map((oi, k) => {
    let cls = '';
    if (shown) { if (oi === q.a) cls = 'right'; else if (oi === chosen) cls = 'wrong'; }
    else if (oi === chosen) cls = 'sel';
    return `<button class="opt ${cls}" data-o="${oi}" ${shown ? 'disabled' : ''}><span class="L">${LET[k]}</span><span>${esc(q.o[oi])}</span></button>`;
  }).join('');

  let explain = '';
  if (shown) {
    const good = chosen === q.a;
    const letter = LET[it.p.indexOf(q.a)];
    explain = `<div class="explain ${good ? 'ok' : 'bad'}">
      <b>${good ? 'Chính xác.' : 'Chưa đúng.'}</b> Đáp án đúng: <b>${letter}. ${esc(q.o[q.a])}</b>
      ${q.w ? `<p style="margin:.5em 0 0">${esc(q.w)}</p>` : ''}
      <p class="small" style="margin:.6em 0 0">Kiến thức: <a href="#muc-${q.sec}">${esc(secLabel(q.sec))}</a></p></div>`;
  }

  const pal = s.items.map((it2, k) => {
    let c = '';
    if (practice && s.ans[k] !== null) c = s.ans[k] === Qof(it2).a ? 'r' : 'w';
    else if (s.ans[k] !== null) c = 'done';
    if (k === i) c += ' cur';
    if (s.flags.includes(k)) c += ' flag';
    return `<button class="${c}" data-j="${k}" aria-label="Câu ${k + 1}">${k + 1}</button>`;
  }).join('');

  view.innerHTML = `
  <div class="qhead" style="margin-top:20px">
    <div><h2 style="margin:0">${esc(s.title)}</h2><span class="mute small">${practice ? 'Ôn tập: chọn là thấy đáp án và giải thích' : 'Làm hết rồi bấm Nộp bài'} · ${answered}/${n} câu đã làm</span></div>
    ${s.limit ? `<div class="timer" id="timer">--:--</div>` : ''}
  </div>
  <div class="qwrap">
    <section class="qcard">
      <div class="row mute small" style="justify-content:space-between;margin-bottom:10px">
        <span>Câu ${i + 1} / ${n}</span><span>${esc(chapOf(q.c)?.title ? 'Chương ' + q.c : '')}${q.calc ? ' · bài tính' : ''}${SRC[q.s] ? ' · ' + SRC[q.s] : ''}${q.also ? ' · có trong đề 251' : ''}${q.bk ? ' · có trong BKEL' : ''}</span>
      </div>
      ${q.ctx ? `<div class="ctx"><b>Bài toán${clusterRange(s, i)}:</b> ${esc(q.ctx)}</div>` : ''}
      <div class="qtext">${esc(q.q)}</div>
      <div class="opts" id="opts">${opts}</div>
      ${explain}
      <div class="qnav">
        <button class="btn ghost sm" id="prev" ${i === 0 ? 'disabled' : ''}>← Câu trước</button>
        ${practice ? '' : `<button class="btn ghost sm" id="flag">${s.flags.includes(i) ? 'Bỏ đánh dấu' : 'Đánh dấu xem lại'}</button>`}
        ${i < n - 1 ? `<button class="btn sm" id="next">Câu tiếp →</button>` : `<button class="btn sm" id="end">${practice ? 'Xem kết quả' : 'Nộp bài'}</button>`}
      </div>
    </section>
    <aside class="side">
      <div class="card"><b class="small">Bảng câu hỏi</b><div class="pal" id="pal" style="margin-top:10px">${pal}</div></div>
      <button class="btn" id="submit">${practice ? 'Kết thúc ôn tập' : 'Nộp bài'}</button>
      <button class="btn ghost sm" id="quit">Bỏ bài này</button>
    </aside>
  </div>`;

  const move = k => { s.cur = Math.max(0, Math.min(n - 1, k)); store.save(); renderSession(view); window.scrollTo({ top: 0 }); };
  view.querySelector('#opts').onclick = e => {
    const b = e.target.closest('.opt'); if (!b || b.disabled) return;
    const oi = +b.dataset.o;
    if (practice) {
      if (s.ans[i] !== null) return;
      s.ans[i] = oi; store.record(q, oi === q.a); s.recorded.push(i);
    } else s.ans[i] = s.ans[i] === oi ? null : oi;
    store.save(); renderSession(view);
  };
  view.querySelector('#pal').onclick = e => { const b = e.target.closest('button'); if (b) move(+b.dataset.j); };
  view.querySelector('#prev').onclick = () => move(i - 1);
  const nx = view.querySelector('#next'); if (nx) nx.onclick = () => move(i + 1);
  const fl = view.querySelector('#flag');
  if (fl) fl.onclick = () => { s.flags = s.flags.includes(i) ? s.flags.filter(x => x !== i) : [...s.flags, i]; store.save(); renderSession(view); };
  const ask = () => {
    const left = n - s.ans.filter(x => x !== null).length;
    if (practice || !left) { finish(); renderResult(view); return; }
    modal(`Còn <b>${left}</b> câu chưa làm. Nộp bài luôn?`, 'Nộp bài', () => { finish(); renderResult(view); });
  };
  const en = view.querySelector('#end'); if (en) en.onclick = ask;
  view.querySelector('#submit').onclick = ask;
  view.querySelector('#quit').onclick = () => modal('Bỏ bài đang làm? Các câu chưa nộp sẽ không được lưu.', 'Bỏ bài', () => { store.setSession(null); go(s.back.slice(1)); });

  document.onkeydown = e => {
    if (!document.getElementById('opts') || e.target.closest('input,textarea,select')) return;
    const k = e.key.toUpperCase();
    const idx = '1234'.indexOf(k) >= 0 ? '1234'.indexOf(k) : LET.indexOf(k);
    if (idx >= 0 && k.length === 1) { const b = view.querySelectorAll('.opt')[idx]; if (b) b.click(); }
    else if (e.key === 'ArrowRight') move(i + 1);
    else if (e.key === 'ArrowLeft') move(i - 1);
  };

  if (s.limit) {
    const draw = () => {
      const r = remaining(s), el = document.getElementById('timer');
      if (!el) { clearInterval(tick); return; }
      if (r <= 0) { clearInterval(tick); finish(true); renderResult(view); toast('Hết giờ, bài đã được nộp.'); return; }
      el.textContent = `${String(Math.floor(r / 60)).padStart(2, '0')}:${String(r % 60).padStart(2, '0')}`;
      el.classList.toggle('low', r < 300);
    };
    draw(); tick = setInterval(draw, 1000);
  }
}

const remaining = s => Math.max(0, Math.round(s.limit - (Date.now() - s.start) / 1000));

function finish(timeout = false) {
  const s = current(); if (!s || s.done) return;
  s.items.forEach((it, k) => {
    if (s.recorded.includes(k)) return;
    if (s.mode === 'practice' && s.ans[k] === null) return; // skipped in practice: not counted
    store.record(Qof(it), s.ans[k] === Qof(it).a);
  });
  s.done = true; s.end = Date.now(); s.timeout = timeout;
  const r = summarize(s);
  store.addHistory({ t: s.end, title: s.title, mode: s.mode, right: r.right, total: r.total, secs: r.secWrong });
  store.save();
}

function summarize(s) {
  const counted = s.items.map((it, k) => ({ q: Qof(it), it, k, a: s.ans[k] }))
    .filter(x => !(s.mode === 'practice' && x.a === null));
  const right = counted.filter(x => x.a === x.q.a).length;
  const byChap = {}, bySec = {};
  for (const x of counted) {
    const ok = x.a === x.q.a;
    (byChap[x.q.c] ||= [0, 0]); byChap[x.q.c][1]++; if (ok) byChap[x.q.c][0]++;
    (bySec[x.q.sec] ||= [0, 0]); bySec[x.q.sec][1]++; if (ok) bySec[x.q.sec][0]++;
  }
  const secWrong = {};
  for (const k in bySec) if (bySec[k][0] < bySec[k][1]) secWrong[k] = bySec[k][1] - bySec[k][0];
  return { counted, right, total: counted.length, byChap, bySec, secWrong };
}

/* ------------------------------------------------------------------ result report */
export function renderResult(view) {
  clearInterval(tick); document.onkeydown = null;
  const s = current();
  if (!s || !s.done) { renderSession(view); return; }
  const r = summarize(s);
  const ten = r.total ? Math.round(r.right / r.total * 100) / 10 : 0;
  const mins = Math.max(1, Math.round((s.end - s.start) / 60000));
  const wrong = r.counted.filter(x => x.a !== x.q.a);

  const chapBars = Object.keys(r.byChap).sort().map(c => {
    const [ok, t] = r.byChap[c]; const p = Math.round(ok / t * 100);
    return `<div class="b"><b class="small">Chương ${c}. ${esc(chapOf(c).title)}</b><div class="meter ${p >= 80 ? 'ok' : ''}"><i style="width:${p}%"></i></div><span>${ok}/${t}</span></div>`;
  }).join('');

  const weak = Object.entries(r.secWrong).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const sug = weak.length ? weak.map(([sid, w]) => {
    const [ok, t] = r.bySec[sid];
    return `<div class="it"><div><b>${esc(secLabel(sid))}</b><div class="small mute">Chương ${SEC[sid]?.chap} · sai ${w}/${t} câu ở mục này</div></div>
      <div class="row"><a class="btn sm" href="#muc-${sid}">Đọc lại lý thuyết</a><button class="btn ghost sm" data-drill="${sid}">Luyện mục này</button></div></div>`;
  }).join('') : `<div class="empty">Không sai câu nào. Chuyển sang đề khó hơn hoặc thi thử tính giờ.</div>`;

  const wl = wrong.map(x => {
    const L = k => LET[x.it.p.indexOf(k)];
    return `<div class="wq"><div class="small mute">Câu ${x.k + 1} · <a href="#muc-${x.q.sec}">${esc(secLabel(x.q.sec))}</a></div>
      ${x.q.ctx ? `<div class="ctx small">${esc(x.q.ctx)}</div>` : ''}
      <div style="font-weight:600;margin:6px 0">${esc(x.q.q)}</div>
      <div class="yours small">Bạn chọn: ${x.a === null ? '(bỏ trống)' : esc(L(x.a) + '. ' + x.q.o[x.a])}</div>
      <div class="rightans small">Đúng: ${esc(L(x.q.a) + '. ' + x.q.o[x.q.a])}</div>
      ${x.q.w ? `<div class="small" style="margin-top:6px">${esc(x.q.w)}</div>` : ''}</div>`;
  }).join('');

  view.innerHTML = `
  <div style="margin-top:20px"><a href="${esc(s.back)}" class="small">← Quay lại</a></div>
  <div class="score">
    <div class="big">${ten.toLocaleString('vi-VN')}<small>/10</small></div>
    <div><h2 style="margin:0">${esc(s.title)}</h2>
      <div>Đúng ${r.right}/${r.total} câu · ${mins} phút${s.timeout ? ' · hết giờ, tự nộp' : ''}</div>
      <div style="margin-top:6px;opacity:.9">${ten >= 8 ? 'Đạt mục tiêu 8+. Giữ phong độ bằng một đề tính giờ nữa.' : ten >= 6.5 ? 'Gần tới 8+. Học lại các mục bên dưới rồi làm lại câu sai.' : 'Cần ôn lại lý thuyết các mục bên dưới trước khi làm đề tiếp.'}</div></div>
  </div>
  <h2>Nên học lại</h2>
  <p class="mute small">Các mục kiến thức có câu sai, sai nhiều xếp trước. Bấm để mở đúng phần lý thuyết.</p>
  <div class="sug" id="sug">${sug}</div>
  <h2 style="margin-top:28px">Kết quả theo chương</h2>
  <div class="bars">${chapBars}</div>
  <div class="row" style="margin:24px 0 6px;justify-content:space-between">
    <h2 style="margin:0">Câu sai (${wrong.length})</h2>
    ${wrong.length ? `<button class="btn sm" id="redo">Làm lại các câu sai</button>` : ''}
  </div>
  ${wl || '<p class="mute">Không có câu sai.</p>'}
  <div class="row" style="margin-top:20px"><a class="btn ghost" href="#so-tay">Mở sổ câu sai</a><a class="btn ghost" href="#kiem-tra">Làm bài khác</a></div>`;

  view.querySelector('#sug').onclick = e => {
    const b = e.target.closest('[data-drill]'); if (!b) return;
    drillSection(b.dataset.drill);
  };
  const rd = view.querySelector('#redo');
  if (rd) rd.onclick = () => start({ list: wrong.map(x => x.q), title: 'Làm lại câu sai', mode: 'practice', back: s.back });
}

import { pool } from './data.js?v=22';
const SRC = { bkel: 'Quiz BKEL', k251: 'Đề thi 251', e203: 'Đề thi', eot: 'Đề thi', gv: 'Quiz GV', gvb: 'Biến thể quiz GV', c1: 'Ngân hàng đề', tinh: 'Bài tính luyện thêm', them: 'Câu luyện thêm', gem: 'Câu khó tự luyện', tk: 'Tham khảo trường khác', gen: 'Số liệu sinh ngẫu nhiên' };
export function drillSection(sid, n = 10) {
  const list = (shuffle(pool(q => q.sec === sid)).slice(0, n));
  start({ list, title: 'Luyện: ' + secLabel(sid), mode: 'practice', back: '#muc-' + sid });
}
