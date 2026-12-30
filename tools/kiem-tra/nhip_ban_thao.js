// Kiểm tab Thị trường trang Tín hiệu (assets/tin-hieu.js): Nhịp bán tháo bốn trạng thái, So với nhịp cũ ở tab con riêng, Hôm nay chỉ còn một dải gọn, bấm mã mở biểu đồ,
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
    so: cuoi === 'HET' ? null : SO(cuoi === 'BT'),   // HET: gói cũ chưa có phần so nhịp → không vẽ, không lỗi
    so_phien_bt: cuoi === 'BT' ? 2 : 0, n: 104, bt: { so_lenh: 100, thang: 0.6, lai_tb: 0.04, xau_nhat: -0.2, so_nhip: 19, tu: 2012, kiem: { so_lenh: 80, thang: 0.6, lai_tb: 0.04, tu: 2022 } },
    nguong: { dd: -0.07, g5: 0.2, rong: 0.25, san: 0.3, cb_dd: -0.05, cb_rong: 0.2, het: 15 } };
  return a.reverse();
}
// Phần "so với các nhịp cũ" (them.so): dải 61 điểm, đường hiện tại 18 điểm; sau = true thì chưa nhịp cũ nào giảm tới mức hiện tại
function SO(sau) {
  const k = [...Array(61).keys()], f = (a, b) => k.map(i => +(-a * Math.min(1, i / 20) + b * Math.max(0, i - 20) / 40).toFixed(4));
  return { dinh: { ngay: '2026-08-20', vni: 1676.07 }, so_phien: 17, dd: sau ? -0.36 : -0.0626, sau_nhat: sau ? -0.36 : -0.07, co_bt: sau, duong: k.slice(0, 18).map(i => +((sau ? -0.36 : -0.0626) * i / 17).toFixed(4)), n: 28, tu: 2012, k: 60,
    dai: { p10: f(0.2, -0.02), p25: f(0.15, 0.02), p50: f(0.1, 0.04), p75: f(0.07, 0.07), p90: f(0.04, 0.1) },
    do_sau: { p25: -0.0999, p50: -0.1227, p75: -0.1583, sau_nhat: -0.3351, nong_nhat: -0.0809, sau_hon: sau ? 0 : 28 }, toi_day: { p25: 13, p50: 18, p75: 26, dai_nhat: 56 },
    tuong_duong: sau ? { n: 0, sau: { 5: null, 10: null, 20: null }, giam_them: null } : { n: 28, sau: { 5: { n: 28, giua: 0.0059, tang: 16, xau: -0.0464, tot: 0.0476 }, 10: { n: 28, giua: -0.0091, tang: 12, xau: -0.0987, tot: 0.1068 }, 20: { n: 28, giua: 0.0062, tang: 15, xau: -0.1276, tot: 0.1203 } }, giam_them: { giua: -0.0419, xau: -0.1667, tu3: 20, tu5: 12 } } };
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
      await p.goto(`http://localhost:${sv.address().port}/tin-hieu.html`); await p.waitForSelector('#tt-nbt .nbt-nhan'); await p.waitForTimeout(400);
      // Hôm nay: khối đầy đủ không chen vào việc phải làm (đặc tả tin-hieu-bo-cuc.md mục 1), chỉ còn nhãn ở dải thị trường đứng trên các cột việc
      const hn = await p.evaluate(() => { const d = document.getElementById('th-tt'), v = document.getElementById('vh').getBoundingClientRect(); return { nhan: d.querySelector('.nbt-nhan').textContent, cao: Math.round(d.getBoundingClientRect().height), truoc: d.getBoundingClientRect().bottom <= v.top && v.height > 0, khoi: document.getElementById('th-nbt').getBoundingClientRect().height }; });
      assert.strictEqual(hn.nhan, TEN[tt], ten('nhãn ở dải thị trường')); assert.ok(hn.truoc, ten('dải thị trường phải đứng trước Việc hôm nay')); assert.strictEqual(hn.khoi, 0, ten('khối nhịp bán tháo không được hiện ở Hôm nay'));
      assert.ok(hn.cao > 0 && hn.cao <= (w < 768 ? 150 : 70), ten('dải thị trường phải gọn, cao ' + hn.cao));
      await p.click('#th-tt .tt-mo'); await p.waitForSelector('#th-nbt .nbt'); await p.waitForTimeout(200);
      const s = await p.evaluate(() => { const k = document.querySelector('#th-nbt'), r = k.querySelector('.nbt').getBoundingClientRect(); return { mo: r.width > 200 && r.height > 100, nhan: k.querySelector('.nbt-nhan').textContent, tran: document.documentElement.scrollWidth - innerWidth,
        che: document.documentElement.getAttribute('data-theme'), khung: [...document.querySelectorAll('.th-p')].filter(e => !e.hidden).map(e => e.id).join() }; });
      assert.strictEqual(s.che, che, ten('chế độ nền'));
      assert.strictEqual(s.nhan, TEN[tt], ten('nhãn trạng thái'));
      assert.ok(s.mo, ten('khối phải mở sẵn trong tab Thị trường'));
      assert.strictEqual(s.khung, 'xem-thi-truong', ten('chỉ khung Nhịp bán tháo được hiện'));
      assert.ok(s.tran <= 0, ten('tràn ngang ' + s.tran + ' px'));
      {
        assert.strictEqual(await p.locator('.nbt-thang li.on').count(), 1, ten('đúng một bậc đang sáng'));
        assert.strictEqual((await p.locator('.nbt-thang li.on b').textContent()), TEN[tt], ten('bậc đang sáng'));
        if (tt === 'CB') assert.ok(/XA vẫn xét tín hiệu/.test(await p.locator('.nbt-thang li.on').textContent()), ten('áp lực bán sau bán tháo phải ghi XA còn xét'));
        assert.strictEqual(await p.locator('.nbt-dai i').count(), 250, ten('dải lịch sử 250 phiên'));
        assert.ok(/không phải khuyến nghị đầu tư/.test(await p.locator('#th-nbt .nbt-ghi').textContent()), ten('thiếu câu không phải khuyến nghị'));
        assert.ok(/Ít mẫu/.test(await p.locator('#th-nbt .nbt-ghi').textContent()), ten('thiếu cảnh báo ít mẫu'));
        const tranTrong = () => p.evaluate(() => [...document.querySelectorAll('#th-nbt *, #nc-box *')].filter(e => { const g = e.ownerSVGElement; if (!g) return e.scrollWidth > e.clientWidth + 1; const r = e.getBoundingClientRect(), k = g.getBoundingClientRect(); return r.width && (r.left < k.left - 1 || r.right > k.right + 1 || r.bottom > k.bottom + 1); }).filter(e => getComputedStyle(e).overflow !== 'hidden' && (e.ownerSVGElement || e.clientWidth > 0) && !/^(I|B|SPAN|SMALL)$/.test(e.tagName)).map(e => e.getAttribute('class') || e.tagName + ' ' + e.textContent.slice(0, 30)));
        assert.deepStrictEqual(await tranTrong(), [], ten('phần tử tràn trong khối'));
        if (ANH) await p.locator('#th-nbt').screenshot({ path: path.join(ANH, `nbt-${w}-${che}-${tt}.png`) });
        // so với các nhịp cũ: CB có đủ số, BT giả lập "chưa nhịp nào sâu bằng", HET thiếu them.so thì không vẽ
        await p.click('#con-nhip-cu'); await p.waitForTimeout(200);
        assert.deepStrictEqual(await p.evaluate(() => [[...document.querySelectorAll('.th-p')].filter(e => !e.hidden).map(e => e.id).join(), document.documentElement.scrollWidth - innerWidth <= 0]), ['xem-nhip-cu', true], ten('tab con So với nhịp cũ: đúng khung, không tràn'));
        assert.deepStrictEqual(await tranTrong(), [], ten('phần tử tràn trong So với nhịp cũ'));
        const sn = await p.evaluate(() => { const e = document.querySelector('#nc-box .nbt-sn'); return e && { chu: e.textContent, duong: e.querySelectorAll('svg polyline').length, vung: e.querySelectorAll('svg polygon').length, hang: e.querySelectorAll('tbody tr').length, o: e.querySelectorAll('.nbt-so3 > div').length, rong: e.querySelector('svg').getBoundingClientRect().width, nan: /NaN|undefined|null/.test(e.innerHTML) }; });
        if (tt === 'BINH') { assert.strictEqual(sn, null, ten('bình thường thì không có phần so nhịp')); assert.ok(/không có nhịp giảm nào để so/.test(await p.locator('#nc-box').textContent()), ten('bình thường thì nói rõ vì sao không so')); }
        else if (tt === 'HET') { assert.strictEqual(sn, null, ten('thiếu them.so thì không vẽ phần so nhịp')); assert.ok(/chưa có số so sánh/.test(await p.locator('#nc-box').textContent()), ten('thiếu them.so thì nói rõ')); }
        else {
          assert.ok(sn, ten('thiếu phần so với các nhịp cũ'));
          assert.ok(/Nhịp này so với 28 nhịp bán tháo từ 2012/.test(sn.chu), ten('tiêu đề phần so nhịp'));
          assert.deepStrictEqual([sn.duong, sn.vung, sn.o], [2, 2, 3], ten('biểu đồ 2 đường, 2 dải, 3 ô số'));
          assert.ok(sn.rong > 200 && !sn.nan, ten('biểu đồ phải có bề rộng, không có NaN/undefined: ' + sn.rong));
          assert.ok(/28 nhịp là ít mẫu/.test(sn.chu) && /không phải dự báo/.test(sn.chu) && /không phải khuyến nghị đầu tư/.test(sn.chu), ten('thiếu câu ít mẫu / không phải dự báo / không phải khuyến nghị'));
          if (tt === 'CB') { assert.strictEqual(sn.hang, 3, ten('bảng 5/10/20 phiên')); assert.ok(/20\/28 nhịp còn giảm thêm từ 3%/.test(sn.chu), ten('phải nêu số nhịp còn giảm thêm')); assert.ok(/chưa có phiên bán tháo/.test(sn.chu), ten('ghi rõ nhịp chưa có phiên bán tháo')); }
          else { assert.strictEqual(sn.hang, 0, ten('chưa nhịp nào sâu bằng thì không có bảng')); assert.ok(/Chưa nhịp nào trong 28 nhịp cũ giảm sâu bằng/.test(sn.chu), ten('câu chưa nhịp nào sâu bằng')); }
        }
      }
      if (ANH) await p.locator('#nc-box').screenshot({ path: path.join(ANH, `nhip-cu-${w}-${che}-${tt}.png`) });
      if (tt === 'BT' && che === 'light') {
        await p.click('#con-thi-truong'); await p.waitForFunction(() => window.ITCC_KB && ITCC_KB.chonMa); await p.click('#th-nbt button[data-ma="HPG"]'); await p.waitForTimeout(600);
        const h = await p.evaluate(() => ({ tab: document.getElementById('xem-bieu-do').hidden, hash: location.hash }));
        assert.ok(!h.tab && /ma=HPG&pp=XA/.test(h.hash), ten('bấm mã phải mở tab Biểu đồ đúng mã, phương pháp: ' + JSON.stringify(h)));
      }
      await p.context().close();
    }
    // chưa có bảng / lỗi: khối ẩn, trang không lỗi
    const p = await (await b.newContext({ viewport: { width: 1366, height: 800 } })).newPage(); p.on('pageerror', e => loi.push('lỗi bảng: ' + e.message));
    await p.route('**/*.supabase.co/**', r => { const u = r.request().url(); if (u.includes('/nhip_ban_thao')) return r.fulfill({ status: 404, json: { code: 'PGRST205', message: 'khong co bang' } });
      r.fulfill({ json: u.includes('/auth/v1/user') ? { id: 'gia' } : u.includes('/members') ? [{ role: 'admin', email: 'gia@example.com' }] : u.includes('la_admin') ? true : [] }); });
    await p.addInitScript(() => { localStorage.itcc_phien = JSON.stringify({ access_token: 'gia', refresh_token: 'gia', het_han: 4e9 }); });
    await p.goto(`http://localhost:${sv.address().port}/tin-hieu.html`); await p.waitForSelector('#vh'); await p.waitForTimeout(800); await p.click('#tab-tt');
    assert.ok(await p.evaluate(() => document.getElementById('th-nbt').hidden), 'chưa có dữ liệu thì khối phải ẩn');
    assert.strictEqual((await p.locator('#nbt-trong').innerText()).trim(), 'Chưa có số liệu nhịp bán tháo.', 'chưa có dữ liệu thì phải nói rõ');
  } catch (e) { loi.push(e.message); }
  await b.close(); sv.close();
  if (loi.length) { console.error(loi.join('\n')); process.exit(1); }
  console.log('nhip_ban_thao: đạt');
})();
