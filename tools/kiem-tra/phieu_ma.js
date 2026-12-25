// Phiếu một mã trên trang tong-ket-phien.html (dac-ta/phieu-mot-ma.md ở kho công cụ): hình dựng được cho khách;
// giá mục tiêu CTCK là nội dung khóa nên chỉ admin có ô chọn và chỉ khi bật mới gọi bảng noi_dung_ma.
// Giả lập phiên và quyền, không đăng nhập thật. Chạy từ thư mục gốc repo:  node tools/kiem-tra/phieu_ma.js   (cần Playwright)
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert');
const { chromium } = require('playwright');
const LOAI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' };
const sv = http.createServer((q, r) => fs.readFile(path.join(process.cwd(), decodeURIComponent(q.url.split('?')[0])), (e, b) => {
  if (e) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': LOAI[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(b);
})).listen(0);
// Khối 5 giả, cùng cấu trúc bảng với nội dung thật (CTCK, Ngày, Khuyến nghị, Giá mục tiêu, So với giá)
const B5 = '<section><table class="tbl"><thead><tr><th>CTCK</th><th>Ngày</th><th>Khuyến nghị</th><th>Giá mục tiêu (đ)</th><th>So với giá 08/12</th></tr></thead><tbody>'
  + '<tr><td>CTCK Một</td><td>03/12</td><td>Mua</td><td>33.000</td><td class="g">+68%</td></tr><tr><td>CTCK Hai</td><td>10/11</td><td>Khả quan</td><td>30.400</td><td>+54%</td></tr>'
  + '<tr><td>CTCK Ba</td><td>30/10</td><td>Bán</td><td>31.700</td><td>+61%</td></tr></tbody></table></section>';
(async () => {
  const b = await chromium.launch(), loi = [];
  const mo = async (quyen, w, toi) => {
    const p = await (await b.newContext({ viewport: { width: w, height: 900 }, isMobile: w < 768, colorScheme: toi ? 'dark' : 'light' })).newPage();
    p.goiKhoa = 0;
    p.on('pageerror', e => loi.push(`${quyen} ${w}: ${e.message}`));
    await p.route('**/*.supabase.co/**', r => { const u = r.request().url();
      if (u.includes('/noi_dung_ma') && u.includes('ma=eq.HPG')) { p.goiKhoa++; return r.fulfill({ json: quyen === 'admin' || quyen === 'thanh_vien' ? [{ noi_dung: { b5: B5 } }] : [] }); }
      r.fulfill({ json: !quyen ? [] : u.includes('/auth/v1/user') ? { id: 'gia' } : u.includes('/members') ? [{ role: quyen, email: 'gia@example.com' }] : u.includes('la_admin') ? quyen === 'admin' : [] }); });
    await p.addInitScript(([q, t]) => { if (q) localStorage.itcc_phien = JSON.stringify({ access_token: 'gia', refresh_token: 'gia', het_han: 4e9 }); if (t) localStorage.itcc_theme = 'dark'; }, [quyen, toi]);
    await p.goto(`http://localhost:${sv.address().port}/tong-ket-phien.html?ky=ma&ma=HPG`, { waitUntil: 'networkidle' });
    if (toi) await p.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    await p.waitForFunction(() => !document.getElementById('tkp-hinh').hidden, null, { timeout: 20000 });
    if (quyen === 'admin') await p.waitForSelector('nav.nav [data-tin-hieu]', { state: 'attached', timeout: 8000 }); else await p.waitForTimeout(700);
    return p;
  };
  const xem = p => p.evaluate(() => { const c = document.getElementById('tkp-hinh'), x = c.getContext('2d');
    return { w: c.width, h: c.height, nen: [...x.getImageData(4, 700, 1, 1).data].join(), tt: document.getElementById('tkp-trang-thai').textContent,
      tran: document.documentElement.scrollWidth - document.documentElement.clientWidth, oMa: !document.getElementById('tkp-o-ma').hidden, oCk: !document.getElementById('tkp-o-ctck').hidden }; });
  let n = 0;
  try {
    for (const w of [375, 1366]) for (const toi of [false, true]) {
      for (const quyen of [null, 'thanh_vien', 'cho_duyet']) {
        const p = await mo(quyen, w, toi), k = await xem(p), ten = `${quyen || 'khách'} ${w}px ${toi ? 'tối' : 'sáng'}`;
        assert.deepStrictEqual([k.w, k.h], [2480, 3508], ten + ': cỡ hình'); assert.strictEqual(k.nen, '255,255,255,255', ten + ': nền hình phải trắng');
        assert.ok(/^HPG · phiên \d{2}\/\d{2}\/\d{4} · hình/.test(k.tt), ten + ': dòng trạng thái: ' + k.tt);
        assert.strictEqual(k.tran, 0, ten + ': tràn ngang'); assert.ok(k.oMa, ten + ': phải có ô nhập mã');
        assert.strictEqual(k.oCk, false, ten + ': không được có ô Kèm giá mục tiêu CTCK');
        assert.strictEqual(p.goiKhoa, 0, ten + ': không được gọi nội dung khóa');
        await p.context().close(); n++;
      }
      const p = await mo('admin', w, toi), ten = `admin ${w}px ${toi ? 'tối' : 'sáng'}`;
      await p.waitForFunction(() => !document.getElementById('tkp-o-ctck').hidden, null, { timeout: 8000 });
      assert.strictEqual(await p.isChecked('#tkp-ctck'), false, ten + ': ô chọn phải mặc định tắt'); assert.strictEqual(p.goiKhoa, 0, ten + ': chưa bật thì không gọi nội dung khóa');
      let k = await xem(p); assert.ok(!/CTCK/.test(k.tt), ten + ': chưa bật mà đã báo CTCK');
      await p.check('#tkp-ctck');
      await p.waitForFunction(() => /kèm giá mục tiêu 3 CTCK/.test(document.getElementById('tkp-trang-thai').textContent), null, { timeout: 8000 });
      assert.strictEqual(p.goiKhoa, 1, ten + ': bật thì gọi nội dung khóa đúng một lần');
      k = await xem(p); assert.strictEqual(k.nen, '255,255,255,255', ten + ': nền hình phải trắng'); assert.strictEqual(k.tran, 0, ten + ': tràn ngang');
      const m = await p.evaluate(async () => { const l = f => fetch('assets/data/' + f).then(r => r.json());
        const d = new DOMParser().parseFromString(await (await fetch('https://x.supabase.co/rest/v1/noi_dung_ma?ma=eq.HPG')).json().then(r => r[0].noi_dung.b5), 'text/html');
        return window.TongKetPhien.veThu({ ma: 'HPG', gia: await l('hpg.json'), lm: await l('loc-ma.json'), tt: await l('thong-tin-ma.json'), dn: await l('diem-nhan.json'), ctck: window.TongKetPhien.docCtck(d) }, 'a', 'ma'); });
      assert.deepStrictEqual(m.m.ctck.ds, [{ ten: 'CTCK Một', ngay: '03/12', gia: 33000 }, { ten: 'CTCK Hai', ngay: '10/11', gia: 30400 }, { ten: 'CTCK Ba', ngay: '30/10', gia: 31700 }]);
      assert.strictEqual(m.m.ctck.trungVi, 31700); assert.ok(m.bo.day <= m.bo.tran + 0.5, ten + ': hình tràn');
      assert.ok(!/Mua|Khả quan|Bán|\+68%/.test(JSON.stringify(m.m.ctck)), 'mô hình không được có chữ khuyến nghị hay % chênh giá');
      // tải: đúng tên file; tắt ô chọn thì hình bỏ mục CTCK
      if (w === 1366 && !toi) { const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#tkp-tai')]); assert.ok(/^phieu-HPG-\d{4}-\d{2}-\d{2}\.png$/.test(dl.suggestedFilename()), 'tên file: ' + dl.suggestedFilename()); }
      await p.uncheck('#tkp-ctck');
      await p.waitForFunction(() => !/CTCK/.test(document.getElementById('tkp-trang-thai').textContent), null, { timeout: 8000 });
      await p.context().close(); n++;
    }
  } catch (e) { loi.push(e.message); }
  await b.close(); sv.close();
  if (loi.length) { console.error(loi.join('\n')); process.exit(1); }
  console.log(`Phiếu một mã: ${n} tình huống (khách, thành viên, chờ duyệt, admin × 375/1366 px × sáng/tối) đều đúng.`);
})();
