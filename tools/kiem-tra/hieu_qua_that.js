// Kiểm khối Hiệu quả trang Tín hiệu (assets/tin-hieu.js): cột Thực tế chỉ tính sổ lệnh thật, cột Mô phỏng tính lenh_dong.
// Giả lập phiên admin và số liệu, không có dữ liệu thật. Chạy từ thư mục gốc repo:  node tools/kiem-tra/hieu_qua_that.js [thư mục lưu ảnh]
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert');
const { chromium } = require('playwright');
const LOAI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const sv = http.createServer((q, r) => fs.readFile(path.join(process.cwd(), decodeURIComponent(q.url.split('?')[0])), (e, b) => {
  if (e) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': LOAI[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(b);
})).listen(0);
const L = (ma, phuong_phap, i, lai, ly_do) => ({ ma, phuong_phap, ngay_mua: '2026-12-' + String(1 + i).padStart(2, '0'), ngay_ban: '2026-12-' + String(10 + i).padStart(2, '0'), gia_von: 10000, gia_ban: Math.round(10000 * (1 + lai)), lai, ly_do: ly_do || 'Tín hiệu bán', so_phien: 5, theo_doi: true });
const MP = [...Array(14)].map((_, i) => L('HPG', 'PPA', i, i % 2 ? 0.05 : -0.02)).concat([L('FPT', 'PPB', 0, 0.03), L('VCB', 'PPC', 0, 0.01)])
  .map((r, i) => i ? r : { ...r, ngay_mua: '2025-06-24' });
const THAT = [...Array(12)].map((_, i) => L('HPG', 'PPA', i, i % 3 ? 0.04 : -0.03, i === 0 ? 'Đổi luật' : i === 1 ? 'Ra khỏi phạm vi (giá thấp)' : ''))   // PPA: đủ lệnh, có lệnh đóng cưỡng bức
  .concat([L('FPT', 'PPB', 0, 0.02), L('FPT', 'PPB', 1, -0.01)]);   // PPB: ít lệnh; PPC: chưa có lệnh thật
// Xếp hạng phương pháp: ket_qua.xh do máy nhà tính, web chỉ đọc (số giả)
const XH = (hang, de_xuat, them) => ({ hang, de_xuat, ly_do: 'lý do ' + de_xuat, nguon: 'mo_phong', n: 40, lai: 0.01, n6: 14, thang6: 0.5, lai6: 0.0415, ...them });
const BTD = (ten, xh) => ({ ten, ket_qua: { dong: [{ ten: 'Bản đang chạy', so_lenh: 100, thang: 0.4, lai_tb: 0.05 }], xh } });
const BT = [BTD('Hồi sau 3 phiên giảm (đang chạy thử)', XH(5, 'DUNG', { thu_tu: '2025-01-01', han: '2025-04-02' })),   // đã dừng 31/12/2026: không có dòng, không tính vào câu tổng
  BTD('Tăng trưởng', XH(3, 'XUONG', { n6: 2 })), BTD('Giao cắt MA20 / MA50', XH(4, 'DUNG', { thu_tu: '2025-01-01', han: '2025-04-02' })),
  BTD('Supertrend + ngành (đang chạy thử)', XH(1, 'LEN', { thu_tu: '2026-12-10', han: '2099-03-11' })), BTD('Bot 3 lớp (chỉ lớp Uptrend)', XH(2, 'GIU'))];
(async () => {
  const b = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] }), loi = [], anh = process.argv[2];
  try {
    for (const w of [1366, 375]) {
      const p = await (await b.newContext({ viewport: { width: w, height: 800 }, isMobile: w < 768 })).newPage(); p.on('pageerror', e => loi.push(w + ': ' + e.message));
      await p.route('**/*.supabase.co/**', r => {
        const u = r.request().url();
        r.fulfill({ json: u.includes('/auth/v1/user') ? { id: 'gia' } : u.includes('/members') ? [{ role: 'admin', email: 'gia@example.com' }] : u.includes('la_admin') ? true
          : u.includes('/lenh_dong') ? MP : u.includes('/lenh_that') ? THAT : /\/backtest\?/.test(u) ? BT : [] });
      });
      await p.addInitScript(() => { localStorage.itcc_phien = JSON.stringify({ access_token: 'gia', refresh_token: 'gia', het_han: Date.now() / 1000 + 3600 }); });
      await p.goto(`http://localhost:${sv.address().port}/tin-hieu.html#hieu-qua`); await p.waitForSelector('tr[data-hq="PPA"]'); await p.waitForSelector('tr[data-hq="BOT"]');
      // lọc nhóm: mặc định Chính, câu tổng vẫn đếm mọi phương pháp; Chạy thử có ST và GCMA (hạ xuống 31/12/2026, tên dòng backtest không có chữ chạy thử)
      const nhom = () => p.$$eval('tr[data-hq]', a => a.map(e => e.getAttribute('data-hq')).sort().join());
      assert.strictEqual(await p.getAttribute('[data-hqn="0"]', 'aria-pressed'), 'true', 'mặc định phải là nhóm Chính'); assert.ok(!/ST|GCMA|P3/.test(await nhom()), 'nhóm Chính lẫn phương pháp chạy thử: ' + await nhom());
      assert.ok(/1 phương pháp xét xuống hạng · 1 xét lên hạng · 1 xét dừng · 1 quá hạn thử/.test(await p.$eval('.hq-tom', e => e.textContent)), 'câu tổng ở nhóm Chính phải đếm mọi phương pháp');
      await p.click('[data-hqn="1"]'); assert.strictEqual(await nhom(), 'GCMA,ST', 'nhóm Chạy thử'); await p.click('[data-hqn="ALL"]');
      await p.waitForFunction(() => !/Đang tải/.test(document.getElementById('ls-box').textContent));
      const o = k => p.$eval(`tr[data-hq="${k}"]`, e => e.children[7].textContent.replace(/\s+/g, ' '));
      const a = await o('PPA'), bb = await o('PPB'), c = await o('PPC');
      assert.ok(/^12 lệnh · thắng 67% · \+1,7%\/lệnh/.test(a) && !/ít lệnh/.test(a), 'PPA: ' + a);
      assert.ok(/trong đó 1 lệnh đóng vì đổi luật, 1 lệnh ra khỏi phạm vi/.test(a), 'PPA đếm riêng: ' + a);
      assert.ok(/^2 lệnh · thắng 50% · \+0,5%\/lệnh ít lệnh/.test(bb), 'PPB: ' + bb);
      assert.strictEqual(c, 'Chưa có lệnh thật');
      assert.ok(await p.$eval('tr[data-hq="PPB"] td:nth-child(8) span', e => !e.style.color), 'ít lệnh mà vẫn tô xanh đỏ');
      const dau = await p.$eval('#ls-box thead', e => e.textContent);
      assert.ok(/Mô phỏng từ 06\/2025/.test(dau) && /Tín hiệu đã phát thật/.test(dau), 'tiêu đề cột: ' + dau);
      assert.strictEqual(await p.$eval('tr[data-hq="PPA"]', e => e.children[4].textContent), '14', 'cột Mô phỏng phải đếm lenh_dong');
      // xếp hạng: dòng theo hạng (phương pháp chưa có hạng xếp sau), tóm tắt, hạn thử, cột 6 tháng, nhãn đề xuất
      await p.waitForSelector('tr[data-hq="ST"]', { state: 'attached' });
      const thuTu = await p.$$eval('tr[data-hq]', a => a.map(e => e.getAttribute('data-hq')));
      assert.deepStrictEqual(thuTu.slice(0, 4), ['ST', 'BOT', 'TANG', 'GCMA'], 'thứ tự theo hạng: ' + thuTu);
      const hop = await p.$eval('#ls-box', e => e.textContent.replace(/\s+/g, ' '));
      assert.ok(/1 phương pháp xét xuống hạng · 1 xét lên hạng · 1 xét dừng · 1 quá hạn thử/.test(hop), 'dòng tóm tắt');
      const st = await p.$eval('tr[data-hq="ST"]', e => [...e.children].map(c => c.textContent.replace(/\s+/g, ' ')));
      assert.ok(/^▸ 1\. Supertrend/.test(st[0]) && /Thử từ 10\/12\/2026 · còn \d+ ngày/.test(st[0]), 'ô tên ST: ' + st[0]);
      assert.strictEqual(st[8], '14 lệnh · thắng 50% · +4,2%/lệnh'); assert.ok(/Xét lên hạng/.test(st[0]), 'nhãn đề xuất dưới tên');
      assert.strictEqual(await p.$eval('tr[data-hq="TANG"]', e => e.children[8].textContent), 'ít lệnh (2)');
      assert.ok(/Quá hạn \d+ ngày/.test(await p.$eval('tr[data-hq="GCMA"] td', e => e.textContent)), 'GCMA quá hạn');
      assert.strictEqual(await p.$eval('tr[data-hq="TANG"] .hq-nhan span', e => e.title), 'lý do XUONG');
      const hien = s => p.$eval(s, e => getComputedStyle(e).display !== 'none');   // 375 px: ẩn Backtest
      assert.strictEqual(await hien('tr[data-hq="ST"] td.hq-bt'), w > 600);
      await p.$eval('tr[data-hq="PPA"]', e => e.click());
      assert.ok(await p.isVisible('.hq-mo'), 'bấm dòng phải mở danh sách lệnh');
      const mo = await p.$eval('#ls-box', e => e.textContent);
      assert.ok(mo.indexOf('Lệnh thật (12 lệnh, đếm từ 23/12/2026)') > 0 && mo.indexOf('Lệnh thật (12') < mo.indexOf('Mô phỏng lại (14 lệnh'), 'danh sách lệnh hai nhóm, lệnh thật trước');
      assert.strictEqual(await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0, `tràn ngang ở ${w} px`);
      if (anh) await (await p.$('#ls-box')).screenshot({ path: path.join(anh, `hieu-qua-${w}.png`) });
      await p.close();
    }
  } catch (e) { loi.push(e.message); }
  await b.close(); sv.close();
  if (loi.length) { console.error(loi.join('\n')); process.exit(1); }
  console.log('Hiệu quả: xếp theo hạng, cột 6 tháng và Đề xuất, hạn thử, tóm tắt; cột Thực tế chỉ tính lệnh thật, nhãn ít lệnh, đếm riêng đổi luật, hai nhóm lệnh, 375 và 1366 px không tràn.');
})();
