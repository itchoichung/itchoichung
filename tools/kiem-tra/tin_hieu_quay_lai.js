// Kiểm nút Quay lại / Tiến tới của trình duyệt trên trang Tín hiệu (assets/tin-hieu.js): bấm mã ở Theo dõi, Danh mục khách sang tab Biểu đồ,
// Quay lại về đúng chỗ đang đọc. Giả lập phiên admin và số liệu, không có dữ liệu thật.
// Chạy từ thư mục gốc repo:  node tools/kiem-tra/tin_hieu_quay_lai.js   (cần Playwright như kiem_tra.js)
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert');
const { chromium } = require('playwright');
const LOAI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const sv = http.createServer((q, r) => fs.readFile(path.join(process.cwd(), decodeURIComponent(q.url.split('?')[0])), (e, b) => {
  if (e) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': LOAI[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(b);
})).listen(0);
const MA = ['HPG', 'VCB', 'FPT', 'SSI', 'MBB', 'VND', 'HCM', 'ACB', 'TCB', 'CTG', 'BID', 'MWG', 'GAS', 'VNM', 'STB'];
const KB = MA.map(ma => ({ ma, phuong_phap: 'BOT', trang_thai: 'DANG_GIU', ngay: '2026-12-23', ngay_tin_hieu: '2026-12-10', gia: 20000, mua1: 19000, cat_loi1: 18000, them: { vt: { ngay_mua: '2026-12-10', gia_von: 19000, lai: 0.05 } }, vt: { ngay_mua: '2026-12-10', gia_von: 19000, lai: 0.05 } }));
const DK = MA.map((ma, i) => ({ ma, thu_tu: i, ngay: '2026-12-23', gia: 20000, pct: 0.01, rui_ro: 18000, vung_duoi: 19000, vung_tren: 21000, muc_tieu: 25000, sk: [], sk_ngay: null }));
(async () => {
  const b = await chromium.launch(), loi = [];
  try {
    await Promise.all([1366, 375].map(async w => {
      const p = await (await b.newContext({ viewport: { width: w, height: 700 }, isMobile: w < 768 })).newPage(); p.on('pageerror', e => loi.push(w + ': ' + e.message));
      await p.route('**/*.supabase.co/**', r => {
        const u = r.request().url();
        r.fulfill({ json: u.includes('/auth/v1/user') ? { id: 'gia' } : u.includes('/members') ? [{ role: 'admin', email: 'gia@example.com' }] : u.includes('la_admin') ? true
          : u.includes('/danh_muc_khach') ? DK : u.includes('/kich_ban') ? KB : [] });
      });
      await p.addInitScript(() => { localStorage.itcc_phien = JSON.stringify({ access_token: 'gia', refresh_token: 'gia', het_han: 4e9 }); });
      await p.goto(`http://localhost:${sv.address().port}/gioi-thieu.html`); await p.goto(`http://localhost:${sv.address().port}/tin-hieu.html#khach`);
      await p.waitForSelector('#dk-box tr[data-ma="STB"]'); await p.waitForFunction(() => window.ITCC_KB && ITCC_KB.chonMa); await p.waitForTimeout(500);
      const tt = () => p.evaluate(() => ({ tab: [...document.querySelectorAll('.th-p')].filter(e => !e.hidden).map(e => e.id.slice(4)).join('+'), hash: location.hash.slice(1).split('&k=')[0], y: Math.round(pageYOffset), dai: history.length, ma: document.querySelector('.kb-tim').value }));
      const lui = async d => { await p.evaluate(d => history.go(d), d); await p.waitForTimeout(700); return tt(); };
      const bam = async ma => { await p.click(`#dk-box tr[data-ma="${ma}"] b`); await p.waitForTimeout(900); return tt(); };
      const ten = x => `${w} px: ${x}`;
      // đầu trang phải đứng yên: từng cao thêm mãi vì --cao-dau vừa là chiều cao đo được vừa là chiều cao tối thiểu (24/12/2026)
      const cao = () => p.evaluate(() => document.querySelector('[role=banner]').offsetHeight), c0 = await cao(); await p.waitForTimeout(500);
      assert.strictEqual(await cao(), c0, ten('đầu trang cao dần'));

      await p.locator('#dk-box tr[data-ma="MWG"]').evaluate(e => scrollTo(0, e.getBoundingClientRect().top + pageYOffset - 300)); await p.waitForTimeout(100);
      const dau = await tt(); assert.ok(dau.tab === 'khach' && dau.y > 100, ten('phải đang ở Danh mục khách, đã cuộn xuống: ' + JSON.stringify(dau)));
      let s = await bam('MWG'); assert.ok(s.tab === 'bieu-do' && s.ma === 'MWG' && s.hash === 'bieu-do&ma=MWG&pp=BOT', ten('bấm MWG: ' + JSON.stringify(s)));
      assert.strictEqual(s.dai, dau.dai + 1, ten('bấm mã phải thêm đúng một mục lịch sử'));
      const y1 = s.y;
      await p.evaluate(() => { ITCC_KB.chonMa('VCB', 'BOT'); ITCC_KB.chonMa('FPT', 'BOT'); }); await p.waitForTimeout(900);
      s = await tt(); assert.ok(s.dai === dau.dai + 1 && s.ma === 'FPT', ten('đổi mã trong tab Biểu đồ không được thêm lịch sử: ' + JSON.stringify(s)));
      s = await lui(-1); assert.ok(s.tab === 'khach' && Math.abs(s.y - dau.y) <= 2, ten(`Quay lại phải về Danh mục khách ở ${dau.y}: ` + JSON.stringify(s)));
      assert.ok(await p.isVisible('#dk-box tr[data-ma="MWG"]'), ten('Danh mục khách phải hiện'));
      s = await lui(1); assert.ok(s.tab === 'bieu-do' && s.ma === 'FPT' && Math.abs(s.y - y1) <= 60, ten(`Tiến tới phải sang biểu đồ FPT gần ${y1}: ` + JSON.stringify(s)));
      // hai lượt biểu đồ khác mã: lùi về lượt trước phải đổi lại đúng mã
      await p.click('#tab-td'); await p.waitForTimeout(200); await bam('HPG');
      s = await lui(-1); assert.strictEqual(s.tab, 'khach', ten('lùi 1'));
      s = await lui(-1); assert.ok(s.tab === 'bieu-do' && s.ma === 'FPT', ten('lùi 2 phải là biểu đồ FPT: ' + JSON.stringify(s)));
      s = await lui(-1); assert.ok(s.tab === 'khach' && Math.abs(s.y - dau.y) <= 2, ten('lùi 3 về Danh mục khách: ' + JSON.stringify(s)));
      await p.goBack(); assert.ok(/gioi-thieu/.test(p.url()), ten('lùi nữa phải rời trang'));
      // bấm khi biểu đồ chưa nạp: vẫn đúng một mục, đúng mã
      await p.route('**/kich-ban.js*', async r => { await new Promise(k => setTimeout(k, 1500)); await r.continue(); });
      await p.goto(`http://localhost:${sv.address().port}/tin-hieu.html#khach`); await p.waitForSelector('#dk-box tr[data-ma="SSI"]'); const n = (await p.evaluate(() => history.length));
      await p.click('#dk-box tr[data-ma="SSI"] b'); await p.waitForFunction(() => window.ITCC_KB && ITCC_KB.chonMa); await p.waitForTimeout(500);
      s = await tt(); assert.ok(s.tab === 'bieu-do' && s.ma === 'SSI' && s.dai === n + 1, ten('bấm khi biểu đồ chưa nạp: ' + JSON.stringify(s)));
      s = await lui(-1); assert.strictEqual(s.tab, 'khach', ten('Quay lại sau khi bấm sớm'));
    }));
  } catch (e) { loi.push(e.message); }
  await b.close(); sv.close();
  if (loi.length) { console.error(loi.join('\n')); process.exit(1); }
  console.log('Trang Tín hiệu: Quay lại, Tiến tới giữa Danh mục khách và biểu đồ đúng tab, đúng mã, đúng chỗ (375 và 1366 px).');
})();
