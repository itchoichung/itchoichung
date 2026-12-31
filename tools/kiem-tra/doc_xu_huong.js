// Kiểm trang Đọc xu hướng (doc-xu-huong.html, chỉ admin): danh sách, biểu đồ, đã xem, ← →, nút Back, quyền, lỗi mạng, dữ liệu cũ,
// không tràn ngang ở 1366 và 375 px, nền sáng và tối. Giả lập phiên admin và nhãn, không có dữ liệu thật.
// Chạy từ thư mục gốc repo:  node tools/kiem-tra/doc_xu_huong.js [thư mục lưu ảnh]   (cần Playwright như kiem_tra.js)
// DXH_GOI=<thư mục gói JSON>: xem bằng gói thật trên máy (chỉ để chụp ảnh, không chạy các phép kiểm theo dữ liệu giả).
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert');
const { chromium } = require('playwright');
const ANH = process.argv[2], GOI = process.env.DXH_GOI;
const LOAI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const sv = http.createServer((q, r) => fs.readFile(path.join(process.cwd(), decodeURIComponent(q.url.split('?')[0])), (e, b) => {
  if (e) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': LOAI[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(b);
})).listen(0);
const nen = ma => JSON.parse(fs.readFileSync(`assets/data/${ma.toLowerCase()}.json`)).bars;
const phien = nen('VNINDEX').at(-1)[0];
function dong(ma, nhom, cach, them) {
  const b = nen(ma), g = b.at(-1)[4] / 1000;
  return { ma, gia: g, doi: 1.25, gtgd: 100, kl: 1.4, chinh: ['tang', b.at(-90)[0], 89], trung: ['giam', b.at(-30)[0], 29], wy: ['day', b.at(-70)[0]], moc: { ten: 'vùng', dinh: +(g * 1.1).toFixed(2), day: +(g * .9).toFixed(2), vt: 50 },
    ...(nhom ? { nhom, ly: 'Lý do giả ' + ma, phu: '', khoa: nhom + '|x|' + b.at(-1 - cach)[0], ngay: b.at(-1 - cach)[0], cach } : {}), ...them };
}
const TONG = () => ({ phien, vni: dong('VNINDEX'), tang: [40, 35], nguong: 10, nhom: { vuot: 'Vừa vượt đỉnh vùng', dow: 'Xu hướng Dow vừa đổi theo hướng tăng', dinh: 'Gần đỉnh vùng', day: 'Gần đáy vùng, xu hướng chính tăng', yeu: 'Vừa yếu đi' },
  ma: [dong('HPG', 'vuot', 1), dong('SSI', 'vuot', 0, { gtgd: 20 }), dong('FPT', 'day', 9), dong('VCB', 'yeu', 0), dong('MWG', 'yeu', 2), dong('GAS'), dong('REE', 'vuot', 0, { gtgd: 3 })], thieu: ['DMX'], cu: [] });
function nhan(ma, lech) {
  const b = nen(ma), c = b.map(x => x[4] / 1000), k = b.length - 1;
  return { bd: { vung: [{ tu: b[k - 70][0], den: null, day: c[k] * .9, dinh: c[k] * 1.1, loai: 'Đang hình thành', huong: null }], sk: [{ i: b[k - 60][0], k: b[k - 55][0], t: 'SC', g: b[k - 60][3] / 1000, d: 1 }, { i: b[k - 1][0], k: b[k - 1][0], t: 'SOS', g: c[k - 1], d: 0 }],
    chinh: [[b[0][0], 'giam'], [b[k - 90][0], 'tang']], trung: [[b[0][0], 'di_ngang'], [b[k - 30][0], 'giam']], gan: [{ ngay: b[k - 1][0], ten: 'Vượt đỉnh vùng (SOS)', ly: 'Lý do giả' }],
    song: { chinh: { ten: 'Sóng 3 tăng đang chạy', mo: 'Mô tả giả cấp chính', c: 1 }, trung: { ten: 'Chưa có lượt đếm', mo: 'Mô tả giả cấp trung', c: 0 } },
    fibo: ma === 'GAS' ? null : { tu: [b[k - 40][0], +(c[k] * .9).toFixed(2)], den: [b[k - 10][0], +(c[k] * 1.1).toFixed(2)], tam: ma === 'SSI', muc: [38.2, 50, 61.8].map(r => [r, +(c[k] * (1.1 - .002 * r)).toFixed(2)]) }, kiem: [[b[k][0], c[k] * (lech ? 1.1 : 1)]] } };
}
(async () => {
  const b = await chromium.launch(), loi = [];
  async function trang(w, che, o = {}) {
    const p = await (await b.newContext({ viewport: { width: w, height: w < 768 ? 740 : 800 }, isMobile: w < 768, hasTouch: w < 768 })).newPage();
    p.on('pageerror', e => loi.push(`${w} ${che}: ${e.message}`)); let hong = o.hong;
    await p.route('**/*.supabase.co/**', async r => {
      if (o.cham && r.request().url().includes('/theo_doi')) await new Promise(x => setTimeout(x, o.cham));
      const u = decodeURIComponent(r.request().url()), k = /khoa=eq\.(\w+)/.exec(u);
      if (u.includes('/doc_xu_huong') && hong) { hong--; return r.fulfill({ status: 500, json: {} }); }
      r.fulfill({ json: u.includes('/auth/v1/user') ? { id: 'gia' } : u.includes('/members') ? [{ role: o.vai || 'admin', email: 'gia@example.com' }] : u.includes('la_admin') ? (o.vai || 'admin') === 'admin' :
        u.includes('watchlist_mac_dinh') ? 'ds1' : u.includes('/theo_doi') ? [{ ma: 'MWG' }, { ma: 'REE' }, { ma: 'GAS' }] :
        k ? (o.rong ? [] : [{ phien: o.phienMa && k[1] !== '_TONG' ? o.phienMa : phien, du_lieu: GOI ? JSON.parse(fs.readFileSync(path.join(GOI, k[1] + '.json'))) : k[1] === '_TONG' ? { ...TONG(), ...o.tong } : nhan(k[1], o.lech) }]) : [] });
    });
    await p.addInitScript(([che, khach]) => { if (!khach) localStorage.itcc_phien = JSON.stringify({ access_token: 'gia', refresh_token: 'gia', het_han: 4e9 }); localStorage.itcc_che_do = che; }, [che, o.khach]);
    p.mo = async h => { await p.goto(`http://localhost:${sv.address().port}/doc-xu-huong.html${h || ''}`); };
    p.xong = () => p.waitForFunction(() => document.getElementById('dx-ma').textContent && document.getElementById('dx-cho').hidden, null, { timeout: 8000 });
    return p;
  }
  const maDS = p => p.locator('#dx-list .dx-dong').evaluateAll(a => a.filter(x => !x.closest('details') || x.closest('details').open).map(x => x.dataset.ma));
  const tran = p => p.evaluate(() => [document.documentElement.scrollWidth - innerWidth, [...document.querySelectorAll('#dxh button,#dxh select,#dxh input,#dxh dd,#dxh .dx-ly')].filter(e => e.offsetParent && (e.getBoundingClientRect().right > innerWidth + 1 || e.scrollWidth > e.clientWidth + 1 && e.tagName === 'BUTTON')).map(e => e.id || e.className)]);
  const chup = async (p, ten) => { if (ANH) await p.screenshot({ path: path.join(ANH, ten + '.png') }); };
  const viec = [];
  for (const w of [1366, 375]) for (const che of ['light', 'dark']) viec.push(async () => {
    const ten = x => `${w} px, ${che}: ${x}`, p = await trang(w, che);
    await p.mo(); await p.waitForSelector('#dx-list .dx-dong'); await p.waitForFunction(() => !document.getElementById('dx-td').disabled);
    assert.deepStrictEqual((await tran(p))[0] <= 0, true, ten('tràn ngang'));
    if (w > 900) await p.xong();
    await chup(p, `${w}-${che}-danh-sach`);
    if (!GOI) {
      assert.deepStrictEqual(await maDS(p), ['MWG', 'SSI', 'REE', 'HPG', 'FPT'], ten('thứ tự: đang theo dõi vừa yếu, rồi mới ở phiên cuối, rồi giá trị giao dịch'));
      assert.strictEqual(await p.textContent('#dx-con'), 'Còn 5/5 mã', ten('tiến độ'));
    }
    const ds = await maDS(p);
    await p.click(`.dx-dong[data-ma="${ds[1]}"]`); await p.xong(); await p.waitForTimeout(300);
    assert.strictEqual(await p.textContent('#dx-ma'), ds[1], ten('mở đúng mã'));
    if (!GOI) {   // đếm sóng luôn hiện; mức Fibonacci chỉ hiện khi bật, nhớ lựa chọn
      const chu = () => p.innerText('#dx-chu');
      assert.ok(/Đếm sóng/.test(await chu()) && /Chính: Sóng 3 tăng đang chạy/.test(await chu()) && !/Nhịp tăng cấp trung hạn/.test(await chu()), ten('đếm sóng có, Fibonacci mặc định tắt'));
      await p.click('#dx-fibo'); assert.ok(/Nhịp tăng cấp trung hạn từ .* 38,2% tại .* 61,8% tại /.test(await chu()), ten('bật Fibonacci: ' + await chu()));
      assert.strictEqual(/tạm tính/.test(await chu()), ds[1] === 'SSI', ten('nhịp tạm tính chỉ ghi khi đúng'));
      assert.strictEqual(await p.evaluate(() => [document.getElementById('dx-fibo').getAttribute('aria-pressed'), localStorage.itcc_dxh_fibo].join()), 'true,1', ten('nhớ lựa chọn Fibonacci'));
    }
    const t = await tran(p); assert.ok(t[0] <= 0 && !t[1].length, ten('tràn khi mở biểu đồ ' + JSON.stringify(t)));
    await chup(p, `${w}-${che}-bieu-do`);
    if (w < 768) { await p.evaluate(() => document.getElementById('dx-bd').scrollTo(0, 9999)); await chup(p, `${w}-${che}-bieu-do-duoi`); }
    await p.keyboard.press('ArrowRight'); await p.xong(); assert.strictEqual(await p.textContent('#dx-ma'), ds[2], ten('→ sang mã kế'));
    await p.keyboard.press('ArrowLeft'); await p.xong(); assert.strictEqual(await p.textContent('#dx-ma'), ds[1], ten('← về mã vừa xem'));
    assert.ok(await p.locator(`.dx-dong.xem[data-ma="${ds[1]}"]`).count(), ten('bấm → thì mã tính là đã xem, vẫn ở chỗ cũ'));
    await p.evaluate(() => document.querySelector('[data-doi-che-do]').click()); await p.waitForTimeout(200);
    if (w < 768) {
      await p.goBack(); await p.waitForTimeout(200);
      assert.ok(await p.locator('#dx-list').isVisible() && !(await p.locator('#dx-bd').isVisible()) && /doc-xu-huong\.html$/.test(p.url()), ten('Back một lần là về danh sách'));
      await p.click(`.dx-dong[data-ma="${ds[2]}"]`); await p.xong(); await p.click('#dx-ql'); await p.waitForTimeout(200);
      assert.ok(!(await p.locator('#dx-bd').isVisible()), ten('nút Danh sách'));
    }
    await p.click('#dx-t2'); assert.ok(await p.locator('#dx-list .dx-dong').count() >= (GOI ? 100 : 7), ten('tab Tất cả mã')); await chup(p, `${w}-${che}-tat-ca`);
    assert.ok((await tran(p))[0] <= 0, ten('tràn ở tab Tất cả mã'));
    if (!GOI) {
      await p.fill('#dx-q', 'fp'); assert.deepStrictEqual(await maDS(p), ['FPT'], ten('tìm mã'));
      await p.fill('#dx-q', 'dmx'); assert.ok(/chưa đủ 260 phiên/.test(await p.textContent('#dx-list')), ten('mã chưa có nhãn'));
      await p.click('#dx-t1'); await p.check('#dx-td'); assert.deepStrictEqual(await maDS(p), ['MWG', 'REE'], ten('lọc mã đang theo dõi')); await p.uncheck('#dx-td');
      await p.mo(); await p.waitForSelector('#dx-list .dx-dong'); await p.waitForFunction(() => !document.getElementById('dx-td').disabled);
      assert.ok(!(await maDS(p)).includes(ds[1]), ten('tải lại: mã đã xem rời danh sách'));
      await p.click('summary:has-text("Đã xem")'); await p.click('#dx-lai'); assert.ok((await maDS(p)).includes(ds[1]), ten('đưa mã đã xem trở lại'));
      await p.evaluate(m => { const x = {}; x[m] = { k: 'nhóm cũ|x|2020-01-01', n: '2026-12-30' }; localStorage.itcc_dxh_xem = JSON.stringify(x); }, ds[1]);
      await p.mo(); await p.waitForSelector('#dx-list .dx-dong'); assert.ok((await maDS(p)).includes(ds[1]), ten('đổi lý do thì hiện lại'));
    }
    const chu = await p.innerText('#dxh'); assert.ok(/Không phải khuyến nghị đầu tư/.test(chu) && !/undefined|NaN|null/.test(chu), ten('chữ trên trang'));
  });
  if (!GOI) {
    const cau = (o, re, ten, h) => viec.push(async () => { const p = await trang(375, 'light', o); await p.mo(h); await p.waitForFunction(s => new RegExp(s).test(document.getElementById('dxh').innerText), re.source, { timeout: 9000 }).catch(() => { throw new Error('thiếu câu: ' + ten); }); return p; });
    cau({ khach: true }, /chỉ dành cho quản trị viên.*Đăng nhập/, 'khách'); cau({ vai: 'thanh_vien' }, /chỉ dành cho quản trị viên/, 'thành viên'); cau({ rong: true }, /Chưa có dữ liệu/, 'bảng rỗng');
    cau({ tong: { phien: '2026-01-05' } }, /danh sách vẫn là phiên 05\/01\/2026/, 'dữ liệu cũ'); cau({ tong: { ma: [] } }, /không có mã nào/, 'danh sách rỗng');
    cau({ phienMa: '2099-01-01' }, /Danh sách đã có phiên mới|Danh sách đã có phiên 01\/01\/2099/, 'gói mã mới hơn danh sách', '#ma=HPG');
    cau({ lech: true }, /Giá vừa được điều chỉnh/, 'giá lệch nhãn', '#ma=HPG');
    viec.push(async () => { const p = await trang(375, 'light', { hong: 1 }); await p.mo(); await p.click('#dx-bao button'); await p.waitForSelector('#dx-list .dx-dong'); });
    viec.push(async () => { const p = await trang(375, 'light'); await p.mo('#ma=HPG'); await p.xong(); await p.click('#dx-ql'); await p.waitForTimeout(200); assert.ok(/doc-xu-huong\.html$/.test(p.url()) && await p.locator('#dx-list').isVisible(), 'mở thẳng link mã rồi về danh sách'); });
  }
  if (!GOI) viec.push(async () => {   // gói cũ chưa có đếm sóng, và mã chưa có nhịp để đo: không lỗi, có câu báo
    const p = await trang(1366, 'light'); await p.mo('#ma=GAS'); await p.xong(); await p.click('#dx-fibo');
    assert.ok(/chưa có nhịp nào để đo/.test(await p.innerText('#dx-chu')), 'mã không có nhịp Fibonacci');
    await p.route('**/*.supabase.co/**/doc_xu_huong*khoa=eq.HPG*', r => { const g = nhan('HPG'); delete g.bd.song; delete g.bd.fibo; r.fulfill({ json: [{ phien, du_lieu: g }] }); });
    await p.click('#dx-t2'); await p.click('.dx-dong[data-ma="HPG"]'); await p.xong(); const c = await p.innerText('#dx-chu');
    assert.ok(!/Đếm sóng|Fibonacci|undefined/.test(c) && /Xu hướng/.test(c), 'gói cũ không có đếm sóng: ' + c);
  });
  if (!GOI) {
    const xem = p => p.evaluate(() => Object.keys(JSON.parse(localStorage.itcc_dxh_xem || '{}')));
    const cham = (p, ms) => p.route('**/assets/data/{hpg,ssi,ree,fpt,mwg}.json*', async r => { await new Promise(x => setTimeout(x, ms)); r.continue(); });
    viec.push(async () => {   // mã theo dõi tải xong sau: "Mã sau" đi đúng danh sách đang thấy, cả khi vừa đổi bộ lọc
      const p = await trang(1366, 'light', { cham: 1500 }); await p.mo(); await p.waitForFunction(() => !document.getElementById('dx-td').disabled); await p.xong();
      assert.deepStrictEqual([await p.textContent('#dx-ma'), await p.textContent('#dx-so')], ['MWG', '1/5'], 'danh sách theo dõi tải sau');
      await p.click('.dx-dong[data-ma="SSI"]'); await p.xong(); await p.check('#dx-td'); await p.click('#dx-toi'); await p.xong();
      assert.deepStrictEqual([await p.textContent('#dx-ma'), await p.textContent('#dx-so')], ['MWG', '1/2'], 'Mã sau theo danh sách vừa lọc');
    });
    viec.push(async () => {   // danh sách đổi khi đang mở mã: số thứ tự và Mã sau theo danh sách đang thấy
      const p = await trang(1366, 'light'); await p.mo(); await p.waitForFunction(() => !document.getElementById('dx-td').disabled); await p.click('.dx-dong[data-ma="FPT"]'); await p.xong();
      assert.strictEqual(await p.textContent('#dx-so'), '5/5'); await p.click('summary:has-text("Vừa yếu đi")'); await p.waitForTimeout(100); assert.strictEqual(await p.textContent('#dx-so'), '5/6', 'mở nhóm thu gọn'); await p.click('#dx-toi'); await p.xong(); assert.strictEqual(await p.textContent('#dx-ma'), 'VCB');
      await p.evaluate(() => { window.ITCC_THEO_DOI = { san_sang: true, co: m => m === 'MWG' }; }); await p.click('.dx-dong[data-ma="REE"]'); await p.xong();
      await p.evaluate(() => document.dispatchEvent(new Event('itcc-theo-doi'))); assert.deepStrictEqual([await p.textContent('#dx-so'), (await maDS(p)).join()], ['', 'MWG,SSI,HPG,FPT,VCB'], 'bỏ theo dõi mã đang mở');
      await p.click('#dx-toi'); await p.xong(); assert.strictEqual(await p.textContent('#dx-ma'), 'HPG', 'Mã sau đi tiếp từ chỗ cũ');
      await p.click('.dx-dong[data-ma="SSI"]'); await p.xong(); await p.click('#dx-toi'); await p.mo(); await p.waitForFunction(() => !document.getElementById('dx-td').disabled); await p.click('summary:has-text("Đã xem")'); await p.click('#dx-lai');
      assert.ok(/\/5$/.test(await p.textContent('#dx-so')), 'đưa mã đã xem trở lại thì đếm lại');
    });
    viec.push(async () => {   // chạm đúp nút Danh sách không thoát khỏi trang
      const p = await trang(375, 'light'); await p.goto(`http://localhost:${sv.address().port}/404.html`); await p.mo(); await p.click('.dx-dong[data-ma="FPT"]'); await p.xong();
      await p.evaluate(() => { const b = document.getElementById('dx-ql'); b.click(); b.click(); }); await p.waitForTimeout(500); assert.ok(/doc-xu-huong\.html$/.test(p.url()), 'chạm đúp Danh sách: ' + p.url());
    });
    viec.push(async () => {   // đóng trước khi biểu đồ tải xong thì không tính đã xem; xem đủ 3 giây thì tính
      const p = await trang(375, 'light'); await cham(p, 1200); await p.mo(); await p.click('.dx-dong[data-ma="HPG"]'); await p.click('#dx-ql'); await p.waitForTimeout(5000);
      assert.deepStrictEqual(await xem(p), [], 'đóng sớm'); await p.click('.dx-dong[data-ma="HPG"]'); await p.xong(); await p.waitForTimeout(3500); assert.deepStrictEqual(await xem(p), ['HPG'], 'mở quá 3 giây');
    });
    viec.push(async () => {   // giữ phím → không đánh dấu hàng loạt; bàn phím không mất chỗ đứng khi danh sách vẽ lại
      const p = await trang(1366, 'light'); await p.mo(); await p.waitForFunction(() => !document.getElementById('dx-td').disabled); await p.xong(); await p.focus('.dx-dong[data-ma="HPG"]'); await p.keyboard.press('Enter'); await p.xong(); await p.waitForTimeout(3600);
      assert.strictEqual(await p.evaluate(() => document.activeElement.dataset.ma), 'HPG', 'giữ tiêu điểm'); await p.evaluate(() => localStorage.removeItem('itcc_dxh_xem'));
      await cham(p, 3000); await p.reload(); await p.waitForSelector('#dx-list .dx-dong'); for (let i = 0; i < 5; i++) await p.keyboard.down('ArrowRight'); await p.keyboard.up('ArrowRight'); assert.deepStrictEqual(await xem(p), [], 'giữ phím →');
    });
    viec.push(async () => {   // xoay ngang màn lớn: khung bên phải có biểu đồ
      const p = await trang(430, 'light'); await p.mo(); await p.waitForSelector('#dx-list .dx-dong'); await p.setViewportSize({ width: 932, height: 430 }); await p.xong(); assert.ok(await p.textContent('#dx-ma'), 'xoay ngang');
    });
  }
  const kq = await Promise.allSettled(viec.map(f => f())); kq.filter(x => x.status === 'rejected').forEach(x => loi.push(x.reason.message.split('\n').slice(0, 6).join(' | ')));
  await b.close(); sv.close();
  if (loi.length) { console.log('LỖI:\n' + loi.join('\n')); process.exit(1); }
  console.log(`Đạt: ${viec.length} ca trang Đọc xu hướng`);
})();
