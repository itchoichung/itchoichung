// Tự kiểm phần định dạng số và chọn mục của trang xuất hình Tổng kết phiên (assets/tong-ket-phien.js). Không cần trình duyệt.
// Chạy từ thư mục gốc repo:  node tools/kiem-tra/tong_ket_phien.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const T = require(path.join(process.cwd(), 'assets/tong-ket-phien.js'));
const doc = f => JSON.parse(fs.readFileSync('assets/data/' + f, 'utf8'));
const sao = o => JSON.parse(JSON.stringify(o));

// 1) Định dạng số, ngày
assert.equal(T.so(1234.5, 1), '1.234,5'); assert.equal(T.so(1605.59, 2), '1.605,59'); assert.equal(T.so(6674), '6.674');
assert.equal(T.so(-221.94, 1), '\u2212221,9'); assert.equal(T.so(-0.004, 2), '0,00'); assert.equal(T.so(1864477), '1.864.477');
assert.equal(T.so(NaN), ''); assert.equal(T.so(null), ''); assert.equal(T.so(undefined, 2), ''); assert.equal(T.so(Infinity), '');
assert.equal(T.dau(1.48, 2), '+1,48'); assert.equal(T.dau(-14, 2), '\u221214,00'); assert.equal(T.dau(0, 2), '0,00'); assert.equal(T.dau(0.001, 2), '0,00');
assert.equal(T.pct(-0.8644), '\u22120,86%'); assert.equal(T.pct(6.59), '+6,59%'); assert.equal(T.pct(null), '');
assert.equal(T.ngayVN('2026-12-23'), '23/12/2026'); assert.equal(T.isoTu('23/12/2026'), '2026-12-23'); assert.equal(T.isoTu('2026-12-23'), null);
assert.equal(T.thu('2026-12-23'), 'Thứ Tư'); assert.equal(T.thu('2026-12-27'), 'Chủ nhật'); assert.equal(T.thu('2027-01-04'), 'Thứ Hai');
assert.equal(T.sach('🔻 Hỗ trợ:  1.594   điểm'), 'Hỗ trợ: 1.594 điểm');
assert.ok(/không phải khuyến nghị đầu tư/.test(T.MIEN_TRU));

// 2) Dữ liệu thật: mô hình phải khớp file từng số
const tc = doc('trang-chu.json'), nd = doc('nhan-dinh.json'), nen = doc('vnindex-nen.json'), ct = doc('co-tuc.json');
const m = T.chonMuc({ tc, nd, nen, ct, loiNhan: '' });
assert.ok(m, 'dữ liệu thật phải dựng được hình');
const vni = tc.chi_so.find(c => c.ma === 'VNINDEX');
assert.equal(m.ngay, vni.ngay); assert.equal(T.tenFile(m), 'tong-ket-phien-' + T.isoTu(vni.ngay) + '.png');
assert.equal(m.chiSo[0].ma, 'VNINDEX'); assert.equal(m.chiSo[0].diem, vni.diem);
assert.ok(Math.abs(m.chiSo[0].doi - (vni.diem - vni.tham_chieu)) < 1e-9);
assert.ok(Math.abs(m.chiSo[0].pct - (vni.diem / vni.tham_chieu - 1) * 100) < 1e-9);
for (const c of m.chiSo) { const g = tc.chi_so.find(x => x.ma === c.ma); assert.equal(c.diem, g.diem); assert.equal(g.ngay, vni.ngay, c.ma + ': khác phiên'); }
if (m.thanhKhoan) assert.equal(m.thanhKhoan.gt, tc.do_rong.tong_gt);
if (m.doRong) assert.deepEqual([m.doRong.tang, m.doRong.giam, m.doRong.dung], [tc.do_rong.tang, tc.do_rong.giam, tc.do_rong.dung]);
if (m.ngoai) { assert.equal(tc.khoi_ngoai.ngay, m.phien); assert.equal(m.ngoai.rong, tc.khoi_ngoai.rong); assert.ok(m.ngoai.topMua.every(r => r[1] > 0) && m.ngoai.topBan.every(r => r[1] < 0)); }
if (m.bieuDo && m.bieuDo.kieu === 'nen') {
  const dl = nen.du_lieu, c = m.bieuDo.ds;
  assert.equal(c[c.length - 1][0], m.phien); assert.equal(c[c.length - 1][4], dl[dl.length - 1][4]); assert.ok(c.length <= 60 && c.length === m.bieuDo.ma20.length);
  const tb = dl.slice(-20).reduce((s, r) => s + r[4], 0) / 20;
  assert.ok(Math.abs(m.bieuDo.ma20[c.length - 1] - tb) < 1e-9, 'MA20 sai');
}
if (m.nganh) { for (let i = 1; i < m.nganh.length; i++) assert.ok(m.nganh[i - 1][1] >= m.nganh[i][1], 'ngành phải xếp giảm dần'); }
if (m.nhanDinh) { assert.equal(nd.ngay, m.phien); assert.ok(!/[\u{1F000}-\u{1FFFF}]/u.test(m.nhanDinh.tomTat)); }
if (m.coTuc) assert.ok(m.coTuc.length <= 4);
// không lọt phần khuyên hành động, tên nguồn dữ liệu, NaN vào mô hình
const chuoi = JSON.stringify(m);
for (const cam of ['NaN', 'undefined', 'fdata', 'FDATA']) assert.ok(!chuoi.includes(cam), 'mô hình có chữ cấm: ' + cam);
for (const g of (nd.muc && nd.muc.goc_nhin) || []) assert.ok(!chuoi.includes(g), 'mô hình có phần khuyên hành động của nhận định');
assert.ok(!/fdata|amibroker/i.test(fs.readFileSync('assets/tong-ket-phien.js', 'utf8')), 'mã trang có tên nguồn dữ liệu');

// 3) Thiếu từng phần dữ liệu: mục đó phải là null, các mục khác giữ nguyên
// (script tối đẩy từng file một nên có lúc lệch ngày: phần này ép các file về cùng phiên rồi mới bỏ bớt)
const day = (sua, extra) => { const d = { tc: sao(tc), nd: sao(nd), nen: sao(nen), ct: sao(ct), loiNhan: '' };
  if (d.tc.khoi_ngoai) d.tc.khoi_ngoai.ngay = m.phien; if (d.nd) d.nd.ngay = m.phien; sua(d); return T.chonMuc(Object.assign(d, extra || {})); };
assert.equal(day(d => { d.tc.chi_so = []; }), null, 'không có VN-Index thì không dựng');
assert.equal(day(d => { d.tc.chi_so[0].ngay = ''; }), null);
assert.equal(day(d => { d.tc.chi_so[0].diem = null; }), null);
assert.equal(day(d => { d.tc.chi_so = d.tc.chi_so.slice(0, 1); }).chiSo.length, 1);
if (m.chiSo.length > 1) {
  const k = tc.chi_so.findIndex(c => c.ma === m.chiSo[1].ma);
  assert.equal(day(d => { d.tc.chi_so[k].tham_chieu = 0; }).chiSo.some(c => c.ma === m.chiSo[1].ma), false, 'chỉ số thiếu tham chiếu phải bị bỏ');
  assert.equal(day(d => { d.tc.chi_so[k].ngay = '01/01/2020'; }).chiSo.length, m.chiSo.length - 1, 'chỉ số khác phiên phải bị bỏ');
}
if (tc.khoi_ngoai && typeof tc.khoi_ngoai.rong === 'number') {
  assert.equal(day(d => { delete d.tc.khoi_ngoai; }).ngoai, null);
  assert.equal(day(d => { d.tc.khoi_ngoai.ngay = '2020-01-01'; }).ngoai, null, 'khối ngoại khác ngày phải ẩn');
  assert.equal(day(d => { d.tc.khoi_ngoai.rong = 'x'; }).ngoai, null);
  assert.equal(day(d => { d.tc.khoi_ngoai.top_mua = []; d.tc.khoi_ngoai.top_ban = null; }).ngoai.topMua, null);
}
assert.equal(day(d => { delete d.tc.do_rong; }).doRong, null); assert.equal(day(d => { delete d.tc.do_rong; }).thanhKhoan, null);
if (m.thanhKhoan) assert.equal(day(d => { d.tc.do_rong.gt_tb20 = 0; }).thanhKhoan.soTb20, null);
assert.equal(day(d => { d.nd = null; }).nhanDinh, null);
if (nd && nd.muc && T.sach(nd.muc.tom_tat)) {
  assert.equal(day(d => { d.nd.ngay = '2020-01-01'; }).nhanDinh, null, 'nhận định phiên cũ phải ẩn');
  assert.equal(day(d => { d.nd.muc.tom_tat = ' '; }).nhanDinh, null);
  assert.deepEqual(day(d => { d.nd.ho_tro = null; d.nd.khang_cu = [[null, 'x']]; }).nhanDinh.hoTro, []);
}
assert.equal(day(d => { d.ct = null; }).coTuc, null); assert.equal(day(d => { d.ct = { ds: [] }; }).coTuc, null);
const khongNen = day(d => { d.nen = null; });
assert.ok(khongNen.bieuDo === null || khongNen.bieuDo.kieu === 'duong', 'thiếu nến thì dùng đường hoặc ẩn');
assert.equal(day(d => { d.nen = null; if (d.tc.mo_rong) delete d.tc.mo_rong.xu_huong; }).bieuDo, null);
if (m.bieuDo && m.bieuDo.kieu === 'nen') assert.equal(day(d => { d.nen.du_lieu.pop(); delete d.tc.mo_rong.xu_huong; }).bieuDo, null, 'nến chưa có phiên này thì không vẽ nến');
const trong = day(d => { delete d.tc.mo_rong; delete d.tc.noi_bat; });
assert.equal(trong.nganh, null); assert.equal(trong.tacDong, null); assert.equal(trong.tangGiam, null);
if (m.nganh) assert.equal(day(d => { d.tc.mo_rong.nganh = d.tc.mo_rong.nganh.slice(0, 1); }).nganh, null);
// lịch cổ tức: chỉ ngày sau phiên, trong 7 ngày, tối đa 4 dòng, xếp theo ngày
const p = m.phien, cong = n => { const d = new Date(p + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const lich = day(d => { d.ct = {}; d.ct.ds = [['AAA', 'tien', 1500, cong(0), cong(1)], ['BBB', 'tien', 1000, cong(3), cong(4)], ['CCC', 'cp', 12.5, cong(1), cong(2)], ['DDD', 'thuong', 10, cong(7), cong(8)], ['EEE', 'tien', 500, cong(8), cong(9)], ['FFF', 'la', 1, cong(2), cong(3)], ['GGG', 'tien', null, cong(2), cong(3)]]; }).coTuc;
assert.deepEqual(lich.map(r => r.ma), ['CCC', 'BBB', 'DDD']);
assert.deepEqual(lich.map(r => r.moTa), ['cổ phiếu 12,5%', 'tiền mặt 1.000 đ/cp', 'cổ phiếu thưởng 10%']);
// lời nhắn: cắt 300 ký tự, để trống thì ẩn
assert.equal(day(() => {}, { loiNhan: '   ' }).loiNhan, null);
assert.equal(day(() => {}, { loiNhan: 'a'.repeat(500) }).loiNhan.length, T.LOI_NHAN_TOI_DA);
assert.equal(day(() => {}, { loiNhan: ' Chào  anh chị ' }).loiNhan, 'Chào anh chị');
// dữ liệu rỗng hoàn toàn
assert.equal(T.chonMuc({}), null); assert.equal(T.chonMuc(null), null);
const toiThieu = T.chonMuc({ tc: { chi_so: [{ ma: 'VNINDEX', ten: 'VN-Index', ngay: '23/12/2026', diem: 1600, tham_chieu: 1600 }] } });
assert.ok(toiThieu && !toiThieu.ngoai && !toiThieu.bieuDo && !toiThieu.nganh && !toiThieu.nhanDinh && !toiThieu.coTuc && !toiThieu.loiNhan);
assert.equal(toiThieu.chiSo[0].doi, 0);

// 4) Tổng kết tuần (dac-ta/tong-ket-tuan-a4.md): dữ liệu dựng sẵn, biết trước đáp số
assert.equal(T.thuHai('2026-12-24'), '2026-12-21'); assert.equal(T.thuHai('2026-12-21'), '2026-12-21'); assert.equal(T.thuHai('2026-12-27'), '2026-12-21'); assert.equal(T.thuHai('2027-01-01'), '2026-12-28');
assert.ok(/không phải khuyến nghị đầu tư/.test(T.MIEN_TRU_TUAN));
const ngayGD = []; for (let d = new Date(Date.UTC(2026, 10, 2)); ngayGD.length < 40; d.setUTCDate(d.getUTCDate() + 1)) if (d.getUTCDay() % 6) ngayGD.push(d.toISOString().slice(0, 10));
// 40 phiên từ 02/11 tới 25/12/2026 (thứ Sáu); đóng cửa 1000, 1001, ... 1039
const gia = ngayGD.map((n, i) => [n, 1000 + i - 0.5, 1000 + i + 2, 1000 + i - 3, 1000 + i]);
const ngan = n => n.slice(8, 10) + '/' + n.slice(5, 7);
const mauTuan = () => ({
  tc: { cot: ['ma', 'nganh', 'gia', 'pct', 'gt'], ma: [['AAA', 'x', 1, 1, 9], ['BBB', 'x', 1, 1, 9], ['CCC', 'x', 1, 1, 0.5], ['DDD', 'x', 1, 1, 9]],
    chi_so: [{ ma: 'VNINDEX', ten: 'VN-Index', ngay: '25/12/2026', diem: 1039, tham_chieu: 1038, spark: gia.map(r => r[4]) }, { ma: 'VN30', ten: 'VN30', ngay: '25/12/2026', diem: 1100, tham_chieu: 1090, spark: gia.map((r, i) => 1000 + i * 2.5) }],
    khoi_ngoai: { ngay: '2026-12-25', lich_su: ngayGD.map((n, i) => [n, 100 + i, 90, 10 + i]), tich_luy: { 5: { tu: '2026-12-21', den: '2026-12-25', top_mua: [['AAA', 12.5]], top_ban: [['BBB', -7]] } } },
    mo_rong: { phien: '25/12/2026', thanh_khoan: { ngay: ngayGD.map(ngan), gt: ngayGD.map((n, i) => 1000 + i * 10) },
      pct_khung: { cot: ['1t', '1th', '3th'], ma: Object.assign({ AAA: [5, 0, 0], BBB: [-4, 0, 0], CCC: [30, 0, 0], DDD: [0, 0, 0] }, Object.fromEntries(Array.from({ length: 60 }, (x, i) => ['Z' + i, [i % 3 - 1, 0, 0]]))) },
      anh_huong: { '1t': { keo_tang: [['AAA', 1.5]], keo_giam: [['BBB', -2.5]] } },
      nganh: [{ ten: 'Một', so_ma: 9, pct: { '1p': 9, '1t': 1 } }, { ten: 'Hai', so_ma: 9, pct: { '1p': -9, '1t': 3 } }, { ten: 'Ít mã', so_ma: 2, pct: { '1t': 50 } }] } },
  nen: { du_lieu: sao(gia) },
  ct: { ds: [['AAA', 'tien', 1000, '2026-12-28', '2026-12-29'], ['BBB', 'cp', 12.5, '2027-01-03', '2027-01-04'], ['CCC', 'tien', 500, '2027-01-04', '2027-01-05'], ['DDD', 'tien', 500, '2026-12-25', '2026-12-28']] },
  lk: { cot: ['gio', 'nuoc', 'ten', 'ten_goc', 'muc'], ds: [['2026-12-29T20:30', 'us', 'Chỉ số giá tiêu dùng', 'CPI', 'cao'], ['2026-12-30T20:30', 'us', 'Final GDP', 'Final GDP', 'cao'], ['2026-12-30T08:00', 'cn', 'Tin mức vừa', 'x', 'vua'], ['2026-12-24T08:00', 'us', 'Đã qua', 'y', 'cao'], ['2027-01-01T08:00', 'jp', 'Nghỉ lễ', 'Bank Holiday', 'nghi'], ['2027-01-05T08:00', 'us', 'Quá xa', 'z', 'cao']] },
  loiNhan: '' });
const w = T.chonTuan(mauTuan());
assert.equal(w.kieu, 'tuan'); assert.equal(w.tu, '2026-12-21'); assert.equal(w.soPhien, 5); assert.equal(w.ngay, '21/12 – 25/12/2026'); assert.equal(T.tenFile(w), 'tong-ket-tuan-2026-12-25.png');
assert.equal(w.chiSo[0].diem, 1039); assert.equal(w.chiSo[0].doi, 5); assert.ok(Math.abs(w.chiSo[0].pct - 5 / 1034 * 100) < 1e-9); assert.equal(w.chiSo[0].cao, 1041); assert.equal(w.chiSo[0].thap, 1032);
assert.equal(w.chiSo[1].ma, 'VN30'); assert.equal(w.chiSo[1].doi, 12.5);
assert.equal(w.thanhKhoan.gt, 1370); assert.ok(Math.abs(w.thanhKhoan.soTruoc - (1370 / 1320 - 1) * 100) < 1e-9);   // tuần 1350..1390, tuần trước 1300..1340
assert.equal(w.ngoai.rong, 45 + 46 + 47 + 48 + 49); assert.equal(w.ngoai.ban, 450); assert.deepEqual(w.ngoai.topMua, [['AAA', 12.5]]);
assert.equal(w.khung5.trung, true); assert.equal(w.khung5.nhan, 'trong tuần');
assert.deepEqual([w.doRong.tang, w.doRong.giam, w.doRong.dung], [22, 21, 21]);   // AAA, CCC + 20 mã Z tăng; BBB + 20 giảm; DDD + 20 đứng
assert.equal(w.tungPhien.length, 5); assert.equal(w.tungPhien[0].thu, 'Thứ Hai'); assert.equal(w.tungPhien[4].doi, 1); assert.equal(w.tungPhien[4].gt, 1390); assert.equal(w.tungPhien[4].ngoai, 49);
assert.deepEqual(w.nganh, [['Hai', 3], ['Một', 1]]);   // dùng cột 1 tuần, bỏ ngành dưới 5 mã
assert.deepEqual(w.tacDong, { tang: [['AAA', 1.5]], giam: [['BBB', -2.5]] });
assert.equal(w.tangGiam.tang[0][0], 'AAA', 'mã giao dịch dưới 5 tỷ (CCC) không vào bảng tăng mạnh'); assert.equal(w.tangGiam.giam[0][0], 'BBB');
assert.deepEqual(w.lich, [{ ngay: '29/12', moTa: 'Mỹ: Chỉ số giá tiêu dùng' }, { ngay: '01/01', moTa: 'Nhật Bản: Nghỉ lễ' }]);   // bỏ tin chưa dịch, mức vừa, đã qua, quá xa
assert.deepEqual(w.coTuc.map(r => r.ma), ['AAA', 'BBB']);   // sau phiên cuối tới hết Chủ nhật tuần kế tiếp
assert.equal(w.bieuDo.ds.length, 40); assert.equal(w.bieuDo.tuTuan, 35); assert.equal(w.nhanDinh, null);
// tuần thiếu phiên: số theo mã phải ghi rõ là 5 phiên
const tuan4 = (() => { const d = mauTuan(); d.nen.du_lieu.pop(); d.tc.chi_so.forEach(c => { c.ngay = '24/12/2026'; c.spark.pop(); }); d.tc.mo_rong.phien = '24/12/2026'; d.tc.khoi_ngoai.ngay = '2026-12-24'; d.tc.khoi_ngoai.tich_luy[5].den = '2026-12-24';
  d.tc.mo_rong.thanh_khoan.ngay.pop(); d.tc.mo_rong.thanh_khoan.gt.pop(); return T.chonTuan(d); })();
assert.equal(tuan4.soPhien, 4); assert.equal(tuan4.khung5.trung, false); assert.equal(tuan4.khung5.nhan, '5 phiên 18/12 – 24/12'); assert.equal(tuan4.doRong.nhan, 'Số mã tăng giảm 5 phiên'); assert.equal(tuan4.chiSo[0].doi, 4);
// thiếu, lệch dữ liệu: mục ẩn
const suaT = f => { const d = mauTuan(); f(d); return T.chonTuan(d); };
assert.equal(suaT(d => { d.nen = null; }), null, 'không có file nến thì không dựng hình tuần');
assert.equal(suaT(d => { d.nen.du_lieu.pop(); }), null, 'file nến chưa có phiên gần nhất');
assert.equal(suaT(d => { d.tc.chi_so[0].spark[38] = 1; }).chiSo.length, 1, 'chuỗi 60 phiên lệch file nến thì bỏ VN30');
assert.equal(suaT(d => { d.tc.khoi_ngoai.lich_su.splice(37, 1); }).ngoai, null, 'thiếu một phiên khối ngoại thì ẩn');
assert.equal(suaT(d => { d.tc.khoi_ngoai.tich_luy[5].den = '2026-12-24'; }).ngoai.topMua, null);
assert.equal(suaT(d => { d.tc.mo_rong.thanh_khoan.ngay[39] = '01/01'; }).thanhKhoan, null);
const lech = suaT(d => { d.tc.mo_rong.phien = '24/12/2026'; });
assert.ok(!lech.khung5 && !lech.doRong && !lech.nganh && !lech.tacDong && !lech.tangGiam && lech.ngoai && lech.thanhKhoan, 'số theo mã lệch phiên thì ẩn, số theo chỉ số giữ');
assert.equal(suaT(d => { d.lk = null; d.ct = null; }).lich, null);
for (const x of [w, tuan4, lech]) assert.ok(!/NaN|undefined|Infinity/.test(JSON.stringify(x)));
// dữ liệu thật (các file có lúc lệch ngày nên chỉ kiểm khi dựng được)
const wt = T.chonTuan({ tc, nen, ct, lk: fs.existsSync('assets/data/lich-kinh-te.json') ? doc('lich-kinh-te.json') : null, loiNhan: '' });
if (wt) {
  const dl = nen.du_lieu, i0 = dl.findIndex(r => r[0] >= wt.tu);
  assert.equal(dl.length - i0, wt.soPhien); assert.equal(wt.chiSo[0].diem, dl[dl.length - 1][4]); assert.ok(Math.abs(wt.chiSo[0].doi - (dl[dl.length - 1][4] - dl[i0 - 1][4])) < 1e-9);
  if (wt.ngoai) { const ls = tc.khoi_ngoai.lich_su.filter(r => r[0] >= wt.tu); assert.ok(Math.abs(wt.ngoai.rong - ls.reduce((s, r) => s + r[3], 0)) < 1e-6); }
  assert.ok(!/NaN|undefined|Infinity|fdata/i.test(JSON.stringify(wt)));
}

// 4b) Gói 5 phút: chỉ ghép khi phiên của gói mới hơn; không trộn số phiên trước
{
  const goi = (asof, luc) => { const g = sao(tc); g.asof = asof; g.cap_nhat = luc + ' ' + asof; g.chi_so.forEach(c => { c.ngay = asof; }); delete g.mo_rong;
    g.khoi_ngoai = null; g.xh_tp = { phien: T.isoTu(asof), giam_manh: tc.mo_rong.xep_hang.giam_manh }; g.nganh_tp = { nganh: tc.mo_rong.nganh };
    g.trong_ngay = { VNINDEX: [['09:20', vni.diem - 5, 1], ['10:00', vni.diem + 7, 2], ['10:30', vni.diem - 9, 3]] }; return { khoa: 'song', du_lieu: g }; };
  const c = new Date(T.isoTu(tc.asof) + 'T00:00:00Z'); c.setUTCDate(c.getUTCDate() + 1); const iso = c.toISOString().slice(0, 10), sau = T.ngayVN(iso);
  assert.equal(T.ghepPhien(tc, nen, goi(tc.asof, '15:10')), null, 'cùng phiên: dùng bản cuối ngày'); assert.equal(T.ghepPhien(tc, nen, null), null);
  const a = T.ghepPhien(tc, nen, goi(sau, '10:35')), b = T.ghepPhien(tc, nen, goi(sau, '15:10'));
  assert.ok(a.tam && !b.tam);
  const ma = T.chonMuc({ tc: a.tc, nen: a.nen, nd, ct, luc: a.luc, tam: a.tam }), mb = T.chonMuc({ tc: b.tc, nen: b.nen, nd, ct, luc: b.luc, tam: b.tam });
  assert.equal(ma.phien, iso); assert.ok(/10:35/.test(ma.nhanDau)); assert.equal(mb.nhanDau, 'TỔNG KẾT PHIÊN'); assert.equal(ma.thanhKhoan.soTb20, null); assert.ok(mb.thanhKhoan.soTb20 != null);
  assert.equal(ma.nhanDinh, null, 'nhận định phiên trước không được lọt vào'); assert.equal(ma.ngoai, null); assert.equal(T.tenFile(ma), 'tong-ket-phien-' + iso + '-10h35.png');
  assert.deepEqual(mb.bieuDo.ds[mb.bieuDo.ds.length - 1], [iso, vni.diem - 5, vni.diem + 7, vni.diem - 9, vni.diem]);
  const e = tc.mo_rong.anh_huong['1p'];   // cùng số liệu thì phải ra gần đúng danh sách của bản cuối ngày
  assert.equal(mb.tacDong.tang[0][0], e.keo_tang[0][0]); assert.ok(Math.abs(mb.tacDong.tang[0][1] - e.keo_tang[0][1]) < 0.15, 'lệch công thức mã tác động');
  assert.equal(nen.du_lieu[nen.du_lieu.length - 1][0], T.isoTu(tc.asof), 'không sửa dữ liệu gốc');
}

// 5) Phiếu một mã (dac-ta/phieu-mot-ma.md): dữ liệu dựng sẵn, biết trước đáp số
assert.equal(T.trungVi([3, 1, 2]), 2); assert.equal(T.trungVi([4, 1, 3, 2]), 2.5); assert.equal(T.trungVi([]), null);
assert.ok(/không phải khuyến nghị đầu tư/.test(T.MIEN_TRU_MA));
const ngayM = []; for (let d = new Date(Date.UTC(2025, 11, 1)); ngayM.length < 260; d.setUTCDate(d.getUTCDate() + 1)) if (d.getUTCDay() % 6) ngayM.push(d.toISOString().slice(0, 10));
const mauMa = () => ({ ma: 'aaa', gia: { symbol: 'AAA', bars: ngayM.map((n, i) => [n, 10000 + i * 10, 10000 + i * 10 + 50, 10000 + i * 10 - 50, 10000 + i * 10, 1e6 + i]) },   // đóng cửa 10.000 ... 12.590
  lm: { cot: ['ma', 'ten', 'nganh', 'san', 'gia'], ma: [['AAA', 'Công ty A', 'Thép', 'HOSE', 12000], ['BBB', 'Công ty B', 'Thép', 'HNX', 20000], ['CCC', 'Công ty C', 'Thép', 'HOSE', 30000], ['DDD', 'Công ty D', 'Thép', 'HOSE', 5000]] },
  tt: { ma: { AAA: { eps: 1259, bvps: 6295, roe: 20, cp: 1e9, quy: 'Q3/26' }, BBB: { eps: 1000, bvps: 10000 }, CCC: { eps: 1000, bvps: 10000 }, DDD: { eps: -5, bvps: 10000 } } },
  dn: { ma: { AAA: { y: 'Câu điểm nhấn.' } }, nganh: [['Nhóm thép', 'x', 'mid', 'y', ['AAA', 'BBB', 'CCC', 'DDD'], '1']] },
  tc: { cot: ['ma', 'nganh', 'gia'], ma: [['CCC', 'x', 40000]] },
  sk: { lich: { ds: [['AAA', 'quyen', 50, '2027-01-20', '2027-01-21', 10000], ['AAA', 'tien', 500, '2026-11-01', '2026-11-02', null], ['BBB', 'tien', 500, '2027-01-20', '2027-01-21', null]] } },
  ct: { ds: [['AAA', 'tien', 1500, '2027-01-10', '2027-01-11'], ['AAA', 'quyen', 50, '2027-01-20', '2027-01-21']] },
  ctck: [{ ten: 'CTCK Một', ngay: '03/12', gia: 15000 }, { ten: 'CTCK Hai', ngay: '10/11', gia: 13000 }, { ten: '', ngay: '', gia: 1 }, { ten: 'Hỏng', ngay: '', gia: NaN }], loiNhan: '' });
const pm = T.chonMa(mauMa()), cuoiM = ngayM[259];
assert.equal(pm.kieu, 'ma'); assert.equal(pm.ma, 'AAA'); assert.equal(pm.phien, cuoiM); assert.equal(T.tenFile(pm), 'phieu-AAA-' + cuoiM + '.png');
assert.equal(pm.chiSo[0].diem, 12590); assert.equal(pm.chiSo[0].doi, 10); assert.equal(pm.ten, 'Công ty A'); assert.equal(pm.san, 'HOSE'); assert.equal(pm.diemNhan, 'Câu điểm nhấn.');
assert.deepEqual(pm.khung.map(k => k.nhan), ['1 tháng', '3 tháng', '6 tháng']); assert.ok(Math.abs(pm.khung[0].pct - (12590 / 12380 - 1) * 100) < 1e-9); assert.ok(Math.abs(pm.khung[2].pct - (12590 / 11330 - 1) * 100) < 1e-9);
assert.deepEqual(pm.nam, { cao: 12640, thap: 10050 }); assert.equal(pm.kl20, 1e6 + 249.5); assert.equal(pm.bieuDo.ds.length, 126); assert.equal(pm.bieuDo.ds[125][4], 12590);
assert.equal(pm.dinhGia.pe, 10); assert.equal(pm.dinhGia.pb, 2); assert.equal(pm.dinhGia.vonHoa, 12590); assert.equal(pm.dinhGia.nhom, 'Nhóm thép');
assert.equal(pm.dinhGia.soPe, 3); assert.equal(pm.dinhGia.tvPe, 20, 'P/E nhóm: AAA 10, BBB 20 (giá gốc), CCC 40 (giá mới); DDD lỗ bị bỏ'); assert.equal(pm.dinhGia.soPb, 4); assert.equal(pm.dinhGia.tvPb, 2);
assert.deepEqual(pm.suKien, [{ ngay: '10/01', moTa: 'Cổ tức tiền mặt 1.500 đ/cp' }, { ngay: '20/01', moTa: 'Quyền mua cổ phiếu 50%, giá 10.000 đ/cp' }]);   // bỏ dòng đã qua, dòng mã khác, dòng trùng
assert.deepEqual(pm.ctck, { ds: [{ ten: 'CTCK Một', ngay: '03/12', gia: 15000 }, { ten: 'CTCK Hai', ngay: '10/11', gia: 13000 }], soCtck: 2, trungVi: 14000 });
const suaM = f => { const d = mauMa(); f(d); return T.chonMa(d); };
assert.equal(suaM(d => { d.gia = null; }), null); assert.equal(suaM(d => { d.ma = 'AAAA'; }), null); assert.equal(suaM(d => { d.gia.symbol = 'BBB'; }), null, 'file giá của mã khác');
assert.equal(suaM(d => { d.ctck = null; }).ctck, null); assert.equal(suaM(d => { d.sk = null; d.ct = null; }).suKien, null);
assert.equal(suaM(d => { d.tt = null; }).dinhGia, null); assert.equal(suaM(d => { d.dn.nganh[0][4] = ['AAA', 'BBB']; }).dinhGia.tvPe, null, 'nhóm dưới 3 mã có số thì không có trung vị');
const itDL = suaM(d => { d.gia.bars = d.gia.bars.slice(-40); d.lm = null; d.dn = null; });
assert.deepEqual(itDL.khung.map(k => k.nhan), ['1 tháng']); assert.equal(itDL.nam, null); assert.equal(itDL.diemNhan, null); assert.equal(itDL.ten, null);
for (const x of [pm, itDL]) assert.ok(!/NaN|undefined|Infinity/.test(JSON.stringify(x)));
// dữ liệu thật: P/E khớp phép chia giá cho EPS
const giaT = doc('hpg.json'), ttT = doc('thong-tin-ma.json');
const pt = T.chonMa({ ma: 'HPG', gia: giaT, lm: doc('loc-ma.json'), tt: ttT, dn: doc('diem-nhan.json'), tc, ct, sk: fs.existsSync('assets/data/su-kien-dn.json') ? doc('su-kien-dn.json') : null });
assert.ok(pt, 'HPG phải dựng được phiếu'); assert.equal(pt.chiSo[0].diem, giaT.bars[giaT.bars.length - 1][4]); assert.equal(pt.ctck, null, 'không đưa nội dung khóa thì không có mục CTCK');
if (ttT.ma.HPG && ttT.ma.HPG.eps > 0) assert.ok(Math.abs(pt.dinhGia.pe - pt.chiSo[0].diem / ttT.ma.HPG.eps) < 1e-9);
assert.ok(!/NaN|undefined|Infinity|fdata/i.test(JSON.stringify(pt)));

console.log('Tổng kết phiên: đạt (phiên ' + m.ngay + ', ' + ['thanhKhoan', 'doRong', 'ngoai', 'bieuDo', 'nganh', 'tacDong', 'tangGiam', 'nhanDinh', 'coTuc'].filter(k => m[k]).length + '/9 mục có dữ liệu); tuần: đạt' + (wt ? ' (' + wt.ngay + ', ' + wt.soPhien + ' phiên)' : ' (dữ liệu thật chưa đủ để dựng)') + '; phiếu một mã: đạt');
