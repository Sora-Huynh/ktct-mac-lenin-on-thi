// Views: home, chapter list, chapter theory + quiz setup, test setup, notebook, references, calc practice.
import { videoPage } from './video.js?v=19';
import { CH, LESSONS, QS, SEC, SETS, WEIGHT, QID, pool, spread, shuffle, secLabel, chapOf, esc } from './data.js?v=19';
import { makeCluster } from './calc.js?v=19';
import * as store from './store.js?v=19';
import { start, current, drillSection } from './quiz.js?v=19';
import { toast, modal, go } from './ui.js?v=19';

const S = () => store.state();
const strip = h => h.replace(/<[^>]+>/g, '');
const pctOf = ([n, w]) => n ? Math.round((n - w) / n * 100) : null;

function chapAcc(n) {
  let t = 0, w = 0;
  for (const [sid, v] of Object.entries(S().secTry)) if (SEC[sid]?.chap === n) { t += v[0]; w += v[1]; }
  return [t, w];
}
const openWrongIn = sid => QS.filter(q => q.sec === sid && store.isOpenWrong(q.id)).length;

/* ------------------------------------------------------------------ home */
export function home(view) {
  const st = S();
  const done = Object.values(st.st).reduce((a, r) => a + r.n, 0);
  const wrong = Object.values(st.st).reduce((a, r) => a + r.w, 0);
  const open = QS.filter(q => store.isOpenWrong(q.id)).length;
  const acc = done ? Math.round((done - wrong) / done * 100) + '%' : '–';
  const sess = current();

  const rows = CH.map(c => {
    const a = chapAcc(c.n), p = pctOf(a);
    return `<a class="brow" href="#chuong-c${c.n}"><b>Chương ${c.n}</b><div class="meter ${p >= 80 ? 'ok' : ''}"><i style="width:${p ?? 0}%"></i></div><span>${p === null ? 'chưa làm' : p + '%'}</span></a>`;
  }).join('');

  const weak = Object.entries(st.secTry).filter(([, v]) => v[1] > 0 && v[0] >= 2)
    .sort((a, b) => b[1][1] / b[1][0] - a[1][1] / a[1][0] || b[1][1] - a[1][1]).slice(0, 5);

  view.innerHTML = `
  <section class="hero"><div class="in">
    <div>
      <h1>Ôn thi cuối kỳ<br>Kinh tế chính trị Mác-Lênin</h1>
      <p>Đề thi 40 câu trắc nghiệm trong 50 phút, đóng tài liệu, chương 2 và 3 chiếm nhiều câu nhất. Trang này gom lý thuyết 6 chương, ${pool().length} câu hỏi (từ đề thi chính thức, quiz của giảng viên, quiz BKEL và các biến thể đã kiểm duyệt; riêng Chương 1 lấy thêm từ ngân hàng đề vì đề chính thức không có câu Chương 1, kèm câu luyện thêm tự soạn, có ghi rõ trên từng câu), video bài giảng từng chương và đề thi thử có tính giờ.</p>
      <div class="row" style="margin-top:18px">
        <button class="btn" id="go-exam">Thi thử 40 câu · 50 phút</button>
        <a class="btn ghost" href="#on-tap">Ôn tập theo chương</a>
        <a class="btn ghost" href="#video">Xem video bài giảng</a>
      </div>
    </div>
    <div class="board"><h3>Độ chính xác theo chương</h3>${rows}
      <p class="small mute" style="margin:8px 0 0">Tính trên các câu bạn đã làm trong trang này.</p></div>
  </div></section>
  ${sess && !sess.done ? `<div class="card row" style="margin-top:20px;justify-content:space-between;border-left:5px solid var(--red)"><div><b>Bạn đang làm dở:</b> ${esc(sess.title)} <span class="mute small">(${sess.ans.filter(x => x !== null).length}/${sess.items.length} câu)</span></div><a class="btn sm" href="#lam-bai">Làm tiếp</a></div>` : ''}
  <div class="stats">
    <div class="stat"><b>${done}</b><span>lượt trả lời</span></div>
    <div class="stat"><b>${acc}</b><span>độ chính xác</span></div>
    <div class="stat"><b>${open}</b><span>câu sai chưa khắc phục</span></div>
    <div class="stat"><b>${st.hist.length}</b><span>bài đã nộp</span></div>
  </div>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr))">
    <div class="card"><h3>Mục bạn hay sai</h3>
      ${weak.length ? `<div class="sug">${weak.map(([sid, v]) => `<div class="it"><div><a href="#muc-${sid}"><b>${esc(secLabel(sid))}</b></a><div class="small mute">Chương ${SEC[sid].chap} · sai ${v[1]}/${v[0]} lượt</div></div><button class="btn ghost sm" data-drill="${sid}">Luyện</button></div>`).join('')}</div>`
      : `<p class="mute">Làm vài bài quiz, các mục bạn hay nhầm sẽ hiện ở đây kèm liên kết tới lý thuyết.</p>`}
    </div>
    <div class="card"><h3>Cách dùng trong 14 ngày</h3>
      <ol class="steps">
        <li><a href="#on-tap">Đọc ý chính</a> từng chương (khung vàng), chú ý các dòng ⚠ bẫy.</li>
        <li>Làm <b>quiz ôn tập</b> cuối mỗi chương, xem giải thích từng câu.</li>
        <li><a href="#kiem-tra">Kiểm tra theo chủ đề</a> để tìm mục yếu, bấm "Đọc lại lý thuyết".</li>
        <li>Luyện <a href="#bai-tinh">bài tính chương 3</a> tới khi làm đúng cả cụm.</li>
        <li>Thi thử tính giờ 2 đến 3 đề, rồi dọn <a href="#so-tay">sổ câu sai</a>.</li>
      </ol></div>
  </div>`;
  view.querySelector('#go-exam').onclick = () => startExam(40, true, false);
  view.onclick = e => { const b = e.target.closest('[data-drill]'); if (b) drillSection(b.dataset.drill); };
}

/* ------------------------------------------------------------------ chapters */
export function ontap(view) {
  view.innerHTML = `<div style="margin-top:26px"><h1>Ôn tập theo chương</h1>
    <p class="mute">Mỗi chương có hai phần: <b>lý thuyết</b> chia theo mục (ý chính tô vàng, chữ đậm là từ khóa) và <b>quiz ôn tập</b> gồm câu trong đề thi chính thức, quiz của giảng viên, quiz BKEL và biến thể của quiz GV (đã kiểm duyệt đáp án); Chương 1 lấy thêm từ ngân hàng đề, các câu tự soạn được ghi rõ là câu luyện thêm.</p></div>
  <div class="grid" style="margin-top:18px">${CH.map(c => {
    const n = pool(q => q.c === c.n).length, a = chapAcc(c.n), p = pctOf(a);
    return `<div class="card chap"><div class="row" style="justify-content:space-between"><span class="no">${c.n}</span><span class="chip">${n} câu</span></div>
      <h3 style="margin:0">${esc(c.title)}</h3>
      <div class="small mute">${esc(strip(c.intro)).slice(0, 170)}</div>
      <div class="meter ${p >= 80 ? 'ok' : ''}"><i style="width:${p ?? 0}%"></i></div>
      <div class="small mute">${p === null ? 'Chưa làm quiz' : `Đúng ${p}% · ${a[0]} lượt`}</div>
      <div class="row"><a class="btn sm" href="#chuong-c${c.n}">Lý thuyết</a><a class="btn ghost sm" href="#quiz-c${c.n}">Quiz ôn tập</a></div></div>`;
  }).join('')}</div>`;
}

export function chapter(view, n, tab, target) {
  const c = chapOf(n);
  if (!c) { view.innerHTML = '<div class="empty">Không có chương này.</div>'; return; }
  const prev = chapOf(n - 1), next = chapOf(n + 1);
  const head = `<div style="margin-top:22px" class="small"><a href="#on-tap">← Tất cả chương</a></div>
    <div class="chead" style="margin-top:10px"><div class="mute small">Chương ${n}</div><h1 style="font-size:clamp(26px,4vw,38px)">${esc(c.title)}</h1><div class="k">${c.intro}</div></div>
    <div class="tabs"><a href="#chuong-c${n}" class="${tab === 'ly' ? 'on' : ''}">Lý thuyết</a><a href="#quiz-c${n}" class="${tab === 'quiz' ? 'on' : ''}">Quiz ôn tập</a><a href="#video-c${n}" class="${tab === 'video' ? 'on' : ''}">Video bài giảng</a></div>`;
  const pager = `<div class="row" style="justify-content:space-between;margin-top:24px">
    ${prev ? `<a class="btn ghost sm" href="#chuong-c${prev.n}">← Chương ${prev.n}</a>` : '<span></span>'}
    ${next ? `<a class="btn ghost sm" href="#chuong-c${next.n}">Chương ${next.n} →</a>` : ''}</div>`;

  if (tab === 'quiz') { view.innerHTML = head + quizSetup(c) + pager; bindQuizSetup(view, c); return; }
  if (tab === 'video') { videoPage(view, n, head, target).then(() => view.insertAdjacentHTML('beforeend', pager)); return; }

  const toc = c.sections.map(s => {
    const w = openWrongIn(s.id);
    return `<a href="#muc-${s.id}" data-sec="${s.id}"><span>${s.no ? s.no + ' ' : ''}${esc(s.title)}</span>${w ? `<span class="chip bad">${w}</span>` : ''}</a>`;
  }).join('');
  const secs = c.sections.map(s => {
    const cnt = pool(q => q.sec === s.id).length;
    const w = openWrongIn(s.id);
    return `<section class="sec" id="${s.id}">
      <h2><span class="n">${s.no}</span>${esc(s.title)} ${w ? `<span class="chip bad">bạn đang sai ${w} câu</span>` : ''}</h2>
      ${s.keys.length ? `<div class="keys"><div class="t">Ý chính</div><ul>${s.keys.map(k => `<li>${k}</li>`).join('')}</ul></div>` : ''}
      <div class="body">${s.body}</div>
      ${s.add && s.add.length ? `<div class="add"><div class="t">Bổ sung</div><ul>${s.add.map(k => `<li>${k}</li>`).join('')}</ul></div>` : ''}
      ${s.traps && s.traps.length ? `<div class="traps"><div class="t">Bẫy hay gặp trong đề</div>${s.traps.map(([w, r]) => `<div class="trap"><p class="w"><b>Sai:</b> ${w}</p><p class="r"><b>Đúng:</b> ${r}</p></div>`).join('')}</div>` : ''}
      ${s.id.endsWith('-tt') ? '' : `<div class="sfoot">
        ${cnt ? `<button class="btn sm" data-drill="${s.id}">Luyện câu hỏi mục này${typeof cnt === 'number' ? ` (${cnt})` : ''}</button>` : ''}
        ${s.id === 'c3-13' ? '<a class="btn ghost sm" href="#bai-tinh">Cụm 10 câu, số liệu mới</a><a class="btn ghost sm" href="#video-c3-tinh">Xem video dạy tính</a>' : ''}
        <details style="flex:1 1 100%"><summary class="small" style="cursor:pointer">Ghi chú của tôi${S().notes[s.id] ? ' ✎' : ''}</summary>
          <textarea class="note" data-note="${s.id}" placeholder="Ghi lại ý bạn hay nhầm ở mục này…">${esc(S().notes[s.id] || '')}</textarea></details></div>`}
    </section>`;
  }).join('');
  view.innerHTML = head + `<div class="layout"><nav class="toc" aria-label="Mục lục chương">${toc}</nav><div>${secs}${pager}</div></div>`;

  view.onclick = e => { const b = e.target.closest('[data-drill]'); if (b) drillSection(b.dataset.drill); };
  view.oninput = e => { const t = e.target.closest('[data-note]'); if (t) store.setNote(t.dataset.note, t.value); };

  // current-section highlight in the toc
  const links = [...view.querySelectorAll('.toc a')];
  const io = new IntersectionObserver(es => {
    for (const en of es) if (en.isIntersecting) links.forEach(a => a.classList.toggle('cur', a.dataset.sec === en.target.id));
  }, { rootMargin: '-80px 0px -70% 0px' });
  view.querySelectorAll('.sec').forEach(s => io.observe(s));
  pages._io = io;

  if (target) {
    const el = document.getElementById(target);
    if (el) requestAnimationFrame(() => { el.scrollIntoView({ block: 'start' }); el.classList.add('flash'); });
  } else window.scrollTo({ top: 0 });
}

function quizSetup(c) {
  const opts = c.sections.filter(s => !s.id.endsWith('-tt')).map(s => {
    const k = pool(q => q.sec === s.id).length;
    if (!k) return '';
    return `<label class="check"><input type="checkbox" value="${s.id}" checked><span>${s.no} ${esc(s.title)} <span class="mute small">(${k} câu${openWrongIn(s.id) ? `, sai ${openWrongIn(s.id)}` : ''})</span></span></label>`;
  }).join('');
  const lessons = (LESSONS[c.n] || []).map((l, k) => {
    const done = l.ids.filter(i => store.stat(i)).length, bad = l.ids.filter(i => store.isOpenWrong(i)).length;
    const note = !done ? 'chưa làm' : `đã làm ${done}/${l.ids.length}${bad ? `, còn sai ${bad}` : done === l.ids.length ? ', đúng hết' : ''}`;
    return `<div class="row" style="justify-content:space-between;gap:10px"><div style="flex:1 1 200px"><b>Bài ${k + 1}. ${esc(l.name)}</b><div class="small mute">${l.ids.length} câu · ${note}</div></div><button class="btn ${done === l.ids.length && !bad ? 'ghost ' : ''}sm" data-lesson="${k}">${done ? 'Làm lại' : 'Làm bài'}</button></div>`;
  }).join('');
  return `<div class="card opts-form" style="margin-bottom:16px"><h3 style="margin:0">Quiz ôn tập chương ${c.n}</h3>
      <p class="small mute" style="margin:0">Làm lần lượt từng bài. Câu trong đề thi, quiz GV và BKEL được xếp trước, phần còn lại là câu luyện thêm vừa sức. Chọn xong là thấy ngay đáp án và giải thích.</p>${lessons}</div>
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))">
    <div class="card opts-form" id="qs">
      <h3 style="margin:0">Tự chọn câu hỏi</h3>
      <p class="small mute" style="margin:0">Lấy ngẫu nhiên theo mục bạn tick. Chọn xong là thấy ngay đáp án, giải thích và mục lý thuyết liên quan. Kết quả được lưu vào sổ câu sai.</p>
      <div><b class="small">Số câu</b><div class="seg" id="num" style="margin-top:6px">${[10, 20, 30, 0].map((x, i) => `<button data-v="${x}" class="${i === 0 ? 'on' : ''}">${x || 'Tất cả'}</button>`).join('')}</div></div>
      <label class="check"><input type="checkbox" id="prefw"><span>Ưu tiên câu mình chưa làm hoặc đã sai</span></label>
      <button class="btn" id="go">Bắt đầu quiz</button>
      ${c.n === 3 ? `<div class="card" style="background:var(--bg)"><b>Chỉ luyện bài tính</b><p class="small mute" style="margin:4px 0 10px">${pool(isCalc).length} câu tính (câu trong đề thi, quiz GV và câu luyện thêm), hoặc cụm 10 câu như cuối đề thi với số liệu mới mỗi lần.</p><div class="row"><button class="btn sm" id="gocalc">Luyện 10 câu tính</button><a class="btn ghost sm" href="#bai-tinh">Cụm 10 câu</a><a class="btn ghost sm" href="#video-c3-tinh">Video dạy tính</a></div></div>` : ''}
    </div>
    <div class="card"><b class="small">Mục kiến thức</b>
      <div class="row small" style="margin:6px 0"><button class="btn ghost sm" id="all">Chọn hết</button><button class="btn ghost sm" id="none">Bỏ chọn</button></div>
      <div id="secs">${opts}</div>
    </div></div>`;
}

function bindQuizSetup(view, c) {
  let num = 10;
  view.querySelector('#num').onclick = e => { const b = e.target.closest('button'); if (!b) return; num = +b.dataset.v; view.querySelectorAll('#num button').forEach(x => x.classList.toggle('on', x === b)); };
  const boxes = () => [...view.querySelectorAll('#secs input')];
  view.querySelector('#all').onclick = () => boxes().forEach(b => b.checked = true);
  view.querySelector('#none').onclick = () => boxes().forEach(b => b.checked = false);
  view.querySelectorAll('[data-lesson]').forEach(b => b.onclick = () => {
    const l = LESSONS[c.n][+b.dataset.lesson];
    start({ list: l.ids.map(i => QID[i]).filter(Boolean), title: `Chương ${c.n} · Bài ${+b.dataset.lesson + 1}. ${l.name}`, mode: 'practice', back: `#quiz-c${c.n}` });
  });
  const gc = view.querySelector('#gocalc');
  if (gc) gc.onclick = () => start({ list: calcPick(10, true), title: 'Luyện bài tính chương 3', mode: 'practice', back: '#quiz-c3' });
  view.querySelector('#go').onclick = () => {
    const secs = boxes().filter(b => b.checked).map(b => b.value);
    if (!secs.length) { toast('Chọn ít nhất một mục.'); return; }
    const list = pool(q => q.c === c.n && secs.includes(q.sec));
    const pw = view.querySelector('#prefw').checked;
    // chương 3: about three in ten are calculations when that section is ticked
    const cal = list.filter(isCalc), rest = list.filter(q => !isCalc(q));
    const total = num || list.length;
    const k = num && rest.length ? Math.min(cal.length, Math.round(num * 0.3)) : cal.length;
    const pick = [...calcPick(k, pw, cal), ...spread(rest, total - k, pw ? priority : null)];
    start({ list: shuffle(pick), title: `Quiz ôn tập chương ${c.n}`, mode: 'practice', back: `#quiz-c${c.n}` });
  };
}

const isCalc = q => q.sec === 'c3-13';
function calcPick(n, prefer, from = pool(isCalc)) {
  let l = shuffle(from);
  // a short session keeps to one shared problem instead of mixing two half-done ones
  const cx = [...new Set(l.filter(q => q.ctx).map(q => q.ctx))];
  if (cx.length > 1 && n < from.length - 10) l = l.filter(q => !q.ctx || q.ctx === cx[0]);
  if (prefer) l.sort((a, b) => Math.floor(priority(b)) - Math.floor(priority(a)));
  return l.slice(0, n);
}

/** higher = ask sooner: open wrongs first, then unseen, then the rest */
const priority = q => { const r = store.stat(q.id); return (store.isOpenWrong(q.id) ? 3 : r ? 0 : 2) + Math.random(); };

/* ------------------------------------------------------------------ tests */
export function startExam(size, withCalc, preferWrong) {
  const scale = size / 40;
  const want = {};
  let sum = 0;
  for (const c of [1, 2, 3, 4, 5, 6]) { want[c] = WEIGHT[c] ? Math.max(1, Math.round(WEIGHT[c] * scale)) : 0; sum += want[c]; }
  want[2] += size - sum;
  const calcN = withCalc ? (size >= 40 ? 5 : 3) : 0;
  want[3] -= calcN;
  let list = [];
  for (const c in want) list.push(...spread(pool(q => q.c === +c && !isCalc(q)), want[c], preferWrong ? priority : null));
  const need = size - calcN - list.length;
  if (need > 0) {
    const used = new Set(list.map(q => q.id));
    list.push(...spread(pool(q => !used.has(q.id) && !isCalc(q) && (q.c === 2 || q.c === 3)), need, preferWrong ? priority : null));
  }
  list = shuffle([...list, ...calcPick(calcN, preferWrong)]);
  start({ list, title: `Thi thử ${size} câu · ${Math.round(size * 1.25)} phút`, mode: 'exam', minutes: Math.round(size * 1.25), back: '#kiem-tra' });
}

export function kiemtra(view) {
  const tree = CH.map(c => `<details class="tree"><summary><input type="checkbox" data-ch="${c.n}" aria-label="Chọn cả chương ${c.n}"> Chương ${c.n}. ${esc(c.title)}</summary>
    ${c.sections.filter(s => pool(q => q.sec === s.id).length).map(s => `<label class="check"><input type="checkbox" data-s="${s.id}" data-c="${c.n}"><span>${s.no} ${esc(s.title)} <span class="mute small">(${pool(q => q.sec === s.id).length})</span></span></label>`).join('')}</details>`).join('');
  const hist = S().hist.slice(0, 8).map(h => `<tr><td>${new Date(h.t).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}</td><td>${esc(h.title)}</td><td><b>${(Math.round(h.right / h.total * 100) / 10).toLocaleString('vi-VN')}</b> (${h.right}/${h.total})</td></tr>`).join('');

  view.innerHTML = `<div style="margin-top:26px"><h1>Kiểm tra</h1>
    <p class="mute">Hai kiểu: kiểm tra theo chủ đề để tìm chỗ hổng, và đề thi thử tính giờ trộn câu theo đúng tỷ trọng các chương. Làm xong, trang báo mục nào sai và dẫn thẳng về phần lý thuyết đó.</p></div>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));margin-top:14px">
    <div class="card opts-form" id="topic">
      <h2 style="margin:0">Theo chủ đề</h2>
      <p class="small mute" style="margin:0">Chọn chương hoặc từng mục. Câu hỏi được rải đều giữa các mục đã chọn.</p>
      <div style="display:grid;gap:6px">${tree}</div>
      <div class="row"><div><b class="small">Số câu</b><div class="seg" id="tn" style="margin-top:6px">${[10, 20, 30, 40].map((x, i) => `<button data-v="${x}" class="${i === 1 ? 'on' : ''}">${x}</button>`).join('')}</div></div>
        <div><b class="small">Thời gian</b><div class="seg" id="tt" style="margin-top:6px"><button data-v="0" class="on">Không giới hạn</button><button data-v="1">1,25 phút/câu</button></div></div></div>
      <label class="check"><input type="checkbox" id="tw"><span>Ưu tiên câu mình chưa làm hoặc đã sai</span></label>
      <button class="btn" id="tgo">Bắt đầu kiểm tra</button>
    </div>
    <div class="card opts-form">
      <h2 style="margin:0">Thi thử tính giờ</h2>
      <p class="small mute" style="margin:0">Trộn ngẫu nhiên, theo tỷ lệ đề 251: chương 2: 24 câu, chương 3: 9, chương 4: 3, chương 5: 3, chương 6: 1 (ước lượng theo đề 251, đề này không có câu chương 1). Trong mỗi chương, câu được rải qua các mục khác nhau.</p>
      <div><b class="small">Độ dài</b><div class="seg" id="es" style="margin-top:6px"><button data-v="40" class="on">40 câu · 50 phút</button><button data-v="20">20 câu · 25 phút</button></div></div>
      <label class="check"><input type="checkbox" id="ew"><span>Ưu tiên câu mình chưa làm hoặc đã sai</span></label>
      <label class="check"><input type="checkbox" id="ec" checked><span>Có câu tính chương 3, trộn xen kẽ (5 câu trong đề 40, 3 câu trong đề 20)</span></label>
      <button class="btn" id="ego">Bắt đầu thi thử</button>
      <hr style="border:0;border-top:1px solid var(--line);width:100%">
      <h3 style="margin:0">Đề có sẵn</h3>
      <div class="row" style="justify-content:space-between"><div><b>Bài tính chương 3</b><div class="small mute">Cụm 10 câu, số liệu mới mỗi lần, có lời giải</div></div><a class="btn ghost sm" href="#bai-tinh">Luyện</a></div>
      <div class="row" style="justify-content:space-between"><div><b>Câu chọn lọc thêm</b><div class="small mute">${QS.filter(q => q.s === 'tk' && !q.old).length} câu tham khảo từ ngân hàng trường khác, đã lọc theo chủ đề đề 251 và quiz GV. Mỗi lượt 20 câu, có giải thích</div></div><button class="btn ghost sm" id="gotk">Luyện</button></div>
      ${Object.entries(SETS).map(([k, v]) => `<div class="row" style="justify-content:space-between"><div><b>${esc(v.name)}</b><div class="small mute">${esc(v.desc)} · giữ nguyên thứ tự</div></div><button class="btn ghost sm" data-set="${k}">Làm đề</button></div>`).join('')}
    </div>
  </div>
  <h2 style="margin-top:30px">Bài đã nộp gần đây</h2>
  ${hist ? `<div class="tbl"><table class="stack"><thead><tr><th>Lúc</th><th>Bài</th><th>Điểm</th></tr></thead><tbody>${hist}</tbody></table></div><a href="#so-tay-lich-su" class="small">Xem tất cả</a>` : '<p class="mute">Chưa có bài nào.</p>'}`;

  const seg = (id, f) => view.querySelector(id).onclick = e => { const b = e.target.closest('button'); if (!b) return; view.querySelectorAll(id + ' button').forEach(x => x.classList.toggle('on', x === b)); f(+b.dataset.v); };
  let tn = 20, tt = 0, es = 40;
  seg('#tn', v => tn = v); seg('#tt', v => tt = v); seg('#es', v => es = v);
  view.querySelector('#topic').addEventListener('change', e => {
    const ch = e.target.dataset.ch;
    if (ch) view.querySelectorAll(`[data-c="${ch}"]`).forEach(b => b.checked = e.target.checked);
  });
  view.querySelectorAll('summary input').forEach(i => i.onclick = e => e.stopPropagation());
  view.querySelector('#tgo').onclick = () => {
    const secs = [...view.querySelectorAll('[data-s]:checked')].map(b => b.dataset.s);
    if (!secs.length) { toast('Chọn ít nhất một chương hoặc một mục.'); return; }
    const pick = spread(pool(q => secs.includes(q.sec)), tn, view.querySelector('#tw').checked ? priority : null);
    const chs = [...new Set(secs.map(s => SEC[s].chap))].sort();
    start({ list: shuffle(pick), title: `Kiểm tra chủ đề: chương ${chs.join(', ')}`, mode: 'test', minutes: tt ? Math.round(pick.length * 1.25) : 0, back: '#kiem-tra' });
  };
  view.querySelector('#ego').onclick = () => startExam(es, view.querySelector('#ec').checked, view.querySelector('#ew').checked);
  view.querySelector('#gotk').onclick = () => start({ list: calcPick(20, true, QS.filter(q => q.s === 'tk' && !q.old)), title: 'Câu chọn lọc thêm', mode: 'practice', back: '#kiem-tra' });
  view.querySelectorAll('[data-set]').forEach(b => b.onclick = () => {
    const k = b.dataset.set;
    start({ list: SETS[k].ids ? SETS[k].ids.map(i => QID[i]).filter(Boolean) : QS.filter(q => q.s === k), title: SETS[k].name, mode: 'exam', minutes: SETS[k].min, back: '#kiem-tra' });
  });
}

/* ------------------------------------------------------------------ notebook */
export function sotay(view, tab = 'y') {
  const st = S();
  const tabs = [['y', 'Ý hay sai', 'so-tay'], ['cau', 'Câu sai', 'so-tay-cau-sai'], ['ls', 'Lịch sử', 'so-tay-lich-su'], ['bk', 'Sao lưu', 'so-tay-sao-luu']]
    .map(([k, t, h]) => `<a href="#${h}" class="${k === tab ? 'on' : ''}">${t}</a>`).join('');
  const wrongQs = QS.filter(q => st.st[q.id]?.w > 0);
  let body = '';

  if (tab === 'y') {
    const bySec = {};
    for (const q of wrongQs) (bySec[q.sec] ||= []).push(q);
    const secIds = [...new Set([...Object.keys(bySec), ...Object.keys(st.notes).filter(k => st.notes[k])])]
      .sort((a, b) => (bySec[b] || []).filter(q => store.isOpenWrong(q.id)).length - (bySec[a] || []).filter(q => store.isOpenWrong(q.id)).length || a.localeCompare(b));
    body = secIds.length ? secIds.map(sid => {
      const qs = (bySec[sid] || []).sort((a, b) => st.st[b.id].w - st.st[a.id].w);
      const open = qs.filter(q => store.isOpenWrong(q.id)).length;
      return `<div class="card" style="margin-bottom:14px">
        <div class="row" style="justify-content:space-between"><div><a href="#muc-${sid}"><h3 style="margin:0">${esc(secLabel(sid))}</h3></a><span class="small mute">Chương ${SEC[sid]?.chap} · ${open} câu chưa khắc phục / ${qs.length} câu từng sai</span></div>
        <div class="row"><a class="btn ghost sm" href="#muc-${sid}">Lý thuyết</a><button class="btn sm" data-drill="${sid}">Luyện lại</button></div></div>
        ${qs.length ? `<ul class="small" style="margin:10px 0 0;padding-left:20px">${qs.map(q => `<li style="margin:6px 0">${store.isOpenWrong(q.id) ? '' : '<span class="chip ok">đã khắc phục</span> '}${esc(q.q)} → <b style="color:var(--ok)">${esc(q.o[q.a])}</b>${q.w ? `<div class="mute">${esc(q.w)}</div>` : ''}<span class="chip bad">sai ${st.st[q.id].w} lần</span></li>`).join('')}</ul>` : ''}
        <textarea class="note" style="margin-top:10px" data-note="${sid}" placeholder="Ghi chú của tôi cho mục này…">${esc(st.notes[sid] || '')}</textarea></div>`;
    }).join('') : `<div class="empty">Chưa có ý nào bị sai. Làm quiz hoặc kiểm tra, các ý bạn nhầm sẽ tự gom về đây theo từng mục lý thuyết.</div>`;
  } else if (tab === 'cau') {
    const open = wrongQs.filter(q => store.isOpenWrong(q.id));
    body = `<div class="row" style="justify-content:space-between;margin-bottom:12px"><span class="mute">${open.length} câu chưa khắc phục · một câu được tính là khắc phục khi trả lời đúng 2 lần liên tiếp.</span>
      ${open.length ? `<button class="btn" id="redo">Ôn ${Math.min(open.length, 30)} câu chưa khắc phục</button>` : ''}</div>
      ${wrongQs.length ? wrongQs.sort((a, b) => st.st[b.id].lastWrong - st.st[a.id].lastWrong).map(q => `<div class="wq">
        <div class="small mute">${store.isOpenWrong(q.id) ? '<span class="chip bad">chưa khắc phục</span>' : '<span class="chip ok">đã khắc phục</span>'} sai ${st.st[q.id].w}/${st.st[q.id].n} lần · <a href="#muc-${q.sec}">${esc(secLabel(q.sec))}</a></div>
        ${q.ctx ? `<div class="ctx small">${esc(q.ctx)}</div>` : ''}
        <div style="font-weight:600;margin:6px 0">${esc(q.q)}</div>
        <div class="rightans small">Đúng: ${esc(q.o[q.a])}</div>${q.w ? `<div class="small">${esc(q.w)}</div>` : ''}
        <input class="note" style="min-height:0;margin-top:8px" data-qnote="${q.id}" placeholder="Vì sao mình chọn sai? (ghi chú)" value="${esc(st.qnote[q.id] || '')}"></div>`).join('') : '<div class="empty">Chưa có câu sai.</div>'}`;
  } else if (tab === 'ls') {
    body = st.hist.length ? `<div class="tbl"><table class="stack"><thead><tr><th>Lúc</th><th>Bài</th><th>Điểm</th><th>Mục sai nhiều</th></tr></thead><tbody>${st.hist.map(h => `<tr><td>${new Date(h.t).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}</td><td>${esc(h.title)}</td><td><b>${(Math.round(h.right / h.total * 100) / 10).toLocaleString('vi-VN')}</b> (${h.right}/${h.total})</td><td class="small">${Object.entries(h.secs || {}).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([s, w]) => `<a href="#muc-${s}">${esc(SEC[s]?.no || s)}</a> (${w})`).join(', ')}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Chưa có bài nào.</div>';
  } else {
    const where = store.cloudState() === 'on' ? 'Tiến độ đang được lưu vào tài khoản Claude của bạn, mở máy khác vẫn thấy.'
      : store.cloudState() === 'err' ? 'Lần lưu lên tài khoản Claude vừa rồi bị lỗi, tiến độ vẫn còn trong trình duyệt này.'
      : store.storageOk() ? 'Tiến độ tự lưu trong trình duyệt này (hai bản) và giữ nguyên khi trang được cập nhật. Đổi máy, đổi trình duyệt hoặc xóa dữ liệu duyệt web thì cần tệp sao lưu.'
      : 'Trình duyệt đang chặn lưu trữ, tiến độ sẽ mất khi tải lại trang. Hãy tải tệp sao lưu trước khi đóng.';
    body = `<div class="card" style="border-left:5px solid var(--red);margin-bottom:14px"><b>${where}</b></div>
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr))"><div class="card"><h3>Sao lưu</h3><p class="small mute">Gồm kết quả từng câu, sổ câu sai, ghi chú, lịch sử, bài đang làm dở và chỗ đang xem video.</p>
      <div class="row"><button class="btn sm" id="dl">Tải tệp sao lưu</button><button class="btn ghost sm" id="cp">Chép mã sao lưu</button></div>
      <textarea class="note" id="ex" readonly style="margin-top:10px">${esc(store.exportText())}</textarea></div>
      <div class="card"><h3>Khôi phục</h3><p class="small mute">Chọn tệp hoặc dán mã. Dữ liệu được gộp vào tiến độ hiện có, không ghi đè.</p>
      <input type="file" id="fi" accept=".json,application/json,text/plain" aria-label="Chọn tệp sao lưu">
      <textarea class="note" id="im" placeholder="Hoặc dán mã sao lưu…" style="margin-top:10px"></textarea><div class="row" style="margin-top:8px"><button class="btn sm" id="ld">Khôi phục từ mã</button><button class="btn ghost sm" id="rs">Xóa toàn bộ tiến độ</button></div></div></div>`;
  }

  view.innerHTML = `<div style="margin-top:26px"><h1>Sổ câu sai</h1><p class="mute">Mọi câu bạn trả lời sai đều được lưu, gom theo mục lý thuyết để thấy những ý mình hay nhầm.</p></div><div class="tabs">${tabs}</div>${body}`;
  view.onclick = e => { const b = e.target.closest('[data-drill]'); if (b) drillSection(b.dataset.drill); };
  view.oninput = e => {
    const t = e.target;
    if (t.dataset.note) store.setNote(t.dataset.note, t.value);
    if (t.dataset.qnote) store.setQNote(+t.dataset.qnote, t.value);
  };
  const rd = view.querySelector('#redo');
  if (rd) rd.onclick = () => start({ list: shuffle(wrongQs.filter(q => store.isOpenWrong(q.id))).slice(0, 30), title: 'Ôn câu sai chưa khắc phục', mode: 'practice', back: '#so-tay-cau-sai' });
  const cp = view.querySelector('#cp');
  if (cp) {
    cp.onclick = async () => { try { await navigator.clipboard.writeText(store.exportText()); toast('Đã chép mã sao lưu.'); } catch { view.querySelector('#ex').select(); toast('Hãy tự chọn và chép đoạn mã.'); } };
    view.querySelector('#dl').onclick = async () => {
      const name = 'ktct-tien-do-' + new Date().toISOString().slice(0, 10) + '.json', blob = new Blob([store.exportText()], { type: 'application/json' });
      if (window.claude?.use) { view.querySelector('#cp').click(); return; }   // the claude.ai viewer blocks plain downloads
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('Đã tải tệp sao lưu.');
    };
    view.querySelector('#fi').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { store.importText(await f.text()); toast('Đã khôi phục.'); sotay(view, 'bk'); } catch (err) { toast(err.message); } };
    view.querySelector('#ld').onclick = () => { try { store.importText(view.querySelector('#im').value); toast('Đã khôi phục.'); sotay(view, 'bk'); } catch (err) { toast(err.message); } };
    view.querySelector('#rs').onclick = () => modal('Xóa toàn bộ tiến độ, câu sai và ghi chú?', 'Xóa hết', () => { store.resetAll(); toast('Đã xóa.'); sotay(view, 'bk'); });
  }
}

/* ------------------------------------------------------------------ calc practice */
export function baitinh(view) {
  const cl = makeCluster(13);
  view.innerHTML = `<div style="margin-top:22px" class="small"><a href="#chuong-c3">← Chương 3</a></div>
  <h1 style="margin-top:8px">Bài tính tổng hợp chương 3</h1>
  <p class="mute">Dạng cụm 10 câu cuối đề thi: một doanh nghiệp, hai quá trình sản xuất, tích lũy một phần giá trị thặng dư. Mỗi lần mở trang là một bộ số liệu mới.</p>
  <div class="card" style="border-left:6px solid var(--red)"><b>Đề bài</b><p style="margin:6px 0 0">${esc(cl.ctx)}</p></div>
  <div class="row" style="margin:16px 0"><button class="btn" id="go10">Làm 10 câu</button><button class="btn ghost" id="new">Đổi số liệu</button><button class="btn ghost" id="sol">Xem lời giải mẫu</button><a class="btn ghost" href="#video-c3-tinh">Video dạy tính</a></div>
  <div id="steps" hidden class="card"><h3>Lời giải từng bước</h3><ol class="steps">${cl.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>
  <div class="card" style="margin-top:16px"><h3>Công thức cần nhớ</h3>
    <div class="formula">K = c + v      c = K × a/(a+b),  v = K × b/(a+b)   (khi c/v = a/b)
Giá trị mới = v + m      W = c + v + m      m' = m/v      p' = m/(c + v)
Tích lũy = m × tỷ lệ tích lũy;  Δc : Δv = c : v  (cấu tạo hữu cơ không đổi)
M (năm) = m' × v × n  (n = số vòng chu chuyển)    p' bình quân = Σm / ΣK</div>
    <p class="small mute">Cách tính "tỷ suất lợi nhuận của hai quá trình" thường dùng trong đề: tổng lợi nhuận hai quá trình chia tư bản ứng trước ban đầu.</p></div>`;
  view.querySelector('#go10').onclick = () => start({ list: cl.items.filter((_, i) => i !== 2 && i !== 6 && i !== 12), title: 'Bài tính tổng hợp', mode: 'practice', back: '#bai-tinh' });
  view.querySelector('#new').onclick = () => baitinh(view);
  view.querySelector('#sol').onclick = () => { const s = view.querySelector('#steps'); s.hidden = !s.hidden; };
}

export const pages = { _io: null };
