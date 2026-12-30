// Video lectures: one player per chapter, a clickable outline (from data/videos.json) and resume position.
import { CH, esc } from './data.js?v=16';
import { getVid, setVid } from './store.js?v=16';

let META = null;
const getPos = getVid, setPos = setVid;
export const EXTRA = { 3: { k: '3t', name: 'Bài tập tính', main: 'Lý thuyết', hash: 'video-c3-tinh' } };   // second lecture of a chapter
const mmss = s => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };

export async function videoPage(view, ch, head, part) {
  const ex = EXTRA[ch], n = ex && part === 't' ? ex.k : ch;
  view.innerHTML = head + '<p class="mute">Đang tải video…</p>';
  if (!META) {
    try { META = await (await fetch('data/videos.json?v=16')).json(); }
    catch (e) { view.innerHTML = head + '<div class="empty">Không tải được danh sách video.</div>'; return; }
  }
  if (ex && META[ex.k]) head += `<div class="seg" style="margin-bottom:14px"><button type="button" class="${n === ch ? 'on' : ''}" data-go="video-c${ch}">${ex.main}</button><button type="button" class="${n !== ch ? 'on' : ''}" data-go="${ex.hash}">${ex.name}</button></div>`;
  const v = META[n];
  if (!v) { view.innerHTML = head + '<div class="empty">Chương này chưa có video.</div>'; return; }
  const pos = getPos(n);
  const marks = v.marks.map((m, i) => `<button type="button" class="vmark ${m.lv ? 'sub' : ''}" data-t="${m.t}" data-i="${i}"><span class="tm">${mmss(m.t)}</span><span>${esc(m.label)}</span></button>`).join('');
  view.innerHTML = head + `
  <div class="vwrap">
    <div class="vmain">
      <video id="vid" controls preload="metadata" playsinline src="${v.src}"></video>
      <div class="row small" style="justify-content:space-between;margin-top:10px">
        <span class="mute">Dài ${mmss(v.dur)} · ${v.nq} câu luyện tập${pos > 30 ? ` · <a href="#" id="resume">xem tiếp từ ${mmss(pos)}</a>` : ''}</span>
        <span class="row">
          <label class="mute">Tốc độ <select id="rate">${[0.75, 1, 1.25, 1.5, 1.75, 2].map(r => `<option value="${r}" ${r === 1 ? 'selected' : ''}>${r}×</option>`).join('')}</select></label>
          <a class="btn ghost sm" href="${v.pdf}" target="_blank" rel="noopener">Tải PDF</a>
        </span>
      </div>
      <p class="small mute" style="margin-top:8px">Phím tắt: Space dừng/chạy, ← → tua 5 giây. Ở phần luyện tập, dừng video để tự chọn đáp án trước khi đáp án hiện ra.</p>
    </div>
    <aside class="vside card"><div class="t"><b>Mục lục video</b></div><div class="vlist" id="vlist">${marks}</div></aside>
  </div>`;
  view.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { location.hash = b.dataset.go; });
  const vid = view.querySelector('#vid'), list = view.querySelector('#vlist');
  try { vid.playbackRate = +(localStorage.getItem('ktct_vid_rate') || 1); view.querySelector('#rate').value = String(vid.playbackRate); } catch (e) {}
  const seek = t => { vid.currentTime = t; vid.play().catch(() => {}); };
  list.onclick = e => { const b = e.target.closest('.vmark'); if (b) seek(+b.dataset.t); };
  const r = view.querySelector('#resume'); if (r) r.onclick = e => { e.preventDefault(); seek(pos); };
  view.querySelector('#rate').onchange = e => { vid.playbackRate = +e.target.value; try { localStorage.setItem('ktct_vid_rate', e.target.value); } catch (x) {} };
  let last = -1, saved = 0;
  vid.ontimeupdate = () => {
    const t = vid.currentTime;
    if (Math.abs(t - saved) > 5) { setPos(n, t); saved = t; }
    let i = 0; v.marks.forEach((m, k) => { if (m.t <= t + 0.2) i = k; });
    if (i !== last) {
      list.querySelectorAll('.vmark').forEach(b => b.classList.toggle('on', +b.dataset.i === i));
      const b = list.querySelector(`.vmark[data-i="${i}"]`);
      if (b && last !== -1) b.scrollIntoView({ block: 'nearest' });
      last = i;
    }
  };
  vid.onended = () => setPos(n, 0);
  document.onkeydown = e => {
    if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName)) return;
    if (e.key === ' ' && document.activeElement !== vid) { e.preventDefault(); vid.paused ? vid.play() : vid.pause(); }
    else if (e.key === 'ArrowRight' && document.activeElement !== vid) vid.currentTime += 5;
    else if (e.key === 'ArrowLeft' && document.activeElement !== vid) vid.currentTime -= 5;
  };
}

export function videoIndex(view) {
  const rows = CH.map(c => {
    const p = getPos(c.n);
    return `<a class="card vcard" href="#video-c${c.n}"><div class="mute small">Chương ${c.n}${p > 30 ? ` · đang xem ở ${mmss(p)}` : ''}</div><b>${esc(c.title)}</b><span class="small" style="color:var(--red)">Xem video →</span></a>` + (EXTRA[c.n] ? `<a class="card vcard" href="#${EXTRA[c.n].hash}"><div class="mute small">Chương ${c.n} · ${EXTRA[c.n].name}${getPos(EXTRA[c.n].k) > 30 ? ` · đang xem ở ${mmss(getPos(EXTRA[c.n].k))}` : ''}</div><b>Hướng dẫn giải các dạng bài tính</b><span class="small" style="color:var(--red)">Xem video →</span></a>` : '');
  }).join('');
  view.innerHTML = `<h1 style="margin-top:26px">Video bài giảng</h1>
    <p class="mute">Mỗi video giảng từng mục, xong mục nào luyện ngay câu trong đề thi, quiz GV và BKEL của mục đó. Có mục lục để nhảy tới từng phần, trang tự nhớ chỗ bạn đang xem.</p>
    <div class="grid" style="margin-top:16px">${rows}</div>`;
}
