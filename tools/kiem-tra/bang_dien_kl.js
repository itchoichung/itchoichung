// Kiểm tra dấu "khối lượng đột biến" trên Bảng điện (assets/loc-ma.js) với giờ và số liệu giả lập.
// Chạy từ thư mục gốc repo:  node tools/kiem-tra/bang_dien_kl.js   (cần Playwright như kiem_tra.js)
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert');
const { chromium } = require('playwright');
const LOAI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const sv = http.createServer((q, r) => fs.readFile(path.join(process.cwd(), decodeURIComponent(q.url.split('?')[0])), (e, b) => {
  if (e) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': LOAI[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(b);
})).listen(0);

// Số cuối ngày: thứ Sáu 04/12/2026. HPG 1.000.000 cp, phiên trước đó 900.000 cp (vượt 100%); SSI phiên trước 2.000.000 (không vượt).
const COT = ['ma', 'nganh', 'gia', 'pct', 'gt', 'vh', 'kl', 'kl_truoc'];
const eod = (hpg, hpgT) => ({ asof: '04/12/2026', cot: COT, vn30: { ma: ['HPG', 'SSI', 'VCB'] }, ma: [
  ['HPG', '', 20000, 1, 20, 100, hpg, hpgT], ['SSI', '', 30000, -1, 30, 100, 1000000, 2000000], ['VCB', '', 60000, 0, 60, 100, 1000000, 1000000]] });
const EOD = eod(1000000, 900000);
// Phiên thứ Hai 07/12 (sau cuối tuần): khối lượng lũy kế lúc `luc`
const phien = (luc, hpg, tc) => [['HPG', 20000, hpg], ['SSI', 30000, 100000], ['VCB', 60000, 100000]].map(a => ({
  ma: a[0], phien: '2026-12-07', tham_chieu: tc || a[1], gia: a[1], pct: 0.5, kl: a[2], gt: 1, cap_nhat: '2026-12-07T' + luc + ':00+07:00' }));
const T = [   // tên, giờ người xem, số cuối ngày, số trong phiên, các mã phải có dấu
  ['sáng, 51%', '2026-12-07T10:30', EOD, phien('10:30', 510000), ['HPG']],
  ['sáng, đúng 50%', '2026-12-07T10:30', EOD, phien('10:30', 500000), []],
  ['nghỉ trưa, 60%', '2026-12-07T12:10', EOD, phien('11:30', 600000), ['HPG']],
  ['số lúc 11:30, xem lúc 13:05', '2026-12-07T13:05', EOD, phien('11:30', 600000), ['HPG']],
  ['chiều, 60%', '2026-12-07T13:10', EOD, phien('13:00', 600000), []],
  ['chiều, đúng 100%', '2026-12-07T14:30', EOD, phien('14:30', 1000000), []],
  ['chiều, 101%', '2026-12-07T14:30', EOD, phien('14:30', 1010000), ['HPG']],
  ['phiên trước bằng 0', '2026-12-07T10:30', eod(0, 900000), phien('10:30', 510000), []],
  ['thiếu khối lượng phiên trước', '2026-12-07T10:30', eod(null, null), phien('10:30', 510000), []],
  ['thiếu khối lượng hôm nay', '2026-12-07T10:30', EOD, phien('10:30', null), []],
  ['số cuối ngày trễ một phiên (tham chiếu không khớp)', '2026-12-07T10:30', EOD, phien('10:30', 510000, 12345), []],
  ['ngoài giờ, chủ nhật: giữ kết quả phiên cuối', '2026-12-06T10:00', EOD, [], ['HPG']],
  ['tối, chưa có số cuối ngày mới', '2026-12-07T17:00', EOD, phien('15:10', 1010000), ['HPG']],
  ['sáng sớm, số trong phiên cũ trùng số cuối ngày', '2026-12-05T08:00', EOD, phien('11:00', 1).map(x => ({ ...x, phien: '2026-12-04' })), ['HPG']],
  ['số cuối ngày bản cũ chưa có cột kl', '2026-12-06T10:00', { ...EOD, cot: COT.slice(0, 6), ma: EOD.ma.map(a => a.slice(0, 6)) }, [], []],
];
(async () => {
  const b = await chromium.launch(), loi = [];
  await Promise.all(T.map(async ([ten, gio, tc, song, mong]) => {
    const p = await (await b.newContext({ viewport: { width: 1366, height: 768 } })).newPage(); p.on('pageerror', e => loi.push(ten + ': ' + e.message));
    await p.clock.setFixedTime(new Date(gio + ':00+07:00'));
    await p.route('**/assets/data/trang-chu.json*', r => r.fulfill({ json: tc }));
    await p.route('**/*.supabase.co/**', r => r.fulfill({ json: r.request().url().includes('/gia_khach') ? song : [] }));
    const xong = p.waitForResponse(r => r.url().includes('/gia_khach'));
    await p.goto(`http://localhost:${sv.address().port}/co-phieu.html`); await xong; await p.waitForTimeout(300);
    const co = await p.$$eval('[data-id=vn30] td.kl', a => a.map(e => e.firstChild.textContent));
    try { assert.deepStrictEqual(co, mong); } catch (e) { loi.push(`${ten}: có dấu [${co}], phải là [${mong}]`); }
  }));
  await b.close(); sv.close();
  if (loi.length) { console.error(loi.join('\n')); process.exit(1); }
  console.log(`Dấu khối lượng: ${T.length} tình huống đều đúng.`);
})();
