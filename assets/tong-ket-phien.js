/* Xuất hình A4 "Tổng kết phiên", "Tổng kết tuần" và "Phiếu một mã" (đặc tả: dac-ta/tong-ket-phien-a4.md, tong-ket-tuan-a4.md, phieu-mot-ma.md ở kho công cụ).
   Bản gốc: build/tong_ket_phien.js, build.py chép sang assets/tong-ket-phien.js.
   Dựng hoàn toàn trong trình duyệt bằng <canvas>, đọc file công khai trong assets/data/; bản Phiên ghép thêm gói 5 phút (trang_chu_goi) khi gói mới hơn.
   Ba phần: 1) định dạng số, ngày; 2) chọn mục từ dữ liệu (không đụng DOM, có bài tự kiểm
   tools/kiem-tra/tong_ket_phien.js); 3) vẽ và phần trang. */
(function (goc) {
  'use strict';

  /* ===== 1. Định dạng ===== */
  var TRU = '\u2212';   // dấu trừ
  function coSo(x) { return typeof x === 'number' && isFinite(x); }
  function so(x, tp) {   // 1234.5 -> "1.234,5"
    if (!coSo(x)) return '';
    tp = tp || 0;
    var am = x < 0, s = Math.abs(x).toFixed(tp), p = s.split('.');
    if (+s === 0) am = false;
    p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (am ? TRU : '') + p[0] + (p[1] ? ',' + p[1] : '');
  }
  function dau(x, tp) {   // có dấu: "+1,20", "−0,86", "0,00"
    var s = so(x, tp);
    return s && x > 0 && s.replace(/[.,0]/g, '') !== '' ? '+' + s : s;
  }
  function pct(x, tp) { var s = dau(x, tp == null ? 2 : tp); return s ? s + '%' : ''; }
  function isoTu(vn) { var m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(vn || ''); return m ? m[3] + '-' + m[2] + '-' + m[1] : null; }
  function ngayVN(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; }
  function ngayNgan(iso) { return ngayVN(iso).slice(0, 5); }
  var THU = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  function thu(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? THU[new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).getUTCDay()] : ''; }
  function congNgay(iso, n) { var d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function sach(s) {   // bỏ biểu tượng cảm xúc, gom khoảng trắng
    return String(s == null ? '' : s).replace(/[\u{1F000}-\u{1FFFF}\u{2190}-\u{21FF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/gu, '').replace(/\s+/g, ' ').trim();
  }

  /* ===== 2. Chọn mục: dữ liệu thô -> mô hình hình vẽ. Mục thiếu dữ liệu = null. ===== */
  var LOI_NHAN_TOI_DA = 300;
  function capSo(ds, kiem) {   // [[ma, số, ...]] -> chỉ giữ dòng hợp lệ
    return (Array.isArray(ds) ? ds : []).filter(function (r) { return Array.isArray(r) && typeof r[0] === 'string' && coSo(r[1]) && (!kiem || kiem(r)); });
  }
  // Ghép gói 5 phút trong phiên (bảng trang_chu_goi) lên bản cuối ngày. Chỉ dùng khi phiên của gói MỚI HƠN bản cuối ngày; tối có bản chính thức thì trả lại nguyên bản.
  // Mục nào gói không có (nhận định) thì để trống, không lấy số phiên trước. Trả về { tc, nen, luc, tam } hoặc null.
  function ghepPhien(tc, nen, g) {
    var x = g && g.du_lieu;
    if (!tc || !x || !Array.isArray(x.ma) || !Array.isArray(x.cot) || !Array.isArray(x.chi_so)) return null;
    var p0 = isoTu(tc.asof), p1 = isoTu(x.asof), luc = /^\d{2}:\d{2}/.exec(x.cap_nhat || '');
    var vni = x.chi_so.filter(function (c) { return c && c.ma === 'VNINDEX' && isoTu(c.ngay) === p1 && coSo(c.diem) && c.tham_chieu > 0; })[0];
    if (!p0 || !p1 || p1 <= p0 || !vni || !luc) return null;
    luc = luc[0];
    var o = {}, k; for (k in x) o[k] = x[k];
    var tam = luc < '15:00', xh = x.xh_tp && x.xh_tp.phien === p1 ? x.xh_tp : null;
    if (o.do_rong && tam) { o.do_rong = Object.assign({}, o.do_rong, { gt_tb20: null }); }   // chưa hết phiên: không so với trung bình cả phiên

    // Mã tác động: cùng công thức trang_chu_mo_rong.py (thay đổi vốn hóa / tổng vốn hóa tham chiếu × điểm tham chiếu, chỉnh khớp điểm thực)
    var iM = x.cot.indexOf('ma'), iP = x.cot.indexOf('pct'), iV = x.cot.indexOf('vh'), bo = {}, tong = 0, tho = 0, ah = null;
    (Array.isArray(x.penny) ? x.penny : []).forEach(function (m) { bo[m] = 1; });
    var ds = x.ma.filter(function (r) { return Array.isArray(r) && coSo(r[iP]) && r[iP] > -100 && r[iV] > 0; }).map(function (r) { var t = r[iV] / (1 + r[iP] / 100); tong += t; return [r[iM], r[iV] - t]; });
    if (ds.length > 50) {
      ds.forEach(function (r) { r[1] = r[1] / tong * vni.tham_chieu; tho += r[1]; });
      var thuc = vni.diem - vni.tham_chieu, hs = Math.abs(tho) > 1e-9 && thuc / tho > 0 ? thuc / tho : 1;
      ds = ds.filter(function (r) { return !bo[r[0]]; }).map(function (r) { return [r[0], Math.round(r[1] * hs * 100) / 100]; }).sort(function (a, b) { return b[1] - a[1]; });
      ah = { '1p': { keo_tang: ds.filter(function (r) { return r[1] > 0; }).slice(0, 8), keo_giam: ds.filter(function (r) { return r[1] < 0; }).reverse().slice(0, 8) } };
    }
    o.mo_rong = { nganh: x.nganh_tp && x.nganh_tp.nganh, anh_huong: ah, xep_hang: xh ? { giam_manh: xh.giam_manh } : null };

    // Nến hôm nay: gói chỉ có mốc 5 phút của chỉ số, mở/cao/thấp lấy theo các mốc đó
    var n2 = nen, moc = x.trong_ngay && Array.isArray(x.trong_ngay.VNINDEX) ? x.trong_ngay.VNINDEX.map(function (r) { return r && r[1]; }).filter(coSo) : [];
    var dl = nen && Array.isArray(nen.du_lieu) ? nen.du_lieu : [];
    if (moc.length >= 2 && dl.length && dl[dl.length - 1][0] === p0) {
      var het = moc.concat([vni.diem]);
      n2 = Object.assign({}, nen, { du_lieu: dl.concat([[p1, moc[0], Math.max.apply(null, het), Math.min.apply(null, het), vni.diem]]) });
    }
    return { tc: o, nen: n2, luc: luc, tam: tam };
  }
  function chonMuc(d) {
    d = d || {};
    var tc = d.tc || {}, nd = d.nd, nen = d.nen, ct = d.ct, mr = tc.mo_rong || {};
    var dsCS = Array.isArray(tc.chi_so) ? tc.chi_so : [];
    var vni = dsCS.filter(function (c) { return c && c.ma === 'VNINDEX'; })[0];
    var phien = vni && isoTu(vni.ngay);
    if (!phien) return null;
    var m = { kieu: 'phien', phien: phien, ngay: ngayVN(phien), thu: thu(phien), phamVi: 'HOSE', nhanDau: 'TỔNG KẾT PHIÊN' };
    m.dongNgay = m.thu + ', ' + m.ngay;
    if (d.tam) { m.luc = d.luc; m.nhanDau = 'TRONG PHIÊN, TẠM TÍNH LÚC ' + d.luc; }

    // Chỉ số: VN-Index đứng đầu, chỉ lấy chỉ số cùng phiên và đủ số
    m.chiSo = dsCS.filter(function (c) { return c && coSo(c.diem) && coSo(c.tham_chieu) && c.tham_chieu > 0 && isoTu(c.ngay) === phien; })
      .map(function (c) { return { ma: c.ma, ten: c.ten || c.ma, diem: c.diem, doi: c.diem - c.tham_chieu, pct: (c.diem / c.tham_chieu - 1) * 100 }; });
    if (!m.chiSo.length || m.chiSo[0].ma !== 'VNINDEX') return null;

    var dr = tc.do_rong || {};
    m.thanhKhoan = coSo(dr.tong_gt) && dr.tong_gt > 0 ? { gt: dr.tong_gt, soTb20: coSo(dr.gt_tb20) && dr.gt_tb20 > 0 ? (dr.tong_gt / dr.gt_tb20 - 1) * 100 : null } : null;
    m.doRong = coSo(dr.tang) && coSo(dr.giam) && coSo(dr.dung) && dr.tang + dr.giam + dr.dung > 0
      ? { tang: dr.tang, giam: dr.giam, dung: dr.dung, tran: coSo(dr.tran) ? dr.tran : null, san: coSo(dr.san) ? dr.san : null } : null;

    var kn = tc.khoi_ngoai;
    m.ngoai = kn && kn.ngay === phien && coSo(kn.rong) ? {
      rong: kn.rong, mua: coSo(kn.mua) ? kn.mua : null, ban: coSo(kn.ban) ? kn.ban : null, rong5: coSo(kn.rong_5) ? kn.rong_5 : null,
      topMua: capSo(kn.top_mua, function (r) { return r[1] > 0; }), topBan: capSo(kn.top_ban, function (r) { return r[1] < 0; })
    } : null;
    if (m.ngoai && !m.ngoai.topMua.length && !m.ngoai.topBan.length) { m.ngoai.topMua = null; m.ngoai.topBan = null; }

    // Biểu đồ: nến 60 phiên nếu file nến đã có phiên này, không thì đường giá đóng cửa
    m.bieuDo = null;
    var dl = nen && Array.isArray(nen.du_lieu) ? nen.du_lieu.filter(function (r) { return Array.isArray(r) && r.length >= 5 && r.slice(1, 5).every(coSo); }) : [];
    if (dl.length >= 30 && dl[dl.length - 1][0] === phien) {
      var n = Math.min(60, dl.length), dau0 = dl.length - n, ma20 = [];
      for (var i = dau0; i < dl.length; i++) {
        if (i < 19) { ma20.push(null); continue; }
        var t = 0; for (var k = i - 19; k <= i; k++) t += dl[k][4];
        ma20.push(t / 20);
      }
      m.bieuDo = { kieu: 'nen', ds: dl.slice(dau0), ma20: ma20, moc5: !!d.luc };
    } else {
      var xh = mr.xu_huong || {}, v = Array.isArray(xh.vni) ? xh.vni : [], ng = Array.isArray(xh.ngay) ? xh.ngay : [];
      if (v.length >= 30 && v.length === ng.length && v.every(coSo) && ng[ng.length - 1] === ngayNgan(phien)) {
        var n2 = Math.min(60, v.length), a = v.length - n2, m20 = Array.isArray(xh.ma20) && xh.ma20.length === v.length ? xh.ma20.slice(a) : [];
        m.bieuDo = { kieu: 'duong', ds: v.slice(a).map(function (x, j) { return [ng[a + j], x, x, x, x]; }), ma20: m20.map(function (x) { return coSo(x) ? x : null; }) };
      }
    }

    // Ngành: xếp theo % phiên, bỏ ngành dưới 5 mã (một mã lớn làm lệch)
    var dsN = (Array.isArray(mr.nganh) ? mr.nganh : []).filter(function (x) { return x && x.ten && x.pct && coSo(x.pct['1p']) && (!coSo(x.so_ma) || x.so_ma >= 5); })
      .map(function (x) { return [x.ten, x.pct['1p']]; }).sort(function (a, b) { return b[1] - a[1]; });
    m.nganh = dsN.length >= 2 ? dsN : null;

    var ah = mr.anh_huong && mr.anh_huong['1p'];
    var keoT = ah ? capSo(ah.keo_tang, function (r) { return r[1] > 0; }) : [], keoG = ah ? capSo(ah.keo_giam, function (r) { return r[1] < 0; }) : [];
    m.tacDong = keoT.length || keoG.length ? { tang: keoT, giam: keoG } : null;

    function dsMa(ds, duong) {
      return (Array.isArray(ds) ? ds : []).filter(function (x) { return x && typeof x.ma === 'string' && coSo(x.pct) && (duong ? x.pct > 0 : x.pct < 0) && (!coSo(x.gt) || x.gt >= 1); }).map(function (x) { return [x.ma, x.pct]; });
    }
    var tg = dsMa(tc.noi_bat && tc.noi_bat.tang_manh, true), gg = dsMa(mr.xep_hang && mr.xep_hang.giam_manh, false);
    m.tangGiam = tg.length || gg.length ? { tang: tg, giam: gg } : null;

    // (mã giao dịch dưới 1 tỷ đồng bị bỏ khỏi bảng tăng, giảm mạnh)
    // Nhận định: chỉ phần mô tả (tóm tắt, mốc hỗ trợ, kháng cự); không lấy phần khuyên hành động
    m.nhanDinh = null;
    if (nd && nd.ngay === phien && nd.muc && sach(nd.muc.tom_tat)) {
      var moc = function (ds) { return capSo((Array.isArray(ds) ? ds : []).map(function (r) { return Array.isArray(r) ? [String(r[1] == null ? '' : r[1]), r[0]] : null; })).slice(0, 2).map(function (r) { return { gia: r[1], nhan: sach(r[0]) }; }); };
      m.nhanDinh = { tomTat: sach(nd.muc.tom_tat), hoTro: moc(nd.ho_tro), khangCu: moc(nd.khang_cu) };
    }

    // Lịch cổ tức: ngày giao dịch không hưởng quyền trong 7 ngày sau phiên
    m.coTuc = locCoTuc(ct, phien, congNgay(phien, 7), 4);

    var ln = sach(d.loiNhan).slice(0, LOI_NHAN_TOI_DA);
    m.loiNhan = ln || null;
    return m;
  }
  function locCoTuc(ct, sau, den, toiDa) {   // dòng có ngày GDKHQ trong (sau, den]
    var ds = (ct && Array.isArray(ct.ds) ? ct.ds : []).filter(function (r) { return Array.isArray(r) && typeof r[0] === 'string' && coSo(r[2]) && typeof r[3] === 'string' && r[3] > sau && r[3] <= den; })
      .sort(function (a, b) { return a[3] < b[3] ? -1 : a[3] > b[3] ? 1 : a[0] < b[0] ? -1 : 1; })
      .map(function (r) {
        var mt = r[1] === 'tien' ? 'tiền mặt ' + so(r[2]) + ' đ/cp' : r[1] === 'cp' ? 'cổ phiếu ' + so(r[2], r[2] % 1 ? 1 : 0) + '%' : r[1] === 'thuong' ? 'cổ phiếu thưởng ' + so(r[2], r[2] % 1 ? 1 : 0) + '%' : '';
        return mt ? { ngay: ngayNgan(r[3]), ma: r[0], moTa: mt } : null;
      }).filter(Boolean).slice(0, toiDa);
    return ds.length ? ds : null;
  }

  /* ----- Tổng kết tuần (dac-ta/tong-ket-tuan-a4.md). Tuần = các phiên từ thứ Hai tới phiên gần nhất.
     Chỉ số, thanh khoản, khối ngoại tính đúng theo tuần lịch; số theo mã và ngành là khung 5 phiên có sẵn (m.khung5). ----- */
  function thuHai(iso) { var d = new Date(iso + 'T00:00:00Z'); return congNgay(iso, -((d.getUTCDay() + 6) % 7)); }
  var NUOC = { us: 'Mỹ', jp: 'Nhật Bản', cn: 'Trung Quốc', eu: 'Châu Âu', uk: 'Anh', vn: 'Việt Nam', de: 'Đức', kr: 'Hàn Quốc', au: 'Úc', ca: 'Canada' };
  function chonTuan(d) {
    d = d || {};
    var tc = d.tc || {}, nen = d.nen, mr = tc.mo_rong || {};
    var dsCS = Array.isArray(tc.chi_so) ? tc.chi_so : [];
    var vni = dsCS.filter(function (c) { return c && c.ma === 'VNINDEX'; })[0];
    var phien = vni && isoTu(vni.ngay);
    if (!phien) return null;
    var dl = nen && Array.isArray(nen.du_lieu) ? nen.du_lieu.filter(function (r) { return Array.isArray(r) && r.length >= 5 && typeof r[0] === 'string' && r.slice(1, 5).every(coSo); }) : [];
    var n = dl.length;
    if (n < 30 || dl[n - 1][0] !== phien) return null;   // file nến chưa có phiên này: không dựng hình tuần
    var t2 = thuHai(phien), i0 = n;
    while (i0 > 0 && dl[i0 - 1][0] >= t2) i0--;
    var soPhien = n - i0, tuan = dl.slice(i0);
    if (!soPhien || i0 < 1 || !(dl[i0 - 1][4] > 0)) return null;
    var truoc = dl[i0 - 1][4], cuoi = dl[n - 1][4], cao = -Infinity, thap = Infinity;
    tuan.forEach(function (r) { cao = Math.max(cao, r[2]); thap = Math.min(thap, r[3]); });
    var m = { kieu: 'tuan', phien: phien, tu: tuan[0][0], soPhien: soPhien, phamVi: 'HOSE', nhanDau: 'TỔNG KẾT TUẦN',
      ngay: (soPhien > 1 ? ngayNgan(tuan[0][0]) + ' – ' : '') + ngayVN(phien), thu: 'Tuần giao dịch · ' + soPhien + ' phiên' };
    m.dongNgay = 'Tuần ' + m.ngay;
    m.chiSo = [{ ma: 'VNINDEX', ten: 'VN-Index', diem: cuoi, doi: cuoi - truoc, pct: (cuoi / truoc - 1) * 100, cao: cao, thap: thap }];

    // Chỉ số khác: lấy từ chuỗi 60 phiên (spark), chỉ khi chuỗi của VN-Index khớp file nến từng phiên của tuần
    var sp = Array.isArray(vni.spark) ? vni.spark : [], L = sp.length, khop = L > soPhien;
    for (var k = 0; khop && k <= soPhien; k++) if (!coSo(sp[L - 1 - k]) || Math.abs(sp[L - 1 - k] - dl[n - 1 - k][4]) > 0.011) khop = false;
    if (khop) dsCS.forEach(function (c) {
      if (!c || c.ma === 'VNINDEX' || isoTu(c.ngay) !== phien || !Array.isArray(c.spark) || c.spark.length !== L) return;
      var a = c.spark[L - 1], b = c.spark[L - 1 - soPhien];
      if (coSo(a) && coSo(b) && b > 0) m.chiSo.push({ ma: c.ma, ten: c.ten || c.ma, diem: a, doi: a - b, pct: (a / b - 1) * 100 });
    });

    // Thanh khoản: bình quân một phiên của tuần so với bình quân tuần trước
    var tk = mr.thanh_khoan || {}, tn = Array.isArray(tk.ngay) ? tk.ngay : [], tg = Array.isArray(tk.gt) ? tk.gt : [];
    function gtNgay(j) { var o = tn.length - n + j; return tn.length === tg.length && o >= 0 && tn[o] === ngayNgan(dl[j][0]) && coSo(tg[o]) ? tg[o] : null; }
    function tbGt(a, b) { var t = 0; for (var j = a; j < b; j++) { var g = gtNgay(j); if (g == null) return null; t += g; } return b > a ? t / (b - a) : null; }
    var tbTuan = tbGt(i0, n), i1 = i0, t2t = congNgay(t2, -7);
    while (i1 > 0 && dl[i1 - 1][0] >= t2t) i1--;
    var tbTruoc = tbGt(i1, i0);
    m.thanhKhoan = tbTuan > 0 ? { gt: tbTuan, tong: tbTuan * soPhien, soTruoc: tbTruoc > 0 ? (tbTuan / tbTruoc - 1) * 100 : null } : null;

    // Khối ngoại: cộng các phiên của tuần, đủ mọi phiên mới hiện
    var kn = tc.khoi_ngoai, theoNgay = {};
    (kn && Array.isArray(kn.lich_su) ? kn.lich_su : []).forEach(function (r) { if (Array.isArray(r) && typeof r[0] === 'string' && coSo(r[3])) theoNgay[r[0]] = r; });
    m.ngoai = null;
    if (kn && kn.ngay === phien && tuan.every(function (r) { return theoNgay[r[0]]; })) {
      var ng = { rong: 0, mua: 0, ban: 0, rong5: null, topMua: null, topBan: null }, duMB = true;
      tuan.forEach(function (r) { var x = theoNgay[r[0]]; ng.rong += x[3]; if (coSo(x[1]) && coSo(x[2])) { ng.mua += x[1]; ng.ban += x[2]; } else duMB = false; });
      if (!duMB) { ng.mua = null; ng.ban = null; }
      var tl = kn.tich_luy && kn.tich_luy['5'];
      if (tl && tl.den === phien) {
        var tm = capSo(tl.top_mua, function (r) { return r[1] > 0; }), tb = capSo(tl.top_ban, function (r) { return r[1] < 0; });
        if (tm.length || tb.length) { ng.topMua = tm; ng.topBan = tb; }
      }
      m.ngoai = ng;
    }

    // Khung 5 phiên của số theo mã, ngành: trùng tuần khi tuần đủ 5 phiên
    var coKhung = isoTu(mr.phien) === phien && n >= 5, trung = soPhien === 5;
    m.khung5 = coKhung ? { tu: dl[n - 5][0], den: phien, trung: trung, nhan: trung ? 'trong tuần' : '5 phiên ' + ngayNgan(dl[n - 5][0]) + ' – ' + ngayNgan(phien) } : null;

    var pk = mr.pct_khung, cotT = pk && Array.isArray(pk.cot) ? pk.cot.indexOf('1t') : -1, dsPk = [];
    if (coKhung && cotT >= 0 && pk.ma && typeof pk.ma === 'object') Object.keys(pk.ma).forEach(function (ma) { var v = pk.ma[ma] && pk.ma[ma][cotT]; if (coSo(v)) dsPk.push([ma, v]); });
    m.doRong = null;
    if (dsPk.length >= 50) {
      var dr = { tang: 0, giam: 0, dung: 0, tran: null, san: null, nhan: 'Số mã tăng giảm ' + (trung ? 'tuần' : '5 phiên'), nhanNgan: trung ? 'Số mã tuần' : 'Số mã 5 phiên' };
      dsPk.forEach(function (r) { if (r[1] > 0) dr.tang++; else if (r[1] < 0) dr.giam++; else dr.dung++; });
      m.doRong = dr;
    }

    // Biểu đồ nến 60 phiên, tô nền các phiên của tuần
    var n60 = Math.min(60, n), dau0 = n - n60, ma20 = [];
    for (var i = dau0; i < n; i++) {
      if (i < 19) { ma20.push(null); continue; }
      var t = 0; for (var q = i - 19; q <= i; q++) t += dl[q][4];
      ma20.push(t / 20);
    }
    m.bieuDo = { kieu: 'nen', ds: dl.slice(dau0), ma20: ma20, tuTuan: Math.max(0, n60 - soPhien) };

    m.tungPhien = soPhien >= 2 ? tuan.map(function (r, j) {
      var p = dl[i0 + j - 1][4], x = m.ngoai ? theoNgay[r[0]] : null;
      return { ngay: ngayNgan(r[0]), thu: thu(r[0]), dong: r[4], doi: r[4] - p, pct: (r[4] / p - 1) * 100, gt: gtNgay(i0 + j), ngoai: x ? x[3] : null };
    }) : null;

    var dsN = coKhung ? (Array.isArray(mr.nganh) ? mr.nganh : []).filter(function (x) { return x && x.ten && x.pct && coSo(x.pct['1t']) && (!coSo(x.so_ma) || x.so_ma >= 5); })
      .map(function (x) { return [x.ten, x.pct['1t']]; }).sort(function (a, b) { return b[1] - a[1]; }) : [];
    m.nganh = dsN.length >= 2 ? dsN : null;

    var ah = coKhung && mr.anh_huong && mr.anh_huong['1t'];
    var keoT = ah ? capSo(ah.keo_tang, function (r) { return r[1] > 0; }) : [], keoG = ah ? capSo(ah.keo_giam, function (r) { return r[1] < 0; }) : [];
    m.tacDong = keoT.length || keoG.length ? { tang: keoT, giam: keoG } : null;

    // Tăng, giảm mạnh: chỉ mã có giá trị giao dịch phiên cuối từ 5 tỷ đồng
    var cotMa = Array.isArray(tc.cot) ? tc.cot.indexOf('ma') : -1, cotGt = Array.isArray(tc.cot) ? tc.cot.indexOf('gt') : -1, gtMa = {};
    if (cotMa >= 0 && cotGt >= 0) (Array.isArray(tc.ma) ? tc.ma : []).forEach(function (r) { if (Array.isArray(r) && coSo(r[cotGt])) gtMa[r[cotMa]] = r[cotGt]; });
    var du = dsPk.filter(function (r) { return gtMa[r[0]] >= 5; }).sort(function (a, b) { return b[1] - a[1] || (a[0] < b[0] ? -1 : 1); });
    var tgT = du.filter(function (r) { return r[1] > 0; }).slice(0, 5), tgG = du.filter(function (r) { return r[1] < 0; }).reverse().slice(0, 5);
    m.tangGiam = tgT.length || tgG.length ? { tang: tgT, giam: tgG } : null;
    m.nhanDinh = null;

    // Lịch sắp tới: từ sau phiên cuối tới hết Chủ nhật tuần kế tiếp
    var den = congNgay(t2, 13), lk = d.lk, cotL = lk && Array.isArray(lk.cot) ? lk.cot : ['gio', 'nuoc', 'ten', 'ten_goc', 'muc'];
    var iG = cotL.indexOf('gio'), iN = cotL.indexOf('nuoc'), iT = cotL.indexOf('ten'), iTG = cotL.indexOf('ten_goc'), iM = cotL.indexOf('muc'), daCo = {};
    var dsL = (lk && Array.isArray(lk.ds) && iG >= 0 && iT >= 0 && iM >= 0 ? lk.ds : []).filter(function (r) {
      if (!Array.isArray(r) || typeof r[iG] !== 'string' || !/^\d{4}-\d{2}-\d{2}/.test(r[iG])) return false;
      var ng = r[iG].slice(0, 10), ten = sach(r[iT]);
      if (!(ng > phien && ng <= den) || (r[iM] !== 'cao' && r[iM] !== 'nghi') || !ten || (iTG >= 0 && ten === sach(r[iTG]))) return false;   // tên chưa dịch thì bỏ
      var khoa = ng + '|' + r[iN] + '|' + ten; if (daCo[khoa]) return false; daCo[khoa] = 1; return true;
    }).sort(function (a, b) { return a[iG] < b[iG] ? -1 : a[iG] > b[iG] ? 1 : 0; }).slice(0, 4)
      .map(function (r) { var nc = NUOC[r[iN]] || String(r[iN] || '').toUpperCase(); return { ngay: ngayNgan(r[iG].slice(0, 10)), moTa: (nc ? nc + ': ' : '') + sach(r[iT]) }; });
    m.lich = dsL.length ? dsL : null;
    m.coTuc = locCoTuc(d.ct, phien, den, 4);

    var ln = sach(d.loiNhan).slice(0, LOI_NHAN_TOI_DA);
    m.loiNhan = ln || null;
    return m;
  }

  /* ----- Phiếu một mã (dac-ta/phieu-mot-ma.md). d: ma, gia (<mã>.json), lm (loc-ma), tt (thong-tin-ma), dn (diem-nhan), tc (trang-chu),
     sk (su-kien-dn), ct (co-tuc), ctck ([{ten, ngay, gia}] đọc từ nội dung khóa, chỉ admin đưa vào), loiNhan. ----- */
  function trungVi(a) { a = a.filter(coSo).sort(function (x, y) { return x - y; }); var n = a.length; return n ? (n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2) : null; }
  function chonMa(d) {
    d = d || {};
    var ma = String(d.ma || '').toUpperCase().trim();
    if (!/^[A-Z0-9]{3}$/.test(ma)) return null;
    var bars = d.gia && Array.isArray(d.gia.bars) ? d.gia.bars.filter(function (r) { return Array.isArray(r) && typeof r[0] === 'string' && r.slice(1, 5).every(coSo) && r[4] > 0; }) : [];
    var n = bars.length;
    if (n < 30 || (d.gia.symbol && String(d.gia.symbol).toUpperCase() !== ma)) return null;
    var c = bars[n - 1], phien = c[0], gia = c[4], truoc = bars[n - 2][4];
    var m = { kieu: 'ma', ma: ma, phien: phien, ngay: ngayVN(phien), thu: thu(phien), phamVi: '', nhanDau: 'PHIẾU CỔ PHIẾU' };
    m.dongNgay = m.thu + ', ' + m.ngay;
    m.chiSo = [{ ma: ma, ten: 'Giá đóng cửa', diem: gia, doi: gia - truoc, pct: (gia / truoc - 1) * 100, tp: 0 }];

    // Tên, sàn, ngành
    var lm = d.lm, cotLm = lm && Array.isArray(lm.cot) ? lm.cot : [], iMa = cotLm.indexOf('ma'), dongLm = {};
    if (iMa >= 0) (Array.isArray(lm.ma) ? lm.ma : []).forEach(function (r) { if (Array.isArray(r)) dongLm[r[iMa]] = r; });
    function oLm(x, cot) { var r = dongLm[x], i = cotLm.indexOf(cot); return r && i >= 0 ? r[i] : null; }
    var tt = d.tt && d.tt.ma && typeof d.tt.ma === 'object' ? d.tt.ma : {}, ttMa = tt[ma] || {};
    m.ten = sach(oLm(ma, 'ten') || ttMa.ten) || null; m.san = sach(oLm(ma, 'san') || ttMa.san) || null; m.tenNganh = sach(oLm(ma, 'nganh')) || null;
    var dn = d.dn, y = dn && dn.ma && dn.ma[ma] && sach(dn.ma[ma].y);
    m.diemNhan = y || null;

    // Thay đổi theo khung, 52 tuần, khối lượng
    m.khung = [['1 tháng', 21], ['3 tháng', 63], ['6 tháng', 126]].filter(function (k) { return n > k[1]; })
      .map(function (k) { var g = bars[n - 1 - k[1]]; return { nhan: k[0], pct: (gia / g[4] - 1) * 100, tu: ngayNgan(g[0]) }; });
    m.nam = null;
    if (n >= 250) { var hi = -Infinity, lo = Infinity; bars.slice(n - 250).forEach(function (r) { hi = Math.max(hi, r[2]); lo = Math.min(lo, r[3]); }); m.nam = { cao: hi, thap: lo }; }
    var kl = bars.slice(n - 20).map(function (r) { return r[5]; });
    m.kl20 = kl.every(coSo) ? kl.reduce(function (a, b) { return a + b; }, 0) / 20 : null;

    var n6 = Math.min(126, n), dau0 = n - n6, ma20 = [];
    for (var i = dau0; i < n; i++) {
      if (i < 19) { ma20.push(null); continue; }
      var t = 0; for (var q = i - 19; q <= i; q++) t += bars[q][4];
      ma20.push(t / 20);
    }
    m.bieuDo = { kieu: 'nen', ds: bars.slice(dau0).map(function (r) { return r.slice(0, 5); }), ma20: ma20, tp: 0 };

    // Định giá: P/E, P/B theo giá phiên này; trung vị các mã cùng nhóm ngành (từ 3 mã có số)
    var tc = d.tc || {}, cotTc = Array.isArray(tc.cot) ? tc.cot : [], jMa = cotTc.indexOf('ma'), jGia = cotTc.indexOf('gia'), giaTc = {};
    if (jMa >= 0 && jGia >= 0) (Array.isArray(tc.ma) ? tc.ma : []).forEach(function (r) { if (Array.isArray(r) && coSo(r[jGia]) && r[jGia] > 0) giaTc[r[jMa]] = r[jGia]; });
    function giaCua(x) { return x === ma ? gia : giaTc[x] || (coSo(oLm(x, 'gia')) && oLm(x, 'gia') > 0 ? oLm(x, 'gia') : null); }
    function pe(x) { var g = giaCua(x), o = tt[x]; return g && o && coSo(o.eps) && o.eps > 0 ? g / o.eps : null; }
    function pb(x) { var g = giaCua(x), o = tt[x]; return g && o && coSo(o.bvps) && o.bvps > 0 ? g / o.bvps : null; }
    var nhom = (dn && Array.isArray(dn.nganh) ? dn.nganh : []).filter(function (g) { return Array.isArray(g) && Array.isArray(g[4]) && g[4].indexOf(ma) >= 0; })[0];
    var dg = { pe: pe(ma), pb: pb(ma), roe: coSo(ttMa.roe) ? ttMa.roe : null, quy: sach(ttMa.quy) || null, nhom: null, tvPe: null, tvPb: null, soPe: 0, soPb: 0,
      vonHoa: coSo(ttMa.cp) && ttMa.cp > 0 ? ttMa.cp * gia / 1e9 : null };
    if (nhom) {
      var dsPe = nhom[4].map(pe).filter(coSo), dsPb = nhom[4].map(pb).filter(coSo);
      dg.nhom = sach(nhom[0]) || null;
      if (dsPe.length >= 3) { dg.tvPe = trungVi(dsPe); dg.soPe = dsPe.length; }
      if (dsPb.length >= 3) { dg.tvPb = trungVi(dsPb); dg.soPb = dsPb.length; }
    }
    m.dinhGia = dg.pe != null || dg.pb != null || dg.roe != null ? dg : null;

    // Sự kiện sắp tới: chốt quyền có ngày GDKHQ sau phiên này
    var daCo = {}, dsSK = [];
    [d.sk && d.sk.lich, d.ct].forEach(function (ng) {
      (ng && Array.isArray(ng.ds) ? ng.ds : []).forEach(function (r) {
        if (!Array.isArray(r) || r[0] !== ma || !coSo(r[2]) || typeof r[3] !== 'string' || !(r[3] > phien)) return;
        var k = r[1] + '|' + r[3]; if (daCo[k]) return; daCo[k] = 1;
        var tl = so(r[2], r[2] % 1 ? 1 : 0) + '%';
        var mt = r[1] === 'tien' ? 'Cổ tức tiền mặt ' + so(r[2]) + ' đ/cp' : r[1] === 'cp' ? 'Cổ tức cổ phiếu ' + tl : r[1] === 'thuong' ? 'Cổ phiếu thưởng ' + tl
          : r[1] === 'quyen' ? 'Quyền mua cổ phiếu ' + tl + (coSo(r[5]) && r[5] > 0 ? ', giá ' + so(r[5]) + ' đ/cp' : '') : '';
        if (mt) dsSK.push({ iso: r[3], ngay: ngayNgan(r[3]), moTa: mt });
      });
    });
    dsSK.sort(function (a, b) { return a.iso < b.iso ? -1 : a.iso > b.iso ? 1 : 0; });
    m.suKien = dsSK.length ? dsSK.slice(0, 4).map(function (r) { return { ngay: r.ngay, moTa: r.moTa }; }) : null;

    // Giá mục tiêu CTCK (nội dung khóa): chỉ tên, ngày, giá; không chữ khuyến nghị, không % chênh giá
    var dsC = (Array.isArray(d.ctck) ? d.ctck : []).filter(function (r) { return r && sach(r.ten) && coSo(r.gia) && r.gia > 0; })
      .map(function (r) { return { ten: sach(r.ten), ngay: sach(r.ngay), gia: r.gia }; });
    m.ctck = dsC.length ? { ds: dsC.slice(0, 6), soCtck: dsC.length, trungVi: trungVi(dsC.map(function (r) { return r.gia; })) } : null;

    var ln = sach(d.loiNhan).slice(0, LOI_NHAN_TOI_DA);
    m.loiNhan = ln || null;
    return m;
  }
  function tenFile(m) { return m.kieu === 'ma' ? 'phieu-' + m.ma + '-' + m.phien + '.png' : (m.kieu === 'tuan' ? 'tong-ket-tuan-' : 'tong-ket-phien-') + m.phien + (m.luc ? '-' + m.luc.replace(':', 'h') : '') + '.png'; }

  /* ===== 3. Vẽ ===== */
  var RONG = 1240, CAO = 1754, TY_LE = 2, LE = 64, CR = RONG - 2 * LE;   // đơn vị vẽ; hình xuất 2480×3508
  var BD_MIN = 240, BD_SAN = 180, BD_MAX = 520, HANG = 32;   // biểu đồ: cao mặc định, thấp nhất, cao nhất; HANG: cao một dòng bảng
  var MAU = {   // dự phòng khi không đọc được biến của site (bài tự kiểm, trình duyệt lạ)
    do: '#D71920', doTuoi: '#FF3B3F', doNen: '#FDF3F3', doVien: '#F6CBCD', muc: '#0E1A2B', phu: '#5B6677', vien: '#E3E6EB', nen: '#F5F6F8',
    trang: '#FFFFFF', tang: '#0B7A35', tangTuoi: '#00A651', giam: '#D71920', thamChieu: '#8A5A00', vang: '#E0B000', nhan: '#0E1A2B', logo: '#111111'
  };
  var BIEN = { do: '--do', doTuoi: '--do-tuoi', doNen: '--do-nen', doVien: '--do-vien', muc: '--chu', phu: '--chu-phu', vien: '--vien', nen: '--nen',
    trang: '--trang', tang: '--xanh', tangTuoi: '--xanh-tuoi', giam: '--do', thamChieu: '--vang-dam', vang: '--vang-2', nhan: '--chu' };
  // Đọc biến gốc (--xanh, --do, --vang-dam, --chu) thay vì --tang, --giam, --tham-chieu, --nhan: các biến sau được tính sẵn ở :root
  // nên trong chế độ tối vẫn mang màu tối dù phần tử nằm trong [data-gm]. Ở bảng sáng hai nhóm trùng giá trị.
  var PHONG = 'system-ui, sans-serif', PHONG_LOGO = PHONG;

  function docBien(el) {   // el nằm trong [data-gm]: luôn nhận bảng màu sáng, kể cả khi web đang ở chế độ tối
    var cs = getComputedStyle(el);
    Object.keys(BIEN).forEach(function (k) { var v = cs.getPropertyValue(BIEN[k]).trim(); if (v) MAU[k] = v; });
    var p = cs.getPropertyValue('--phong').trim(), pl = cs.getPropertyValue('--phong-logo').trim();
    if (p) PHONG = p; if (pl) PHONG_LOGO = pl;
  }
  function F(dam, co, logo) { return dam + ' ' + co + 'px ' + (logo ? PHONG_LOGO : PHONG); }

  function chu(c, s, x, y, o) {   // o: dam, co, mau, can ('l','r','c'), gian (giãn chữ), logo, rong (bề rộng tối đa: tự thu cỡ)
    o = o || {}; s = String(s);
    var co = o.co || 22, dam = o.dam || 500, gian = o.gian || 0;
    c.font = F(dam, co, o.logo);
    if (o.rong) { var r0 = doRong(c, s, gian); if (r0 > o.rong) { co = Math.max(10, Math.floor(co * o.rong / r0 * 100) / 100); c.font = F(dam, co, o.logo); } }
    c.fillStyle = o.mau || MAU.muc; c.textBaseline = 'alphabetic';
    var r = doRong(c, s, gian), x0 = o.can === 'r' ? x - r : o.can === 'c' ? x - r / 2 : x;
    if (!gian) { c.textAlign = 'left'; c.fillText(s, x0, y); return r; }
    c.textAlign = 'left';
    for (var i = 0; i < s.length; i++) { c.fillText(s[i], x0, y); x0 += c.measureText(s[i]).width + gian; }
    return r;
  }
  function doRong(c, s, gian) {
    if (!gian) return c.measureText(s).width;
    var t = 0; for (var i = 0; i < s.length; i++) t += c.measureText(s[i]).width;
    return t + gian * (s.length - 1);
  }
  function cat(c, s, rong) {   // cắt bằng dấu … nếu dài hơn bề rộng (phông đã đặt sẵn)
    if (c.measureText(s).width <= rong) return s;
    while (s.length > 1 && c.measureText(s + '…').width > rong) s = s.slice(0, -1);
    return s.trim() + '…';
  }
  function xuongDong(c, s, rong) {
    var tu = s.split(' '), ds = [], d = '';
    tu.forEach(function (t) { var thu2 = d ? d + ' ' + t : t; if (c.measureText(thu2).width <= rong || !d) d = thu2; else { ds.push(d); d = t; } });
    if (d) ds.push(d);
    return ds;
  }
  function hop(c, x, y, w, h, r, nen, vien, day) {
    c.beginPath();
    if (c.roundRect) c.roundRect(x, y, w, h, r);
    else { c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
    if (nen) { c.fillStyle = nen; c.fill(); }
    if (vien) { c.strokeStyle = vien; c.lineWidth = day || 1.5; c.stroke(); }
  }
  function ke(c, x1, y1, x2, y2, mau, day, dut) {
    c.beginPath(); c.setLineDash(dut || []); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = mau; c.lineWidth = day || 1; c.stroke(); c.setLineDash([]);
  }
  function tamGiac(c, x, yDay, co, len, mau) {   // ▲/▼ vẽ bằng hình để không phụ thuộc phông; trả về bề rộng đã dùng
    var w = co * 0.62, h = co * 0.56, y = yDay - co * 0.12;
    c.beginPath();
    if (len) { c.moveTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w / 2, y - h); }
    else { c.moveTo(x, y - h); c.lineTo(x + w, y - h); c.lineTo(x + w / 2, y); }
    c.closePath(); c.fillStyle = mau; c.fill();
    return w + co * 0.3;
  }
  function mauDoi(v, toi) { return v > 0 ? (toi ? MAU.tangTuoi : MAU.tang) : v < 0 ? (toi ? MAU.doTuoi : MAU.giam) : (toi ? '#C9CED6' : MAU.thamChieu); }
  function doiCoDau(c, x, y, v, s, o) {   // tam giác + chữ, màu theo dấu của v; o.can 'r' canh phải
    o = o || {}; var co = o.co || 24, mau = mauDoi(v, o.toi);
    c.font = F(o.dam || 700, co);
    var rChu = c.measureText(s).width, rTG = v ? co * 0.92 : 0, x0 = o.can === 'r' ? x - rChu - rTG : x;
    if (o.rong && rChu + rTG > o.rong) { co = co * o.rong / (rChu + rTG); return doiCoDau(c, x, y, v, s, { co: co, dam: o.dam, toi: o.toi, can: o.can }); }
    if (v) tamGiac(c, x0, y, co, v > 0, mau);
    chu(c, s, x0 + rTG, y, { dam: o.dam || 700, co: co, mau: mau });
    return rChu + rTG;
  }
  function veLogo(c, x, y, co, toi) {   // biểu tượng "it" của thương hiệu (cùng hình với logo trên web)
    var k = co / 120, nen = toi ? '#FFFFFF' : MAU.logo, net = toi ? MAU.logo : '#FFFFFF';
    c.save(); c.translate(x, y); c.scale(k, k);
    hop(c, 0, 0, 120, 120, 26, nen);
    c.translate(2.5, 0);
    c.fillStyle = net; c.fillRect(28, 52, 17, 42);
    c.beginPath(); c.moveTo(36.5, 21); c.lineTo(50, 42); c.lineTo(23, 42); c.closePath(); c.fillStyle = '#D71920'; c.fill();
    c.beginPath(); c.moveTo(66.5, 28); c.lineTo(66.5, 76); c.arc(76, 76, 9.5, Math.PI, Math.PI / 2, true); c.lineTo(92, 85.5);
    c.strokeStyle = net; c.lineWidth = 17; c.lineCap = 'butt'; c.lineJoin = 'miter'; c.stroke();
    c.fillStyle = net; c.fillRect(52, 49, 38, 14);
    c.restore();
  }
  function veTenLogo(c, x, y, co, toi) {
    var r = chu(c, 'it', x, y, { dam: 800, co: co, mau: toi ? MAU.doTuoi : MAU.do, logo: true, gian: -co * 0.02 });
    chu(c, 'choichung', x + r - co * 0.02, y, { dam: 800, co: co, mau: toi ? '#FFFFFF' : MAU.logo, logo: true, gian: -co * 0.02 });
  }

  // Tiêu đề mục. Mẫu A: vạch đỏ + chữ; mẫu B: kẻ đậm trên đầu. Trả về chiều cao.
  function tieuDe(c, x, y, w, s, phu, B) {
    if (B) { c.fillStyle = MAU.muc; c.fillRect(x, y, w, 3); y += 12; }
    else { c.fillStyle = MAU.do; c.fillRect(x, y + 3, 7, 20); }
    var x0 = B ? x : x + 18;
    var r = chu(c, s.toUpperCase(), x0, y + 21, { dam: 800, co: 19, gian: 1.6 });
    if (phu) chu(c, phu, x + w, y + 21, { dam: 500, co: 17, mau: MAU.phu, can: 'r', rong: w - (x0 - x) - r - 16 });
    return B ? 46 : 36;
  }

  /* --- Biểu đồ VN-Index --- */
  function buocTruc(khoang) {
    var ds = [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000, 25000, 50000, 100000];
    for (var i = 0; i < ds.length; i++) if (khoang / ds[i] <= 5) return ds[i];
    return 200000;
  }
  function veBieuDo(c, x, y, w, h, bd) {
    var truc = 84, chan = 30, px = x, pw = w - truc, py = y + 8, ph = h - chan - 8, ds = bd.ds, n = ds.length;
    var lo = Infinity, hi = -Infinity;
    ds.forEach(function (r) { lo = Math.min(lo, r[3]); hi = Math.max(hi, r[2]); });
    bd.ma20.forEach(function (v) { if (v != null) { lo = Math.min(lo, v); hi = Math.max(hi, v); } });
    var dem = (hi - lo) * 0.06 || 1; lo -= dem; hi += dem;
    var Y = function (v) { return py + ph * (hi - v) / (hi - lo); }, buoc = pw / n, X = function (i) { return px + buoc * (i + 0.5); };
    if (bd.tuTuan != null) { c.fillStyle = MAU.nen; c.fillRect(px + buoc * bd.tuTuan, py, pw - buoc * bd.tuTuan, ph); }
    var b = buocTruc(hi - lo);
    var cuoi = ds[n - 1][4], yc = Y(cuoi);
    for (var v = Math.ceil(lo / b) * b; v <= hi; v += b) {
      ke(c, px, Y(v), px + pw, Y(v), MAU.vien, 1);
      if (Math.abs(Y(v) - yc) > 24) chu(c, so(v), px + pw + 12, Y(v) + 6, { co: 17, mau: MAU.phu });   // nhường chỗ cho nhãn giá đóng cửa
    }
    ke(c, px, py + ph, px + pw, py + ph, MAU.vien, 1.5);
    var buocNhan = Math.max(12, Math.round(n / 5));
    for (var i = n - 1; i >= 4; i -= buocNhan) chu(c, bd.kieu === 'nen' ? ngayNgan(ds[i][0]) : ds[i][0], Math.min(X(i), px + pw - 26), py + ph + 23, { co: 16, mau: MAU.phu, can: 'c' });
    // MA20
    c.beginPath(); var mo = false;
    bd.ma20.forEach(function (v, i) { if (v == null) return; if (mo) c.lineTo(X(i), Y(v)); else { c.moveTo(X(i), Y(v)); mo = true; } });
    c.strokeStyle = '#9AA3B0'; c.lineWidth = 2.5; c.lineJoin = 'round'; c.stroke();
    if (bd.kieu === 'nen') {
      var rb = Math.max(3, buoc * 0.62);
      ds.forEach(function (r, i) {
        var len = r[4] >= r[1], mau = len ? MAU.tang : MAU.giam, xc = X(i);
        ke(c, xc, Y(r[2]), xc, Y(r[3]), mau, 1.6);
        var y1 = Y(Math.max(r[1], r[4])), y2 = Y(Math.min(r[1], r[4]));
        c.fillStyle = mau; c.fillRect(xc - rb / 2, y1, rb, Math.max(1.6, y2 - y1));
      });
    } else {
      c.beginPath(); ds.forEach(function (r, i) { if (i) c.lineTo(X(i), Y(r[4])); else c.moveTo(X(i), Y(r[4])); });
      c.strokeStyle = MAU.muc; c.lineWidth = 3; c.lineJoin = 'round'; c.stroke();
    }
    // Mức đóng cửa phiên này
    ke(c, px, yc, px + pw, yc, MAU.muc, 1.2, [6, 5]);
    hop(c, px + pw + 4, yc - 14, truc - 4, 28, 6, MAU.nhan);
    chu(c, so(cuoi, bd.tp == null ? 2 : bd.tp), px + pw + 4 + (truc - 4) / 2, yc + 6, { dam: 700, co: 16, mau: '#FFFFFF', can: 'c', rong: truc - 12 });
  }

  /* --- Bảng hai cột con: [mã, số] --- */
  function veBang(c, x, y, w, td, trai, phai, R, B) {
    var h = tieuDe(c, x, y, w, td.ten, td.phu, B), kh = 20, cot = [trai, phai].filter(function (k) { return k && k.ds.length; });
    var wc = (w - kh * (cot.length - 1)) / cot.length, soDong = 0;
    cot.forEach(function (k, i) {
      var x0 = x + i * (wc + kh), y0 = y + h;
      chu(c, k.nhan, x0, y0 + 20, { dam: 600, co: 17, mau: MAU.phu, rong: wc });
      ke(c, x0, y0 + 30, x0 + wc, y0 + 30, MAU.muc, 1.5);
      k.ds.slice(0, R).forEach(function (r, j) {
        var yb = y0 + 30 + HANG * j + 24;
        var rs = chu(c, k.dinh(r[1]), x0 + wc, yb, { dam: 700, co: 21, mau: mauDoi(r[1]), can: 'r' });
        chu(c, r[0], x0, yb, { dam: 700, co: 21, rong: wc - rs - 10 });
        ke(c, x0, yb + 8, x0 + wc, yb + 8, MAU.vien, 1);
      });
      soDong = Math.max(soDong, Math.min(R, k.ds.length));
    });
    return h + 30 + HANG * soDong + 2;
  }
  /* --- Ngành: hai cột con có thanh --- */
  function veNganh(c, x, y, w, ds, R, B, phu) {
    var h = tieuDe(c, x, y, w, 'Ngành mạnh và yếu nhất', phu || 'Thay đổi trong phiên, ngành từ 5 mã', B), kh = 40, wc = (w - kh) / 2;
    var nMoi = Math.min(R, Math.floor(ds.length / 2)), manh = ds.slice(0, nMoi), yeu = ds.slice(-nMoi).reverse();
    var lon = 0.01; manh.concat(yeu).forEach(function (r) { lon = Math.max(lon, Math.abs(r[1])); });
    [['Mạnh nhất', manh], ['Yếu nhất', yeu]].forEach(function (k, i) {
      var x0 = x + i * (wc + kh), y0 = y + h, rTen = wc * 0.6, xThanh = x0 + rTen + 12, rThanh = wc - rTen - 12 - 92;
      chu(c, k[0], x0, y0 + 20, { dam: 600, co: 17, mau: MAU.phu });
      ke(c, x0, y0 + 30, x0 + wc, y0 + 30, MAU.muc, 1.5);
      k[1].forEach(function (r, j) {
        var yb = y0 + 30 + HANG * j + 24;
        c.font = F(500, 20); chu(c, cat(c, r[0], rTen), x0, yb, { dam: 500, co: 20 });
        hop(c, xThanh, yb - 15, rThanh, 14, 3, MAU.nen);
        if (r[1]) hop(c, xThanh, yb - 15, Math.max(3, rThanh * Math.abs(r[1]) / lon), 14, 3, mauDoi(r[1]));
        chu(c, pct(r[1]), x0 + wc, yb, { dam: 700, co: 20, mau: mauDoi(r[1]), can: 'r' });
        ke(c, x0, yb + 8, x0 + wc, yb + 8, MAU.vien, 1);
      });
    });
    return h + 30 + HANG * nMoi + 2;
  }
  /* --- Thanh độ rộng --- */
  function veThanhDoRong(c, x, y, w, cao, dr) {
    var t = dr.tang + dr.dung + dr.giam, x0 = x, kh = 3;
    [[dr.tang, MAU.tang], [dr.dung, MAU.vang], [dr.giam, MAU.giam]].forEach(function (p) {
      if (!p[0]) return;
      var r = Math.max(4, (w - 2 * kh) * p[0] / t); hop(c, x0, y, Math.min(r, x + w - x0), cao, cao / 2.6, p[1]); x0 += r + kh;
    });
  }
  function chuTranSan(dr) {
    var p = []; if (dr.tran != null) p.push(so(dr.tran) + ' mã trần'); if (dr.san != null) p.push(so(dr.san) + ' mã sàn');
    return p.join(' · ');
  }
  function chuThanhKhoan(tk) {
    if (tk.soTb20 == null) return '';
    var a = Math.abs(tk.soTb20);
    return a < 0.05 ? 'Ngang trung bình 20 phiên' : (tk.soTb20 > 0 ? 'Cao hơn ' : 'Thấp hơn ') + so(a, 1) + '% trung bình 20 phiên';
  }
  function chuNgoai(ng) { return ng.rong > 0 ? 'Mua ròng' : ng.rong < 0 ? 'Bán ròng' : 'Cân bằng'; }

  /* --- Ô số (mẫu A: thẻ viền; mẫu B: cột kẻ dọc) --- */
  function veOSo(c, x, y, w, h, o, B) {
    var le = B ? 0 : 22;
    if (!B) hop(c, x, y, w, h, 14, MAU.trang, MAU.vien);
    chu(c, o.nhan.toUpperCase(), x + le, y + (B ? 20 : 32), { dam: 700, co: 16, gian: 1.4, mau: MAU.phu, rong: w - 2 * le });
    var yb = y + (B ? 64 : 76);
    var r = chu(c, o.so, x + le, yb, { dam: 800, co: 38, mau: o.mauSo || MAU.muc, rong: w - 2 * le - (o.donVi ? 90 : 0) });
    if (o.donVi) chu(c, o.donVi, x + le + r + 8, yb, { dam: 500, co: 19, mau: MAU.phu });
    if (o.doi) doiCoDau(c, x + le, y + (B ? 96 : 106), o.doi[0], o.doi[1], { co: 20, rong: w - 2 * le });
    else if (o.phu) chu(c, o.phu, x + le, y + (B ? 96 : 106), { dam: 500, co: 18, mau: MAU.phu, rong: w - 2 * le });
  }
  function oChiSo(cs) { return { nhan: cs.ten, so: so(cs.diem, 2), doi: [cs.doi, dau(cs.doi, 2) + ' (' + pct(cs.pct) + ')'] }; }
  function chuSoTuanTruoc(v) {
    if (v == null) return '';
    var a = Math.abs(v);
    return a < 0.05 ? 'Ngang tuần trước' : (v > 0 ? 'Cao hơn ' : 'Thấp hơn ') + so(a, 1) + '% tuần trước';
  }
  function oThanhKhoan(m) {
    if (m.kieu === 'tuan') return { nhan: 'Khớp lệnh bình quân phiên', so: so(m.thanhKhoan.gt), donVi: 'tỷ đồng', phu: chuSoTuanTruoc(m.thanhKhoan.soTruoc) };
    return { nhan: 'Giá trị khớp lệnh ' + m.phamVi, so: so(m.thanhKhoan.gt), donVi: 'tỷ đồng', phu: chuThanhKhoan(m.thanhKhoan) };
  }
  function oNgoai(m) {
    var ng = m.ngoai, p = ng.mua != null && ng.ban != null ? 'Mua ' + so(ng.mua, 1) + ' · Bán ' + so(ng.ban, 1) + ' tỷ' : '';
    return { nhan: 'Khối ngoại ' + chuNgoai(ng).toLowerCase() + (m.kieu === 'tuan' ? ' cả tuần' : ''), so: so(Math.abs(ng.rong), 1), donVi: 'tỷ đồng', mauSo: mauDoi(ng.rong), phu: p };
  }
  function veODoRong(c, x, y, w, h, m) {
    var dr = m.doRong, le = 22;
    hop(c, x, y, w, h, 14, MAU.trang, MAU.vien);
    chu(c, (dr.nhan || 'Số mã tăng giảm ' + m.phamVi).toUpperCase(), x + le, y + 32, { dam: 700, co: 16, gian: 1.4, mau: MAU.phu, rong: w - 2 * le });
    var yb = y + 70, x0 = x + le;
    x0 += tamGiac(c, x0, yb, 24, true, MAU.tang); x0 += chu(c, so(dr.tang), x0, yb, { dam: 800, co: 30, mau: MAU.tang });
    chu(c, so(dr.dung), x + w / 2, yb, { dam: 800, co: 30, mau: MAU.thamChieu, can: 'c' });
    var rg = chu(c, so(dr.giam), x + w - le, yb, { dam: 800, co: 30, mau: MAU.giam, can: 'r' });
    tamGiac(c, x + w - le - rg - 22, yb, 24, false, MAU.giam);
    veThanhDoRong(c, x + le, y + 80, w - 2 * le, 12, dr);
    chu(c, 'Tăng', x + le, y + 111, { co: 16, mau: MAU.phu }); chu(c, 'Đứng giá', x + w / 2, y + 111, { co: 16, mau: MAU.phu, can: 'c' }); chu(c, 'Giảm', x + w - le, y + 111, { co: 16, mau: MAU.phu, can: 'r' });
  }

  /* --- Nhận định, cổ tức, lời nhắn --- */
  function veNhanDinh(c, x, y, w, nd, B, chiDo, ten) {
    var le = 24, rChu = w - 2 * le - 6;
    c.font = F(500, 22);
    var dong = xuongDong(c, nd.tomTat, rChu), moc = [];
    if (nd.hoTro.length) moc.push(['Hỗ trợ', nd.hoTro, MAU.tang]);
    if (nd.khangCu.length) moc.push(['Kháng cự', nd.khangCu, MAU.giam]);
    var h = 58 + dong.length * 33 + (moc.length ? 14 + moc.length * 32 : 0) + 18;
    if (chiDo) return h;
    hop(c, x, y, w, h, B ? 0 : 14, MAU.nen); c.fillStyle = MAU.do; c.fillRect(x, y + (B ? 0 : 14), 6, h - (B ? 0 : 28));
    chu(c, ten || 'NHẬN ĐỊNH NHANH', x + le + 6, y + 38, { dam: 800, co: 19, gian: 1.6, mau: MAU.do });
    dong.forEach(function (d, i) { chu(c, d, x + le + 6, y + 58 + 33 * i + 24, { dam: 500, co: 22 }); });
    var y0 = y + 58 + dong.length * 33 + 14;
    moc.forEach(function (k, i) {
      var yb = y0 + 32 * i + 22, r = chu(c, k[0], x + le + 6, yb, { dam: 700, co: 20, mau: k[2] });
      chu(c, k[1].map(function (p) { return so(p.gia) + ' điểm' + (p.nhan ? ' (' + p.nhan + ')' : ''); }).join(' · '), x + le + 6 + Math.max(r, 96) + 12, yb, { dam: 600, co: 20, rong: rChu - 110 });
    });
    return h;
  }
  function veCoTuc(c, x, y, w, ds, B, chiDo, ten, nhan) {   // cũng dùng cho lịch kinh tế (dòng không có mã)
    var h = (B ? 46 : 36) + 30 + ds.length * HANG + 2;
    if (chiDo) return h;
    var t = tieuDe(c, x, y, w, ten || 'Lịch cổ tức', '', B), y0 = y + t;
    chu(c, nhan || 'Ngày giao dịch không hưởng quyền', x, y0 + 20, { dam: 600, co: 17, mau: MAU.phu, rong: w });
    ke(c, x, y0 + 30, x + w, y0 + 30, MAU.muc, 1.5);
    ds.forEach(function (r, j) {
      var yb = y0 + 30 + HANG * j + 24;
      chu(c, r.ngay, x, yb, { dam: 600, co: 20, mau: MAU.phu });
      if (r.ma) { chu(c, r.ma, x + 76, yb, { dam: 800, co: 21 }); chu(c, r.moTa, x + w, yb, { dam: 500, co: 20, can: 'r', rong: w - 150 }); }
      else { c.font = F(500, 20); chu(c, cat(c, r.moTa, w - 76), x + 76, yb, { dam: 500, co: 20 }); }
      ke(c, x, yb + 8, x + w, yb + 8, MAU.vien, 1);
    });
    return h;
  }
  function veCtck(c, x, y, w, ck, B) {   // bảng giá mục tiêu CTCK: tên, ngày báo cáo, giá
    var h = tieuDe(c, x, y, w, 'Giá mục tiêu CTCK công bố', 'đồng/cổ phiếu', B), y0 = y + h, nh = { dam: 600, co: 17, mau: MAU.phu };
    chu(c, 'CTCK', x, y0 + 20, nh); chu(c, 'Ngày báo cáo', x + w * 0.62, y0 + 20, Object.assign({ can: 'r' }, nh)); chu(c, 'Giá mục tiêu', x + w, y0 + 20, Object.assign({ can: 'r' }, nh));
    ke(c, x, y0 + 30, x + w, y0 + 30, MAU.muc, 1.5);
    var dong = ck.ds.map(function (r) { return [r.ten, r.ngay, so(r.gia), 700]; });
    if (ck.trungVi != null && ck.soCtck >= 2) dong.push(['Trung vị ' + ck.soCtck + ' CTCK', '', so(ck.trungVi), 800]);
    dong.forEach(function (r, j) {
      var yb = y0 + 30 + HANG * j + 24;
      c.font = F(r[3] === 800 ? 800 : 600, 20); chu(c, cat(c, r[0], w * 0.42), x, yb, { dam: r[3] === 800 ? 800 : 600, co: 20 });
      if (r[1]) chu(c, r[1], x + w * 0.62, yb, { dam: 500, co: 20, mau: MAU.phu, can: 'r' });
      chu(c, r[2], x + w, yb, { dam: r[3], co: 21, can: 'r' });
      ke(c, x, yb + 8, x + w, yb + 8, r[3] === 800 ? MAU.muc : MAU.vien, 1);
    });
    c.font = F(500, 16);
    var ghi = xuongDong(c, 'Giá mục tiêu do từng CTCK công bố, là đánh giá của CTCK, không phải khuyến nghị của người gửi.', w), yg = y0 + 30 + HANG * dong.length + 8;
    ghi.forEach(function (g, i) { chu(c, g, x, yg + 18 + 22 * i, { dam: 500, co: 16, mau: MAU.phu }); });
    return h + 30 + HANG * dong.length + 8 + 22 * ghi.length + 4;
  }
  function oKhung(k) { return { nhan: 'Thay đổi ' + k.nhan, so: pct(k.pct, 1), mauSo: mauDoi(k.pct), phu: 'so với ' + k.tu }; }
  function oNam(m) { return { nhan: 'Thấp – cao 52 tuần', so: so(m.nam.thap) + ' – ' + so(m.nam.cao), phu: m.kl20 != null ? 'KL TB 20 phiên: ' + so(m.kl20 / 1e6, m.kl20 < 1e7 ? 2 : 1) + ' tr. cp' : '' }; }
  function oDinhGia(dg) {
    var o = [], tv = function (v, n) { return v != null ? 'Trung vị nhóm: ' + so(v, v < 10 ? 2 : 1) + ' (' + n + ' mã)' : 'Nhóm chưa đủ 3 mã có số'; };
    if (dg.pe != null) o.push({ nhan: 'P/E', so: so(dg.pe, 1), donVi: 'lần', phu: tv(dg.tvPe, dg.soPe) });
    if (dg.pb != null) o.push({ nhan: 'P/B', so: so(dg.pb, 2), donVi: 'lần', phu: tv(dg.tvPb, dg.soPb) });
    if (dg.roe != null) o.push({ nhan: 'ROE', so: so(dg.roe, 1) + '%', phu: dg.vonHoa != null ? 'Vốn hóa ' + so(dg.vonHoa) + ' tỷ đồng' : '' });
    return o;
  }
  function veTungPhien(c, x, y, w, ds, B) {   // bảng các phiên của tuần
    var h = tieuDe(c, x, y, w, 'Từng phiên trong tuần', 'Khớp lệnh và khối ngoại ròng: tỷ đồng', B), y0 = y + h;
    var co = [0, 0.42, 0.66, 0.83, 1], coGt = ds.some(function (r) { return r.gt != null; }), coNg = ds.some(function (r) { return r.ngoai != null; });
    var nh = { dam: 600, co: 17, mau: MAU.phu };
    chu(c, 'Phiên', x, y0 + 20, nh); chu(c, 'VN-Index', x + w * co[1], y0 + 20, Object.assign({ can: 'r' }, nh)); chu(c, 'Thay đổi', x + w * co[2], y0 + 20, Object.assign({ can: 'r' }, nh));
    if (coGt) chu(c, 'Khớp lệnh', x + w * co[3], y0 + 20, Object.assign({ can: 'r' }, nh));
    if (coNg) chu(c, 'Khối ngoại ròng', x + w, y0 + 20, Object.assign({ can: 'r' }, nh));
    ke(c, x, y0 + 30, x + w, y0 + 30, MAU.muc, 1.5);
    ds.forEach(function (r, j) {
      var yb = y0 + 30 + HANG * j + 24;
      var rt = chu(c, r.thu, x, yb, { dam: 700, co: 21 }); chu(c, r.ngay, x + Math.max(rt, 96) + 14, yb, { dam: 500, co: 20, mau: MAU.phu });
      chu(c, so(r.dong, 2), x + w * co[1], yb, { dam: 700, co: 21, can: 'r' });
      doiCoDau(c, x + w * co[2], yb, r.doi, dau(r.doi, 2) + ' (' + pct(r.pct) + ')', { co: 20, can: 'r' });
      if (r.gt != null) chu(c, so(r.gt), x + w * co[3], yb, { dam: 600, co: 20, can: 'r' });
      if (r.ngoai != null) chu(c, dau(r.ngoai, 1), x + w, yb, { dam: 700, co: 20, mau: mauDoi(r.ngoai), can: 'r' });
      ke(c, x, yb + 8, x + w, yb + 8, MAU.vien, 1);
    });
    return h + 30 + HANG * ds.length + 2;
  }
  function veLoiNhan(c, x, y, w, s, chiDo) {
    c.font = F(500, 23);
    var dong = xuongDong(c, s, w - 56), h = 46 + dong.length * 33 + 16;
    if (chiDo) return h;
    hop(c, x, y, w, h, 14, MAU.doNen, MAU.doVien);
    chu(c, 'LỜI NHẮN TỪ HƯNG', x + 28, y + 33, { dam: 800, co: 18, gian: 1.6, mau: MAU.do });
    dong.forEach(function (d, i) { chu(c, d, x + 28, y + 46 + 33 * i + 24, { dam: 500, co: 23 }); });
    return h;
  }
  var MIEN_TRU = 'Số liệu tổng hợp tự động sau phiên, phạm vi cổ phiếu sàn HOSE. Thông tin tham khảo, không phải khuyến nghị đầu tư.';
  var MIEN_TRU_TUAN = 'Số liệu tổng hợp tự động từ giá cuối ngày, phạm vi cổ phiếu sàn HOSE. Thông tin tham khảo, không phải khuyến nghị đầu tư.';
  var MIEN_TRU_MA = 'Số liệu tổng hợp tự động từ giá cuối ngày và báo cáo tài chính đã công bố. Thông tin tham khảo, không phải khuyến nghị đầu tư.';
  var CAO_CHAN = 96, CAO_MIEN = 44;
  function veChan(c, kieu, luc) {
    var y = CAO - CAO_CHAN;
    chu(c, kieu === 'ma' ? MIEN_TRU_MA : kieu === 'tuan' ? MIEN_TRU_TUAN : luc ? MIEN_TRU.replace('sau phiên', 'lúc ' + luc + ', chưa phải số cuối phiên') : MIEN_TRU, RONG / 2, y - 18, { dam: 500, co: 17, mau: MAU.phu, can: 'c', rong: CR });
    c.fillStyle = MAU.logo; c.fillRect(0, y, RONG, CAO_CHAN);
    chu(c, 'Hưng Phan', LE, y + 46, { dam: 800, co: 30, mau: '#FFFFFF' });
    chu(c, 'Chuyên viên tư vấn chứng khoán · VPBankS', LE, y + 74, { dam: 500, co: 17, mau: '#C9CED6' });
    c.font = F(800, 24); var s = 'Zalo: 0775 591 708', r = c.measureText(s).width + 56;
    hop(c, RONG - LE - r, y + 22, r, 52, 26, MAU.do);
    chu(c, s, RONG - LE - r / 2, y + 57, { dam: 800, co: 24, mau: '#FFFFFF', can: 'c' });
  }

  /* --- Một lượt vẽ. t: {R: số dòng mỗi bảng, caoBD, gian}. Trả về {day, tran, soKhe, coBD}. --- */
  function veMot(c, m, mau, t) {
    var B = mau === 'b', T = m.kieu === 'tuan', K = m.kieu === 'ma', y, soKhe = 0, x = LE, w = CR, R = t.R;
    function khe(n) { soKhe++; y += n + t.gian; }
    c.setTransform(TY_LE, 0, 0, TY_LE, 0, 0);
    c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, RONG, CAO);
    var vni = m.chiSo[0], khac = m.chiSo.slice(1, 4), tpV = vni.tp == null ? 2 : vni.tp;
    var nhanV = K ? 'GIÁ ĐÓNG CỬA · ĐỒNG' : T ? 'VN-INDEX · CẢ TUẦN' : 'VN-INDEX', chuDoi = dau(vni.doi, tpV) + (K ? ' đ (' : ' điểm (') + pct(vni.pct) + ')';
    var oMa = K ? m.khung.map(oKhung).concat(m.nam ? [oNam(m)] : []) : [];

    if (!B) {
      /* Đầu trang trắng + vạch đỏ */
      y = 50; veLogo(c, x, y, 64); veTenLogo(c, x + 78, y + 45, 36);
      chu(c, m.nhanDau, x + w, y + 20, { dam: 800, co: 19, gian: 3, mau: MAU.do, can: 'r' });
      chu(c, m.dongNgay, x + w, y + 62, { dam: 800, co: 38, can: 'r', rong: w - 360 });
      c.fillStyle = MAU.do; c.fillRect(x, y + 82, w, 6); y += 88; khe(24);
      /* Chỉ số: thẻ đen VN-Index + các chỉ số khác */
      var hCS = 172, wV = khac.length || K ? 540 : w;
      hop(c, x, y, wV, hCS, 16, MAU.nhan);
      chu(c, nhanV, x + 30, y + 40, { dam: 700, co: 18, gian: 2.5, mau: '#C9CED6' });
      chu(c, so(vni.diem, tpV), x + 28, y + 107, { dam: 800, co: 74, mau: '#FFFFFF' });
      doiCoDau(c, x + 30, y + 152, vni.doi, chuDoi, { co: 28, toi: true });
      if (K) {   // thẻ tên mã cạnh thẻ giá
        var xm = x + wV + 20, wm = w - wV - 20;
        hop(c, xm, y, wm, hCS, 16, MAU.trang, MAU.vien);
        chu(c, m.ma, xm + 26, y + 84, { dam: 800, co: 68 });
        if (m.ten) { c.font = F(600, 22); chu(c, cat(c, m.ten, wm - 52), xm + 26, y + 122, { dam: 600, co: 22 }); }
        var phuMa = [m.san, m.tenNganh].filter(Boolean).join(' · ');
        if (phuMa) { c.font = F(500, 19); chu(c, cat(c, phuMa, wm - 52), xm + 26, y + 152, { dam: 500, co: 19, mau: MAU.phu }); }
      }
      if (khac.length) {
        var kh = 20, x1 = x + wV + kh, w1 = w - wV - kh;
        if (khac.length <= 2) {
          var wk = (w1 - kh * (khac.length - 1)) / khac.length;
          khac.forEach(function (cs, i) {
            var xo = x1 + i * (wk + kh); hop(c, xo, y, wk, hCS, 16, MAU.trang, MAU.vien);
            chu(c, cs.ten.toUpperCase(), xo + 24, y + 40, { dam: 700, co: 18, gian: 2, mau: MAU.phu, rong: wk - 48 });
            chu(c, so(cs.diem, 2), xo + 24, y + 100, { dam: 800, co: 46, rong: wk - 48 });
            doiCoDau(c, xo + 24, y + 142, cs.doi, dau(cs.doi, 2) + ' (' + pct(cs.pct) + ')', { co: 22, rong: wk - 48 });
          });
        } else {
          var hk = (hCS - 2 * 10) / 3;
          khac.forEach(function (cs, i) {
            var yo = y + i * (hk + 10); hop(c, x1, yo, w1, hk, 12, MAU.trang, MAU.vien);
            chu(c, cs.ten, x1 + 20, yo + hk / 2 + 8, { dam: 700, co: 21, mau: MAU.phu });
            chu(c, so(cs.diem, 2), x1 + 290, yo + hk / 2 + 9, { dam: 800, co: 26, can: 'r' });
            doiCoDau(c, x1 + w1 - 20, yo + hk / 2 + 8, cs.doi, dau(cs.doi, 2) + ' (' + pct(cs.pct) + ')', { co: 19, can: 'r', rong: w1 - 330 });
          });
        }
      }
      y += hCS;
      /* Ba ô: thanh khoản, độ rộng, khối ngoại */
      var o = [];
      oMa.forEach(function (ob) { o.push(function (xo, wo) { veOSo(c, xo, y, wo, 124, ob); }); });
      if (m.thanhKhoan) o.push(function (xo, wo) { veOSo(c, xo, y, wo, 124, oThanhKhoan(m)); });
      if (m.doRong) o.push(function (xo, wo) { veODoRong(c, xo, y, wo, 124, m); });
      if (m.ngoai) o.push(function (xo, wo) { veOSo(c, xo, y, wo, 124, oNgoai(m)); });
      if (o.length) { khe(20); var wo = (w - 20 * (o.length - 1)) / o.length; o.forEach(function (f, i) { f(x + i * (wo + 20), wo); }); y += 124; }
    } else {
      /* Dải đen: logo, ngày, VN-Index */
      var hD = 292;
      c.fillStyle = MAU.logo; c.fillRect(0, 0, RONG, hD); c.fillStyle = MAU.do; c.fillRect(0, hD, RONG, 8);
      veLogo(c, x, 46, 56, true); veTenLogo(c, x + 70, 86, 32, true);
      chu(c, m.nhanDau, x + w, 80, { dam: 800, co: 19, gian: 3, mau: MAU.doTuoi, can: 'r' });
      if (K) {
        var rMa = chu(c, m.ma, x, 228, { dam: 800, co: 76, mau: '#FFFFFF' });
        chu(c, m.dongNgay, x, 150, { dam: 600, co: 22, mau: '#C9CED6' });
        chu(c, [m.san, m.tenNganh].filter(Boolean).join(' · '), x + rMa + 20, 226, { dam: 600, co: 22, mau: '#C9CED6', rong: 640 - rMa });
        if (m.ten) chu(c, m.ten, x, 264, { dam: 600, co: 22, mau: '#FFFFFF', rong: 640 });
      } else {
        chu(c, m.thu, x, 184, { dam: 600, co: 26, mau: '#C9CED6' });
        chu(c, m.ngay, x, 252, { dam: 800, co: 68, mau: '#FFFFFF', rong: 660 });
      }
      chu(c, nhanV, x + w, 150, { dam: 700, co: 18, gian: 2.5, mau: '#C9CED6', can: 'r' });
      chu(c, so(vni.diem, tpV), x + w, 222, { dam: 800, co: 76, mau: '#FFFFFF', can: 'r' });
      doiCoDau(c, x + w, 262, vni.doi, chuDoi, { co: 28, toi: true, can: 'r' });
      y = hD + 8; khe(28);
      /* Dải số: các chỉ số khác, thanh khoản, khối ngoại (cột kẻ dọc) */
      var cot = khac.map(oChiSo).concat(oMa);
      if (m.thanhKhoan) cot.push(oThanhKhoan(m));
      if (m.ngoai) cot.push(oNgoai(m));
      if (cot.length) {
        var wc = (w - 40 * (cot.length - 1)) / cot.length;
        cot.forEach(function (ob, i) { var xo = x + i * (wc + 40); if (i) ke(c, xo - 20, y, xo - 20, y + 104, MAU.vien, 1.5); veOSo(c, xo, y, wc, 104, ob, true); });
        y += 104;
      }
      if (m.doRong) {
        if (cot.length) khe(22);
        var dr = m.doRong, xs = x;
        chu(c, (dr.nhanNgan || 'Số mã ' + m.phamVi).toUpperCase(), xs, y + 26, { dam: 700, co: 16, gian: 1.4, mau: MAU.phu, rong: 138 });
        xs += 150; xs += tamGiac(c, xs, y + 27, 22, true, MAU.tang); xs += chu(c, so(dr.tang) + ' tăng', xs, y + 27, { dam: 800, co: 22, mau: MAU.tang }) + 16;
        var rG = (function () { c.font = F(800, 22); return c.measureText(so(dr.giam) + ' giảm').width; })();
        chu(c, so(dr.giam) + ' giảm', x + w, y + 27, { dam: 800, co: 22, mau: MAU.giam, can: 'r' }); tamGiac(c, x + w - rG - 20, y + 27, 22, false, MAU.giam);
        var xT = xs, rT = x + w - rG - 36 - xT;
        veThanhDoRong(c, xT, y + 12, rT, 16, dr);
        chu(c, so(dr.dung) + ' đứng giá' + (chuTranSan(dr) ? ' · ' + chuTranSan(dr) : ''), xT, y + 54, { dam: 500, co: 17, mau: MAU.phu });
        y += 60;
      }
    }

    if (K && m.diemNhan) { khe(20); y += veNhanDinh(c, x, y, w, { tomTat: m.diemNhan, hoTro: [], khangCu: [] }, B, false, 'ĐIỂM NHẤN'); }
    /* Biểu đồ */
    if (m.bieuDo) {
      khe(26);
      y += tieuDe(c, x, y, w, (K ? 'Giá ' + m.ma + ' ' : 'VN-Index ') + m.bieuDo.ds.length + ' phiên gần nhất', K ? 'Nến ngày, giá đã điều chỉnh cổ tức · đường xám: trung bình 20 phiên (MA20)' : T ? 'Nền xám: tuần này (cao nhất ' + so(vni.cao, 2) + ', thấp nhất ' + so(vni.thap, 2) + ') · đường xám: MA20'
        : (m.bieuDo.kieu === 'nen' ? (m.bieuDo.moc5 ? 'Nến ngày, nến cuối theo mốc 5 phút' : 'Nến ngày') : 'Giá đóng cửa') + ' · đường xám: trung bình 20 phiên (MA20)', B);
      veBieuDo(c, x, y, w, t.caoBD, m.bieuDo); y += t.caoBD;
    }
    if (T && m.tungPhien) { khe(22); y += veTungPhien(c, x, y, w, m.tungPhien, B); }
    /* Phiếu một mã: định giá, rồi sự kiện + giá mục tiêu CTCK */
    if (K && m.dinhGia) {
      var oDG = oDinhGia(m.dinhGia), dgq = m.dinhGia;
      if (oDG.length) {
        khe(24);
        y += tieuDe(c, x, y, w, 'Định giá' + (dgq.nhom ? ' so với nhóm ' + dgq.nhom : ''), 'Theo giá ' + ngayNgan(m.phien) + (dgq.quy ? ', số liệu tài chính đến ' + dgq.quy : ''), B);
        var hDG = B ? 104 : 124, khDG = B ? 40 : 20, wDG = (w - khDG * (oDG.length - 1)) / oDG.length;
        oDG.forEach(function (ob, i) { var xo = x + i * (wDG + khDG); if (B && i) ke(c, xo - 20, y, xo - 20, y + hDG, MAU.vien, 1.5); veOSo(c, xo, y, wDG, hDG, ob, B); });
        y += hDG;
      }
    }
    if (K && (m.suKien || m.ctck)) {
      khe(24);
      var c3 = m.suKien && m.ctck, wS = c3 ? Math.round(w * 0.46) : w, hS = 0, hK = 0;
      if (m.suKien) hS = veCoTuc(c, x, y, wS, m.suKien, B, false, 'Sự kiện sắp tới', 'Ngày giao dịch không hưởng quyền');
      if (m.ctck) hK = veCtck(c, c3 ? x + wS + 40 : x, y, c3 ? w - wS - 40 : w, m.ctck, B);
      y += Math.max(hS, hK);
    }
    var nhanKhung = T && m.khung5 ? m.khung5.nhan.charAt(0).toUpperCase() + m.khung5.nhan.slice(1) : '';
    /* Ngành */
    if (m.nganh && !t.boNganh) { khe(24); y += veNganh(c, x, y, w, m.nganh, R, B, T ? 'Thay đổi ' + m.khung5.nhan + ', ngành từ 5 mã' : ''); }
    /* Ba bảng mã (mẫu A: 2 + 1 khi đủ ba, mẫu B: 3 cột) */
    var bang = [];
    var dDiem = function (v) { return dau(v, 2); }, dTy = function (v) { return dau(v, 1); }, dPct = function (v) { return pct(v); };
    if (m.tacDong) bang.push([{ ten: 'Mã tác động VN-Index', phu: 'điểm' }, { nhan: 'Kéo tăng', ds: m.tacDong.tang, dinh: dDiem }, { nhan: 'Kéo giảm', ds: m.tacDong.giam, dinh: dDiem }]);
    if (m.ngoai && m.ngoai.topMua) bang.push([{ ten: 'Khối ngoại theo mã', phu: 'tỷ đồng' }, { nhan: 'Mua ròng', ds: m.ngoai.topMua, dinh: dTy }, { nhan: 'Bán ròng', ds: m.ngoai.topBan, dinh: dTy }]);
    if (m.tangGiam) bang.push([{ ten: 'Tăng, giảm mạnh', phu: m.phamVi }, { nhan: 'Tăng mạnh', ds: m.tangGiam.tang, dinh: dPct }, { nhan: 'Giảm mạnh', ds: m.tangGiam.giam, dinh: dPct }]);
    if (bang.length) {
      khe(24);
      if (T && m.khung5 && !m.khung5.trung) { chu(c, 'Ba bảng dưới tính trên ' + m.khung5.nhan + ' (tuần này có ' + m.soPhien + ' phiên).', x, y + 16, { dam: 500, co: 17, mau: MAU.phu, rong: w }); y += 30; }
      var khB = B ? 36 : 40, wb = (w - khB * (bang.length - 1)) / bang.length, hb = 0;
      bang.forEach(function (b, i) { hb = Math.max(hb, veBang(c, x + i * (wb + khB), y, wb, b[0], b[1], b[2], R, B)); });
      y += hb;
    }
    /* Nhận định + lịch cổ tức cạnh nhau */
    if (!T && (m.nhanDinh || m.coTuc)) {
      khe(24);
      var ca = m.nhanDinh && m.coTuc, wN = ca ? Math.round(w * 0.62) : w, wC = ca ? w - wN - 32 : w, hN = 0, hC = 0;
      if (m.nhanDinh) hN = veNhanDinh(c, x, y, wN, m.nhanDinh, B);
      if (m.coTuc) hC = veCoTuc(c, ca ? x + wN + 32 : x, y + (ca && !B ? 6 : 0), wC, m.coTuc, B);
      y += Math.max(hN, hC);
    }
    /* Bản tuần: lịch kinh tế + lịch cổ tức sắp tới */
    if (T && (m.lich || m.coTuc) && !t.boLich) {
      khe(24);
      var c2 = m.lich && m.coTuc, nL = t.L || 4, wL = c2 ? Math.round(w * 0.56) : w, hL = 0, hC2 = 0;
      if (m.lich) hL = veCoTuc(c, x, y, wL, m.lich.slice(0, nL), B, false, 'Lịch kinh tế sắp tới', 'Sự kiện mức quan trọng cao, giờ Việt Nam');
      if (m.coTuc) hC2 = veCoTuc(c, c2 ? x + wL + 40 : x, y, c2 ? w - wL - 40 : w, m.coTuc.slice(0, nL), B, false, 'Lịch cổ tức sắp tới');
      y += Math.max(hL, hC2);
    }
    if (m.loiNhan) { khe(20); y += veLoiNhan(c, x, y, w, m.loiNhan); }
    veChan(c, m.kieu, m.luc);
    return { day: y, tran: CAO - CAO_CHAN - CAO_MIEN - 14, soKhe: soKhe, coBD: !!m.bieuDo };
  }

  function ve(cv, m, mau) {   // vẽ hình hoàn chỉnh lên canvas; trả về thông số bố cục đã dùng
    cv.width = RONG * TY_LE; cv.height = CAO * TY_LE;
    var c = cv.getContext('2d'), t = { R: 5, caoBD: BD_MIN, gian: 0, boNganh: false, L: 4, boLich: false }, kq, coLich = m.kieu === 'tuan' && (m.lich || m.coTuc);
    function lai() {   // vẽ lại với biểu đồ cao mặc định, còn tràn thì thu biểu đồ
      t.caoBD = BD_MIN; kq = veMot(c, m, mau, t);
      if (kq.day > kq.tran && kq.coBD) { t.caoBD = Math.max(BD_SAN, BD_MIN - (kq.day - kq.tran)); kq = veMot(c, m, mau, t); }
    }
    // Nhường chỗ theo thứ tự: bớt dòng bảng (5 -> 3), thu biểu đồ, bản tuần bớt dòng lịch (4 -> 2), bỏ mục ngành, cuối cùng bỏ lịch
    for (;;) { kq = veMot(c, m, mau, t); if (kq.day <= kq.tran || t.R <= 3) break; t.R--; }
    if (kq.day > kq.tran) lai();
    if (kq.day > kq.tran && coLich) { t.L = 2; lai(); }
    if (kq.day > kq.tran && m.nganh) { t.boNganh = true; lai(); }
    if (kq.day > kq.tran && coLich) { t.boLich = true; lai(); }
    var du = kq.tran - kq.day;
    if (du > 0) {
      var them = kq.coBD ? Math.min(du, (m.kieu === 'ma' ? BD_MAX + 140 : BD_MAX) - BD_MIN) : 0;
      t.caoBD += them; t.gian = Math.min((du - them) / Math.max(1, kq.soKhe), 26);
      kq = veMot(c, m, mau, t);
    }
    return { R: t.R, caoBD: t.caoBD, gian: t.gian, boNganh: t.boNganh, L: t.L, boLich: t.boLich, day: kq.day, tran: kq.tran };
  }

  /* ===== Phần trang ===== */
  function taiJson(ten) {
    return fetch('assets/data/' + ten, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  function taiPhong() {   // canvas chỉ dùng phông đã tải xong: gọi tải đủ các độ đậm, có dấu tiếng Việt
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var mau = 'Tổng kết phiên ắằẳ ếệ ộờ ưứ Đđ 0123456789 +−%';
    var ds = [500, 600, 700, 800].map(function (d) { return document.fonts.load(F(d, 20), mau); });
    ds.push(document.fonts.load(F(800, 20, true), 'itchoichung'));
    var cho = new Promise(function (r) { setTimeout(r, 5000); });
    return Promise.race([Promise.all(ds).then(function () { return document.fonts.ready; }), cho]).catch(function () {});
  }
  // Đọc bảng giá mục tiêu trong khối 5 của nội dung khóa (HTML): cột CTCK, Ngày, Giá mục tiêu. doc: Document đã phân tích.
  function docCtck(doc) {
    var ds = [];
    Array.prototype.forEach.call(doc.querySelectorAll('table'), function (tb) {
      var th = Array.prototype.map.call(tb.querySelectorAll('thead th'), function (e) { return sach(e.textContent); });
      var iT = th.indexOf('CTCK'), iN = th.indexOf('Ngày'), iG = -1;
      th.forEach(function (s, i) { if (iG < 0 && /^Giá mục tiêu/.test(s)) iG = i; });
      if (iT < 0 || iG < 0 || ds.length) return;
      Array.prototype.forEach.call(tb.querySelectorAll('tbody tr'), function (tr) {
        var td = tr.querySelectorAll('td'); if (td.length <= Math.max(iT, iG)) return;
        var g = parseInt(String(td[iG].textContent).replace(/[^\d]/g, ''), 10), ten = sach(td[iT].textContent), ng = iN >= 0 && td[iN] ? sach(td[iN].textContent) : '';
        if (ten && g > 0) ds.push({ ten: ten, ngay: /^\d{2}\/\d{2}(\/\d{4})?$/.test(ng) ? ng : '', gia: g });
      });
    });
    return ds;
  }
  var URL_SB = 'https://jbsvjwcjbeoeqzdzrlbt.supabase.co', KEY = 'sb_publishable_lWtx4QgQ4d80zVLt2K7XsA_-nDLBUzc';   // khóa công khai (giống auth.js); bảng noi_dung_ma có RLS
  function taiCtck(ma) {   // chỉ gọi khi tài khoản là admin và đã bật ô "Kèm giá mục tiêu CTCK"
    if (typeof goc.ITCC_PHIEN !== 'function') return Promise.resolve(null);
    return goc.ITCC_PHIEN().then(function (p) {
      if (!p || !p.access_token) return null;
      return fetch(URL_SB + '/rest/v1/noi_dung_ma?select=noi_dung&ma=eq.' + encodeURIComponent(ma), { headers: { apikey: KEY, Authorization: 'Bearer ' + p.access_token } })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (rows) { var h = rows && rows[0] && rows[0].noi_dung && rows[0].noi_dung.b5; return typeof h === 'string' ? docCtck(new DOMParser().parseFromString(h, 'text/html')) : []; });
    }).catch(function () { return null; });
  }
  function taiGoi() {   // gói 5 phút: thành viên đọc gói 'song', khách đọc gói 'khach' (tối đa mỗi giờ một lần; phân quyền ở máy chủ)
    return Promise.resolve(typeof goc.ITCC_PHIEN === 'function' ? goc.ITCC_PHIEN().catch(function () { return null; }) : null).then(function (p) {
      var h = { apikey: KEY }; if (p && p.access_token) h.Authorization = 'Bearer ' + p.access_token;
      return fetch(URL_SB + '/rest/v1/trang_chu_goi?select=khoa,phien,cap_nhat,du_lieu', { headers: h, cache: 'no-store' });
    }).then(function (r) { return r.ok ? r.json() : []; })
      .then(function (a) { return a.filter(function (x) { return x.khoa === 'song'; })[0] || a.filter(function (x) { return x.khoa === 'khach'; })[0] || null; })
      .catch(function () { return null; });
  }
  function vaiTro() {   // vai trò do auth.js xác định (window.ITCC_VAI); chưa có thì chờ trang tải xong
    if (goc.ITCC_VAI) return Promise.resolve(goc.ITCC_VAI).catch(function () { return null; });
    return new Promise(function (ok) { goc.addEventListener('load', function () { Promise.resolve(goc.ITCC_VAI || null).then(ok, function () { ok(null); }); }); });
  }
  function khoiDong() {
    var cv = document.getElementById('tkp-hinh'); if (!cv) return;
    var E = function (id) { return document.getElementById(id); };
    var oNhan = E('tkp-loi-nhan'), dem = E('tkp-dem'), tt = E('tkp-trang-thai'), nTai = E('tkp-tai'), nChep = E('tkp-chep'), nMau = document.querySelectorAll('input[name="tkp-mau"]'), nKy = document.querySelectorAll('input[name="tkp-ky"]');
    var KHOA = 'itcc_tkp', luu = {}, DL = null, M = null, oMa = E('tkp-ma'), khMa = E('tkp-o-ma'), khCk = E('tkp-o-ctck'), oCk = E('tkp-ctck'), dsMa = E('tkp-ds-ma');
    var GOI = null, DLM = null, GIA = {}, CK = {}, laAdmin = false, luot = 0;
    try { luu = JSON.parse(localStorage.getItem(KHOA) || '{}') || {}; } catch (e) { luu = {}; }
    var mau = /[?&]mau=b\b/.test(location.search) ? 'b' : luu.mau === 'b' ? 'b' : 'a';
    oNhan.value = typeof luu.loiNhan === 'string' ? luu.loiNhan.slice(0, LOI_NHAN_TOI_DA) : '';
    var qKy = /[?&]ky=(tuan|phien|ma)\b/.exec(location.search), qMa = /[?&]ma=([A-Za-z0-9]{3})\b/.exec(location.search);
    var ky = qKy ? qKy[1] : luu.ky === 'tuan' || luu.ky === 'ma' ? luu.ky : 'phien';
    if (oMa) oMa.value = (qMa ? qMa[1] : typeof luu.ma === 'string' ? luu.ma : '').toUpperCase().slice(0, 3);
    nMau.forEach(function (r) { r.checked = r.value === mau; });
    nKy.forEach(function (r) { r.checked = r.value === ky; });
    docBien(E('tkp-mau-sang'));
    var coChep = !!(navigator.clipboard && navigator.clipboard.write && window.ClipboardItem);
    nChep.hidden = !coChep;
    function bao(s) { tt.textContent = s; }
    function ghi() { try { localStorage.setItem(KHOA, JSON.stringify({ mau: mau, ky: ky, ma: oMa ? oMa.value.toUpperCase() : '', loiNhan: oNhan.value })); } catch (e) {} }
    function khongHinh(s) { M = null; cv.hidden = true; nTai.disabled = nChep.disabled = true; bao(s); }
    function veMa() {   // Phiếu một mã: tải file chung một lần, file giá theo mã, và (admin, đã bật) giá mục tiêu CTCK
      var ma = oMa.value.toUpperCase().trim(), l = ++luot;
      if (!/^[A-Z0-9]{3}$/.test(ma)) { khongHinh('Nhập mã cổ phiếu (3 ký tự) để dựng phiếu.'); return; }
      bao('Đang lấy dữ liệu ' + ma + '…');
      if (!DLM) DLM = Promise.all(['loc-ma.json', 'thong-tin-ma.json', 'diem-nhan.json', 'su-kien-dn.json'].map(taiJson));
      if (!GIA[ma]) GIA[ma] = taiJson(ma.toLowerCase() + '.json');
      var coCk = laAdmin && oCk && oCk.checked;
      if (coCk && !CK[ma]) CK[ma] = taiCtck(ma);
      Promise.all([DLM, GIA[ma], coCk ? CK[ma] : null]).then(function (kq) {
        if (l !== luot || ky !== 'ma') return;
        var c0 = kq[0];
        if (c0[0] && dsMa && !dsMa.childNodes.length) { var iM = c0[0].cot.indexOf('ma'), iT = c0[0].cot.indexOf('ten'); c0[0].ma.forEach(function (r) { var o = document.createElement('option'); o.value = r[iM]; o.label = r[iT] || ''; dsMa.appendChild(o); }); }
        M = chonMa({ ma: ma, gia: kq[1], lm: c0[0], tt: c0[1], dn: c0[2], sk: c0[3], tc: DL[0], ct: DL[3], ctck: kq[2], loiNhan: oNhan.value });
        if (!M) { khongHinh('Chưa có dữ liệu giá của mã ' + ma + '. Chỉ dựng được phiếu cho mã có hồ sơ trên web.'); return; }
        ve(cv, M, mau);
        cv.hidden = false; nTai.disabled = nChep.disabled = false;
        cv.setAttribute('aria-label', 'Phiếu cổ phiếu ' + M.ma + ' ngày ' + M.ngay + ', khổ A4');
        bao(M.ma + ' · phiên ' + M.ngay + (coCk ? (M.ctck ? ' · kèm giá mục tiêu ' + M.ctck.soCtck + ' CTCK' : ' · không lấy được giá mục tiêu CTCK') : '') + ' · hình 2480 × 3508 px (A4, 300 dpi).');
      });
    }
    function veLai() {
      dem.textContent = oNhan.value.length + '/' + LOI_NHAN_TOI_DA;
      if (khMa) khMa.hidden = ky !== 'ma';
      if (khCk) khCk.hidden = ky !== 'ma' || !laAdmin;
      if (!DL) return;
      if (ky === 'ma') { veMa(); return; }
      luot++;
      var T = ky === 'tuan', dv = { tc: DL[0], nd: DL[1], nen: DL[2], ct: DL[3], lk: DL[4], loiNhan: oNhan.value }, gp = T ? null : ghepPhien(DL[0], DL[2], GOI);
      if (gp) { dv.tc = gp.tc; dv.nen = gp.nen; dv.luc = gp.luc; dv.tam = gp.tam; }
      M = T ? chonTuan(dv) : chonMuc(dv);
      if (!M) { khongHinh('Chưa có dữ liệu ' + (T ? 'tuần' : 'phiên') + ' để dựng hình. Thử lại sau giờ cập nhật buổi tối.'); return; }
      ve(cv, M, mau);
      cv.hidden = false; nTai.disabled = nChep.disabled = false;
      cv.setAttribute('aria-label', 'Hình tổng kết ' + (T ? 'tuần ' : 'phiên ') + M.ngay + ', khổ A4');
      bao((T ? 'Tuần ' + M.ngay + ' · ' + M.soPhien + ' phiên' : 'Phiên ' + M.ngay + (gp ? gp.tam ? ' · tạm tính lúc ' + gp.luc : ' · số lúc ' + gp.luc + ', bản chính thức có sau 18:00' : '')) + ' · hình 2480 × 3508 px (A4, 300 dpi).');
    }
    function layBlob() { return new Promise(function (ok, loi) { cv.toBlob(function (b) { b ? ok(b) : loi(new Error('toBlob')); }, 'image/png'); }); }
    nTai.addEventListener('click', function () {
      if (!M) return;
      layBlob().then(function (b) {
        var a = document.createElement('a'), u = URL.createObjectURL(b);
        a.href = u; a.download = tenFile(M); document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
        bao('Đã tải ' + tenFile(M) + '.');
      }).catch(function () { bao('Không xuất được hình trên trình duyệt này.'); });
    });
    nChep.addEventListener('click', function () {
      if (!M) return;
      navigator.clipboard.write([new ClipboardItem({ 'image/png': layBlob() })]).then(function () { bao('Đã sao chép hình. Dán vào Zalo bằng Ctrl + V.'); })
        .catch(function () { bao('Trình duyệt không cho sao chép hình. Dùng nút Tải PNG.'); });
    });
    var hen;
    oNhan.addEventListener('input', function () { clearTimeout(hen); hen = setTimeout(function () { ghi(); veLai(); }, 250); dem.textContent = oNhan.value.length + '/' + LOI_NHAN_TOI_DA; });
    nMau.forEach(function (r) { r.addEventListener('change', function () { if (r.checked) { mau = r.value; ghi(); veLai(); } }); });
    nKy.forEach(function (r) { r.addEventListener('change', function () { if (r.checked) { ky = r.value; ghi(); veLai(); } }); });
    if (oMa) { var henMa; oMa.addEventListener('input', function () { oMa.value = oMa.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3); clearTimeout(henMa); henMa = setTimeout(function () { ghi(); if (ky === 'ma') veLai(); }, 300); }); }
    if (oCk) oCk.addEventListener('change', function () { if (ky === 'ma') veLai(); });
    vaiTro().then(function (v) { laAdmin = v === 'admin'; if (laAdmin) veLai(); });
    bao('Đang lấy dữ liệu và phông chữ…');
    function taiSo() { return Promise.all([Promise.all(['trang-chu.json', 'nhan-dinh.json', 'vnindex-nen.json', 'co-tuc.json', 'lich-kinh-te.json'].map(taiJson)), taiGoi()]); }
    var dau = '', lanTai = Date.now();
    function dauSo(a, g) { return JSON.stringify([a[0] && a[0].asof, a[0] && a[0].cap_nhat, a[1] && a[1].ngay, a[2] && a[2].asof, g && g.cap_nhat]); }
    Promise.all([taiSo(), taiPhong()]).then(function (kq) {
      DL = kq[0][0]; GOI = kq[0][1];
      if (!DL[0]) { DL = null; bao('Không lấy được dữ liệu phiên. Kiểm tra mạng rồi tải lại trang.'); return; }
      dau = dauSo(DL, GOI); veLai();
    });
    // Trang để mở: 5 phút hỏi lại một lần (và khi quay lại tab), số đổi mới vẽ lại
    function lamMoi() {
      if (!DL || document.hidden || Date.now() - lanTai < 5 * 6e4) return;
      lanTai = Date.now();
      taiSo().then(function (x) {
        if (!x[0][0]) return;
        var g = x[1] || GOI, d2 = dauSo(x[0], g); if (d2 === dau) return;
        dau = d2; DL = x[0]; GOI = g; GIA = {}; DLM = null; veLai();
      });
    }
    setInterval(lamMoi, 6e4); document.addEventListener('visibilitychange', lamMoi);
    goc.TongKetPhien.veThu = function (duLieu, mauThu, kyThu) {   // cho bài kiểm trong trình duyệt: vẽ với dữ liệu đưa vào
      var m = kyThu === 'ma' ? chonMa(duLieu) : kyThu === 'tuan' ? chonTuan(duLieu) : chonMuc(duLieu); if (!m) return null; return { m: m, bo: ve(cv, m, mauThu || mau) };
    };
  }

  var API = { so: so, dau: dau, pct: pct, ngayVN: ngayVN, isoTu: isoTu, thu: thu, sach: sach, chonMuc: chonMuc, ghepPhien: ghepPhien, chonTuan: chonTuan, chonMa: chonMa, trungVi: trungVi, docCtck: docCtck, thuHai: thuHai, tenFile: tenFile, ve: ve,
    chuThanhKhoan: chuThanhKhoan, MIEN_TRU: MIEN_TRU, MIEN_TRU_TUAN: MIEN_TRU_TUAN, MIEN_TRU_MA: MIEN_TRU_MA, LOI_NHAN_TOI_DA: LOI_NHAN_TOI_DA };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else {
    goc.TongKetPhien = API;
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', khoiDong); else khoiDong();
  }
})(typeof window !== 'undefined' ? window : this);
