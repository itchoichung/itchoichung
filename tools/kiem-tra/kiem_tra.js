// Kiểm tra toàn bộ web trước khi đưa lên main.
// Chạy từ thư mục gốc repo:  node tools/kiem-tra/kiem_tra.js
// Cần Playwright (npm i playwright && npx playwright install chromium).
// Thoát với mã 1 nếu có lỗi; cảnh báo không làm hỏng lần chạy.
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const GOC = process.cwd();
const LOAI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.txt': 'text/plain', '.xml': 'application/xml' };
const loi = [], canh = [];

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
  } catch (e) { loi.push(`${m}: file giá không đọc được (${e.message})`); }
}

// Bảng lọc mã phải có đủ mọi trang mã (chạy lại tools/loc-ma/tao_loc_ma.py nếu thiếu).
try {
  const lm = JSON.parse(fs.readFileSync(path.join(GOC, 'assets/data/loc-ma.json'), 'utf8')).ma.map(r => r[0]);
  // mã dưới ngưỡng theo dõi (đầu trang có data-duoi-nguong) cố ý không có trong bảng lọc
  const duoi = ma.filter(m => fs.readFileSync(path.join(GOC, m.toLowerCase() + '.html'), 'utf8').includes('data-duoi-nguong'));
  for (const m of ma) if (!lm.includes(m) && !duoi.includes(m)) loi.push(`${m}: thiếu trong bảng lọc (assets/data/loc-ma.json); chạy python3 tools/loc-ma/tao_loc_ma.py`);
} catch (e) { loi.push('assets/data/loc-ma.json: không đọc được (' + e.message + ')'); }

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
  await b.close(); sv.close();
  const u = a => [...new Set(a)];
  console.log(`Đã kiểm tra ${trang.length} trang, ${ma.length} mã.`);
  if (u(canh).length) console.log('\nCảnh báo:\n- ' + u(canh).join('\n- '));
  if (u(loi).length) { console.log('\nLỗi:\n- ' + u(loi).join('\n- ')); process.exit(1); }
  console.log('\nKhông có lỗi.');
});
