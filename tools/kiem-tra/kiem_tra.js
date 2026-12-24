// Kiểm tra toàn bộ web trước khi đưa lên main.
// Chạy từ thư mục gốc repo:  node tools/kiem-tra/kiem_tra.js
// Cần Playwright (npm i playwright && npx playwright install chromium).
// Chỉ đo giao diện chung (chiều cao đầu trang, tiêu đề, nền tối, tương phản…):  thêm --giao-dien (xem giao_dien.js)
// Thoát với mã 1 nếu có lỗi; cảnh báo không làm hỏng lần chạy.
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const GOC = process.cwd();
const LOAI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.txt': 'text/plain', '.xml': 'application/xml' };
const loi = [], canh = [];

// Phiên giao dịch: bỏ thứ Bảy, Chủ nhật và ngày nghỉ lễ sàn đã biết (giống NGHI_LE ở kho công cụ cong-cu-moi/su-kien/vsdc_co_tuc.py).
const NGHI_LE = new Set(('2026-01-01 2026-01-02 2026-02-16 2026-02-17 2026-02-18 2026-02-19 2026-02-20 2026-04-27 2026-04-30 2026-05-01 ' +
  '2026-08-31 2026-09-01 2026-09-02 2027-01-01 2027-02-04 2027-02-05 2027-02-08 2027-02-09 2027-02-10 2027-04-16 2027-04-30 2027-05-03 2027-09-02 2027-09-03').split(' '));
function phienTruoc(d) {
  const t = new Date(d + 'T00:00:00Z'); let s, w;
  do { t.setUTCDate(t.getUTCDate() - 1); s = t.toISOString().slice(0, 10); w = t.getUTCDay(); } while (w === 0 || w === 6 || NGHI_LE.has(s));
  return s;
}
// 10 phiên gần nhất trước hôm nay (giờ Việt Nam): file giá thiếu phiên nào thì cảnh báo "lỗ hổng phiên" (biểu đồ, % thay đổi tính sai)
const PHIEN10 = []; for (let s = new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10); PHIEN10.length < 10;) PHIEN10.push(s = phienTruoc(s));
const lo = {};   // phiên thiếu -> [mã]

// 1) Kiểm tra tĩnh: mỗi trang mã phải có trong ô tìm mã, danh sách giá và có file giá.
const trang = fs.readdirSync(GOC).filter(f => f.endsWith('.html')).sort();
const ma = trang.filter(f => /^[a-z][a-z0-9]{2}\.html$/.test(f)).map(f => f.slice(0, 3).toUpperCase());
const siteJs = fs.readFileSync(path.join(GOC, 'assets/site.js'), 'utf8');
const sym = fs.readFileSync(path.join(GOC, 'assets/data/symbols.txt'), 'utf8').split(/\s+/).filter(Boolean);
for (const m of ma) {
  if (!new RegExp('\\b' + m + '\\s*:').test(siteJs)) loi.push(`${m}: thiếu trong PAGES (assets/site.js)`);
  if (!sym.includes(m)) loi.push(`${m}: thiếu trong assets/data/symbols.txt`);
  const f = path.join(GOC, 'assets/data', m.toLowerCase() + '.json');
  if (!fs.existsSync(f)) { loi.push(`${m}: thiếu assets/data/${m.toLowerCase()}.json`); continue; }
  try {
    const bars = JSON.parse(fs.readFileSync(f, 'utf8')).bars || [];
    const cuoi = bars.length ? bars[bars.length - 1][0] : '';
    const tre = (Date.now() - Date.parse(cuoi)) / 864e5;
    if (!cuoi || tre > 7) canh.push(`${m}: giá cũ, phiên cuối ${cuoi || 'không có'}`);
    const co = new Set(bars.map(b => b[0]));
    for (const p of PHIEN10) if (bars.length && p >= bars[0][0] && !co.has(p)) (lo[p] = lo[p] || []).push(m);
  } catch (e) { loi.push(`${m}: file giá không đọc được (${e.message})`); }
}

for (const p of Object.keys(lo).sort()) {
  const ds = lo[p], n = p.split('-').reverse().join('/');
  canh.push(`lỗ hổng phiên ${n}: ${ds.length} mã thiếu giá đóng cửa (${ds.slice(0, 8).join(', ')}${ds.length > 8 ? ', …' : ''})`);
}

// Bảng lọc mã phải có đủ mọi trang mã (chạy lại tools/loc-ma/tao_loc_ma.py nếu thiếu).
try {
  const lm = JSON.parse(fs.readFileSync(path.join(GOC, 'assets/data/loc-ma.json'), 'utf8')).ma.map(r => r[0]);
  // mã dưới ngưỡng theo dõi (đầu trang có data-duoi-nguong) cố ý không có trong bảng lọc
  const duoi = ma.filter(m => fs.readFileSync(path.join(GOC, m.toLowerCase() + '.html'), 'utf8').includes('data-duoi-nguong'));
  for (const m of ma) if (!lm.includes(m) && !duoi.includes(m)) loi.push(`${m}: thiếu trong bảng lọc (assets/data/loc-ma.json); chạy python3 tools/loc-ma/tao_loc_ma.py`);
} catch (e) { loi.push('assets/data/loc-ma.json: không đọc được (' + e.message + ')'); }

// Phông chữ chỉ khai báo một chỗ (biến --phong, sinh từ build/token_css.py): không ghi thẳng tên phông trong trang.
// Ngoài <script>; tên trong @font-face (không có phông dự phòng) không tính.
const PHONG_THANG = /font(?:-family)?\s*:[^;"}]*?(['"])Be Vietnam Pro\1\s*,/g;
for (const t of trang) {
  const h = fs.readFileSync(path.join(GOC, t), 'utf8').replace(/<script\b[\s\S]*?<\/script>/gi, '');
  const sai = (h.match(PHONG_THANG) || []).filter(x => !x.includes('var(--phong'));
  if (sai.length) loi.push(`${t}: ${sai.length} chỗ ghi thẳng tên phông, phải dùng var(--phong) (chạy build.py)`);
}
if (!/--phong\s*:/.test(fs.readFileSync(path.join(GOC, 'assets/site.css'), 'utf8'))) loi.push('assets/site.css: thiếu biến --phong trong :root');

// 2) Kiểm tra bằng trình duyệt: lỗi JS, link nội bộ hỏng, tràn ngang trên điện thoại.
const sv = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]).replace(/^\/itchoichung/, '');
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(GOC, path.normalize(p));
  if (!f.startsWith(GOC) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': LOAI[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
}).listen(0, async () => {
  const goc = `http://localhost:${sv.address().port}/itchoichung/`;
  const b = await chromium.launch();
  if (process.argv.includes('--giao-dien')) {
    const l = await require('./giao_dien.js')({ b, goc, GOC }); await b.close(); sv.close();
    console.log(l.length ? '\nLỗi:\n- ' + l.join('\n- ') : '\nKhông có lỗi.'); process.exit(l.length ? 1 : 0);
  }
  for (const vp of [{ width: 390, height: 844 }, { width: 1366, height: 900 }]) {
    const ctx = await b.newContext({ viewport: vp });
    await ctx.route(u => !u.hostname.endsWith('localhost'), r => r.abort()); // không gọi ra ngoài: kiểm tra phải chạy được khi không có mạng
    for (const t of trang) {
      const pg = await ctx.newPage(), tag = `${t} (${vp.width}px)`;
      pg.on('pageerror', e => loi.push(`${tag}: lỗi JS: ${e.message.slice(0, 160)}`));
      pg.on('response', r => { if (r.status() >= 400 && t !== '404.html' && r.url().startsWith(goc)) loi.push(`${tag}: thiếu file ${r.url().slice(goc.length)}`); });
      try { await pg.goto(goc + t, { waitUntil: 'load', timeout: 20000 }); await pg.waitForTimeout(300); }
      catch (e) { loi.push(`${tag}: không mở được (${e.message.split('\n')[0]})`); await pg.close(); continue; }
      const kq = await pg.evaluate(() => ({
        tran: document.documentElement.scrollWidth - innerWidth,
        link: [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')),
        title: document.title,
      }));
      if (kq.tran > 1 && vp.width < 500) loi.push(`${tag}: tràn ngang ${kq.tran}px`);
      if (!kq.title) loi.push(`${tag}: thiếu <title>`);
      if (vp.width > 500) for (const h of new Set(kq.link)) {
        if (/^(https?:|mailto:|tel:|#|javascript:)/.test(h)) continue;
        const f = h.split(/[#?]/)[0];
        if (f && !fs.existsSync(path.join(GOC, f))) loi.push(`${t}: link hỏng "${h}"`);
      }
      await pg.close();
    }
    await ctx.close();
  }
  // 3) Chế độ tối bài Kiến thức (gộp từ cong-cu-moi/kiem-tra/toi_kien_thuc.js kho công cụ, 16/12/2026):
  //    chữ trong hình SVG phải đủ tương phản (≥ 3:1) với hình nền ngay dưới nó.
  const ctxToi = await b.newContext({ viewport: { width: 375, height: 812 } });
  await ctxToi.route(u => !u.hostname.endsWith('localhost'), r => r.abort());
  await ctxToi.addInitScript(() => localStorage.setItem('itcc_che_do', 'dark'));
  for (const t of trang.filter(f => /^kien-thuc-.+\.html$/.test(f))) {
    const pg = await ctxToi.newPage();
    try { await pg.goto(goc + t, { waitUntil: 'load', timeout: 20000 }); await pg.waitForTimeout(300); }
    catch (e) { await pg.close(); continue; }
    const r = await pg.evaluate(() => {
      const rgb = s => (s.match(/[\d.]+/g) || []).map(Number);
      const L = c => { const g = x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }; return .2126 * g(c[0]) + .7152 * g(c[1]) + .0722 * g(c[2]); };
      const cr = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
      const out = [];
      document.querySelectorAll('figure svg').forEach((s, i) => {
        const nen = s.querySelector('rect'), bg = nen ? rgb(getComputedStyle(nen).fill) : [255, 255, 255];
        s.querySelectorAll('text').forEach(t => {
          const bb = t.getBBox(), x = bb.x + bb.width / 2, y = bb.y + bb.height / 2;
          // nền = hình vẽ trước chữ, chứa điểm giữa chữ (gần nhất)
          const rs = [...s.querySelectorAll('rect,circle,ellipse,polygon')].filter(e => { const q = e.getBBox();
            return x >= q.x && x <= q.x + q.width && y >= q.y && y <= q.y + q.height && (e.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING); });
          const k = cr(rgb(getComputedStyle(t).fill), rs.length ? rgb(getComputedStyle(rs[rs.length - 1]).fill) : bg);
          if (k < 3) out.push(`hình ${i + 1} "${t.textContent.slice(0, 30)}" tương phản ${k.toFixed(2)}`);
        });
      });
      return out;
    });
    for (const x of r.slice(0, 5)) loi.push(`${t} (chế độ tối): chữ trong ${x}`);
    await pg.close();
  }
  await ctxToi.close();
  await b.close(); sv.close();
  const u = a => [...new Set(a)];
  console.log(`Đã kiểm tra ${trang.length} trang, ${ma.length} mã.`);
  if (u(canh).length) console.log('\nCảnh báo:\n- ' + u(canh).join('\n- '));
  if (u(loi).length) { console.log('\nLỗi:\n- ' + u(loi).join('\n- ')); process.exit(1); }
  console.log('\nKhông có lỗi.');
});
