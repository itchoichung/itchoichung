// Kiểm "tỷ trọng gợi ý" ở cột Mua mới trang Tín hiệu (assets/tin-hieu.js, dongMua): mã có them.ty_trong hiện "· N% vốn", mã thiếu thì không hiện,
// khung Theo dõi, Chạy thử chỉ hiện cho XA, không tràn ngang ở 1366 và 375 px. Giả lập phiên admin và số liệu, không có dữ liệu thật.
// Chạy từ thư mục gốc repo:  node tools/kiem-tra/ty_trong_goi_y.js [thư mục lưu ảnh]   (cần Playwright như kiem_tra.js)
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert');
const { chromium } = require('playwright');
const ANH = process.argv[2];
const LOAI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const sv = http.createServer((q, r) => fs.readFile(path.join(process.cwd(), decodeURIComponent(q.url.split('?')[0])), (e, b) => {
  if (e) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': LOAI[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(b);
})).listen(0);
const N = '2026-12-24', d = (ma, pp, tyt, tt) => ({ ma, phuong_phap: pp, trang_thai: tt || 'MUA', vt: null, lb: null, tre: null, tyt, cat_loi1: 20000, gia: 25000, ngay: N, ngay_tin_hieu: N });
const KB = [
  d('HPG', 'TANG', { pt: 12, atr: 2.6 }), d('HPG', 'MR', { pt: 12, atr: 2.6 }),   // hai phương pháp chính: vẫn một tỷ trọng
  d('SSI', 'TANG', null),                                                            // dữ liệu cũ, thiếu ty_trong: không hiện
  d('VNM', 'BOT', { pt: 15, atr: 1.8 }),
  d('DIG', 'TANG', { pt: 5, atr: 7.1 }),
  d('FPT', 'RSI', null), d('FPT', 'TANG', { pt: 9, atr: 3.4 }, 'SAP_MUA'),         // chỉ phương pháp tham khảo báo mua: không hiện dù mã có số
  d('NVL', 'XA', { pt: 5, toi_da: 4 }), d('PDR', 'R2', null), d('GEX', 'SW', { pt: 9, atr: 3.4 }), d('QCG', 'P3', null),   // SW đã hạ xuống chạy thử, P3 đã dừng (không hiện)
                                          // khối Chạy thử: chỉ XA có gợi ý
];
(async () => {
  const b = await chromium.launch(), loi = [];
  try {
    for (const w of [1366, 375]) {
      const p = await (await b.newContext({ viewport: { width: w, height: 900 }, isMobile: w < 768 })).newPage(), ten = x => `${w} px: ${x}`;
      p.on('pageerror', e => loi.push(ten(e.message)));
      await p.route('**/*.supabase.co/**', r => {
        const u = decodeURIComponent(r.request().url());
        r.fulfill({ json: u.includes('/auth/v1/user') ? { id: 'gia' } : u.includes('/members') ? [{ role: 'admin', email: 'gia@example.com' }] : u.includes('la_admin') ? true
          : u.includes('/kich_ban') && u.includes('tyt:them->ty_trong') ? KB : [] });
      });
      await p.addInitScript(() => { localStorage.itcc_phien = JSON.stringify({ access_token: 'gia', refresh_token: 'gia', het_han: 4e9 }); });
      await p.goto(`http://localhost:${sv.address().port}/tin-hieu.html`); await p.waitForSelector('#vh .vh-mua .vh-d'); await p.waitForTimeout(400);
      const docKhung = () => p.evaluate(() => {   // đọc từng khung lúc đang hiện: khung ẩn thì số đo tràn luôn bằng 0
        const doc = id => Object.fromEntries([...document.querySelectorAll('#' + id + ' .vh-mua .vh-d')].map(e => [e.getAttribute('data-ma'), { ty: (e.querySelector('.vh-ty') || {}).textContent || null, title: (e.querySelector('.vh-ty') || { title: '' }).title, nho: e.querySelector('.s small').textContent, tran: e.scrollWidth - e.clientWidth }]));
        return { chinh: doc('vh'), thu: doc('vh-thu'), ghi: document.querySelector('#vh .vh-mua > p').textContent, rong: [...document.querySelectorAll('.th-p')].filter(e => e.offsetWidth).map(e => e.id).join(), tran: document.documentElement.scrollWidth - document.documentElement.clientWidth };
      });
      const a = await docKhung(); assert.strictEqual(a.rong, 'xem-hom-nay', ten('mở trang phải ở Hôm nay'));
      if (ANH) await p.locator('#vh .vh-viec').screenshot({ path: path.join(ANH, `ty-trong-${w}.png`) });
      await p.click('#tab-td'); await p.click('#con-thu'); await p.waitForTimeout(200);
      const c = await docKhung(), s = { chinh: a.chinh, thu: c.thu, ghi: a.ghi, tran: Math.max(a.tran, c.tran) }; assert.strictEqual(c.rong, 'xem-thu', ten('phải sang khung Chạy thử'));
      assert.deepStrictEqual([Object.keys(s.chinh).sort().join(), Object.keys(s.thu).sort().join()], ['DIG,FPT,HPG,SSI,VNM', 'GEX,NVL,PDR'], ten('mã ở từng khung: phương pháp chạy thử không lẫn sang Hôm nay'));
      assert.strictEqual(s.chinh.HPG.ty, '12% vốn', ten('HPG'));
      assert.strictEqual(s.chinh.HPG.nho, 'đóng cửa · 12% vốn', ten('dòng nhỏ của HPG'));
      assert.ok(/biến động 20 phiên 2,6%/.test(s.chinh.HPG.title) && /không phải khuyến nghị đầu tư/.test(s.chinh.HPG.title), ten('chú thích khi rê chuột: ' + s.chinh.HPG.title));
      assert.strictEqual(s.chinh.VNM.ty, '15% vốn', ten('VNM'));
      assert.strictEqual(s.chinh.DIG.ty, '5% vốn', ten('DIG'));
      assert.strictEqual(s.chinh.SSI.ty, null, ten('SSI thiếu ty_trong thì không hiện'));
      assert.strictEqual(s.chinh.SSI.nho, 'đóng cửa', ten('dòng nhỏ của SSI giữ nguyên'));
      assert.strictEqual(s.chinh.FPT.ty, null, ten('FPT chỉ có phương pháp tham khảo báo mua thì không hiện'));
      assert.ok(/% vốn: gợi ý từ backtest/.test(s.ghi), ten('ghi chú đầu cột: ' + s.ghi));
      assert.strictEqual(s.thu.NVL.ty, '5% vốn', ten('XA ở khung Chạy thử'));
      assert.ok(/tối đa 4 mã, chỉ dùng tiền đang rảnh/.test(s.thu.NVL.title), ten('chú thích XA: ' + s.thu.NVL.title));
      assert.strictEqual(s.thu.PDR.ty, null, ten('phương pháp thử khác không có gợi ý'));
      assert.strictEqual(s.thu.GEX.ty, null, ten('phương pháp hạ xuống chạy thử thì không còn gợi ý tỷ trọng'));
      assert.ok(s.tran <= 0, ten('tràn ngang ' + s.tran + ' px'));
      for (const [ma, x] of Object.entries({ ...s.chinh, ...s.thu })) assert.ok(x.tran <= 1, ten(`dòng ${ma} tràn ${x.tran} px`));
      if (ANH) await p.locator('#vh-thu').screenshot({ path: path.join(ANH, `ty-trong-thu-${w}.png`) });
      await p.context().close();
    }
  } catch (e) { loi.push(e.message); }
  await b.close(); sv.close();
  if (loi.length) { console.error(loi.join('\n')); process.exit(1); }
  console.log('ty_trong_goi_y: đạt');
})();
