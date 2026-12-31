// Kiểm bố cục trang Tín hiệu (assets/tin-hieu.js, dac-ta/tin-hieu-bo-cuc.md ở kho công cụ): chiều cao và tràn ngang từng khung nhìn, mỗi lúc một khung,
// ba cột việc trong màn hình đầu, địa chỉ cũ, đánh dấu đã xử lý, nhãn dữ liệu, xếp cột Đang giữ, ô tìm mã, soi mã nối biểu đồ, người không phải admin.
// Giả lập máy chủ, phiên admin và số liệu; không có dữ liệu thật. Số dòng giả lấy bằng hoặc nhiều hơn phiên 30/12/2026.
// Chạy từ thư mục gốc repo:  node tools/kiem-tra/tin_hieu_bo_cuc.js [thư mục lưu ảnh]   (cần Playwright như kiem_tra.js)
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert');
const { chromium } = require('playwright');
const ANH = process.argv[2];
const LOAI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const sv = http.createServer((q, r) => fs.readFile(path.join(process.cwd(), decodeURIComponent(q.url.split('?')[0])), (e, b) => {
  if (e) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': LOAI[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(b);
})).listen(0);

// ===== Số liệu giả =====
const N = '2026-12-23', TRUOC = '2026-12-22', SAU = '2026-12-24', PHU = ['MR', 'TANG'], DUNG = ['P3', 'IBS'];   // PHU: phương pháp chính ngoài BOT; DUNG: đã dừng, dòng cũ không được hiện
const PP19 = ['BOT', 'GCMA', 'MR', 'SW', 'TANG', 'R2', 'ST', 'GX', 'SEPA', 'EMA', 'P3', 'IBS', 'GS', 'DAY', 'XA', 'MA', 'NEN', 'FIBO', 'RSI'];
const NEN = goc => [...Array(260)].map((_, i) => { const c = Math.round(goc * (0.8 + 0.2 * i / 259 + 0.03 * Math.sin(i / 7))); return [new Date(Date.UTC(2026, 3, 7) + i * 864e5).toISOString().slice(0, 10), c - 100, c + 300, c - 400, c, 1e6 + i * 1e3]; });
const dong = (ma, pp, tt, gia, them, khac) => ({ ma, phuong_phap: pp, trang_thai: tt, ngay: N, ngay_tin_hieu: tt === 'MUA' ? N : '2026-12-10', gia, mua1: null, mua2: null, chot_loi: null, cat_loi1: null, ghi_chu: 'Dòng giả để kiểm bố cục', them: { luat: 'Luật giả của ' + pp + '.', ...them }, ...khac });
const vt = (ngay, von, gia) => ({ td: true, lai: gia / von - 1, gia_von: von, ngay_mua: ngay, so_phien: 9, ty_trong: '100%' });
function kichBan() {
  const a = [], mua = (ma, pp, them) => a.push(dong(ma, pp, 'MUA', 25000, them, { cat_loi1: 23000 }));
  // Cần bán: 7 mã (BSI 3 phương pháp cùng bán); Mua mới: 7 mã, tỷ trọng gợi ý
  ['BSI', 'DIG', 'NVL', 'PDR', 'VIX', 'HUT', 'CEO'].forEach((ma, i) => (i ? ['BOT'] : ['BOT'].concat(PHU)).forEach(pp => a.push(dong(ma, pp, 'BAN', 15000, { vt: vt('2026-12-03', 16000, 15000), lenh_ban: { ten: 'Cắt lỗ', loai: 'cat_lo', cau: 'Giá dưới mức cắt lỗ' } }))));
  ['CTD', 'IDC', 'MWG', 'PNJ', 'REE', 'GMD', 'DGC'].forEach((ma, i) => mua(ma, PHU[i % 2], { ty_trong: { pt: 8 + i, atr: 2.5 } })); mua('CTD', 'TANG');
  // Đang giữ: 14 mã. HPG lãi nhất, sát cắt lỗ thì sang cả Cần bán nên các mức cắt lỗ ở đây cách từ 4%; TCB không có mức cắt lỗ
  GIU.forEach(([ma, ngay, von, gia, cat]) => a.push(dong(ma, 'BOT', 'DANG_GIU', gia, { vt: vt(ngay, von, gia) }, { cat_loi1: cat, chot_loi: gia * 1.2 })));
  // Sắp có: 15 dòng (8 sắp cắt, 3 vừa cắt, 4 phương pháp khác), câu dài như máy nhà viết
  ['VAB', 'VIB', 'VBB', 'NAB', 'OCB', 'MSB', 'LPB', 'EIB'].forEach((ma, i) => a.push(dong(ma, 'BOT', 'SAP_MUA', 14000, { sap: { loai: 'sap', du: i < 3, gan: 0.9 - i * 0.05, gia_cat: 14200 + i * 50, cau: 'EMA9 dưới EMA26 0,4% và đang thu hẹp; cần đóng cửa từ 14.200 để EMA9 cắt lên EMA26' + (i < 3 ? '' : '; chưa đủ: ADX ≥ 20 (đang 17), MA50 đi lên') } })));
  ['SSB', 'TPB', 'HDB'].forEach(ma => a.push(dong(ma, 'BOT', 'SAP_MUA', 18000, { sap: { loai: 'vua', gan: 0.8, ngay_cat: TRUOC, cau: 'Vừa cắt lên phiên 22/12 (1 phiên trước), EMA9 trên EMA26 1,4%; chưa đủ: ADX ≥ 20 (đang 17), MA50 đi lên; phiên cắt BOT không mua vì còn thiếu: EMA20 dốc lên, ADX ≥ 20 (đang 15), MA50 đi lên' } })));
  [['VPI', 'R2'], ['NT2', 'GS'], ['PC1', 'R2'], ['BWE', 'GS']].forEach(([ma, pp]) => a.push(dong(ma, pp, 'SAP_MUA', 57000, { sap: { gan: 0.7, cau: 'RSI(2) 6, cần dưới 5 (giá trên MA200, ngành và sức mạnh giá đạt)' } })));
  // Chạy thử: 6 mua, 6 bán, 12 giữ
  ['HAH', 'VSC', 'PVT', 'VTP', 'SCS', 'AST'].forEach(ma => mua(ma, 'EMA', {}));
  ['KBC', 'SZC', 'BCM', 'VGC', 'TIP', 'NTC'].forEach(ma => a.push(dong(ma, 'GX', 'BAN', 30000, { vt: vt('2026-12-01', 31000, 30000), lenh_ban: { ten: 'MA50 cắt xuống MA200' } })));
  ['PVD', 'PVS', 'BSR', 'PLX', 'OIL', 'PVC', 'DCM', 'DPM', 'CSV', 'BMP', 'NTP', 'AAA'].forEach(ma => a.push(dong(ma, 'EMA', 'DANG_GIU', 21000, { vt: vt('2026-12-08', 20000, 21000) }, { cat_loi1: 19000 })));
  // Phương pháp đã dừng: dòng cũ còn trong bảng (mua, bán, sắp có) phải bị bỏ ở mọi khung
  mua('QCG', 'P3', { ty_trong: { pt: 9, atr: 2.5 } }); a.push(dong('QCG', 'IBS', 'BAN', 9000, { vt: vt('2026-12-01', 9500, 9000) }), dong('LDG', 'P3', 'SAP_MUA', 5000, { sap: { gan: 0.5, cau: 'Đã giảm 2 phiên liên tiếp' } }));
  // CTG: đủ 19 phương pháp, ca dài nhất của Soi mã. Dòng GCMA mang trạng thái thị trường
  PP19.forEach((pp, i) => { if (!a.some(r => r.ma === 'CTG' && r.phuong_phap === pp)) a.push(dong('CTG', pp, i % 2 ? 'KHONG_TIN_HIEU' : 'CHO', 27000, {}, i % 2 ? {} : { cat_loi1: 25000, chot_loi: 31000 })); });
  const co = new Set(a.filter(r => r.phuong_phap === 'BOT').map(r => r.ma));
  new Set(a.map(r => r.ma).concat('SSI')).forEach(ma => { if (!co.has(ma)) a.push(dong(ma, 'BOT', 'KHONG_XU_HUONG', 25000, {})); });
  a.forEach(r => { if (r.phuong_phap === 'BOT') r.nen = NEN(r.gia); if (r.phuong_phap === 'GCMA') Object.assign(r.them, { tt_ten: 'Yếu', tt_tt: 'Y', tt_y: 'không mua mới', rong: 0.15 }); });
  return a;
}
const GIU = [   // mã, giữ từ, giá vốn, giá, cắt lỗ
  ['HPG', '2026-12-01', 20000, 26000, 21000], ['VCB', '2026-12-02', 60000, 66000, 60500], ['FPT', '2026-12-22', 100000, 96000, 92000], ['MBB', '2026-12-04', 24000, 25000, 23500], ['ACB', '2026-12-05', 25000, 24000, 22500],
  ['TCB', '2026-12-07', 30000, 31500, null], ['STB', '2026-12-08', 60000, 63000, 58000], ['VNM', '2026-12-09', 62000, 63000, 58500], ['GAS', '2026-12-10', 70000, 73000, 66000], ['VIC', '2026-12-11', 90000, 99000, 85000],
  ['VHM', '2026-12-14', 80000, 83000, 76000], ['MSN', '2026-12-15', 75000, 77000, 71000], ['VRE', '2026-12-16', 30000, 30500, 28500], ['BID', '2025-12-30', 40000, 47000, 41000]];
const KHACH = [['CTG', 27000, 27500], ['HCM', 22000, 22500], ['VND', 18000, 17800], ['SSI', 25000, 24500], ['HPG', 26000, 22000, 25500], ['VCB', 66000, 55000], ['FPT', 96000, 85000], ['MWG', 25000, 20000], ['GAS', 73000, 60000], ['VNM', 63000, 55000]]
  .map(([ma, gia, rr, mt], i) => ({ ma, thu_tu: i, ngay: N, gia, pct: 0.01, rui_ro: rr, vung_duoi: rr * 1.05, vung_tren: rr * 1.12, muc_tieu: mt || rr * 1.5, sk: ['🔴 thủng đáy 20 phiên'], sk_ngay: TRUOC }));   // 2 dưới ngưỡng, 2 sát ngưỡng, 1 đạt mục tiêu
const k61 = [...Array(61).keys()], f61 = (a, b) => k61.map(i => +(-a * Math.min(1, i / 20) + b * Math.max(0, i - 20) / 40).toFixed(4));
const NBT = [...Array(250)].map((_, i) => ({ ngay: new Date(Date.UTC(2026, 11, 23) - i * 864e5).toISOString().slice(0, 10), tt: i < 3 ? 'CB' : i > 40 && i < 47 ? 'BT' : i > 25 && i < 41 ? 'HET' : 'BINH', vni: 1600 + i, d1: -0.012, dd20: -0.06, r5: -0.03, rong: 0.15, g5: 0.04, san: 0.01, kl: 1.2, giam_lien: 2, them: i ? null : {
  khoe: ['HPG', 'VCB', 'FPT', 'MBB', 'ACB', 'STB', 'GAS', 'VIC'].map((ma, j) => ({ ma, lai: 0.3 - j * 0.03, hon: 0.35 - j * 0.03 })), xa: [{ ma: 'PVD', tt: 'MUA', gia: 21500, ngay: N, cat: 20900 }, { ma: 'SSI', tt: 'DANG_GIU', gia: 24500, ngay: TRUOC, cat: 23000 }],
  so_phien_bt: 0, n: 104, bt: { so_lenh: 100, thang: 0.6, lai_tb: 0.04, xau_nhat: -0.2, so_nhip: 19, tu: 2012, kiem: { so_lenh: 80, thang: 0.6, lai_tb: 0.04, tu: 2022 } }, nguong: { dd: -0.07, g5: 0.2, rong: 0.25, san: 0.3, cb_dd: -0.05, cb_rong: 0.2, het: 15 },
  so: { dinh: { ngay: '2026-08-20', vni: 1676.07 }, so_phien: 17, dd: -0.0626, sau_nhat: -0.07, co_bt: false, duong: k61.slice(0, 18).map(j => +(-0.0626 * j / 17).toFixed(4)), n: 28, tu: 2012, k: 60, dai: { p10: f61(0.2, -0.02), p25: f61(0.15, 0.02), p50: f61(0.1, 0.04), p75: f61(0.07, 0.07), p90: f61(0.04, 0.1) },
    do_sau: { p25: -0.0999, p50: -0.1227, p75: -0.1583, sau_nhat: -0.3351, nong_nhat: -0.0809, sau_hon: 28 }, toi_day: { p25: 13, p50: 18, p75: 26, dai_nhat: 56 },
    tuong_duong: { n: 28, sau: Object.fromEntries([5, 10, 20].map(x => [x, { n: 28, giua: 0.0059, tang: 16, xau: -0.0464, tot: 0.0476 }])), giam_them: { giua: -0.0419, xau: -0.1667, tu3: 20, tu5: 12 } } } } }));
const TEN_BT = ['Kịch bản bổ sung (tham khảo)', 'Giao cắt MA20 / MA50', 'Sideway', 'MACD + RSI', 'PEAD giả (đã thử, không dùng)', 'Tăng trưởng', 'Hồi về MA20 / MA50 (tham khảo)', 'Hồi sau 3 phiên giảm (đang chạy thử)', 'Bot 3 lớp (chỉ lớp Uptrend)', 'Giảm sâu 5 phiên (đang chạy thử)', 'MA50 cắt lên MA200 + ngành (đang chạy thử)', 'Dò đáy (đang chạy thử)',
  'Supertrend + ngành (đang chạy thử)', 'EMA9 cắt EMA26 (đang chạy thử)', 'IBS thấp trong xu hướng tăng (đang chạy thử)', 'Bắt nhịp hồi RSI(2) (đang chạy thử)', 'SEPA Minervini (đang chạy thử)', 'Xả đáy khối lượng lớn (đang chạy thử)'];
const BT = TEN_BT.map((ten, i) => ({ ten, ket_qua: { dong: i ? [{ ten: 'Bản đầu', so_lenh: 300, thang: 0.4, lai_tb: 0.01 }, { ten: 'Bản đang chạy', so_lenh: 200, thang: 0.45, lai_tb: 0.02 }] : ['Nền giá bứt phá', 'Fibonacci hồi', 'RSI hồi'].map(t => ({ ten: t, so_lenh: 900, thang: 0.4, lai_tb: 0.003 })), ghi_chu: 'Ghi chú giả',
  xh: /tham khảo|không dùng/.test(ten) ? undefined : { hang: i, de_xuat: i % 4 ? 'GIU' : 'XUONG', ly_do: 'lý do giả', n6: 20, thang6: 0.5, lai6: 0.02, ...(/chạy thử/.test(ten) ? { thu_tu: '2026-12-10', han: '2099-03-11' } : {}) } } }));
const LENH = PP19.flatMap(pp => [...Array(12)].map((_, i) => ({ ma: 'HPG', phuong_phap: pp, ngay_mua: '2026-11-' + String(1 + i).padStart(2, '0'), ngay_ban: '2026-12-' + String(1 + i).padStart(2, '0'), gia_von: 20000, gia_ban: 21000, lai: i % 3 ? 0.05 : -0.03, ly_do: 'Tín hiệu bán', so_phien: 9, theo_doi: true })));
const CBP = [...Array(20)].map((_, i) => ({ ngay: ['2026-12-23', '2026-12-22', '2026-12-21', '2026-12-18', '2026-12-17'][i % 5], ma: GIU[i % 14][0], phuong_phap: 'EMA', gio: '14:' + (10 + i), gia: 25000, noi_dung: 'Mua (xác nhận) · EMA9/26', xac_nhan: i % 4 > 0 }));
const bang = () => ({ members: [{ role: 'admin', email: 'gia@example.com' }], kich_ban: kichBan(), danh_muc_khach: KHACH, nhip_ban_thao: NBT, backtest: BT, lenh_dong: LENH, lenh_that: LENH.slice(0, 40), canh_bao_phien: CBP, nen_ngay: [{ ngay: N }], thong_bao: [], viec_xong: [], gia_hien_tai: [], tin_hieu: [], canh_bao_gia: [],
  // đủ 19 phương pháp: khung Soi mã chỉ hiện 6 dòng đầu, phần còn lại gấp
  backtest_ma: ['CTG', 'TAT_CA'].flatMap(ma => PP19.map((pp, i) => ({ ma, phuong_phap: pp, so_lenh: i < 5 ? 1 + i % 4 : i, thang: 0.4, lai_tb: 0.02 - i * 0.002, tu: '2012-01-03', den: N, chuoi_thua: 3 }))) });

// ===== Máy chủ giả: đọc theo bộ lọc như PostgREST; ghi, xóa được để kiểm "đọc lại" =====
const lay = (r, b) => { let v = r; for (const k of b.split(/->>?/)) v = v == null ? null : v[k]; return v === undefined ? null : v; };
function khop(r, k, v) {
  const am = v.startsWith('not.'); if (am) v = v.slice(4);
  const i = v.indexOf('.'), op = v.slice(0, i), x = v.slice(i + 1), a = lay(r, k);
  const q = { eq: () => String(a) === x, neq: () => String(a) !== x, is: () => x === 'null' ? a == null : String(a) === x, in: () => x.slice(1, -1).split(',').includes(String(a)), like: () => new RegExp('^' + x.replace(/[*%]/g, '.*') + '$').test(a || ''), gte: () => a >= x, gt: () => a > x, lte: () => a <= x, lt: () => a < x }[op];
  if (!q) throw new Error('máy chủ giả chưa hiểu bộ lọc ' + k + '=' + v); return am ? !q() : q();
}
function hoi(kho, u) {
  let ds = (kho[u.pathname.split('/').pop()] || []).slice();
  for (const [k, v] of u.searchParams) {
    if (['select', 'order', 'limit', 'on_conflict', 'user_id'].includes(k)) continue;
    if (k === 'or') ds = ds.filter(r => v.slice(1, -1).split(',').some(s => { const i = s.indexOf('.'); return khop(r, s.slice(0, i), s.slice(i + 1)); })); else ds = ds.filter(r => khop(r, k, v));
  }
  const o = (u.searchParams.get('order') || '').split(',').filter(Boolean).map(x => x.split('.'));
  ds.sort((a, b) => { for (const [c, h] of o) { const x = lay(a, c), y = lay(b, c); if (x !== y) return (x < y ? -1 : 1) * (h === 'desc' ? -1 : 1); } return 0; });
  if (u.searchParams.get('limit')) ds = ds.slice(0, +u.searchParams.get('limit'));
  const s = u.searchParams.get('select'); if (!s || s === '*') return ds;
  return ds.map(r => Object.fromEntries(s.split(',').map(c => { const m = c.match(/^([a-z0-9_]+):(.+)$/), b = m ? m[2] : c; return [m ? m[1] : b.split(/->>?/).pop(), lay(r, b)]; })));
}

const KHUNG = { 'hom-nay': 'hom-nay', khach: 'theo-doi', sap: 'theo-doi', thu: 'theo-doi', 'bieu-do': 'bieu-do', soi: 'bieu-do', 'thi-truong': 'thi-truong', 'nhip-cu': 'thi-truong', nganh: 'thi-truong', 'hieu-qua': 'hieu-qua', 'vi-the': 'hieu-qua', 'trong-phien': 'hieu-qua', backtest: 'hieu-qua', 'canh-bao': 'canh-bao' };
const CO_CHU = { 'hom-nay': '#vh .vh-giu .vh-gd', khach: '#dk-box tr[data-ma]', sap: '#sap-box tr[data-ma]', thu: '#vh-thu .vh-gd', 'bieu-do': '#kb-box canvas', soi: '#soi-box .soi-bang', 'thi-truong': '#th-nbt .nbt', 'nhip-cu': '#nc-box svg', nganh: '#nganh-box tbody tr', 'hieu-qua': '#ls-box tr[data-hq="BOT"]', 'vi-the': '#vt-box tbody tr', 'trong-phien': '#tp-box tbody tr', backtest: '#bt-box details', 'canh-bao': '#cbg-box *' };
(async () => {
  const b = await chromium.launch(), loi = [], do_ = {}, goc = `http://localhost:${sv.address().port}`;
  const trang = async (w, h, kho, vai) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h }, isMobile: w < 768, hasTouch: w < 768 })).newPage(); p.ghi = []; p.hoi = []; p.hong = false;
    p.on('pageerror', e => loi.push(`${w} px, lỗi JS: ${e.message}`));
    await p.route(/^https?:\/\/(?!localhost)/, async r => {
      const q = r.request(), u = new URL(q.url()), t = u.pathname.split('/').pop(), pt = q.method();
      if (!/supabase\.co$/.test(u.hostname)) return r.abort();
      if (pt === 'OPTIONS') return r.fulfill({ status: 204 });
      if (u.pathname.includes('/auth/v1/user')) return r.fulfill({ json: { id: 'gia', email: 'gia@example.com' } });
      if (t === 'la_admin') return r.fulfill({ json: !vai });
      if (t === 'members') return r.fulfill({ json: [{ role: vai || 'admin', email: 'gia@example.com' }] });
      p.hoi.push(pt + ' ' + t); if (p.loi500 && p.loi500.test(decodeURIComponent(q.url()))) return r.fulfill({ status: 500, json: { message: 'hỏng' } });
      if (p.cham && pt === 'GET' && t === 'viec_xong') { const cu = hoi(kho, u); await new Promise(z => setTimeout(z, p.cham)); return r.fulfill({ json: cu }); }
      if (pt === 'GET') { let kq; try { kq = hoi(kho, u); } catch (e) { loi.push(e.message); return r.fulfill({ status: 400, json: {} }); } return r.fulfill({ json: kq }); }
      if (t !== 'viec_xong') return r.fulfill({ json: [] });
      p.ghi.push(pt + ' ' + (pt === 'POST' ? JSON.parse(q.postData()).khoa : u.searchParams.get('khoa')));
      if (p.hong === 'mang') return r.abort(); if (p.hong) return r.fulfill({ status: 500, json: { message: 'hỏng' } });
      if (pt === 'POST') kho.viec_xong.push({ khoa: JSON.parse(q.postData()).khoa }); else kho.viec_xong = kho.viec_xong.filter(x => !khop(x, 'khoa', u.searchParams.get('khoa')));
      return pt === 'POST' ? r.fulfill({ status: 201, body: '' }) : r.fulfill({ status: 204, body: '' });
    });
    await p.addInitScript(() => { localStorage.itcc_phien = JSON.stringify({ access_token: 'gia', refresh_token: 'gia', het_han: 4e9 }); });
    return p;
  };
  const cho = async p => { await p.waitForFunction(() => /^\d+$/.test((document.getElementById('dem-viec') || {}).textContent) && window.ITCC_KB && ITCC_KB.chonMa && document.querySelector('#th-tt .kb-ttt') && !/kiểm tra/.test(document.getElementById('th-dl').textContent)); await p.waitForTimeout(400); };
  const vao = async (p, dc) => { await p.goto(goc + '/gioi-thieu.html'); await p.goto(goc + '/tin-hieu.html' + (dc || '')); await cho(p); };
  const hien = p => p.$$eval('.th-p', a => a.filter(e => e.getBoundingClientRect().height > 0 || !e.hidden).map(e => e.id.slice(4)).join('+'));
  const den = async (p, k) => { await p.click(`[data-tab="${KHUNG[k]}"]`); if (await p.locator(`[data-xem="${k}"]`).count()) await p.click(`[data-xem="${k}"]`); };
  const chu = (p, s) => p.$eval(s, e => e.textContent.replace(/\s+/g, ' ').trim());
  const maBD = p => p.$eval('.kb-tim', e => e.value);
  const cotMa = (p, c) => p.$$eval(`#vh .${c} .vh-h`, a => a.map(e => e.querySelector('.vh-d').dataset.ma + (e.classList.contains('xong') ? '*' : '')).join());

  // Mỗi ca một trang riêng, chạy song song; một ca hỏng không che các ca khác
  const CA = {};
  for (const [w, h, man] of [[1366, 768, 1.6], [375, 812, 3]]) CA[`từng khung ${w}x${h}`] = async () => {
    const p = await trang(w, h, bang()), qua = []; await vao(p); do_[w] = {};
    assert.deepStrictEqual(await p.$$eval('.th-tab [data-tab], .th-con [data-xem]', a => [...new Set(a.map(e => e.dataset.xem || e.dataset.tab))].sort()), [...new Set(Object.keys(KHUNG).concat(Object.values(KHUNG)))].sort(), 'đủ tab và tab con theo mục 3.3');
    if (w > 768) {   // mục 7: ba cột việc trọn trong màn hình đầu, không cuộn
      const c = await p.$$eval('#vh .vh-viec > .vh-cot', a => a.map(e => { const r = e.getBoundingClientRect(); return { l: e.className, tren: r.top, duoi: r.bottom, trai: r.left, rong: r.width }; }));
      assert.ok(c.length === 3 && /vh-ban/.test(c[0].l) && /vh-mua/.test(c[1].l) && /vh-khach/.test(c[2].l), 'ba cột đúng thứ tự: ' + JSON.stringify(c));
      if (!c.every(x => x.tren >= 0 && x.duoi <= h)) qua.push('cột việc ra ngoài màn hình đầu, đáy ' + c.map(x => Math.round(x.duoi)));
      assert.ok(c.every(x => Math.abs(x.rong - c[0].rong) < 1.5 && Math.abs(x.tren - c[0].tren) < 1.5) && c[0].trai < c[1].trai && c[1].trai < c[2].trai, 'ba cột phải bằng nhau, cùng hàng');
    }
    for (const k of Object.keys(KHUNG)) {
      await den(p, k);
      if (k === 'soi') { await p.fill('#soi-ma', 'CTG'); await p.click('#soi-form button'); await p.waitForFunction(() => /CTG/.test(document.getElementById('soi-box').textContent) && document.querySelector('#soi-box .bt')); }
      await p.waitForSelector(CO_CHU[k], { timeout: 8000 }); await p.waitForTimeout(k === 'bieu-do' ? 900 : 250);
      const s = await p.evaluate(() => { const W = document.documentElement.clientWidth, lo = [];
        document.querySelectorAll('.th *, .th-dau *').forEach(e => { const r = e.getBoundingClientRect(); if (!r.width || (r.right <= W + 1 && r.left >= -1)) return; for (let a = e.parentElement; a && a.id !== 'tin-hieu'; a = a.parentElement) if (/auto|scroll|hidden/.test(getComputedStyle(a).overflowX)) return; lo.push(e.getAttribute('class') || e.tagName); });
        return { cao: Math.round(document.querySelector('footer').getBoundingClientRect().top + pageYOffset), ngang: document.documentElement.scrollWidth - W, lo: [...new Set(lo)].slice(0, 5), trong: /undefined|NaN|\[object/.test(document.querySelector('.th-p:not([hidden])').innerText) }; });
      do_[w][k] = s.cao; const h1 = await hien(p);
      if (h1 !== k) qua.push(`${k}: khung đang hiện là ${h1}`);
      if (s.ngang > 0 || s.lo.length) qua.push(`${k}: tràn ngang ${s.ngang} px ${s.lo}`);
      if (s.cao > man * h) qua.push(`${k}: cao ${s.cao} px, quá ${man * h} px`);
      if (s.trong) qua.push(k + ': có undefined/NaN trong chữ');
      const cu = await p.$$eval('#xem-' + k + ' [data-pp], #xem-' + k + ' [data-hq], #xem-' + k + ' [data-ma]', (a, d) => [...new Set(a.map(e => e.dataset.hq || (/^(QCG|LDG)$/.test(e.dataset.ma) ? e.dataset.ma : e.dataset.pp)))].filter(x => d.includes(x)), DUNG.concat('QCG', 'LDG'));
      if (cu.length) qua.push(`${k}: còn hiện phương pháp đã dừng ${cu}`);
      if (k === 'backtest') {   // vai trò theo bảng PP, không theo tên dòng
        const t = await p.$$eval('#bt-box > .th-ds > details:not(.bt-thu) > summary', a => a.map(e => e.textContent)), bo = await p.$eval('#bt-box .bt-thu', e => e.textContent);
        assert.ok(t.some(x => /^Sideway \(đang chạy thử\)/.test(x)) && t.some(x => /^Giao cắt MA20 \/ MA50 \(đang chạy thử\)/.test(x)) && !t.some(x => /3 phiên giảm|IBS/.test(x)), 'nhóm đang dùng: ' + t);
        assert.ok(/3 phiên giảm \(đã dừng\)/.test(bo) && /IBS thấp trong xu hướng tăng \(đã dừng\)/.test(bo) && /PEAD giả/.test(bo), 'nhóm đã dừng: ' + bo.slice(0, 200));
      }
      if (ANH) await p.screenshot({ path: path.join(ANH, `bo-cuc-${w}-${k}.png`), fullPage: true });
    }
    assert.deepStrictEqual(qua, []);
  };
  CA['địa chỉ cũ'] = async () => {
    const thu = async (dc, k, ma, pp) => { const p = await trang(1366, 768, bang()); await vao(p, dc); assert.strictEqual(await hien(p), k, dc); if (ma) { assert.strictEqual(await maBD(p), ma, dc); assert.ok(new RegExp(`ma=${ma}&pp=${pp}`).test(await p.evaluate(() => location.hash)), dc + ' phải giữ mã, phương pháp'); } await p.context().close(); };
    { const p = await trang(1366, 768, bang()); await vao(p, '#bieu-do&ma=HPG&pp=P3'); await p.waitForSelector('.kb-ppc', { state: 'attached' }); assert.strictEqual(await p.$eval('.kb-ppc', e => e.value), 'BOT', 'địa chỉ của phương pháp đã dừng phải mở Bot 3 lớp'); await p.context().close(); }
    const ds = [['', 'hom-nay'], ['#bieu-do&ma=HPG&pp=BOT', 'bieu-do', 'HPG', 'BOT'], ['#ma=PVD&pp=EMA', 'bieu-do', 'PVD', 'EMA'], ['#khong-co-khung-nay', 'hom-nay']].concat(Object.keys(KHUNG).map(k => ['#' + k, k]));
    await Promise.all([0, 1, 2].map(async i => { for (let j = i; j < ds.length; j += 3) await thu(...ds[j]); }));   // ba trang cùng lúc
  };
  CA['đánh dấu đã xử lý'] = async () => {
    const kho = bang(), p = await trang(1366, 768, kho); await vao(p); const o = k => `#vh .vh-xong[data-khoa="${k}"]`, so = () => chu(p, '#dem-viec');
    assert.strictEqual(await so(), '19', 'số việc = 7 bán + 7 mua + 5 khách'); assert.strictEqual(await p.locator('#vh .vh-giu .vh-xong').count(), 0, 'Đang giữ không có ô tích');
    const ds = await cotMa(p, 'vh-mua'), ma = ds.split(',')[0], bo = ds.split(',').slice(1).join();
    for (const [c, k] of [['vh-mua', 'M:' + ma], ['vh-ban', 'B:DIG'], ['vh-khach', 'K:VND']]) { await p.click(o(k + ':' + N)); await p.waitForTimeout(150); assert.ok(!(await p.$eval('#vh .' + c + ' .vh-h', e => e.querySelector('.vh-d').dataset.ma)).includes(k.slice(2)), k + ' phải rời đầu cột'); }
    assert.deepStrictEqual(p.ghi, ['M:' + ma, 'B:DIG', 'K:VND'].map(k => `POST ${k}:${N}`), 'lưu đúng khóa loại:mã:phiên'); assert.strictEqual(await so(), '16', 'việc đã tích không tính vào số việc');
    await p.click('#vh .vh-mua .vh-them'); await p.waitForTimeout(100); assert.ok((await cotMa(p, 'vh-mua')).endsWith(ma + '*') && (await cotMa(p, 'vh-mua')).startsWith(bo), 'dòng đã tích xuống cuối cột: ' + await cotMa(p, 'vh-mua'));
    assert.ok(await p.$eval('#vh .vh-mua .vh-h.xong .vh-d', e => { let v = 1; for (let a = e; a; a = a.parentElement) v *= getComputedStyle(a).opacity; return v < 1 || getComputedStyle(e).color !== getComputedStyle(document.querySelector('#vh .vh-mua .vh-h:not(.xong) .vh-d')).color || getComputedStyle(e.querySelector('.m')).color !== getComputedStyle(document.querySelector('#vh .vh-mua .vh-h:not(.xong) .m')).color; }), 'dòng đã tích phải mờ đi');
    // đọc lại ở máy khác (ngữ cảnh mới, cùng kho)
    const q = await trang(375, 812, kho); await vao(q); assert.strictEqual(await chu(q, '#dem-viec'), '16', 'điện thoại đọc lại số việc');
    for (const [c, m] of [['vh-mua', ma], ['vh-ban', 'DIG'], ['vh-khach', 'VND']]) { if (await q.locator(`#vh .${c} [data-het]`).count()) await q.click(`#vh .${c} [data-het]`); assert.ok((await cotMa(q, c)).endsWith(m + '*'), `${m} còn đánh dấu ở máy khác: ` + await cotMa(q, c)); }
    // bỏ tích
    await p.click(o('M:' + ma + ':' + N)); await p.waitForTimeout(200); assert.strictEqual(p.ghi.pop(), `DELETE eq.M:${ma}:${N}`); assert.strictEqual(await so(), '17'); assert.ok(!kho.viec_xong.some(x => x.khoa.startsWith('M:')), 'bỏ tích phải xóa ở máy chủ');
    // lưu lỗi (máy chủ báo lỗi, rồi mất mạng): cả tích lẫn bỏ tích đều trả về như cũ
    for (const kieu of ['500', 'mang']) for (const [k, cu] of [['B:NVL', 'false'], ['B:DIG', 'true']]) {
      p.hong = kieu; await p.evaluate(() => { document.getElementById('th-bao').hidden = true; }); if (!await p.locator(o(`${k}:${N}`)).count()) await p.click('#vh .vh-ban [data-het]'); await p.click(o(`${k}:${N}`)); await p.waitForTimeout(400);
      assert.deepStrictEqual([await p.getAttribute(o(`${k}:${N}`), 'aria-pressed'), await so(), await p.isVisible('#th-bao'), await chu(p, '#th-bao')], [cu, '17', true, 'Chưa lưu được, thử lại.'], `${kieu}, ${k}: phải trả về như cũ và báo`);
    }
    p.hong = false; assert.strictEqual(kho.viec_xong.length, 2);
    // phiên mới: việc cũ hiện lại vì khóa có ngày phiên
    kho.kich_ban.forEach(r => { r.ngay = SAU; if (r.trang_thai === 'MUA') r.ngay_tin_hieu = SAU; }); kho.danh_muc_khach = kho.danh_muc_khach.map(r => ({ ...r, ngay: SAU })); kho.nen_ngay = [{ ngay: SAU }];
    await q.reload(); await cho(q); assert.strictEqual(await chu(q, '#dem-viec'), '19', 'phiên mới phải hiện lại đủ việc'); assert.strictEqual(await q.locator('#vh .vh-h.xong').count(), 0);
  };
  CA['dấu đã xử lý theo phiên trong ngày'] = async () => {
    // đã tích ở phiên trước, hôm nay giá trong phiên thủng ngưỡng: việc mới, không được che
    const K = await trang(1366, 768, { ...bang(), viec_xong: [{ khoa: 'K:SSI:' + N }], gia_hien_tai: [{ ma: 'SSI', phien: SAU, gia: 24000, pct: -4, cap_nhat: SAU + 'T03:00:00Z' }] }); await vao(K);
    assert.strictEqual(await K.getAttribute('#vh .vh-xong[data-khoa^="K:SSI:"]', 'data-khoa'), 'K:SSI:' + SAU); assert.ok(!(await cotMa(K, 'vh-khach')).includes('SSI*'), 'khách thủng ngưỡng hôm nay phải hiện lại: ' + await cotMa(K, 'vh-khach'));
    // đã tích Mua mới phiên trước, hôm nay phương pháp khác báo mua lại mã đó: việc mới
    const M = await trang(1366, 768, { ...bang(), viec_xong: [{ khoa: 'M:CTD:' + N }], canh_bao_phien: [{ ngay: SAU, ma: 'CTD', phuong_phap: 'BOT', gio: '14:05', gia: 25000, noi_dung: 'x', xac_nhan: null }].concat(CBP) }); await vao(M);
    assert.ok(!(await cotMa(M, 'vh-mua')).includes('CTD*'), 'mã báo mua lại hôm nay phải hiện lại: ' + await cotMa(M, 'vh-mua'));
    // đang đọc lại dấu tích (mạng chậm) mà người dùng tích: kết quả đọc cũ về sau không được xóa dấu vừa tích
    const kho = bang(), p = await trang(1366, 768, kho), so = () => chu(p, '#dem-viec'); await vao(p); p.cham = 1200; await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(200);
    const hoi0 = p.hoi.filter(x => x === 'GET viec_xong').length; assert.ok(hoi0 > 1, 'phải đang đọc lại dấu tích');
    await p.click(`#vh .vh-xong[data-khoa="B:DIG:${N}"]`); await p.waitForTimeout(1800); assert.deepStrictEqual([p.ghi, await so()], [['POST B:DIG:' + N], '18'], 'đọc lại chậm không được đè dấu vừa tích');
  };
  CA['mất kết nối từng bảng'] = async () => {
    const mo = async (re, dc, cho2) => { const p = await trang(1366, 768, bang()); p.loi500 = re; await p.goto(goc + '/tin-hieu.html' + dc); await p.waitForFunction(cho2, null, { timeout: 8000 }); return p; };
    await Promise.all([
      mo(/them->sap=not/, '#sap', () => /Không tải được/.test((document.getElementById('sap-box') || {}).textContent)),
      mo(/nhip_ban_thao/, '#nhip-cu', () => /Không tải được/.test((document.getElementById('nc-box') || {}).textContent) && !/Đang tải/.test((document.getElementById('tt-nbt') || {}).textContent)),
      mo(/nen_ngay|thong_bao/, '', () => /Chưa kiểm tra được dữ liệu/.test((document.getElementById('th-dl') || {}).textContent)),
      (async () => { const p = await trang(1366, 768, bang()); await vao(p, '#bieu-do&ma=%E0%A4&pp=BOT'); assert.strictEqual(await hien(p), 'bieu-do', 'địa chỉ hỏng mã % vẫn phải mở trang'); })()]);
  };
  CA['nhãn dữ liệu'] = async () => {
    const ca = async (sua, nhan, lop, cu, xong) => { const p = await trang(1366, 768, { ...bang(), ...sua }); await vao(p); assert.deepStrictEqual([await chu(p, '#th-dl'), (await p.getAttribute('#th-dl', 'class')).split(' ').pop(), await p.isVisible('#th-cu')], [nhan, lop, cu]); if (xong) await xong(p); await p.context().close(); };
    const L = (id, khac) => ({ id, luc: '2026-12-23T12:05:00Z', loai: 'loi', khoa: 'sk:' + id, het_luc: null, noi_dung: '⚠️ Lỗi dữ liệu\n• Giá chưa về phiên 23/12', ...khac });
    await Promise.all([
      ca({ thong_bao: [L(1, { het_luc: '2026-12-23T13:00:00Z' }), L(2, { loai: 'tin', noi_dung: '⚠️ Áp lực bán mạnh' })] }, 'Dữ liệu phiên 23/12 đủ', 'du', false),   // lỗi đã hết và tin thường không tính
      ca({ nen_ngay: [{ ngay: SAU }] }, 'Chưa có phiên 24/12', 'cu', true, async p => assert.ok(/chưa cập nhật phiên 24\/12/.test(await chu(p, '#th-cu')))),
      ca({ thong_bao: [L(1)] }, '1 lỗi dữ liệu', 'loi', false, async p => {
        assert.ok(!await p.isVisible('#th-dl-hop')); await p.click('#th-dl'); assert.ok(await p.isVisible('#th-dl-hop')); assert.ok(/Giá chưa về phiên 23\/12 ?Phát hiện 19:05 ngày 23\/12\/2026/.test(await chu(p, '#th-dl-hop')), 'hộp lỗi: ' + await chu(p, '#th-dl-hop')); await p.keyboard.press('Escape'); assert.ok(!await p.isVisible('#th-dl-hop'), 'Esc phải đóng hộp'); })]);
  };
  CA['xếp cột Đang giữ'] = async () => {
    const kho = bang(), p = await trang(1366, 768, kho); await vao(p); const gd = () => p.$$eval('#vh .vh-gd', a => a.map(e => e.dataset.ma)), xep = async k => { await p.click(`#vh [data-xep="${k}"]`); return gd(); };
    await p.click('#vh .vh-giu [data-het]'); const theo = (f, g) => GIU.map(x => [x[0], f(x)]).sort((x, y) => (x[1] == null) - (y[1] == null) || (x[1] - y[1]) * g || x[0].localeCompare(y[0])).map(x => x[0]);
    const nm = x => Date.parse(x[1]), lai = x => x[3] / x[2] - 1, cat = x => x[4] ? x[3] / x[4] - 1 : null;
    assert.deepStrictEqual(await gd(), theo(nm, -1), 'mặc định: mua gần nhất trước'); assert.deepStrictEqual(await xep('lai'), theo(lai, 1), 'lỗ nhiều nhất trước'); assert.deepStrictEqual(await xep('lai'), theo(lai, -1), 'bấm lần nữa đảo chiều');
    assert.deepStrictEqual(await xep('cat'), theo(cat, 1), 'gần cắt lỗ nhất trước'); assert.strictEqual((await gd()).pop(), 'TCB', 'mã không có mức cắt lỗ xuống cuối'); const dongDau = await chu(p, '#vh .vh-gd[data-ma="TCB"]'); assert.ok(/—$|—\D*Từ/.test(dongDau), 'mã không có mức ghi "—": ' + dongDau);
    await p.reload(); await cho(p); await p.click('#vh .vh-giu [data-het]'); assert.deepStrictEqual(await gd(), theo(cat, 1), 'nhớ cách xếp sau khi tải lại'); assert.strictEqual(await p.getAttribute('#vh [data-xep="cat"]', 'aria-pressed'), 'true');
  };
  CA['ô tìm mã, soi mã nối biểu đồ'] = async () => {
    const p = await trang(1366, 768, bang()); await vao(p); const tim = async m => { await p.fill('#th-tim', m); await p.press('#th-tim', 'Enter'); await p.waitForTimeout(600); };
    await tim(' pvd '); assert.deepStrictEqual([await hien(p), await maBD(p)], ['bieu-do', 'PVD']); assert.ok(/pp=EMA/.test(await p.evaluate(() => location.hash)), 'mở đúng phương pháp đang giữ mã');
    await p.click('#con-soi'); await p.waitForTimeout(400); assert.strictEqual(await p.inputValue('#soi-ma'), 'PVD', 'Soi mã tự điền'); assert.ok(/PVD 21\.000/.test(await chu(p, '#soi-box .soi-tom')));
    await p.fill('#soi-gv', '20.000'); await p.press('#soi-gv', 'Enter'); await p.waitForTimeout(300); assert.ok(/Khách vốn 20\.000: đang lãi \+5,0%/.test(await chu(p, '#soi-box')));
    await tim('HPG'); await p.click('#con-soi'); await p.waitForTimeout(400); assert.deepStrictEqual([await p.inputValue('#soi-ma'), await p.inputValue('#soi-gv')], ['HPG', ''], 'đổi mã ở Biểu đồ thì soi mã mới, bỏ giá vốn của mã trước'); assert.ok(/HPG 26\.000/.test(await chu(p, '#soi-box .soi-tom')));
    await p.fill('#soi-ma', 'CTG'); await p.press('#soi-ma', 'Enter'); await p.waitForTimeout(300); await p.click('#con-bieu-do'); await p.click('#con-soi'); await p.waitForTimeout(300); assert.strictEqual(await p.inputValue('#soi-ma'), 'CTG', 'Biểu đồ chưa đổi mã thì giữ mã người dùng tự gõ');
    await p.click('#soi-box tr[data-pp="MR"]'); await p.waitForTimeout(600); assert.deepStrictEqual([await hien(p), await maBD(p)], ['bieu-do', 'CTG'], 'bấm dòng ở Soi mã mở biểu đồ');
    await p.click('#tab-hn'); await tim('ZZZ'); assert.deepStrictEqual([await hien(p), await chu(p, '#th-bao')], ['hom-nay', 'Không có ZZZ trong danh sách tín hiệu.'], 'mã lạ thì đứng yên và báo');
  };
  CA['tab con gần nhất, bàn phím'] = async () => {
    const p = await trang(375, 812, bang()); await vao(p); await den(p, 'thu'); await p.click('#tab-hq'); await p.waitForTimeout(150);
    const g = await p.$eval('#tab-hq', e => { const r = e.getBoundingClientRect(), h = e.parentElement.getBoundingClientRect(); return r.left >= h.left - 1 && r.right <= h.right + 1; }); assert.ok(g, 'tab đang chọn phải tự cuộn vào tầm nhìn');
    await p.click('#tab-td'); assert.strictEqual(await hien(p), 'thu', 'nhớ tab con gần nhất'); await p.focus('#con-thu'); await p.keyboard.press('ArrowRight'); assert.strictEqual(await hien(p), 'khach', 'mũi tên phải quay vòng trong tab con'); await p.keyboard.press('ArrowLeft'); assert.strictEqual(await hien(p), 'thu');
    assert.deepStrictEqual(await p.$$eval('.th-tab [aria-selected="true"], .th-con:not([hidden]) [aria-selected="true"]', a => a.map(e => [e.id, e.getAttribute('aria-controls')])), [['tab-td', 'xem-thu'], ['con-thu', 'xem-thu']]);
    await p.goBack(); await p.waitForTimeout(200); assert.strictEqual(await hien(p), 'khach', 'mỗi lần đổi khung là một mục lịch sử');
  };
  CA['không có việc'] = async () => {
    const kho = bang(); kho.kich_ban = kho.kich_ban.filter(r => !['MUA', 'BAN'].includes(r.trang_thai)); kho.danh_muc_khach = kho.danh_muc_khach.slice(5);
    const p = await trang(1366, 768, kho); await vao(p); assert.strictEqual(await chu(p, '#dem-viec'), '0'); assert.ok(/^Không có việc cần làm hôm nay/.test(await chu(p, '#vh'))); await p.click('#vh .vh-khong [data-di="sap"]'); assert.strictEqual(await hien(p), 'sap');
  };
  CA['người không phải admin'] = async () => {
    await Promise.all(['thanh_vien', 'cho_duyet', 'khoa'].map(async vai => { const p = await trang(1366, 768, bang(), vai); await p.goto(goc + '/tin-hieu.html#hieu-qua'); await p.waitForFunction(() => /chỉ dành cho quản trị viên/.test(document.getElementById('tin-hieu').textContent)); await p.waitForTimeout(500);
      assert.deepStrictEqual([await p.locator('.th-p, .th-tab, #th-tim, #th-dl').count(), await p.evaluate(() => typeof window.ITCC_TIN_HIEU)], [0, 'undefined'], vai + ': không dựng trang, không nạp mã');
      const cam = p.hoi.filter(x => /(kich_ban|danh_muc_khach|viec_xong|lenh_|nhip_ban_thao|canh_bao_phien|backtest)/.test(x)); assert.deepStrictEqual(cam, [], vai + ': không được hỏi số liệu tín hiệu'); }));
  };
  const kq = await Promise.all(Object.keys(CA).map(async ten => { try { await CA[ten](); return '  đạt   ' + ten; } catch (e) { loi.push(ten + ': ' + e.message); return '  HỎNG  ' + ten; } }));
  await b.close(); sv.close();
  console.log(kq.join('\n')); for (const w in do_) console.log(`  cao ${w} px (trừ chân trang): ` + Object.entries(do_[w]).map(x => x.join(' ')).join(', '));
  if (loi.length) { console.error(loi.join('\n')); process.exit(1); }
  console.log('tin_hieu_bo_cuc: đạt');
})();
