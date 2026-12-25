/* Trang Công cụ tính (dac-ta/cong-cu-tinh.md). Nguồn: build/cong_cu_tinh.js -> assets/cong-cu-tinh.js, không sửa bản trong assets.
   Phần đầu là hàm thuần, bài tự kiểm: node tools/kiem-tra/cong_cu_tinh.js */
(function () {
  'use strict';
  var THUE = 0.1, BIEN = { HOSE: 7, HNX: 10, UPCOM: 15 }, E = 1e-7;

  // ---- Công thức. Giá tính bằng đồng, tỷ lệ tính bằng % (7 nghĩa là 7%) ----
  function buocGia(gia, san) { return san !== 'HOSE' ? 100 : gia < 10000 ? 10 : gia < 50000 ? 50 : 100; }
  function xuong(g, san) { var b = buocGia(g + E, san); return Math.floor(g / b + E) * b; }
  function len(g, san) { var b = buocGia(g - E, san); return Math.ceil(g / b - E) * b; }
  function gan(g, san) { var b = buocGia(g + E, san); return Math.round(g / b + E) * b; }

  function giaVon(ds, phi) {
    var kl = 0, tien = 0;
    ds.forEach(function (x) { kl += x[0]; tien += x[0] * x[1]; });
    return { kl: kl, tien: tien, phi: tien * phi / 100, bq: tien / kl, von: tien * (1 + phi / 100) / kl };
  }
  function laiLo(mua, ban, kl, phi) {
    var pm = mua * kl * phi / 100, pb = ban * kl * phi / 100, t = ban * kl * THUE / 100, von = mua * kl + pm;
    var lai = ban * kl - pb - t - von;
    return { phi: pm + pb, thue: t, lai: lai, pt: lai / von * 100, hoa: mua * (1 + phi / 100) / (1 - (phi + THUE) / 100) };
  }
  function khoiLuong(von, ruiRo, mua, cat, phi) {
    var chiu = von * ruiRo / 100, theoLo = Math.floor(chiu / (mua - cat) / 100 + E) * 100, theoVon = Math.floor(von / mua / 100 + E) * 100;
    var kl = Math.min(theoLo, theoVon);
    return { chiu: chiu, kl: kl, hetVon: theoVon < theoLo, tien: kl * mua, lo: kl * (mua - cat), loRong: kl ? -laiLo(mua, cat, kl, phi).lai : 0 };
  }
  function tranSan(tc, san) {
    var t = xuong(tc * (100 + BIEN[san]) / 100, san), s = len(tc * (100 - BIEN[san]) / 100, san), b = buocGia(tc, san);
    if (t <= tc || s >= tc) { t = tc + b; s = tc - b; }
    if (s <= 0) s = tc;
    return { tran: t, san: s, buocTran: buocGia(t, san), buocSan: buocGia(s, san) };
  }
  // tien: đồng/cp; cp, quyen: % trên số cổ phiếu đang có; ph: giá phát hành
  function sauQuyen(gia, tien, cp, quyen, ph, san) {
    if (tien >= gia) return null;
    var truoc = (gia - tien) / (1 + cp / 100), bo = quyen > 0 && ph >= truoc - E, q = bo ? 0 : quyen;
    var tho = (gia - tien + q / 100 * ph) / (1 + (cp + q) / 100);
    return { tho: tho, gia: gan(tho, san), boQuyen: bo };
  }
  function kyQuy(mua, vay, goi, xuLy) {
    var f = function (n) { return mua * (vay / 100) / (1 - n / 100); };
    return { dau: 100 - vay, goi: f(goi), xuLy: f(xuLy) };
  }

  // ---- Đọc và viết số kiểu Việt Nam ----
  // Trả về số, hoặc NaN. Dấu chấm theo nhóm 3 chữ số là phân cách nghìn (trừ ô %), còn lại hiểu là dấu thập phân.
  function docSo(s, phanTram) {
    s = String(s).replace(/[\s\u00a0%đ]/g, '');
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s) && !(phanTram && s.split('.').length === 2)) return +s.replace(/\./g, '').replace(',', '.');
    if (/^\d{1,3}(,\d{3}){2,}$/.test(s)) return +s.replace(/,/g, '');
    return /^\d+([.,]\d+)?$/.test(s) ? +s.replace(',', '.') : NaN;
  }
  function so(v, le) {
    var a = Math.abs(v).toFixed(le || 0).split('.'), am = v < 0 && +Math.abs(v).toFixed(le || 0) !== 0;
    var d = (a[1] || '').replace(/0+$/, '');
    return (am ? '−' : '') + a[0].replace(/\B(?=(\d{3})+$)/g, '.') + (d ? ',' + d : '');
  }

  var API = { buocGia: buocGia, giaVon: giaVon, laiLo: laiLo, khoiLuong: khoiLuong, tranSan: tranSan, sauQuyen: sauQuyen, kyQuy: kyQuy, docSo: docSo, so: so, len: len };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }

  // ---- Giao diện ----
  var KHOA = 'itcc_cong_cu_tinh', goc = document.querySelector('.ct'), dsMua = document.getElementById('ct-lan'), MAX = 12, VD_MUA = [['1.000', '30.000'], ['500', '27.000']];
  if (!goc) return;
  function d(v) { return so(v) + ' đ'; }
  function dau(v, le) { return (+v.toFixed(le || 0) > 0 ? '+' : '') + so(v, le); }
  function tien(v) { return Math.abs(v) >= 1e9 ? so(v / 1e9, 2) + ' tỷ đ' : d(v); }
  function dong(ten, v) { return '<div><dt>' + ten + '</dt><dd>' + v + '</dd></div>'; }
  function hai(ds) { return '<span class="ct-doi">' + ds.map(function (x) { return '<span><i>' + x[0] + '</i><b class="' + (x[3] || '') + '">' + d(x[1]) + '</b><small>' + x[2] + '</small></span>'; }).join('') + '</span>'; }

  // Đọc một ô, đánh dấu ô sai; LOI giữ câu báo lỗi đầu tiên của thẻ đang tính
  var LOI;
  function o(el) {
    var k = el.getAttribute('data-k'), v = docSo(el.value, k === 'pt'), max = +(el.getAttribute('data-max') || 100), l = '';
    var ten = (el.getAttribute('aria-label') || el.closest('label').querySelector('span').textContent).replace(/ \(.*\)$/, '');
    if (el.value.trim() === '') l = 'Chưa nhập: ' + ten + '.';
    else if (isNaN(v)) l = ten + ': chỉ nhập số, ví dụ ' + (k === 'pt' ? '0,15' : k === 'kl' ? '1.000' : '30.000') + '.';
    else if (k === 'gia' && (v < 100 || v % 1)) l = ten + ': nhập theo đồng, ví dụ 30.500 (không phải 30,5).';
    else if (k === 'kl' && (v < 1 || v % 1)) l = ten + ': phải là số nguyên từ 1.';
    else if (k === 'pt' && v > max) l = ten + ': tối đa ' + so(max) + '%.';
    else if (k === 'von' && v < 100000) l = ten + ': nhập theo đồng, ví dụ 100.000.000.';
    if (l) { el.setAttribute('aria-invalid', 'true'); if (!LOI) LOI = l; } else el.removeAttribute('aria-invalid');
    return v;
  }
  function sai(id, l) { if (!LOI) { LOI = l; document.getElementById(id).setAttribute('aria-invalid', 'true'); } }
  function v(id) { return o(document.getElementById(id)); }
  function san(ten) { return goc.querySelector('input[name="' + ten + '"]:checked').value; }

  // Mỗi thẻ trả về { nhan, chinh, mau, nhac, dong }
  var TINH = {
    von: function () {
      var ds = [].map.call(dsMua.children, function (h) { var i = h.querySelectorAll('input'); return [o(i[0]), o(i[1])]; }), phi = v('von-phi');
      if (LOI) return;
      var r = giaVon(ds, phi);
      return { nhan: 'Giá vốn trung bình, gồm phí', chinh: d(r.von), dong: dong('Giá mua bình quân, chưa phí', d(r.bq)) + dong('Tổng số cổ phiếu', so(r.kl)) + dong('Tiền mua', tien(r.tien)) + dong('Phí mua', d(r.phi)) };
    },
    hoa: function () {
      var m = v('hoa-mua'), b = v('hoa-ban'), k = v('hoa-kl'), p = v('hoa-phi');
      if (LOI) return;
      var r = laiLo(m, b, k, p), c = Math.round(r.lai);
      return { nhan: c < 0 ? 'Lỗ ròng' : 'Lãi ròng', mau: c > 0 ? 'tang' : c < 0 ? 'giam' : '', chinh: (c > 0 ? '+' : '') + tien(r.lai) + ' <small>(' + dau(r.pt, 2) + '%)</small>',
        dong: dong('Giá hòa vốn', d(Math.ceil(r.hoa - E))) + dong('Đặt lệnh để hòa vốn', 'HOSE ' + d(len(r.hoa, 'HOSE')) + '<br>HNX, UPCoM ' + d(len(r.hoa, 'HNX'))) + dong('Phí mua và bán', d(r.phi)) + dong('Thuế bán 0,1%', d(r.thue)) };
    },
    kl: function () {
      var V = v('kl-von'), r = v('kl-rr'), m = v('kl-mua'), c = v('kl-cat');
      if (r <= 0) sai('kl-rr', 'Mức lỗ chịu được phải lớn hơn 0%.');
      if (c >= m) sai('kl-cat', 'Giá cắt lỗ phải thấp hơn giá mua.');
      if (LOI) return;
      var x = khoiLuong(V, r, m, c, 0.15);
      return { nhan: 'Mua tối đa', chinh: so(x.kl) + ' <small>cổ phiếu</small>',
        nhac: x.kl === 0 ? 'Mức lỗ và số vốn này chưa đủ một lô 100 cổ phiếu.' : x.hetVon ? 'Giới hạn bởi số vốn: mua hết tiền vẫn chưa chạm mức lỗ đã chọn.' : '',
        dong: dong('Số tiền chịu lỗ tối đa', tien(x.chiu)) + dong('Tiền mua', tien(x.tien) + ' (' + so(x.tien / V * 100, 1) + '% vốn)') + dong('Lỗ nếu bán đúng giá cắt lỗ', tien(x.lo)) + dong('Lỗ kể cả phí, thuế', tien(x.loRong)) };
    },
    ts: function () {
      var s = san('ts-san'), t = v('ts-tc');
      if (t % buocGia(t, s)) sai('ts-tc', 'Giá tham chiếu trên ' + (s === 'UPCOM' ? 'UPCoM' : s) + ' ở vùng giá này phải chia hết cho ' + buocGia(t, s) + ' đ.');
      if (LOI) return;
      var r = tranSan(t, s);
      return { chinh: hai([['Giá trần', r.tran, dau((r.tran / t - 1) * 100, 2) + '%', 'tran'], ['Giá sàn', r.san, dau((r.san / t - 1) * 100, 2) + '%', 'san']]),
        dong: dong('Biên độ', '±' + BIEN[s] + '%') + dong('Bước giá', r.buocTran === r.buocSan ? r.buocTran + ' đ' : 'ở giá trần ' + r.buocTran + ' đ, ở giá sàn ' + r.buocSan + ' đ') };
    },
    cq: function () {
      var s = san('cq-san'), g = v('cq-gia'), t = v('cq-tien'), c = v('cq-cp'), q = v('cq-quyen'), ph = document.getElementById('cq-ph'), p = 0, nhan = [];
      if (q > 0) p = o(ph); else ph.removeAttribute('aria-invalid');
      if (t >= g) sai('cq-tien', 'Cổ tức tiền từ giá đóng cửa trở lên thì sàn không điều chỉnh giá tham chiếu mà mở rộng biên độ.');
      if (LOI) return;
      var r = sauQuyen(g, t, c, q, p, s);
      if (t) nhan.push(d(t * 100) + ' cổ tức, trước thuế 5%');
      if (c) nhan.push('thêm ' + so(c, 2) + ' cổ phiếu');
      if (q) nhan.push('quyền mua ' + so(q, 2) + ' cổ phiếu, cần ' + d(q * p));
      return { nhan: 'Giá tham chiếu mới', chinh: d(r.gia) + ' <small>(' + dau((r.gia / g - 1) * 100, 2) + '%)</small>',
        nhac: r.boQuyen ? 'Giá phát hành không thấp hơn giá sau khi trừ các quyền khác, nên sàn không điều chỉnh theo quyền mua.' : '',
        dong: dong('Trước khi làm tròn', so(r.tho, 1) + ' đ') + dong('Đang giữ 100 cổ phiếu', nhan.join('<br>') || 'không có quyền nào') };
    },
    kq: function () {
      var m = v('kq-mua'), y = v('kq-vay'), g = v('kq-goi'), x = v('kq-xl');
      if (y <= 0) sai('kq-vay', 'Tỷ lệ vay phải lớn hơn 0%.');
      if (x > g) sai('kq-xl', 'Tỷ lệ xử lý không thể cao hơn tỷ lệ gọi ký quỹ.');
      if (100 - y <= g) sai('kq-vay', 'Vay ' + so(y, 2) + '% thì vốn tự có chỉ còn ' + so(100 - y, 2) + '%, đã chạm mức gọi ký quỹ ngay khi mua.');
      if (LOI) return;
      var r = kyQuy(m, y, g, x), giam = function (z) { return 'giảm ' + so((1 - z / m) * 100, 1) + '%'; };
      return { chinh: hai([['Gọi bổ sung dưới', r.goi, giam(r.goi)], ['Bán giải chấp dưới', r.xuLy, giam(r.xuLy)]]),
        dong: dong('Tỷ lệ ký quỹ lúc mua', so(r.dau, 2) + '%') + dong('Nợ trên mỗi cổ phiếu', d(m * y / 100)) };
    }
  };

  function tinh(ten) {
    LOI = null;
    var x = TINH[ten]();
    document.getElementById('kq-' + ten).innerHTML = LOI ? '<p class="ct-loi">' + LOI + '</p>' :
      '<p class="ct-chinh ' + (x.mau || '') + '">' + (x.nhan ? '<i>' + x.nhan + '</i><b>' + x.chinh + '</b>' : x.chinh) + '</p>' + (x.nhac ? '<p class="ct-nhac">' + x.nhac + '</p>' : '') + '<dl>' + x.dong + '</dl>';
  }

  function hangMua(ds) {
    dsMua.innerHTML = ds.map(function (x, i) {
      var n = 'Lần ' + (i + 1), vao = '<input type="text" inputmode="numeric" autocomplete="off" data-k="';
      return '<div class="ct-lan"><span>' + n + '</span>' + vao + 'kl" aria-label="' + n + ', số cổ phiếu">' + vao + 'gia" aria-label="' + n + ', giá mua"><button type="button" class="ct-xoa" aria-label="Xóa lần mua ' + (i + 1) + '"' + (ds.length < 3 ? ' disabled' : '') + '>✕</button></div>';
    }).join('');
    [].forEach.call(dsMua.children, function (h, i) { var a = h.querySelectorAll('input'); a[0].value = ds[i][0]; a[1].value = ds[i][1]; });
    document.getElementById('ct-them').disabled = ds.length >= MAX;
  }
  function docMua() { return [].map.call(dsMua.children, function (h) { var a = h.querySelectorAll('input'); return [a[0].value, a[1].value]; }); }

  var oCo = [].slice.call(goc.querySelectorAll('input[id]'));   // ô cố định, không gồm các lần mua
  function luu() {
    var x = { mua: docMua(), o: {} };
    oCo.forEach(function (e) { if (e.type === 'text') x.o[e.id] = e.value; else if (e.checked) x.o[e.name] = e.value; });
    try { localStorage.setItem(KHOA, JSON.stringify(x)); } catch (e) { /* máy chặn lưu: vẫn tính bình thường */ }
  }
  function nap() {
    var x = null; try { x = JSON.parse(localStorage.getItem(KHOA)); } catch (e) { x = null; }
    var ok = x && x.o && Array.isArray(x.mua) && x.mua.length > 1 && x.mua.length <= MAX && x.mua.every(function (y) { return Array.isArray(y) && y.length === 2; });
    hangMua(ok ? x.mua : VD_MUA);
    if (ok) oCo.forEach(function (e) { if (e.type === 'text') { if (typeof x.o[e.id] === 'string') e.value = x.o[e.id]; } else if (x.o[e.name] === e.value) e.checked = true; });
  }
  function tatCa() { Object.keys(TINH).forEach(tinh); }

  goc.addEventListener('input', function (e) { var c = e.target.closest('[data-ct]'); if (c) { tinh(c.getAttribute('data-ct')); luu(); } });
  goc.addEventListener('focusout', function (e) {   // rời ô: viết lại số cho dễ đọc
    var t = e.target; if (t.type !== 'text' || t.getAttribute('aria-invalid')) return;
    var x = docSo(t.value, t.getAttribute('data-k') === 'pt'); if (!isNaN(x)) { t.value = so(x, 4); luu(); }
  });
  goc.addEventListener('click', function (e) {
    var b = e.target.closest('button'), ds, i; if (!b) return;
    if (b.id === 'ct-lai') {
      try { localStorage.removeItem(KHOA); } catch (x) { /* như trên */ }
      oCo.forEach(function (x) { if (x.type === 'radio') x.checked = x.defaultChecked; else x.value = x.defaultValue; });
      hangMua(VD_MUA); tatCa(); return;
    }
    ds = docMua();
    if (b.id === 'ct-them') { ds.push(['', '']); i = ds.length - 1; }
    else if (b.className === 'ct-xoa') { i = [].indexOf.call(dsMua.children, b.parentNode); ds.splice(i, 1); i = Math.min(i, ds.length - 1); }
    else return;
    hangMua(ds); dsMua.children[i].querySelector('input').focus(); tinh('von'); luu();
  });
  nap(); tatCa();
})();
