// Kiểm khối "Nhịp bán tháo" trang Tín hiệu (assets/auth.js mục 6): bốn trạng thái, thu gọn khi bình thường, bấm mã mở biểu đồ,
// không tràn ngang ở 1366 và 375 px, nền sáng và tối. Giả lập phiên admin và số liệu, không có dữ liệu thật.
// Chạy từ thư mục gốc repo:  node tools/kiem-tra/nhip_ban_thao.js [thư mục lưu ảnh]   (cần Playwright như kiem_tra.js)
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert');
const { chromium } = require('playwright');
const ANH = process.argv[2];
const LOAI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const sv = http.createServer((q, r) => fs.readFile(path.join(process.cwd(), decodeURIComponent(q.url.split('?')[0])), (e, b) => {
  if (e) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': LOAI[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(b);
})).listen(0);
// 250 phiên giả: bình thường, một đoạn áp lực bán, một nhịp bán tháo rồi 15 phiên vừa hết; phiên cuối đổi theo ca kiểm
function duLieu(cuoi) {
  const a = [], d0 = new Date(Date.UTC(2026, 0, 5));
  for (let i = 0; i < 250; i++) {
    const d = new Date(d0.getTime() + i * 864e5), tt = i >= 100 && i < 104 ? 'CB' : i >= 104 && i < 110 ? 'BT' : i >= 110 && i < 125 ? 'HET' : 'BINH';
    a.push({ ngay: d.toISOString().slice(0, 10), tt, vni: 1500 + i, d1: -0.012, dd20: tt === 'BT' ? -0.09 : -0.02, r5: -0.03, rong: tt === 'BT' ? 0.1 : 0.55, g5: 0.04, san: 0.01, kl: 1.2, giam_lien: 2, them: null });
  }
  const c = a[249]; c.tt = cuoi;
  if (cuoi === 'BT') { a[248].tt = 'BT'; Object.assign(c, { dd20: -0.103, rong: 0.08, g5: 0.41, san: 0.22, d1: -0.045, kl: 2.3 }); }
  if (cuoi === 'HET' || cuoi === 'CB') a[245].tt = 'BT';   // áp lực bán khi còn trong 15 phiên sau bán tháo: vẫn hiện Áp lực bán, ghi thêm XA còn xét
  c.them = { khoe: ['AAA', 'BBB', 'CCC', 'DDD', 'EEE', 'FFF', 'GGG', 'HHH'].map((ma, i) => ({ ma, lai: 0.3 - i * 0.03, hon: 0.35 - i * 0.03 })),
    xa: cuoi === 'BINH' ? [] : [{ ma: 'HPG', tt: 'MUA', gia: 21500, ngay: c.ngay, cat: 20900 }, { ma: 'SSI', tt: 'DANG_GIU', gia: 30100, ngay: a[247].ngay, cat: 28800 }],
    so_phien_bt: cuoi === 'BT' ? 2 : 0, n: 104, bt: { so_lenh: 100, thang: 0.6, lai_tb: 0.04, xau_nhat: -0.2, so_nhip: 19, tu: 2012, kiem: { so_lenh: 80, thang: 0.6, lai_tb: 0.04, tu: 2022 } },
    nguong: { dd: -0.07, g5: 0.2, rong: 0.25, san: 0.3, cb_dd: -0.05, cb_rong: 0.2, het: 15 } };
  return a.reverse();
}
const KB = ['HPG', 'SSI', 'AAA'].map(ma => ({ ma, phuong_phap: 'XA', trang_thai: 'DANG_GIU', ngay: '2026-12-23', ngay_tin_hieu: '2026-12-10', gia: 20000, mua1: 19000, cat_loi1: 18000, them: { vt: { ngay_mua: '2026-12-10', gia_von: 19000, lai: 0.05 } }, vt: { ngay_mua: '2026-12-10', gia_von: 19000, lai: 0.05 } }));
const TEN = { BINH: 'Bình thường', CB: 'Áp lực bán', BT: 'Bán tháo', HET: 'Vừa hết bán tháo' };
(async () => {
  const b = await chromium.launch(), loi = [];
  try {
    for (const w of [1366, 375]) for (const che of ['light', 'dark']) for (const tt of ['BINH', 'CB', 'BT', 'HET']) {
      if (che === 'dark' && tt !== 'BT') continue;
      const p = await (await b.newContext({ viewport: { width: w, height: 800 }, isMobile: w < 768 })).newPage(), ten = x => `${w} px, ${che}, ${tt}: ${x}`;
      p.on('pageerror', e => loi.push(ten(e.message)));
      await p.route('**/*.supabase.co/**', r => {
        const u = r.request().url();
        r.fulfill({ json: u.includes('/auth/v1/user') ? { id: 'gia' } : u.includes('/members') ? [{ role: 'admin', email: 'gia@example.com' }] : u.includes('la_admin') ? true : u.includes('/nhip_ban_thao') ? duLieu(tt) : u.includes('/kich_ban') ? KB : [] });
      });
      await p.addInitScript(che => { localStorage.itcc_phien = JSON.stringify({ access_token: 'gia', refresh_token: 'gia', het_han: 4e9 }); localStorage.itcc_che_do = che; }, che);
      await p.goto(`http://localhost:${sv.address().port}/tin-hieu.html`); await p.waitForSelector('#th-nbt details'); await p.waitForTimeout(400);
      const s = await p.evaluate(() => { const k = document.querySelector('#th-nbt'), d = k.querySelector('details'); return { mo: d.open, nhan: k.querySelector('.nbt-nhan').textContent, tran: document.documentElement.scrollWidth - innerWidth,
        che: document.documentElement.getAttribute('data-theme'), truoc: !!(k.compareDocumentPosition(document.getElementById('th-viec')) & 4), cao: Math.round(k.getBoundingClientRect().height)}; });
      assert.strictEqual(s.che, che, ten('chế độ nền'));
      assert.strictEqual(s.nhan, TEN[tt], ten('nhãn trạng thái'));
      assert.strictEqual(s.mo, tt !== 'BINH', ten('bình thường thì thu gọn, còn lại mở'));
      assert.ok(s.truoc, ten('khối phải đứng trước Việc hôm nay'));
      assert.ok(s.tran <= 0, ten('tràn ngang ' + s.tran + ' px'));
      if (tt === 'BINH') assert.ok(s.cao <= (w < 768 ? 150 : 70), ten('khi thu gọn phải gọn, cao ' + s.cao));
      else {
        assert.strictEqual(await p.locator('.nbt-thang li.on').count(), 1, ten('đúng một bậc đang sáng'));
        assert.strictEqual((await p.locator('.nbt-thang li.on b').textContent()), TEN[tt], ten('bậc đang sáng'));
        if (tt === 'CB') assert.ok(/XA vẫn xét tín hiệu/.test(await p.locator('.nbt-thang li.on').textContent()), ten('áp lực bán sau bán tháo phải ghi XA còn xét'));
        assert.strictEqual(await p.locator('.nbt-dai i').count(), 250, ten('dải lịch sử 250 phiên'));
        assert.ok(/không phải khuyến nghị đầu tư/.test(await p.locator('.nbt-ghi').textContent()), ten('thiếu câu không phải khuyến nghị'));
        assert.ok(/Ít mẫu/.test(await p.locator('.nbt-ghi').textContent()), ten('thiếu cảnh báo ít mẫu'));
        const tranTrong = await p.evaluate(() => [...document.querySelectorAll('#th-nbt *')].filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'hidden' && e.clientWidth > 0 && !/^(I|B|SPAN|SMALL)$/.test(e.tagName)).map(e => e.className || e.tagName));
        assert.deepStrictEqual(tranTrong, [], ten('phần tử tràn trong khối'));
      }
      if (ANH) await p.locator('#th-nbt').screenshot({ path: path.join(ANH, `nbt-${w}-${che}-${tt}.png`) });
      if (tt === 'BT' && che === 'light') {
        await p.waitForFunction(() => window.ITCC_KB && ITCC_KB.chonMa); await p.click('#th-nbt button[data-ma="HPG"]'); await p.waitForTimeout(600);
        const h = await p.evaluate(() => ({ tab: document.getElementById('th-p2').hidden, hash: location.hash }));
        assert.ok(!h.tab && /ma=HPG&pp=XA/.test(h.hash), ten('bấm mã phải mở tab Biểu đồ đúng mã, phương pháp: ' + JSON.stringify(h)));
      }
      await p.context().close();
    }
    // chưa có bảng / lỗi: khối ẩn, trang không lỗi
    const p = await (await b.newContext({ viewport: { width: 1366, height: 800 } })).newPage(); p.on('pageerror', e => loi.push('lỗi bảng: ' + e.message));
    await p.route('**/*.supabase.co/**', r => { const u = r.request().url(); if (u.includes('/nhip_ban_thao')) return r.fulfill({ status: 404, json: { message: 'khong co bang' } });
      r.fulfill({ json: u.includes('/auth/v1/user') ? { id: 'gia' } : u.includes('/members') ? [{ role: 'admin', email: 'gia@example.com' }] : u.includes('la_admin') ? true : [] }); });
    await p.addInitScript(() => { localStorage.itcc_phien = JSON.stringify({ access_token: 'gia', refresh_token: 'gia', het_han: 4e9 }); });
    await p.goto(`http://localhost:${sv.address().port}/tin-hieu.html`); await p.waitForSelector('#th-viec'); await p.waitForTimeout(800);
    assert.ok(await p.evaluate(() => document.getElementById('th-nbt').hidden), 'chưa có dữ liệu thì khối phải ẩn');
  } catch (e) { loi.push(e.message); }
  await b.close(); sv.close();
  if (loi.length) { console.error(loi.join('\n')); process.exit(1); }
  console.log('nhip_ban_thao: đạt');
})();
