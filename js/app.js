// Entry: loads data, then routes on plain #names (e.g. #chuong-c3, #muc-c3-8, #kiem-tra).
import { load } from './data.js?v=22';
import { init, connectCloud } from './store.js?v=22';
import { renderSession, renderResult } from './quiz.js?v=22';
import { videoIndex } from './video.js?v=22';
import { home, ontap, chapter, kiemtra, sotay, baitinh, pages } from './pages.js?v=22';

const view = document.getElementById('view');

function route() {
  const h = decodeURIComponent(location.hash.slice(1)) || 'trang-chu';
  if (pages._io) { pages._io.disconnect(); pages._io = null; }
  view.onclick = view.oninput = null;
  document.onkeydown = null;
  let m, nav = '';
  if (h === 'trang-chu') home(view);
  else if (h === 'on-tap') { ontap(view); nav = 'on-tap'; }
  else if ((m = h.match(/^chuong-c([1-6])$/))) { chapter(view, +m[1], 'ly'); nav = 'on-tap'; }
  else if ((m = h.match(/^quiz-c([1-6])$/))) { chapter(view, +m[1], 'quiz'); nav = 'on-tap'; }
  else if ((m = h.match(/^muc-(c([1-6])-(\d+|tt))$/))) { chapter(view, +m[2], 'ly', m[1]); nav = 'on-tap'; }
  else if ((m = h.match(/^video-c([1-6])$/))) { chapter(view, +m[1], 'video'); nav = 'video'; }
  else if (h === 'video-c3-tinh') { chapter(view, 3, 'video', 't'); nav = 'video'; }
  else if (h === 'video') { videoIndex(view); nav = 'video'; }
  else if (h === 'kiem-tra') { kiemtra(view); nav = 'kiem-tra'; }
  else if (h === 'lam-bai') { renderSession(view); nav = 'kiem-tra'; }
  else if (h === 'ket-qua') { renderResult(view); nav = 'kiem-tra'; }
  else if (h === 'bai-tinh') { baitinh(view); nav = 'on-tap'; }
  else if (h === 'so-tay') { sotay(view, 'y'); nav = 'so-tay'; }
  else if (h === 'so-tay-cau-sai') { sotay(view, 'cau'); nav = 'so-tay'; }
  else if (h === 'so-tay-lich-su') { sotay(view, 'ls'); nav = 'so-tay'; }
  else if (h === 'so-tay-sao-luu') { sotay(view, 'bk'); nav = 'so-tay'; }
  else home(view);
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.r === nav));
  if (!/^muc-/.test(h)) window.scrollTo({ top: 0 });
}

(async () => {
  try {
    await init();
    await load(t => { const l = document.getElementById('loading'); if (l) l.textContent = t; });
  } catch (e) {
    view.innerHTML = `<div class="empty" style="margin-top:40px">Không tải được dữ liệu ôn tập (${String(e.message).replace(/[<>&]/g, '')}). Tải lại trang để thử lần nữa.</div>`;
    return;
  }
  window.addEventListener('hashchange', route);
  route();
  // the account copy may arrive late: redraw only pages where nothing is being typed or answered
  connectCloud(changed => { const h = location.hash.slice(1); if (changed && !/^(lam-bai|video-c|muc-|chuong-)/.test(h)) route(); });
})();
