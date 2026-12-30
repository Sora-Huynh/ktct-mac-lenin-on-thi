// Generator for the exam's calculation cluster (cụm câu cuối đề):
// one firm, two production periods, part of m accumulated with the same c/v.
import { shuffle } from './data.js?v=18';

const R = a => a[Math.floor(Math.random() * a.length)];
const vi = x => Number.isInteger(x) ? x.toLocaleString('vi-VN') : x.toLocaleString("vi-VN", { maximumFractionDigits: 2 });
const usd = x => vi(x) + ' USD';
const pct = x => (Math.round(x * 1000) / 10).toLocaleString('vi-VN') + '%';
const isInt = x => Math.abs(x - Math.round(x)) < 1e-9;

function pickParams() {
  for (let tries = 0; tries < 4000; tries++) {
    const [a, b] = R([[3, 1], [3, 2], [4, 1], [2, 1], [7, 3], [9, 1], [4, 3], [3, 2]]);
    const n = R([1000, 2000, 2500, 3000, 4000, 5000]);
    const t = 2 + Math.floor(Math.random() * 14);
    const mp = R([1 / 3, 2 / 3, 0.5, 0.8, 1, 1.25, 1.5, 2]);
    const [r1, r2] = R([[3, 1], [4, 1], [1, 1], [2, 1], [3, 2], [1, 3]]);
    const K = (a + b) * n * t, c = a * n * t, v = b * n * t, m = v * mp;
    const tl = m * r1 / (r1 + r2), dc = tl * a / (a + b), dv = tl * b / (a + b);
    const v2 = v + dv, m2 = v2 * mp, sp2 = n * (K + tl) / K;
    const W = c + v + m;
    if (![m, tl, dc, dv, m2, sp2].every(isInt)) continue;
    if (!isInt(W / n * 10)) continue;
    if (K > 400000) continue;
    return { a, b, n, K, c, v, m, mp, r1, r2, tl, dc, dv, c2: c + dc, v2, m2, sp2, W, N: v + m };
  }
  // fallback numbers
  return { a: 3, b: 2, n: 3000, K: 90000, c: 54000, v: 36000, m: 12000, mp: 1 / 3, r1: 3, r2: 1, tl: 9000, dc: 5400, dv: 3600, c2: 59400, v2: 39600, m2: 13200, sp2: 3300, W: 102000, N: 48000 };
}

function options(ans, cands, fmt) {
  const seen = new Set([fmt(ans)]);
  const out = [];
  for (const x of shuffle(cands)) {
    if (!(x > 0) || out.length >= 3) continue;
    const f = fmt(x); if (seen.has(f)) continue;
    seen.add(f); out.push(f);
  }
  for (const k of [1.2, 0.8, 1.5, 0.5, 2, 1.1]) {
    if (out.length >= 3) break;
    const x = Math.round(ans * k * 100) / 100, f = fmt(x);
    if (!seen.has(f)) { seen.add(f); out.push(f); }
  }
  const all = shuffle([fmt(ans), ...out]);
  return { o: all, a: all.indexOf(fmt(ans)) };
}

/** returns {ctx, items, steps}; items look like bank questions (sec c3-13) */
export function makeCluster(count = 10) {
  const P = pickParams();
  const { a, b, n, K, c, v, m, mp, r1, r2, tl, dc, dv, c2, v2, m2, sp2, W, N } = P;
  const ctx = `Một doanh nghiệp đầu tư ${usd(K)} để sản xuất ${vi(n)} sản phẩm, cấu tạo hữu cơ c/v = ${a}/${b}. ` +
    `Giá trị mới do công nhân tạo ra là ${usd(N)}. Sau quá trình sản xuất thứ nhất, giá trị thặng dư được chia theo tỷ lệ ` +
    `tích lũy/tiêu dùng = ${r1}/${r2}; phần tích lũy được đầu tư thêm với cấu tạo hữu cơ không đổi, m' không đổi.`;
  const Q = [
    ['Tư bản bất biến của quá trình sản xuất thứ nhất là:', c, usd, [v, K, c / n, N], `c = K × ${a}/${a + b} = ${usd(c)}.`],
    ['Tư bản khả biến của quá trình sản xuất thứ nhất là:', v, usd, [c, v / n, N, m], `v = K × ${b}/${a + b} = ${usd(v)}.`],
    ['Tư bản bất biến tính trên một sản phẩm là:', c / n, usd, [v / n, K / n, W / n, c / n * 2], `c/sp = ${usd(c)} : ${vi(n)} = ${usd(c / n)}.`],
    ['Giá trị thặng dư của quá trình sản xuất thứ nhất là:', m, usd, [N, N / n, m / n, v], `Giá trị mới = v + m, nên m = ${usd(N)} − ${usd(v)} = ${usd(m)}.`],
    ["Tỷ suất giá trị thặng dư m' là:", mp, pct, [m / K, m / c, v / m, mp * 1.5], `m' = m/v = ${usd(m)} : ${usd(v)} = ${pct(mp)}.`],
    ['Giá trị của một sản phẩm là:', W / n, usd, [N / n, K / n, (K + N) / n, c / n + m / n], `W = c + v + m = ${usd(W)}; W/sp = ${usd(W)} : ${vi(n)} = ${usd(W / n)}.`],
    ['Tổng giá trị sản phẩm của quá trình sản xuất thứ nhất là:', W, usd, [K + N, K, c + m, W + v], `W = c + (v + m) = ${usd(c)} + ${usd(N)} = ${usd(W)}.`],
    ['Phần giá trị thặng dư dùng để tích lũy là:', tl, usd, [m - tl, m, tl * a / (a + b), m / 2], `Tích lũy = m × ${r1}/${r1 + r2} = ${usd(tl)}.`],
    ['Tư bản bất biến tăng thêm trong quá trình sản xuất thứ hai là:', dc, usd, [dv, tl, c * 0.1, dc + dv / 2], `Δc = ${usd(tl)} × ${a}/${a + b} = ${usd(dc)}.`],
    ['Tư bản khả biến của quá trình sản xuất thứ hai là:', v2, usd, [v + tl, v, c2, v2 + dc], `Δv = ${usd(tl)} × ${b}/${a + b} = ${usd(dv)}; v₂ = ${usd(v)} + ${usd(dv)} = ${usd(v2)}.`],
    ['Số sản phẩm của quá trình sản xuất thứ hai là:', sp2, vi, [n + tl / (c / n + v / n) * 2, n * 1.2, n + dv / (v / n) * 1.5, n], `Tư bản tăng từ ${usd(K)} lên ${usd(K + tl)} (cùng kỹ thuật), nên số sản phẩm = ${vi(n)} × ${vi(K + tl)}/${vi(K)} = ${vi(sp2)}.`],
    ['Giá trị thặng dư của quá trình sản xuất thứ hai là:', m2, usd, [m + tl, m, v2, m2 * 1.2], `m₂ = m' × v₂ = ${pct(mp)} × ${usd(v2)} = ${usd(m2)}.`],
    ['Tổng lợi nhuận (giá trị thặng dư) của hai quá trình sản xuất là:', m + m2, usd, [m2, m + tl, 2 * m, m + m2 + tl], `Σp = ${usd(m)} + ${usd(m2)} = ${usd(m + m2)}.`],
  ];
  let pick = Q;
  if (count < Q.length) {
    const idx = shuffle(Q.map((_, i) => i)).slice(0, count).sort((x, y) => x - y);
    pick = idx.map(i => Q[i]);
  }
  const stamp = Date.now().toString(36);
  const items = pick.map(([q, ans, fmt, cands, how], i) => {
    const { o, a: ai } = options(ans, cands, fmt);
    return { id: `g${stamp}${i}`, s: 'gen', sec: 'c3-13', c: 3, q, o, a: ai, w: how, ctx, calc: 1, src: 'Bài tính sinh ngẫu nhiên' };
  });
  const steps = Q.map(x => x[4]);
  return { ctx, items, steps };
}
