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
    // Phiên kề sau có khối lượng 0: mã nghỉ giao dịch (ví dụ 9 mã chuyển HNX sang HOSE nghỉ 24 và 25/12/2026), không phải thiếu giá.
    const nghi = p => { const b = bars.find(x => x[0] > p); return !!b && b[5] === 0; };
    for (const p of PHIEN10) if (bars.length && p >= bars[0][0] && !co.has(p) && !nghi(p)) (lo[p] = lo[p] || []).push(m);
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

// Khối "Thành phố 18 ngành" (nganh.html): số dựng sẵn trong trang phải đủ 18 ngành, mỗi ngành có danh sách mã;
// thị trấn của từng ngành (khối #tp trên nganh-<ten>.html, kieu "tt"): mỗi mã một lô, trỏ tới trang mã có thật, đủ số để xếp bậc.
try {
  for (const t of fs.readdirSync(GOC).filter(x => /^nganh-.+\.html$/.test(x))) {
    const m = /<script type="application\/json" id="tp-so">([\s\S]*?)<\/script>/.exec(fs.readFileSync(path.join(GOC, t), 'utf8'));
    if (!m) continue;
    const so = JSON.parse(m[1].replace(/<\\\//g, '</')), ds = so.ds || [];
    if (so.kieu !== 'tt' || !ds.length) { loi.push(`${t}: khối thị trấn sai dạng hoặc không có mã`); continue; }
    const o = new Set();
    for (const d of ds) {
      if (!/^[A-Z0-9]{3}$/.test(d.ten || '') || !fs.existsSync(path.join(GOC, d.trang || ''))) loi.push(`${t}: thị trấn có lô trỏ tới trang không có (${d.ten}, ${d.trang})`);
      if (!Array.isArray(d.p) || d.p.length !== 4 || d.p.some(v => typeof v !== 'number' || !isFinite(v))) loi.push(`${t}: mã ${d.ten} thiếu % giá 4 khung`);
      if (![-2, -1, 0, 1, 2].includes(d.dl) || !(d.vh > 0)) loi.push(`${t}: mã ${d.ten} thiếu điểm lợi nhuận hoặc vốn hóa`);
      const k = (d.o || []).join('_'); if (!Array.isArray(d.o) || d.o.length !== 2 || o.has(k)) loi.push(`${t}: mã ${d.ten} thiếu ô hoặc trùng ô trên lưới`); o.add(k);
    }
  }
} catch (e) { loi.push('Không kiểm tra được khối thị trấn ngành: ' + e.message); }
// Bản đồ vĩ mô (vi-mo.html, khối #vmp): đủ 3 tệp, và mọi ô của bản đồ đều có trong sơ đồ lan truyền, quan hệ không trỏ ra ngoài.
try {
  const h = fs.readFileSync(path.join(GOC, 'vi-mo.html'), 'utf8'), js = fs.readFileSync(path.join(GOC, 'assets/vi-mo-pho.js'), 'utf8');
  if (!/id="vmp"/.test(h)) loi.push('vi-mo.html: thiếu khối Bản đồ vĩ mô (#vmp)');
  for (const t of ['assets/nganh-pho.css', 'assets/nganh-pho.js', 'assets/vi-mo-pho.css', 'assets/vi-mo-pho.js']) if (!h.includes(t + '?v=')) loi.push(`vi-mo.html: khối Bản đồ vĩ mô thiếu ${t}`);
  if (!/window\.ITCC_VM\s*=/.test(h)) loi.push('vi-mo.html: sơ đồ lan truyền chưa xuất ITCC_VM cho Bản đồ vĩ mô');
  const nut = [...(/var NUT = (\[\[[\s\S]*?\]\]);/.exec(h) || ['', ''])[1].matchAll(/\['([A-Za-z0-9_]+)','/g)].map(m => m[1]);
  const cau = [...(/var CAU=\{([\s\S]*?)\};/.exec(js) || ['', ''])[1].matchAll(/([A-Za-z0-9_]+):\[/g)].map(m => m[1]);
  if (nut.length < 10) loi.push('vi-mo.html: không đọc được danh sách ô của sơ đồ lan truyền');
  const thieu = nut.filter(n => !cau.includes(n)), thua = cau.filter(n => !nut.includes(n));
  if (thieu.length) loi.push(`Bản đồ vĩ mô: ô của sơ đồ chưa có công trình (${thieu.join(', ')})`);
  if (thua.length) loi.push(`Bản đồ vĩ mô: công trình không có trong sơ đồ (${thua.join(', ')})`);
  for (const m of js.matchAll(/'(nganh-[a-z-]+\.html)'/g)) if (!fs.existsSync(path.join(GOC, m[1]))) loi.push(`Bản đồ vĩ mô: thiếu trang ${m[1]}`);
} catch (e) { loi.push('Bản đồ vĩ mô: ' + e.message); }
// file số hằng ngày assets/data/nganh-pho.json phải đọc được, đúng dạng và phủ các mã của khối.
try {
  const h = fs.readFileSync(path.join(GOC, 'nganh.html'), 'utf8'), m = /<script type="application\/json" id="tp-so">([\s\S]*?)<\/script>/.exec(h);
  if (!m) loi.push('nganh.html: thiếu khối Thành phố 18 ngành (#tp-so)');
  else {
    const so = JSON.parse(m[1].replace(/<\\\//g, '</')), ds = so.ds || [];
    if (ds.length !== 18) loi.push(`nganh.html: khối Thành phố có ${ds.length} ngành, phải là 18`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(so.iso || '') || !/^\d{2}\/\d{2}\/\d{4}$/.test(so.ngay || '')) loi.push('nganh.html: khối Thành phố thiếu ngày phiên');
    for (const d of ds) {
      if (!(d.nhom || []).length) loi.push(`nganh.html: ngành ${d.ten} trong khối Thành phố không có mã nào`);
      if (!Array.isArray(d.p) || d.p.length !== 4 || d.p.some(v => typeof v !== 'number' || !isFinite(v))) loi.push(`nganh.html: ngành ${d.ten} thiếu % giá 4 khung`);
      if (!fs.existsSync(path.join(GOC, d.trang || ''))) loi.push(`nganh.html: khối Thành phố trỏ tới trang không có (${d.trang})`);
    }
    const f = JSON.parse(fs.readFileSync(path.join(GOC, 'assets/data/nganh-pho.json'), 'utf8'));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.ngay || '')) loi.push('assets/data/nganh-pho.json: thiếu ngày phiên');
    const sai = Object.keys(f.ma || {}).filter(k => !Array.isArray(f.ma[k]) || f.ma[k].length !== 8);
    if (sai.length) loi.push(`assets/data/nganh-pho.json: ${sai.length} mã sai số cột (${sai.slice(0, 5).join(', ')})`);
    const can = [...new Set(ds.flatMap(d => d.nhom || []))], thieu = can.filter(k => !(f.ma || {})[k]);
    if (thieu.length > can.length * 0.2) loi.push(`assets/data/nganh-pho.json: thiếu ${thieu.length}/${can.length} mã của khối Thành phố (${thieu.slice(0, 8).join(', ')})`);
    else if (thieu.length) canh.push(`nganh-pho.json: thiếu ${thieu.length} mã của khối Thành phố (${thieu.slice(0, 8).join(', ')})`);
    for (const d of ds) if (!(d.nhom || []).some(k => (f.ma || {})[k])) loi.push(`assets/data/nganh-pho.json: không có mã nào của ngành ${d.ten}`);
    if (f.ngay < so.iso) canh.push(`nganh-pho.json phiên ${f.ngay} cũ hơn số dựng sẵn trong nganh.html (${so.iso})`);
    if ((Date.now() - Date.parse(f.ngay)) / 864e5 > 7) canh.push(`nganh-pho.json: số cũ, phiên ${f.ngay}`);
    // mục mt (môi trường quanh thành phố): thiếu thì trang về Biển xanh (chỉ cảnh báo); có thì phải đúng dạng và là môi trường khối biết vẽ.
    if (f.mt === undefined) canh.push('nganh-pho.json: không có mục mt (môi trường), khối Thành phố hiện Biển xanh');
    else {
      const MT = ['binh_thuong', 'hung_phan', 'mua_bao', 'chien_tranh', 'sa_mac', 'zombie', 'thue_quan'], js = fs.readFileSync(path.join(GOC, 'assets/nganh-pho.js'), 'utf8');
      if (!f.mt || !MT.includes(f.mt.ma)) loi.push(`assets/data/nganh-pho.json: mt.ma lạ (${f.mt && f.mt.ma})`);
      else if (f.mt.ma !== 'binh_thuong' && !new RegExp('\\b' + f.mt.ma + ":'").test(js)) loi.push(`assets/nganh-pho.js không có môi trường ${f.mt.ma}`);
      const fd = f.mt && f.mt.fed;
      if (fd && !(Number.isInteger(fd.n) && Math.abs(fd.n) <= 5 && typeof fd.ls === 'number')) loi.push('assets/data/nganh-pho.json: mt.fed sai dạng');
    }
  }
} catch (e) { loi.push('Khối Thành phố 18 ngành: không kiểm được (' + e.message + ')'); }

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
