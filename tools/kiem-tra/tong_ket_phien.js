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

console.log('Tổng kết phiên: đạt (phiên ' + m.ngay + ', ' + ['thanhKhoan', 'doRong', 'ngoai', 'bieuDo', 'nganh', 'tacDong', 'tangGiam', 'nhanDinh', 'coTuc'].filter(k => m[k]).length + '/9 mục có dữ liệu)');
