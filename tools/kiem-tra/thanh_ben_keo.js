// Kiểm tra kéo bề rộng ngăn thanh bên (assets/thanh-ben.js, .css): giới hạn, giá trị lưu hỏng, bàn phím, nhớ sau khi tải lại.
// Chạy từ thư mục gốc repo:  node tools/kiem-tra/thanh_ben_keo.js   (cần Playwright như kiem_tra.js)
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert');
const { chromium } = require('playwright');
const LOAI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const sv = http.createServer((q, r) => fs.readFile(path.join(process.cwd(), decodeURIComponent(q.url.split('?')[0])), (e, b) => {
  if (e) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': LOAI[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(b);
})).listen(0);
const T = [   // bề ngang màn hình, giá trị `rong` đã lưu, bề rộng ngăn phải có
  [1366, undefined, 300], [1366, 420, 420], [1366, 100, 260], [1366, 5000, 546], [1920, 5000, 600], [1024, 5000, 364], [768, 5000, 300],
  [1366, 'hỏng', 300], [1366, null, 300], [1366, -50, 300], [1366, { a: 1 }, 300], [375, 5000, 375],
];
(async () => {
  const b = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] }), loi = [];
  const mo = async (w, luu) => {
    const p = await (await b.newContext({ viewport: { width: w, height: 768 }, isMobile: w < 768 })).newPage(); p.on('pageerror', e => loi.push(w + ': ' + e.message));
    await p.route('**/*.supabase.co/**', r => r.fulfill({ json: [] }));
    await p.addInitScript(o => { if (!localStorage.itcc_thanh_ben) localStorage.itcc_thanh_ben = JSON.stringify(o); }, { mo: true, ngan: 'wl', rong: luu });
    await p.goto(`http://localhost:${sv.address().port}/gioi-thieu.html`); await p.waitForSelector('.tb-ngan'); return p;
  };
  const rong = p => p.$eval('.tb-ngan', e => e.offsetWidth);
  await Promise.all(T.map(async ([w, luu, mong]) => {
    const p = await mo(w, luu), r = await rong(p), le = await p.evaluate(() => parseFloat(getComputedStyle(document.body).paddingRight));
    if (r !== mong) loi.push(`màn ${w}, lưu ${JSON.stringify(luu)}: ngăn ${r}, phải là ${mong}`);
    if (w >= 768 && Math.abs(le - r - 40) > 1) loi.push(`màn ${w}, lưu ${JSON.stringify(luu)}: lề trang ${le} không khớp ngăn ${r}`);
    if (w < 768 && await p.isVisible('.tb-tay')) loi.push('điện thoại vẫn hiện tay kéo');
  }));
  const vach = p => p.$eval('.tb-tay', e => ['::before', '::after'].filter(x => getComputedStyle(e, x).content !== 'none').length);
  const p = await mo(1366), keo = async dx => {
    const k = await p.locator('.tb-tay').boundingBox(), x = k.x + k.width / 2;
    await p.mouse.move(x, 300); await p.mouse.down(); await p.mouse.move(x + dx / 2, 320); await p.mouse.move(x + dx, 340);
    if (await vach(p)) loi.push('hiện vạch ở mép khi kéo bằng chuột'); await p.mouse.up();
  };
  try {
    await keo(-120); assert.strictEqual(await rong(p), 420, 'kéo chuột 120 px');
    assert.strictEqual(await p.evaluate(() => String(getSelection())), '', 'kéo làm bôi đen chữ');
    await p.focus('.tb-dong'); await p.keyboard.press('Shift+Tab'); assert.strictEqual(await vach(p), 1, 'bàn phím phải thấy viền tiêu điểm'); await p.keyboard.press('ArrowLeft'); assert.strictEqual(await rong(p), 440, 'phím ←');
    await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); assert.strictEqual(await rong(p), 400, 'phím →');
    assert.strictEqual(await p.getAttribute('.tb-tay', 'aria-valuenow'), '400', 'aria-valuenow');
    await p.reload(); await p.waitForSelector('.tb-ngan'); assert.strictEqual(await rong(p), 400, 'tải lại trang');
    await keo(-900); assert.strictEqual(await rong(p), 546, 'kéo quá mức lớn nhất');
    await keo(900); assert.strictEqual(await rong(p), 260, 'kéo quá mức nhỏ nhất');
    // ngăn có link: ngăn rộng ra thì link nằm dưới điểm bấm, trình duyệt không được chuyển sang kéo link
    await p.click('.tb-ic[data-ngan=sk]'); const l = await p.locator('.tb-tin-t').first().boundingBox(), k = await p.locator('.tb-tay').boundingBox(), x = k.x + k.width / 2, y = l.y + 8;
    await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x - 160, y, { steps: 6 }); await p.mouse.up();
    assert.strictEqual(await rong(p), 420, 'kéo ở ngăn có link');
    // mức nhỏ nhất: không ngăn nào của trang mã tràn ngang, kể cả khi % biến động dài
    await p.goto(`http://localhost:${sv.address().port}/hpg.html`);
    for (const n of ['tt', 'sk', 'wl']) {
      await p.click(`.tb-ic[data-ngan=${n}]`); if (n === 'tt') await p.waitForSelector('.tt-ky b');
      const thua = await p.evaluate(n => {
        document.documentElement.style.setProperty('--tb-keo', '260px'); document.querySelectorAll('.tb-ngan .tt-ky b').forEach(b => { b.textContent = '+115,3%'; });
        const e = document.querySelector(`[data-than=${n}]`); return e.scrollWidth - e.clientWidth;
      }, n);
      assert.strictEqual(thua, 0, `ngăn ${n} tràn ngang ở 260 px`);
    }
    // ngăn Tín hiệu (chỉ admin): giả lập phiên, quyền (thanh bên lấy vai trò từ auth.js: bảng members) và số liệu, không có dữ liệu thật
    const q = await (await b.newContext({ viewport: { width: 1366, height: 768 } })).newPage(); q.on('pageerror', e => loi.push('tín hiệu: ' + e.message));
    const KB = ['HPG', 'VCB', 'FPT'].flatMap(ma => ['PPA', 'PPB', 'PPCD', 'PPDD'].map(phuong_phap => ({ ma, phuong_phap, trang_thai: 'GIU', ngay: '2026-12-01', ngay_tin_hieu: '2026-12-01', vt: { ngay_mua: '2026-12-01', gia_von: 1, lai: 1.282 } })));
    await q.route('**/assets/data/trang-chu.json*', r => r.fulfill({ json: { asof: '23/12/2026', nganh: [], ma: [] } }));
    await q.route('**/*.supabase.co/**', r => { const u = r.request().url(); r.fulfill({ json: u.includes('/auth/v1/user') ? { id: 'gia' } : u.includes('/members') ? [{ role: 'admin', email: 'gia@example.com' }] : u.includes('la_admin') ? true : u.includes('/kich_ban') ? KB : [] }); });
    await q.addInitScript(() => { localStorage.itcc_phien = JSON.stringify({ access_token: 'gia', refresh_token: 'gia', het_han: 4e9 }); localStorage.itcc_thanh_ben = JSON.stringify({ mo: true, ngan: 'wl', rong: 260 }); });
    await q.goto(`http://localhost:${sv.address().port}/gioi-thieu.html`); await q.click('.tb-ic[data-ngan=th]'); await q.waitForSelector('.tb-bang tr.dau');
    assert.strictEqual(await q.$eval('[data-than=th]', e => e.scrollWidth - e.clientWidth), 0, 'ngăn Tín hiệu tràn ngang ở 260 px');
  } catch (e) { loi.push(e.message); }
  await b.close(); sv.close();
  if (loi.length) { console.error(loi.join('\n')); process.exit(1); }
  console.log(`Kéo ngăn thanh bên: ${T.length} mức bề rộng, chuột, bàn phím, tải lại đều đúng.`);
})();
