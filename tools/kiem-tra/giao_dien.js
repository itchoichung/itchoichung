// Đo giao diện chung (đặc tả nâng cấp giao diện 2027, mục Tiêu chí xong).
// Chạy từ thư mục gốc repo:  node tools/kiem-tra/kiem_tra.js --giao-dien [--dot=6] [--json=tep.json]
// 12 trang mẫu × 3 bề rộng × sáng/tối. --dot=N: tiêu chí thuộc đợt 1..N không đạt thì tính là lỗi, đợt sau chỉ in số đo.
const fs = require('fs'), path = require('path');
const TRANG = ['index.html', 'co-phieu.html', 'hpg.html', 'nganh-thep.html', 'vi-mo.html', 'loc-co-phieu.html', 'tin-tuc.html',
  'video.html', 'kien-thuc.html', 'kien-thuc-pe-la-gi.html', 'dang-nhap.html', '404.html'];
const KHUNG = [[1366, 768], [1920, 1080], [375, 812]];
// Tiêu đề trang nằm trong phần đầu riêng, đổi ở đợt sau
const TIEU_DE_SAU = { 'hpg.html': 3, 'nganh-thep.html': 4 };

/* chạy trong trang */
function do_trang() {
  const goc = document.documentElement, kieu = e => getComputedStyle(e);
  const hien = e => { const r = e.getBoundingClientRect(), c = kieu(e); return r.width > 1 && r.height > 1 && c.visibility !== 'hidden' && c.display !== 'none' && !e.closest('[aria-hidden="true"]') && +c.opacity > .05; };
  // canvas đổi được mọi dạng màu (kể cả color-mix, color(srgb …)) về r g b a
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), nho = {};
  const mau = s => { if (nho[s]) return nho[s]; cv.canvas.width = cv.canvas.height = 1; cv.fillStyle = s; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return nho[s] = [d[0], d[1], d[2], d[3] / 255]; };
  const tron = (a, b) => [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
  const sang = c => { const f = c.slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
  const nen = e => { // nền thật dưới chữ; null khi có ảnh nền
    const ds = []; for (let x = e; x; x = x.parentElement) { const c = kieu(x); if (c.backgroundImage !== 'none') return null; const b = mau(c.backgroundColor); if (b[3] > 0) { ds.push(b); if (b[3] >= 1) break; } }
    let r = goc.dataset.theme === 'dark' ? [15, 15, 16, 1] : [255, 255, 255, 1]; for (const b of ds.reverse()) r = tron(b, r); return r; };
  const ten = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
  const mo = [];
  for (const e of document.body.querySelectorAll('*')) {
    if (e.closest('svg,script,style,.bd-tm,#lw-chart,[data-khoa-mo],.khoa-mo') || !hien(e) || e.disabled) continue;
    if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    let an = 1; for (let x = e; x; x = x.parentElement) an *= +kieu(x).opacity;
    const c = kieu(e), b = nen(e); if (!b) continue; const m = mau(c.color); const f = tron([m[0], m[1], m[2], m[3] * an], b), a = sang(f), d = sang(b);
    const k = (Math.max(a, d) + .05) / (Math.min(a, d) + .05), co = parseFloat(c.fontSize), lon = co >= 24 || (co >= 18.6 && +c.fontWeight >= 700);
    if (k < (lon ? 3 : 4.5) - .005) mo.push(`${k.toFixed(2)} ${ten(e)} "${e.textContent.trim().slice(0, 28)}"`);
  }
  const dau = document.querySelector('[role=banner]'), h1 = [...document.querySelectorAll('main h1')].find(hien);
  const the = [...document.querySelectorAll('main .card,main .ttc-khung,main .lc-khung,main .lc-the,main .tile,main .nt-o')].filter(e => hien(e) && !e.matches('[data-gm]') && !e.closest('[data-gm]') && mau(kieu(e).backgroundColor)[3] === 1);
  const nt = nen(document.body), tab = [...document.querySelectorAll('.nt-tabs,.tm-tabs')].find(hien);
  const phang = the.filter(e => mau(kieu(e).backgroundColor).slice(0, 3).join() === (nt || []).slice(0, 3).join()).map(ten);
  return { dau: dau ? Math.round(dau.getBoundingClientRect().height) : null, h1: h1 ? parseFloat(kieu(h1).fontSize) : null, the: the.length, phang: [...new Set(phang)], mo,
    tran: goc.scrollWidth - innerWidth, tab: tab ? Math.round(tab.getBoundingClientRect().top) : null, cuon: Math.round(scrollY),
    ngang: Math.round(document.body.clientWidth - parseFloat(kieu(document.body).paddingRight)),
    day: (() => { const c = document.querySelector('.tb-cot'); return c ? { o: [...c.children].filter(hien).map(e => Math.round(e.getBoundingClientRect().height)), duoi: Math.round(innerHeight - c.getBoundingClientRect().bottom) } : null; })() };
}

module.exports = async function ({ b, goc, GOC }) {
  const doi = (n, md) => { const m = process.argv.find(a => a.startsWith('--' + n + '=')); return m ? m.split('=')[1] : md; };
  const DOT = +doi('dot', 6), kq = {}, loi = [], viec = [];
  const sai = (dot, s) => { if (dot <= DOT) loi.push(s); };
  for (const t of TRANG) for (const v of KHUNG) for (const m of ['light', 'dark']) viec.push([t, v, m]);
  const tho = async () => {
    let w; while (w = viec.shift()) {
      const [t, v, m] = w, k = `${t} ${v[0]} ${m === 'dark' ? 'tối' : 'sáng'}`;
      const ctx = await b.newContext({ viewport: { width: v[0], height: v[1] }, colorScheme: m, isMobile: v[0] < 500, hasTouch: v[0] < 500 });
      await ctx.route(u => !u.hostname.endsWith('localhost'), r => r.abort());
      const pg = await ctx.newPage(), js = []; pg.on('pageerror', e => js.push(e.message.slice(0, 140)));
      try { await pg.goto(goc + t, { waitUntil: 'load', timeout: 30000 }); await pg.waitForTimeout(1500); kq[k] = Object.assign(await pg.evaluate(do_trang), { js }); }
      catch (e) { loi.push(`${k}: không đo được (${e.message.split('\n')[0]})`); }
      await ctx.close();
    }
  };
  await Promise.all([1, 2, 3, 4].map(tho));
  // Chặn mọi tệp số liệu: phải có khung báo lỗi và nút Tải lại bấm được
  let baoLoi = 0; const CHAN = ['index.html', 'hpg.html', 'co-phieu.html', 'loc-co-phieu.html'];
  for (const t of CHAN) for (const w of [1366, 375]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 800 } }), pg = await ctx.newPage(), js = []; pg.on('pageerror', e => js.push(e.message.slice(0, 140)));
    await ctx.route(u => !u.hostname.endsWith('localhost') || u.pathname.includes('/assets/data/'), r => r.abort());
    try {
      await pg.goto(goc + t, { waitUntil: 'load', timeout: 30000 });
      await pg.locator('.tt-khung[data-kieu="loi"] button:visible').first().waitFor({ timeout: 8000 }); baoLoi++;
      const tr = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (tr > 0) loi.push(`${t} ${w} chặn số liệu: tràn ngang ${tr}px`);
    } catch (e) { loi.push(`${t} ${w}: chặn số liệu mà không có khung báo và nút Tải lại`); }
    if (js.length) loi.push(`${t} ${w} chặn số liệu: lỗi JS ${js[0]}`);
    await ctx.close();
  }
  const co = {}, dd = {};
  for (const k of Object.keys(kq).sort()) {
    const r = kq[k], [t, w] = k.split(' '), dt = +w < 500;
    if (r.js.length) loi.push(`${k}: lỗi JS: ${r.js[0]}`);
    if (r.tran > 1) loi.push(`${k}: tràn ngang ${r.tran}px`);
    (dd[w] = dd[w] || new Set()).add(r.dau);
    if (r.dau !== (dt ? 57 : 53)) sai(1, `${k}: đầu trang cao ${r.dau}px, cần ${dt ? 57 : 53}`);
    if (w === '1366' && r.h1) (co[r.h1] = co[r.h1] || new Set()).add(t);
    if (w === '1366' && r.h1 && r.h1 !== 28) sai(TIEU_DE_SAU[t] || 1, `${k}: tiêu đề trang ${r.h1}px, cần 28`);
    if (dt && r.ngang !== +w) sai(6, `${k}: nội dung rộng ${r.ngang}px, cần ${w}`);
    if (dt && r.day && (r.day.o.length !== 5 || r.day.o.some(h => h < 44) || r.day.duoi)) sai(6, `${k}: thanh dưới cần 5 ô cao ≥ 44px sát đáy (${JSON.stringify(r.day)})`);
    if (k.endsWith('tối') && r.phang.length) sai(1, `${k}: thẻ cùng màu nền trang (${r.phang.slice(0, 4).join(', ')})`);
    for (const x of new Set(r.mo)) sai(1, `${k}: tương phản ${x}`);
  }
  // Kiểu bo góc, đổ bóng viết trong HTML (trừ hình vẽ) và CSS chung. Không tính: 0, vạch và ô chú giải ≤ 3 px,
  // viền giả bằng bóng (độ nhòe 0), bóng trong (inset), bóng mép cột dính (lệch ngang)
  const bo = new Set(), bong = new Set();
  for (const f of TRANG.concat('assets/site.css', 'assets/nganh.css')) {
    const h = fs.readFileSync(path.join(GOC, f), 'utf8').replace(/<script\b[\s\S]*?<\/script>|<svg\b[\s\S]*?<\/svg>/gi, '');
    for (const m of h.matchAll(/border-radius:\s*([^;}"]+)/g)) for (const s of m[1].replace(/!important/, '').trim().split(/\s+(?![^(]*\))/)) if (!/^(0|inherit|[0-3](\.\d+)?px)$/.test(s)) bo.add(s.replace(/,.*(?=\))/, ''));
    for (const m of h.matchAll(/box-shadow:\s*([^;}"]+)/g)) for (const p of m[1].replace(/!important/, '').split(/,(?![^(]*\))/)) {
      const s = p.trim(), n = s.match(/^(-?[\d.]+)(?:px)?\s+-?[\d.]+(?:px)?\s+([\d.]+)/);
      if (!/^(none|inherit)$|inset/.test(s) && !(n && (+n[1] || !+n[2]))) bong.add(s);
    }
  }
  if (bo.size > 4) sai(5, `kiểu bo góc: ${bo.size} (${[...bo].join(' | ')})`);
  if (bong.size > 2) sai(5, `kiểu đổ bóng: ${bong.size} (${[...bong].join(' | ')})`);
  const o = k => kq[k] || {};
  console.log(`Giao diện: ${TRANG.length} trang mẫu, ${Object.keys(kq).length} lượt đo (tính lỗi tới đợt ${DOT}).`);
  console.log('- Chiều cao đầu trang: ' + Object.keys(dd).map(w => `${w}px: ${[...dd[w]].sort().join(', ')}`).join(' · '));
  console.log('- Cỡ tiêu đề ở 1366px: ' + Object.keys(co).map(c => `${c} (${[...co[c]].join(', ')})`).join(' · '));
  console.log(`- Kiểu bo góc trong HTML: ${bo.size} (đích ≤ 4) · kiểu đổ bóng: ${bong.size} (đích ≤ 2)`);
  console.log(`- Chặn số liệu: ${baoLoi}/${CHAN.length * 2} lượt có khung báo và nút Tải lại`);
  console.log(`- Chỗ chữ tương phản thấp: ${new Set(Object.keys(kq).flatMap(k => kq[k].mo.map(x => k.split(' ')[0] + k.split(' ')[2] + x))).size}`);
  console.log(`- Thanh tab ở 1366×768: ngành ${o('nganh-thep.html 1366 sáng').tab}px, mã ${o('hpg.html 1366 sáng').tab}px (tự cuộn ${o('hpg.html 1366 sáng').cuon}px)`);
  console.log(`- Bề ngang nội dung ở 375px: ${o('index.html 375 sáng').ngang}px`);
  if (doi('json')) fs.writeFileSync(doi('json'), JSON.stringify(kq, null, 1));
  return loi;
};
