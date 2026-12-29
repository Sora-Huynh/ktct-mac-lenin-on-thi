// Small UI helpers: route change, toast, in-page confirm dialog.
import { esc } from './data.js?v=15';

export function go(name, replace = false) {
  if (location.hash === '#' + name) window.dispatchEvent(new HashChangeEvent('hashchange'));
  else if (replace) { history.replaceState(null, '', '#' + name); window.dispatchEvent(new HashChangeEvent('hashchange')); }
  else location.hash = name;
}

let tt;
export function toast(msg) {
  let el = document.querySelector('.toast');
  if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.append(el); }
  el.textContent = msg; el.hidden = false;
  clearTimeout(tt); tt = setTimeout(() => { el.hidden = true; }, 2600);
}

/** confirm dialog built into the page (window.confirm is blocked in the viewer) */
export function modal(html, okText, onOk) {
  const m = document.createElement('div');
  m.className = 'modal';
  m.innerHTML = `<div class="card" role="dialog" aria-modal="true"><p style="margin-top:0">${html}</p>
    <div class="row" style="justify-content:flex-end"><button class="btn ghost sm" data-x>Hủy</button><button class="btn sm" data-ok>${esc(okText)}</button></div></div>`;
  document.body.append(m);
  const close = () => m.remove();
  m.onclick = e => {
    if (e.target === m || e.target.closest('[data-x]')) close();
    else if (e.target.closest('[data-ok]')) { close(); onOk(); }
  };
  m.querySelector('[data-ok]').focus();
}
