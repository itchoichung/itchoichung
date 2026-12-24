// Mục "Tổng kết phiên" trong nhóm Công cụ của menu (assets/auth.js gan_menu): chỉ admin thấy, khách và thành viên không thấy.
// Giả lập phiên và quyền, không đăng nhập thật. Chạy từ thư mục gốc repo:  node tools/kiem-tra/menu_tong_ket_phien.js   (cần Playwright)
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert');
const { chromium } = require('playwright');
const LOAI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' };
const sv = http.createServer((q, r) => fs.readFile(path.join(process.cwd(), decodeURIComponent(q.url.split('?')[0])), (e, b) => {
  if (e) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': LOAI[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(b);
})).listen(0);
(async () => {
  const b = await chromium.launch(), loi = [];
  const mo = async (quyen, w, toi, trang) => {
    const p = await (await b.newContext({ viewport: { width: w, height: 800 }, isMobile: w < 768, colorScheme: toi ? 'dark' : 'light' })).newPage();
    p.on('pageerror', e => loi.push(`${quyen} ${w}: ${e.message}`));
    await p.route('**/*.supabase.co/**', r => { const u = r.request().url(); r.fulfill({ json: !quyen ? [] : u.includes('/auth/v1/user') ? { id: 'gia' } : u.includes('/members') ? [{ role: quyen, email: 'gia@example.com' }] : u.includes('la_admin') ? quyen === 'admin' : [] }); });
    await p.addInitScript(([q, t]) => { if (q) localStorage.itcc_phien = JSON.stringify({ access_token: 'gia', refresh_token: 'gia', het_han: 4e9 }); if (t) localStorage.itcc_theme = 'dark'; }, [quyen, toi]);
    await p.goto(`http://localhost:${sv.address().port}/${trang}`, { waitUntil: 'networkidle' });
    if (toi) await p.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    if (quyen === 'admin') await p.waitForSelector('nav.nav [data-tin-hieu]', { state: 'attached', timeout: 8000 }); else await p.waitForTimeout(700);
    return p;
  };
  let n = 0;
  try {
    for (const w of [375, 1366]) for (const toi of [false, true]) {
      for (const quyen of [null, 'thanh_vien', 'cho_duyet']) {
        const p = await mo(quyen, w, toi, 'gioi-thieu.html');
        assert.strictEqual(await p.locator('a[href="tong-ket-phien.html"]').count(), 0, `${quyen || 'khách'} ${w}px: không được thấy mục Tổng kết phiên`);
        assert.strictEqual(await p.locator('.nav-dd[data-nhom="cc"]').count(), 0, `${quyen || 'khách'} ${w}px: không được có nhóm Công cụ`);
        await p.context().close(); n++;
      }
      const p = await mo('admin', w, toi, 'gioi-thieu.html'), muc = p.locator('.nav-dd[data-nhom="cc"] .nav-dd-menu a[data-tkp]');
      assert.strictEqual(await muc.count(), 1, `admin ${w}px: phải có đúng một mục Tổng kết phiên trong nhóm Công cụ`);
      assert.strictEqual(await muc.textContent(), 'Tổng kết phiên'); assert.strictEqual(await muc.getAttribute('href'), 'tong-ket-phien.html');
      assert.strictEqual(await p.locator('.nav-dd[data-nhom="cc"] .nav-dd-menu a[data-pp]').count(), 1, 'mục Tự thiết kế phương pháp phải còn');
      // mở menu như người dùng: điện thoại bấm ☰ trước, rồi bấm nhóm Công cụ; mục phải hiện và bấm được
      if (!(await p.locator('.nav-dd[data-nhom="cc"] .nav-dd-btn').isVisible())) await p.locator('label[for="nav-toggle"], .nav-toggle, [aria-label*="menu" i]').first().click();
      await p.locator('.nav-dd[data-nhom="cc"] .nav-dd-btn').click();
      await muc.waitFor({ state: 'visible', timeout: 4000 });
      const o = await muc.boundingBox(); assert.ok(o && o.x >= 0 && o.x + o.width <= w + 0.5, `admin ${w}px: mục tràn ra ngoài màn hình`);
      assert.strictEqual(await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0, `admin ${w}px: tràn ngang`);
      await Promise.all([p.waitForURL('**/tong-ket-phien.html'), muc.click()]);
      await p.waitForSelector('nav.nav a[data-tkp][aria-current="page"]', { state: 'attached', timeout: 8000 });
      assert.ok(await p.locator('.nav-dd[data-nhom="cc"] .nav-dd-btn.is-active').count(), `admin ${w}px: nhóm Công cụ phải tô khi đang ở trang`);
      await p.context().close(); n++;
    }
  } catch (e) { loi.push(e.message); }
  await b.close(); sv.close();
  if (loi.length) { console.error(loi.join('\n')); process.exit(1); }
  console.log(`Menu Tổng kết phiên: ${n} tình huống (khách, thành viên, chờ duyệt, admin × 375/1366 px × sáng/tối) đều đúng.`);
})();
