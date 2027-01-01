/* Trang Tín hiệu (chỉ admin). Đặc tả: dac-ta/tin-hieu-bo-cuc.md (bố cục), dac-ta/tin-hieu.md (nội dung từng khối, luật tính).
   auth.js nạp file này khi mở tin-hieu.html rồi gọi ITCC_TIN_HIEU(tt). Kiểu dáng: assets/tin-hieu.css.
   Dùng chung với auth.js qua window.ITCC_AUTH: api, esc, phien, laXN, PP_AN, moi() (khóa tín hiệu mới).
   Thứ tự trong file: tiện ích → bảng phương pháp → khung trang, điều hướng → tải dữ liệu → từng khung nhìn (Hôm nay, Theo dõi, Biểu đồ, Thị trường, Hiệu quả). */
(function () {
  'use strict';
  var A = window.ITCC_AUTH, api = A.api, esc = A.esc, phien = A.phien, laXN = A.laXN, XN_PP = A.XN_PP, PP_AN = A.PP_AN, thMoi = A.moi;

  // ===== Tiện ích =====
  function $(id) { return document.getElementById(id); }
  function fmt(x) { return x == null ? '—' : Number(x).toLocaleString('vi-VN'); }
  function pct(x) { return x == null ? '—' : (x >= 0 ? '+' : '−') + Math.abs(x * 100).toFixed(1).replace('.', ',') + '%'; }
  function pctTron(x) { return x == null ? '—' : Math.round(Math.abs(x) * 100) + '%'; }
  function khongDau(x) { return pct(x).replace('+', ''); }
  function ngayVN(d) { return d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : ''; }
  function ngan(d) { return d ? d.slice(8, 10) + '/' + d.slice(5, 7) : '—'; }
  function gioVN(luc) { return new Date(Date.parse(luc) + 7 * 36e5).toISOString().slice(11, 16); }
  function lopSo(x) { return x == null ? '' : x >= 0 ? 'tang' : 'giam'; }
  function so(x) { return '<span class="' + lopSo(x) + '">' + pct(x) + '</span>'; }
  function sub(chu) { return '<p class="sub">' + chu + '</p>'; }
  function maxNgay(ds) { return ds.reduce(function (m, r) { return r.ngay > m ? r.ngay : m; }, ''); }
  function duyNhat(ds) { return ds.filter(function (x, i) { return ds.indexOf(x) === i; }); }
  function tb(ds) { return ds.length ? ds.reduce(function (a, b) { return a + b; }, 0) / ds.length : null; }
  function napJS(ds) {
    return ds.reduce(function (p, src) {
      return p.then(function () {
        if (document.querySelector('script[src="' + src + '"]')) return;
        return new Promise(function (ok, loi) { var sc = document.createElement('script'); sc.src = src; sc.onload = ok; sc.onerror = loi; document.head.appendChild(sc); });
      });
    }, Promise.resolve());
  }
  var TAI = sub('Đang tải…'), LOI_TAI = '<div class="th-loi">' + sub('Không tải được dữ liệu.') + '<button type="button" class="th-nut" data-tai-lai>Tải lại</button></div>', MOI = '<span class="vh-moi">Mới</span>';
  var tokenDau = '';   // phiên lúc mở trang; mỗi lần hỏi lấy phiên còn hạn (token hết hạn sau 1 giờ)
  function lay(duong, opt) { return phien().then(function (p) { return api('/rest/v1/' + duong, opt || {}, p ? p.access_token : tokenDau); }); }

  // ===== Bảng phương pháp: nơi duy nhất ghi tên, mô tả, nhóm (0 chính, 1 chạy thử, 2 tham khảo) và mẫu tên trong bảng backtest.
  // Thứ tự dòng = thứ tự hiện. Bỏ một phương pháp: xóa dòng; ẩn tạm: thêm mã vào PP_AN trong auth.js. Mã lạ coi là phương pháp chính. =====
  var PP = [
    ['BOT', 'Bot 3 lớp', 'Xu hướng tăng', 0, /^Bot 3 lớp/i],
    ['MR', 'MACD + RSI', 'MACD + RSI', 0, /MACD/i],
    ['TANG', 'Tăng trưởng', 'Tăng trưởng lợi nhuận', 0, /Tăng trưởng/i],
    ['GCMA', 'Giao cắt MA', 'Giao cắt MA20/50', 1, /Giao cắt MA/i],
    ['SW', 'Sideway', 'Đi ngang: mua đáy 2', 1, /^Sideway/i],
    ['R2', 'RSI(2)', 'RSI(2) bắt nhịp hồi', 1, /RSI\(2\)/i],
    ['ST', 'Supertrend', 'Supertrend', 1, /^Supertrend/i],
    ['GX', 'MA50/200', 'MA50 cắt MA200', 1, /^MA50 cắt lên MA200/i],
    ['SEPA', 'SEPA', 'SEPA Minervini', 1, /^SEPA/i],
    ['EMA', 'EMA9/26', 'EMA9 cắt EMA26: vào sớm', 1, /^EMA9 cắt EMA26/i],
    ['ICHI', 'Ichimoku', 'Ichimoku: Tenkan cắt Kijun trên mây', 1, /^Ichimoku/i],
    ['P3', '3 phiên giảm', 'Hồi sau 3 phiên giảm', 1, /^Hồi sau 3 phiên giảm/i],
    ['IBS', 'IBS', 'IBS thấp trong xu hướng tăng', 1, /^IBS thấp/i],
    ['GS', 'Giảm sâu', 'Giảm sâu 5 phiên', 1, /^Giảm sâu 5 phiên/i],
    ['DAY', 'Dò đáy', 'Dò đáy', 1, /^Dò đáy/i],
    ['XA', 'Xả đáy', 'Xả đáy khối lượng lớn', 1, /^Xả đáy/i],
    ['MA', 'Hồi về MA', 'Hồi về MA20/50', 2, /^Hồi về MA/i],
    ['NEN', 'Nền giá', 'Nền giá', 2, /^Nền/i],
    ['FIBO', 'Fibonacci', 'Fibonacci', 2, /^Fibo/i],
    ['RSI', 'RSI hồi', 'RSI hồi', 2, /^RSI/i]
  ].map(function (c, i) { return { ma: c[0], ten: c[1], mo: c[2], nhom: c[3], bt: c[4], i: i }; });
  var PPM = {}; PP.forEach(function (p) { PPM[p.ma] = p; });
  var PP_HIEN = PP.filter(function (p) { return PP_AN.indexOf(p.ma) < 0; });
  function conDung(r) { return PP_AN.indexOf(r.phuong_phap) < 0; }   // bỏ dòng của phương pháp đã dừng ngay lúc tải
  var TEN_NHOM = ['Chính', 'Chạy thử', 'Tham khảo'];
  function nhomPP(k) { return PPM[k] ? PPM[k].nhom : 0; }
  function thuTu(k) { return PPM[k] ? PPM[k].i : 99; }
  function moTaPP(k) { return PPM[k] ? PPM[k].mo : ''; }
  function tenV(k) { return (PPM[k] ? PPM[k].ten : k) + (nhomPP(k) === 1 ? ' · thử' : ''); }            // nhãn ở các dòng việc
  function tenPP(k) { return tenV(k) + (nhomPP(k) === 2 ? ' · tham khảo' : ''); }                          // bảng Vị thế, Hiệu quả

  // ===== Khung trang (bố cục mục 3.3): tab chính → tab con [khóa trên địa chỉ, tên]. Mỗi lúc chỉ một khung nhìn div#xem-<khóa> hiện =====
  var TAB = [
    { k: 'hom-nay', ten: 'Hôm nay', id: 'tab-hn', dem: 'dem-viec', con: [['hom-nay', 'Hôm nay']] },
    { k: 'theo-doi', ten: 'Theo dõi', id: 'tab-td', con: [['khach', 'Danh mục khách', 1], ['sap', 'Sắp có tín hiệu', 1], ['thu', 'Chạy thử', 1]] },
    { k: 'bieu-do', ten: 'Biểu đồ', id: 'tab-bd', con: [['bieu-do', 'Biểu đồ'], ['soi', 'Soi mã']] },
    { k: 'thi-truong', ten: 'Thị trường', id: 'tab-tt', con: [['thi-truong', 'Nhịp bán tháo'], ['nhip-cu', 'So với nhịp cũ'], ['nganh', 'Theo ngành']] },
    { k: 'hieu-qua', ten: 'Hiệu quả', id: 'tab-hq', con: [['hieu-qua', 'Phương pháp'], ['vi-the', 'Vị thế'], ['trong-phien', 'Báo trong phiên'], ['backtest', 'Backtest']] },
    { k: 'canh-bao', ten: 'Cảnh báo giá', id: 'tab-cbg', con: [['canh-bao', 'Cảnh báo giá']] }
  ];
  var CUA = {}, GAN = {};   // CUA: khung nhìn → tab chính; GAN: tab chính → tab con xem gần nhất trong lần mở trang này
  TAB.forEach(function (b) { GAN[b.k] = b.con[0][0]; b.con.forEach(function (c) { CUA[c[0]] = b; }); });
  var THAN = {
    'hom-nay': '<div id="vh">' + TAI + '</div>',
    'khach': '<div class="sap" id="dk-box">' + TAI + '</div>',
    'sap': '<div class="sap" id="sap-box">' + TAI + '</div>',
    'thu': '<div id="vh-thu">' + TAI + '</div>',
    'bieu-do': '<div class="th-cg" id="th-cg" role="group" aria-label="Các phương pháp: bấm để đổi biểu đồ, rê chuột để xem luật"></div><p class="th-ghi" id="kb-bao" role="status" hidden></p><div id="kb-box">' + TAI + '</div>',
    'soi': '<div class="soi"><form class="soi-nhap" id="soi-form"><label>Mã<input id="soi-ma" autocomplete="off" spellcheck="false" maxlength="5" placeholder="VD: CTD"></label><label class="gv">Giá vốn khách (không bắt buộc)<input id="soi-gv" inputmode="decimal" autocomplete="off" placeholder="VD: 72.000"></label><button type="submit">Soi</button></form><div id="soi-box" aria-live="polite"></div></div>',
    'thi-truong': '<div id="th-nbt" hidden></div><div id="nbt-trong">' + TAI + '</div>',
    'nhip-cu': '<div id="nc-box">' + TAI + '</div>',
    'nganh': '<div id="nganh-box">' + TAI + '</div>',
    'hieu-qua': '<div id="ls-box">' + TAI + '</div>',
    'vi-the': '<div class="th-loc" id="vt-loc"></div><div id="vt-box">' + TAI + '</div>',
    'trong-phien': '<div id="tp-box">' + TAI + '</div><div id="th-bot"></div>',
    'backtest': '<div id="bt-box">' + TAI + '</div>',
    'canh-bao': '<div id="cbg-box">' + TAI + '</div>'
  };
  function htmlTab(b) {
    return '<button type="button" role="tab" id="' + b.id + '" data-tab="' + b.k + '" aria-controls="xem-' + b.con[0][0] + '">' + b.ten + (b.dem ? ' <b id="' + b.dem + '" aria-label="số việc chưa xử lý">…</b>' : '') + '</button>';
  }
  function htmlTabCon(b) {
    return b.con.length < 2 ? '' : '<div class="th-con" role="tablist" aria-label="' + b.ten + '" data-cua="' + b.k + '" hidden>' + b.con.map(function (c) {
      return '<button type="button" role="tab" id="con-' + c[0] + '" data-xem="' + c[0] + '" aria-controls="xem-' + c[0] + '">' + c[1] + (c[2] ? ' <b id="dem-' + c[0] + '" hidden></b>' : '') + '</button>'; }).join('') + '</div>';
  }
  var box, khungEl, DANG = '', VE = {}, CAN = {}, NAP = {};   // DANG: khung đang xem; VE: hàm vẽ; CAN: có số mới, chờ mở ra mới vẽ; NAP: tải lần đầu khi mở
  function dungKhung() {
    var dau = $('th-cong');
    if (!dau) { dau = document.createElement('div'); dau.id = 'th-cong'; dau.className = 'th-cong'; box.parentNode.insertBefore(dau, box); }
    dau.innerHTML = '<form class="th-tim" id="th-tim-f" role="search"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg><input id="th-tim" list="th-tim-ds" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="8" placeholder="' + (window.innerWidth > 640 ? 'Mở biểu đồ mã…' : 'Mở mã…') + '" aria-label="Gõ mã rồi Enter để mở biểu đồ" enterkeyhint="go"><datalist id="th-tim-ds"></datalist></form>' +
      '<div class="th-dl-v"><button type="button" class="th-dl" id="th-dl" aria-expanded="false" aria-controls="th-dl-hop"><i aria-hidden="true"></i><span>Đang kiểm tra dữ liệu</span></button><div class="th-dl-hop" id="th-dl-hop" role="status" hidden></div></div>';
    box.innerHTML = '<div class="th"><div id="th-cu" class="th-cu" role="alert" hidden></div>' +
      '<div id="th-tt" class="th-tt"><span class="tt-nbt" id="tt-nbt">Đang tải thị trường…</span><button type="button" class="tt-mo" data-di="thi-truong" aria-label="Mở tab Thị trường"><span>Thị trường</span><svg width="14" height="14" viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5 8 6l-3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>' +
      '<div class="th-tab" role="tablist" aria-label="Trang tín hiệu">' + TAB.map(htmlTab).join('') + '</div>' + TAB.map(htmlTabCon).join('') +
      '<div class="th-khung" id="th-khung">' + TAB.map(function (b) { return b.con.map(function (c) {
        return '<div id="xem-' + c[0] + '" class="th-p" role="tabpanel" aria-labelledby="' + (b.con.length > 1 ? 'con-' + c[0] : b.id) + '" hidden>' + THAN[c[0]] + '</div>'; }).join(''); }).join('') + '</div>' +
      '<div class="th-bao" id="th-bao" role="alert" hidden></div></div>';
    khungEl = $('th-khung');
  }
  function khoaDC() { var a = location.hash.replace(/^#/, '').split('&')[0]; return CUA[a] ? a : a === 'theo-doi' ? GAN[a] : /(^#|&)ma=/.test(location.hash) ? 'bieu-do' : 'hom-nay'; }
  function thamSoDC() { var m = {}; location.hash.replace(/^#/, '').split('&').forEach(function (kv) { var a = kv.split('='); if (a[1]) try { m[a[0]] = decodeURIComponent(a[1]); } catch (e) {} }); return m; }   // địa chỉ gõ tay có thể hỏng mã %
  // Đổi khung nhìn. ghi = 'moi': người dùng bấm, thêm một mục lịch sử (mục cũ nhớ chỗ đang đọc); 'de': ghi đè địa chỉ; bỏ trống: đang Quay lại/Tiến tới.
  // Đổi mã trong Biểu đồ chỉ ghi đè (kich-ban.js), không chất lịch sử.
  function xem(k, ghi) {
    if (ghi === 'moi') { if (k === DANG) return; history.replaceState(Object.assign({}, history.state, { y: window.pageYOffset }), ''); }
    var b = CUA[k]; DANG = k; GAN[b.k] = k;
    box.querySelectorAll('.th-tab [role=tab]').forEach(function (n) { chonTab(n, n.getAttribute('data-tab') === b.k); });
    $(b.id).setAttribute('aria-controls', 'xem-' + k);
    box.querySelectorAll('.th-con').forEach(function (h) { h.hidden = h.getAttribute('data-cua') !== b.k; });
    box.querySelectorAll('.th-con [role=tab]').forEach(function (n) { chonTab(n, n.getAttribute('data-xem') === k); });
    box.querySelectorAll('.th-p').forEach(function (p) { p.hidden = p.id !== 'xem-' + k; });
    if (ghi) {
      var m = thamSoDC(); if (BD.ma && ghi === 'moi') { m.ma = BD.ma; m.pp = BD.pp; }   // giữ mã đang vẽ trên địa chỉ (sau Quay lại, địa chỉ có thể còn mã cũ)
      var con = Object.keys(m).map(function (x) { return x + '=' + encodeURIComponent(m[x]); }).join('&');
      history[ghi === 'moi' ? 'pushState' : 'replaceState'](ghi === 'moi' ? {} : history.state, '', location.pathname + location.search + '#' + k + (con ? '&' + con : ''));
    }
    box.querySelector('.th').setAttribute('data-khung', k);   // sau pushState: trình duyệt nhớ chỗ đang đọc của khung cũ, mà điện thoại ẩn dải thị trường ở Biểu đồ thì chỗ đó xê dịch
    if (NAP[k]) { var f = NAP[k]; delete NAP[k]; f(); }
    if (CAN[k]) ve(k);
    if (k === 'soi') soiTheoBieuDo();
    if (ghi === 'moi') { var tren = khungEl.getBoundingClientRect().top - box.querySelector('.th-tab').getBoundingClientRect().bottom; var h = box.querySelector('.th-con:not([hidden])'); tren -= h ? h.offsetHeight : 0; if (tren < 0) window.scrollTo(0, Math.max(0, window.pageYOffset + tren - 8)); }
  }
  function chonTab(n, on) {
    n.setAttribute('aria-selected', String(on)); n.tabIndex = on ? 0 : -1;
    if (on) canhGiua(n);
  }
  function canhGiua(n) { var h = n.parentNode; if (h.scrollWidth > h.clientWidth) h.scrollLeft = n.offsetLeft - (h.clientWidth - n.offsetWidth) / 2; }   // điện thoại: tab đang chọn nằm giữa
  function ve(k) { if (!VE[k]) return; if (k !== DANG) { CAN[k] = true; return; } CAN[k] = false; giuTieuDiem(VE[k]); }
  // Vẽ lại một khung thì nút, dòng đang có tiêu điểm bàn phím bị thay bằng phần tử mới: tìm lại đúng nút đó
  var GIU_TD = ['data-khoa', 'data-xep', 'data-het', 'data-l', 'data-sx', 'data-vtpp', 'data-hqn', 'data-hq', 'data-di', 'data-pp'];
  function giuTieuDiem(f) {
    var e = document.activeElement; if (!e || !khungEl || !khungEl.contains(e)) return f();
    var k = GIU_TD.filter(function (a) { return e.hasAttribute(a); })[0], tt = function (a) { return '[' + a + '="' + String(e.getAttribute(a)).replace(/["\\]/g, '\\$&') + '"]'; };
    var q = e.id ? '#' + e.id : k ? e.tagName + tt(k) + (e.hasAttribute('data-ma') ? tt('data-ma') : '') : '', d = $('xem-' + DANG); f();
    if (!q || document.activeElement === e) return;
    var n = d.querySelector(q) || (e.id === 'vt-het' ? d.querySelectorAll('#vt-box tbody tr')[GON_VT] : null);   // nút Xem tất cả đã mất: tới dòng đầu tiên vừa hiện thêm
    if (n) n.focus({ preventScroll: true });
  }
  function dieuHuong() {
    box.querySelectorAll('[role=tablist]').forEach(function (h) {
      var nut = h.querySelectorAll('[role=tab]');
      nut.forEach(function (b, i) {
        b.addEventListener('click', function () { xem(b.getAttribute('data-xem') || GAN[b.getAttribute('data-tab')], 'moi'); });
        b.addEventListener('keydown', function (e) {
          var j = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: nut.length - 1 }[e.key]; if (j == null) return;
          e.preventDefault(); var n = nut[(j + nut.length) % nut.length]; n.focus({ preventScroll: true }); n.click(); });
      });
    });
    window.addEventListener('popstate', function (e) {   // Quay lại, Tiến tới, sửa tay phần # trên địa chỉ
      var k = khoaDC(), m = thamSoDC(); xem(k);
      if (k === 'bieu-do' && m.ma && m.ma + m.pp !== BD.ma + BD.pp && window.ITCC_KB && ITCC_KB.chonMa) ITCC_KB.chonMa(m.ma, m.pp);
      if (e.state && e.state.y != null) window.scrollTo(0, e.state.y);
    });
    // Mọi dòng, nút có data-ma + data-pp mở biểu đồ mã đó theo đúng phương pháp; data-di mở một khung nhìn
    box.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target : null; if (!t || t.closest('#kb-box')) return;
      if (t.closest('[data-tai-lai]')) { location.reload(); return; }
      var x = t.closest('[data-pop]'); if (x) { x.classList.toggle('mo'); return; }   // chạm "+n": mở danh sách phương pháp khác
      if ((x = t.closest('.vh-xong'))) return danhDau(x.getAttribute('data-khoa'));
      if ((x = t.closest('[data-het]'))) { var c = x.getAttribute('data-het'); MO[c] = !MO[c]; ve(DANG); return; }
      if ((x = t.closest('[data-xep]'))) return xepGiu(x.getAttribute('data-xep'));
      if ((x = t.closest('[data-di]'))) return xem(x.getAttribute('data-di'), 'moi');
      if (t.closest('.td-sao')) return;
      if ((x = t.closest('[data-ma][data-pp]'))) moBieuDo(x.getAttribute('data-ma'), x.getAttribute('data-pp'));
    });
    box.addEventListener('keydown', function (e) {
      var tr = (e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('tr[data-ma][data-pp]') && !e.target.closest('#kb-box') ? e.target : null;
      if (tr) { e.preventDefault(); moBieuDo(tr.getAttribute('data-ma'), tr.getAttribute('data-pp')); } });
    box.addEventListener('mouseover', function (e) {   // rê chuột: tải trước nến
      var x = e.target.closest && !e.target.closest('#kb-box') && e.target.closest('[data-ma][data-pp]'); if (x && window.ITCC_KB && ITCC_KB.giaoTruoc) ITCC_KB.giaoTruoc(x.getAttribute('data-ma')); });
  }
  var henBao;
  function bao(chu) { var e = $('th-bao'); e.textContent = chu; e.hidden = false; clearTimeout(henBao); henBao = setTimeout(function () { e.hidden = true; }, 5000); }

  // ===== Dữ liệu dùng chung nhiều khung. null: chưa tải xong; false: lỗi =====
  var D = { kb: null, cb: null, sap: [], sapTT: null, dk: null, gia: {}, xong: null, nbt: null, lenh: null, that: undefined, bt: {}, ct: {} };
  var V = null;   // việc đã gộp theo mã: {chinh, thu, khach, sap}
  function giaPhien(ma, ngay) { var x = D.gia[ma]; return x && x.phien > ngay ? x : null; }   // giá trong phiên mới hơn số chốt phiên
  function tinh() {   // gộp lại việc từ dữ liệu đang có, cập nhật số đếm, vẽ lại khung liên quan
    if (!D.kb || !D.cb) return;
    var thu = function (r) { return nhomPP(r.phuong_phap) === 1; }, chinh = function (r) { return !thu(r); };
    V = { chinh: gomViec(D.kb.filter(chinh), D.cb.filter(chinh), false), thu: gomViec(D.kb.filter(thu), D.cb.filter(thu), true) };
    V.sap = gomSap(V.chinh.mua);
    ['hom-nay', 'thu', 'nganh', 'thi-truong'].forEach(ve); dem();
  }
  function datDem(id, n) { var e = $(id); if (e) { e.textContent = n; e.hidden = !n; } }
  var demCu = '';
  function dem() {
    demSo(); var moi = Array.prototype.map.call(box.querySelectorAll('[role=tab] b'), function (b) { return b.hidden ? '' : b.textContent; }).join();
    if (moi !== demCu) { demCu = moi; box.querySelectorAll('[role=tablist]:not([hidden]) [aria-selected=true]').forEach(canhGiua); }   // số đếm đổi bề rộng các tab
  }
  function demSo() {
    datDem('dem-sap', duyNhat(D.sap.map(function (r) { return r.ma; })).length);
    if (D.dk) datDem('dem-khach', khachCanXem().length);
    if (!V) return;
    datDem('dem-thu', V.thu.mua.length + V.thu.ban.length);
    var con = function (ds) { return ds.filter(function (o) { return !daXong(o); }); }, ban = con(V.chinh.ban), e = $('dem-viec');
    e.textContent = ban.length + con(V.chinh.mua).length + con(khachCanXem()).length;
    e.className = ban.some(function (o) { return o.md === 0; }) ? 'gap' : '';
  }
  // Giá trong phiên (gia_hien_tai, 5 phút/lần): một lần hỏi cho mã đang giữ, Sắp cắt, danh mục khách
  function napGia() {
    var mas = duyNhat((D.kb || []).filter(function (r) { return r.vt; }).concat(D.sap.filter(function (r) { return r.sap.gia_cat; }), D.dk || []).map(function (r) { return r.ma; }));
    if (!mas.length) return;
    lay('gia_hien_tai?select=ma,phien,gia,pct,cap_nhat&ma=in.(' + mas.join(',') + ')').then(function (a) {
      D.gia = {}; a.forEach(function (x) { if (x.gia) D.gia[x.ma] = { gia: +x.gia, pct: x.pct == null ? null : x.pct / 100, phien: x.phien, gio: gioVN(x.cap_nhat) }; });
      tinh(); ['khach', 'sap', 'vi-the'].forEach(ve); dem();
    }).catch(function () {});
  }
  // Tin mua trong phiên đã báo Telegram (bảng canh_bao_phien); buổi tối đánh dấu giữ được tới đóng cửa hay không
  function napTrongPhien() {
    return lay('canh_bao_phien?select=ngay,ma,phuong_phap,gio,gia,noi_dung,xac_nhan&order=ngay.desc,gio.desc,ma.asc&limit=300')
      .then(function (a) { D.cb = a; D.cbLoi = false; }, function () { D.cbLoi = !D.cb; D.cb = D.cb || []; })
      .then(function () { tinh(); ve('sap'); ve('trong-phien'); });
  }
  var doiXong = 0;   // tăng mỗi lần tích và mỗi lần lưu xong: câu trả lời hỏi trước đó đã cũ, bỏ và hỏi lại
  function napXong() {
    if (Object.keys(dangLuu).length) return;
    var luc = doiXong;
    lay('viec_xong?select=khoa').then(function (a) { if (luc !== doiXong) return napXong(); D.xong = {}; (a || []).forEach(function (r) { D.xong[r.khoa] = 1; }); ve('hom-nay'); dem(); }, function () {});   // chưa có bảng: không hiện ô tích
  }
  function napDau() {
    var kb = lay('kich_ban?select=ma,phuong_phap,trang_thai,vt:them->vt,lb:them->lenh_ban,tre:them->tre,tyt:them->ty_trong,cat_loi1,gia,ngay,ngay_tin_hieu&or=(trang_thai.not.like.KHONG*,them->vt.not.is.null)')
      .then(function (a) { D.kb = a.filter(conDung); tinh(); ve('vi-the'); }, function () { D.kb = false; ['vh', 'vh-thu', 'nganh-box', 'vt-box'].forEach(function (id) { $(id).innerHTML = LOI_TAI; }); $('dem-viec').textContent = '—'; });
    kb.then(nhanDuLieu);
    var sap = lay('kich_ban?select=ma,phuong_phap,gia,ngay,sap:them->sap&them->sap=not.is.null')
      .then(function (a) { D.sap = a.filter(function (r) { return r.sap && r.sap.cau && PP_AN.indexOf(r.phuong_phap) < 0; }); D.sapTT = true; tinh(); ve('sap'); dem(); }, function () { D.sapTT = false; ve('sap'); });
    var dk = lay('danh_muc_khach?select=*&order=thu_tu')
      .then(function (a) { D.dk = a || []; ve('khach'); ve('hom-nay'); dem(); }, function () { D.dk = false; $('dk-box').innerHTML = LOI_TAI; ve('hom-nay'); });
    Promise.all([kb, sap, dk]).then(napGia);
    napTrongPhien(); napXong();
    // máy nhà ghi bảng nhip_ban_thao mỗi tối; web chỉ vẽ (dac-ta/nhip-ban-thao.md)
    lay('nhip_ban_thao?select=ngay,tt,vni,d1,dd20,r5,rong,g5,san,kl,giam_lien,them&order=ngay.desc&limit=250').catch(function (e) { return e && /^(PGRST205|42P01)$/.test(e.code) ? [] : false; })   // chưa có bảng: chưa có số liệu, không phải lỗi tải
     
      .then(function (a) { D.nbt = a === false ? false : a || []; ve('thi-truong'); ve('nhip-cu'); veDaiThiTruong(); });
    setInterval(function () {
      if (document.hidden) return;
      var g = new Date(); if (g.getDay() > 0 && g.getDay() < 6 && g.getHours() >= 9 && g.getHours() < 16) napTrongPhien();   // trong giờ giao dịch: hỏi lại như lịch báo
      napGia(); napXong();
    }, 3e5);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) napXong(); });   // vừa tích ở máy khác
  }

  // ===== Đầu trang: nhãn dữ liệu, băng dữ liệu cũ, dải thị trường, ô tìm mã =====
  // Phiên đã đóng cửa gần nhất = ngày mới nhất trong nen_ngay (ghi sau 15:00 mỗi phiên, tự bỏ ngày nghỉ)
  function nhanDuLieu() {
    var nk = D.kb ? maxNgay(D.kb) : '';
    Promise.all([
      lay('nen_ngay?select=ngay&order=ngay.desc&limit=1').catch(function () { return null; }),
      lay('thong_bao?select=id,luc,noi_dung,khoa&loai=eq.loi&het_luc=is.null&order=luc.desc&limit=20').catch(function (e) { return e && e.code === '42703' ? [] : null; })   // chưa có cột loai: coi như không có lỗi; lỗi khác: chưa biết
    ]).then(function (kq) {
      var L = kq[0] && kq[0][0] && kq[0][0].ngay, cu = !!(L && nk && nk < L), loi = [], hong = [L ? '' : 'phiên đóng cửa gần nhất', kq[1] ? '' : 'danh sách lỗi dữ liệu'].filter(Boolean);
      (kq[1] || []).forEach(function (r) {
        var dong = String(r.noi_dung || '').replace(/^[^\wÀ-ỹ•]+/, '').split('\n').filter(Boolean), y = dong.filter(function (d) { return /^•/.test(d); });
        (y.length ? y : dong.slice(0, 1)).forEach(function (d) { loi.push({ chu: d.replace(/^•\s*/, ''), luc: r.luc }); });
      });
      var el = $('th-cu'); el.hidden = !cu;
      if (cu) el.innerHTML = '<b>Dữ liệu tín hiệu chưa cập nhật phiên ' + ngan(L) + ', đừng dùng để tư vấn.</b> Số đang hiện tính đến phiên ' + ngan(nk) + '.';
      var n = $('th-dl'), chu = loi.length ? loi.length + ' lỗi dữ liệu' : D.kb === false ? 'Không đọc được dữ liệu' : cu ? 'Chưa có phiên ' + ngan(L) : hong.length ? 'Chưa kiểm tra được dữ liệu' : nk ? 'Dữ liệu phiên ' + ngan(nk) + ' đủ' : 'Chưa có dữ liệu';
      n.className = 'th-dl ' + (loi.length ? 'loi' : cu || !nk || hong.length ? 'cu' : 'du'); n.querySelector('span').textContent = chu;
      $('th-dl-hop').innerHTML = (loi.length ? '<ul>' + loi.map(function (x) { return '<li>' + esc(x.chu) + '<small>Phát hiện ' + gioVN(x.luc) + ' ngày ' + ngayVN(new Date(Date.parse(x.luc) + 7 * 36e5).toISOString()) + '</small></li>'; }).join('') + '</ul>' : kq[1] ? '<p>Không có lỗi dữ liệu đang mở.</p>' : '') + (hong.length ? '<p>Không đọc được ' + hong.join(' và ') + ', nên chưa chắc số đã đủ. Tải lại trang để kiểm tra lại.</p>' : '') +
        '<p>Tín hiệu tính đến phiên ' + (nk ? ngayVN(nk) : '—') + (L ? '; phiên đóng cửa gần nhất ' + ngayVN(L) : '') + '.</p>';
    });
    var n = $('th-dl'), hop = $('th-dl-hop'), mo = function (on) { hop.hidden = !on; n.setAttribute('aria-expanded', String(on)); };
    n.addEventListener('click', function () { mo(hop.hidden); });
    document.addEventListener('click', function (e) { if (!e.target.closest || !e.target.closest('.th-dl-v')) mo(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !hop.hidden) { mo(false); n.focus(); } });
  }
  function veDaiThiTruong() {   // trạng thái thị trường và % mã trên MA50 do kich-ban.js dựng (.kb-ttt), chuyển vào đây khi biểu đồ nạp xong
    var c = D.nbt && D.nbt[0];
    var e = $('tt-nbt'), p = $('th-tt').querySelector('.kb-ttt');
    if (c) { e.innerHTML = '<span class="nbt-nhan t-' + esc(c.tt) + '">' + (TEN_NBT[c.tt] || esc(c.tt)) + '</span> VN-Index cách đỉnh <span class="an-hep">20 phiên </span><b>' + pct(c.dd20) + '</b>'; e.title = 'VN-Index so với mức đóng cửa cao nhất 20 phiên'; }
    else e.textContent = D.nbt === null ? 'Đang tải thị trường…' : p ? '' : 'Chưa có số thị trường';
    // cùng phiên thì % mã trên MA50 lấy đúng số ở tab Thị trường (hai nơi tính trên hai nhóm mã nên lệch 1–2 điểm)
    if (c && c.rong != null && p && p.title.indexOf(ngayVN(c.ngay)) >= 0) p.innerHTML = p.innerHTML.replace(/\d+% mã trên MA50/, pctTron(c.rong) + ' mã trên MA50');
  }
  function chuyenTTT(p) {
    p.title = p.textContent;   // câu đầy đủ (không Vingroup, ngày, Giao cắt MA đang làm gì) ở title; trên dải chỉ giữ trạng thái và % mã trên MA50
    var s = p.querySelector('span'); if (s) s.remove();
    p.innerHTML = p.innerHTML.replace(/ \(không Vingroup\)/, '').replace(/ \(\d\d\/\d\d\/\d{4}\)/, '');
    $('th-tt').insertBefore(p, $('tt-nbt')); veDaiThiTruong();
  }
  function oTimMa() {
    var o = $('th-tim'), dsMa = null, nap = function () {
      return dsMa || (dsMa = lay('kich_ban?select=ma&phuong_phap=eq.BOT').then(function (a) {
        var m = duyNhat(a.map(function (r) { return r.ma; })).sort(); $('th-tim-ds').innerHTML = m.map(function (x) { return '<option value="' + esc(x) + '">'; }).join(''); return m;
      }, function () { dsMa = null; return []; }));
    };
    o.addEventListener('focus', nap);
    $('th-tim-f').addEventListener('submit', function (e) {
      e.preventDefault(); var ma = o.value.trim().toUpperCase(); if (!ma) return; if (ma === 'VNI') ma = 'VNINDEX';
      nap().then(function (m) {
        if (m.length && m.indexOf(ma) < 0 && ma !== 'VNINDEX') { bao('Không có ' + ma + ' trong danh sách tín hiệu.'); o.select(); return; }
        // phương pháp mở ra: đang giữ hoặc báo mua mã này (phương pháp chính trước), không có thì Bot 3 lớp
        var r = (D.kb || []).filter(function (x) { return x.ma === ma; }).sort(function (a, b) { return !a.vt - !b.vt || thuTu(a.phuong_phap) - thuTu(b.phuong_phap); })[0];
        o.value = ''; o.blur(); moBieuDo(ma, r ? r.phuong_phap : 'BOT');
      });
    });
  }

  // ===== Việc theo mã (Hưng duyệt bố cục 09/12/2026): Cần bán / Mua mới / Đang giữ, mỗi mã một dòng, phương pháp gộp thành nhãn.
  // Hưng 16/12/2026: phương pháp chạy thử tách riêng (tab con Chạy thử); Hôm nay và Theo ngành chỉ tính phương pháp chính (+ tham khảo ở Mua mới) =====
  var MUA_TT = ['MUA', 'MUA_SOM', 'MUA_GIA_TANG'], SAT = 0.03;   // SAT: cách cắt lỗ dưới 3% là sát
  function laMoi(l, pp, ma, d) { return !!thMoi()[l + ':' + pp + ':' + ma + ':' + d]; }
  function gomViec(kb, cb, laThu) {
    var hien = function (r) { return PP_AN.indexOf(r.phuong_phap) < 0; }; kb = kb.filter(hien); cb = cb.filter(hien);
    var ngay = maxNgay(kb), theo = {}, ban = [], mua = {}, giu = [], tyt = {};
    kb.forEach(function (r) { (theo[r.ma] = theo[r.ma] || []).push(r); });
    // Tỷ trọng gợi ý (them.ty_trong, máy nhà tính; tin-hieu.md mục 21) theo mã. Khối chính: dòng phương pháp chính; khối thử: chỉ XA
    kb.forEach(function (r) { if (r.tyt && r.tyt.pt && (laThu ? r.phuong_phap === 'XA' : !nhomPP(r.phuong_phap)) && !tyt[r.ma]) tyt[r.ma] = r.tyt; });
    Object.keys(theo).forEach(function (ma) {
      var vt = theo[ma].filter(function (r) { return r.vt; }); if (!vt.length) return;
      var nhan = vt.map(function (r) {
        var cat = r.cat_loi1 && r.gia ? r.gia / r.cat_loi1 - 1 : null;
        return { pp: r.phuong_phap, md: mucDo(r.trang_thai, cat), cat: cat, muc: +r.cat_loi1 || null, lai: r.vt.lai, gv: +r.vt.gia_von, nm: r.vt.ngay_mua || '', lb: r.lb };
      }).sort(function (a, b) { return a.md - b.md || thuTu(a.pp) - thuTu(b.pp); });
      // Cần bán: bán phiên tới hoặc sát cắt lỗ. Đang giữ: MỌI phương pháp còn giữ (kể cả sát cắt lỗ, Hưng 10/12/2026)
      var nb = nhan.filter(function (n) { return n.md <= 1; }), ng = nhan.filter(function (n) { return n.md >= 1; });
      if (nb.length) ban.push({ ma: ma, nhan: nb, gia: vt[0].gia, md: nb[0].md, khoa: laThu ? '' : 'B:' + ma + ':' + ngay, moi: nb.some(function (n) { return n.md === 0 && laMoi('B', n.pp, ma, ngay); }) ? 1 : 0 });
      // Đang giữ (Hưng duyệt 11/12/2026): nhiều phương pháp thì lấy phương pháp có giá vốn thấp hơn (bằng nhau: mua sớm hơn), còn lại gom vào "+n"
      if (ng.length) { ng.sort(function (a, b) { return a.gv - b.gv || (a.nm < b.nm ? -1 : a.nm > b.nm ? 1 : 0); }); giu.push({ ma: ma, chon: ng[0], khac: ng.slice(1), gia: +vt[0].gia, ngay: vt[0].ngay }); }
    });
    // Mua mới: buổi tối (đã xác nhận) + trong phiên gần nhất (tạm tính)
    kb.forEach(function (r) { if (MUA_TT.indexOf(r.trang_thai) >= 0 && r.ngay_tin_hieu === ngay) { var o = mua[r.ma] = mua[r.ma] || { ma: r.ma, gia: r.gia, nhan: [] }; o.nhan.push({ pp: r.phuong_phap, xn: true, tre: r.tre }); } });
    var ngayP = cb.length ? cb[0].ngay : null;
    cb.filter(function (x) { return x.ngay === ngayP && ngayP > ngay && x.xac_nhan !== false; }).forEach(function (x) {
      var o = mua[x.ma] = mua[x.ma] || { ma: x.ma, gia: x.gia, nhan: [] };
      if (!o.nhan.some(function (n) { return n.pp === x.phuong_phap; })) o.nhan.push({ pp: x.phuong_phap, tam: true, gio: String(x.gio || '').slice(0, 5) });
    });
    mua = Object.keys(mua).map(function (k) {
      var o = mua[k]; o.moi = o.nhan.some(function (n) { return laMoi('M', n.pp, o.ma, n.tam ? ngayP : ngay); }) ? 1 : 0;
      o.nhan.sort(function (a, b) { return !!nhomPP(a.pp) - !!nhomPP(b.pp) || thuTu(a.pp) - thuTu(b.pp); });
      o.chinh = o.nhan.filter(function (n) { return !nhomPP(n.pp); }).length; o.xn = o.nhan.some(function (n) { return n.xn; }); 
      o.khoa = laThu ? '' : 'M:' + o.ma + ':' + (o.nhan.some(function (n) { return n.tam; }) ? ngayP : ngay);   // chỉ việc của phương pháp chính có ô tích; thêm tín hiệu trong phiên là việc của phiên đó
      o.ty = (laThu ? o.nhan.some(function (n) { return n.pp === 'XA'; }) : o.chinh > 0) ? tyt[o.ma] : null;
      return o;
    });
    var soPP = function (a, b) { return b.nhan.length - a.nhan.length || a.ma.localeCompare(b.ma); };
    ban.sort(function (a, b) { return b.moi - a.moi || a.md - b.md || soPP(a, b); });
    mua.sort(function (a, b) { return b.moi - a.moi || (b.chinh > 0) - (a.chinh > 0) || b.chinh - a.chinh || soPP(a, b); });
    return { ngay: ngay, ban: ban, mua: mua, giu: giu };
  }
  function mucDo(tt, cat) { return tt === 'BAN' ? 0 : cat != null && cat < SAT ? 1 : tt === 'BAN_SOM' ? 2 : 3; }   // 0 bán phiên tới, 1 sát cắt lỗ, 2 cảnh báo dưới MA20

  // ---- Đánh dấu đã xử lý: bảng viec_xong, khóa gồm loại, mã, phiên (bố cục mục 4.1, 5.3)
  var dangLuu = {};
  function daXong(o) { return !!(D.xong && o.khoa && D.xong[o.khoa]); }
  function danhDau(khoa) {
    if (!D.xong || dangLuu[khoa]) return;
    var on = !D.xong[khoa], dat = function (x) { if (x) D.xong[khoa] = 1; else delete D.xong[khoa]; ve('hom-nay'); dem(); var n = box.querySelector('.vh-xong[data-khoa="' + khoa + '"]'); if (n) n.focus({ preventScroll: true }); };
    dangLuu[khoa] = 1; doiXong++; dat(on);
    (on ? lay('viec_xong', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ khoa: khoa }) })
      : lay('viec_xong?khoa=eq.' + encodeURIComponent(khoa), { method: 'DELETE' }))
      .then(function () { delete dangLuu[khoa]; doiXong++; napXong(); }, function () { delete dangLuu[khoa]; doiXong++; dat(!on); bao('Chưa lưu được, thử lại.'); });
  }

  // ---- Vẽ một cột việc
  var GON = 5, GON_GIU = 10, MO = {};   // số dòng hiện trước khi bấm "Xem tất cả"; MO: cột đang mở hết
  function dongViec(o, pp, nhan, phai) {
    var x = daXong(o);
    return '<div class="vh-h' + (x ? ' xong' : '') + '">' + (o.khoa && D.xong ? '<button type="button" class="vh-xong" data-khoa="' + esc(o.khoa) + '" aria-pressed="' + x + '" aria-label="' + esc(o.ma) + ': đã xử lý" title="' + (x ? 'Bỏ đánh dấu' : 'Đánh dấu đã xử lý') + '"><svg width="14" height="14" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.2 5 8.7l4.5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' : '') +
      '<button type="button" class="vh-d" data-ma="' + esc(o.ma) + '" data-pp="' + esc(pp) + '"><span class="m">' + esc(o.ma) + (o.moi ? MOI : '') + '</span><span class="n">' + nhan + '</span>' + phai + '</button></div>';
  }
  // tối đa 2 nhãn phương pháp mỗi dòng; phần còn lại gộp "+N", tên đầy đủ ở title
  function nhanV(ds, veNhan) { 
    var them = function (tu, lop) { var con = ds.slice(tu); return '<span class="vh-n them ' + lop + '" title="' + esc(con.map(function (n) { return tenV(n.pp); }).join(', ')) + '">+' + con.length + '</span>'; };
    return ds.length < 3 ? ds.map(veNhan).join('') : veNhan(ds[0]) + '<span class="an-hep">' + veNhan(ds[1]) + '</span>' + them(2, 'an-hep') + them(1, 'chi-hep');   // điện thoại: một nhãn rồi "+N" để dòng không cao ba hàng
  }
  function dongBan(o) {
    var MD = ['Bán phiên tới', 'Sát cắt lỗ'], n0 = o.nhan[0], lb = n0.lb && n0.lb.ten;
    return dongViec(o, n0.pp, nhanV(o.nhan, function (n) { return '<span class="vh-n ' + (n.md === 0 ? 'do' : 'cam') + '" title="' + esc(n.md === 0 && n.lb && n.lb.cau ? n.lb.ten + ': ' + n.lb.cau : MD[n.md]) + '">' + esc(tenV(n.pp)) + '</span>'; }),
      '<span class="s" title="Giá ' + fmt(o.gia) + '">' + so(n0.lai) + '<small class="' + (o.md === 0 ? 'do' : 'cam') + '">' +
      (o.md ? 'cách cắt lỗ ' + khongDau(n0.cat) : lb ? esc(lb.toLowerCase()) + (/^bán/i.test(lb) ? ' phiên tới' : ', bán phiên tới') : 'bán phiên tới') + '</small></span>');
  }
  function dongMua(o) {
    var ty = o.ty, xn = o.nhan.filter(function (n) { return n.tam && laXN(n.pp, n.gio); })[0];
    var tyH = ty ? '<i class="vh-ty-c"> · </i><b class="vh-ty" title="' + esc('Tỷ trọng gợi ý ' + ty.pt + '% vốn' + (ty.atr != null ? ' (biến động 20 phiên ' + String(ty.atr).replace('.', ',') + '%)' : '') + (ty.toi_da ? ', tối đa ' + ty.toi_da + ' mã, chỉ dùng tiền đang rảnh' : ', tối đa 10 mã cùng lúc') + '. Tham khảo từ backtest, không phải khuyến nghị đầu tư.') + '">' + ty.pt + '% vốn</b>' : '';
    return dongViec(o, o.nhan[0].pp, nhanV(o.nhan, function (n) {
      var g = nhomPP(n.pp), t = n.tam ? 'Trong phiên lúc ' + n.gio + (laXN(n.pp, n.gio) ? ', mua chính thức (xác nhận từ 14:00)' : ', tạm tính') : g ? (g === 1 ? 'Phương pháp đang chạy thử' : 'Phương pháp tham khảo') : (n.tre && n.tre.cau ? n.tre.cau + '. ' : '') + 'Đã xác nhận khi đóng cửa';
      return '<span class="vh-n ' + (n.tam ? 'cam' : g ? 'tk' : 'xanh') + '" title="' + esc(t) + '">' + esc(tenV(n.pp)) + (n.tre ? ' · mua trễ (cắt lên ' + ngan(String(n.tre.ngay_cat)) + ')' : '') + (n.tam ? ' · ' + esc(n.gio) : '') + '</span>';
    }), '<span class="s">' + fmt(o.gia) + '<small>' + (o.xn ? 'đóng cửa' : xn ? 'xác nhận ' + esc(xn.gio) : 'tạm tính') + tyH + '</small></span>');
  }
  // Khoảng cách tới ngưỡng rủi ro, ghi bằng chữ thay cho dấu cộng trừ
  function toiRuiRo(r, g, gon) { var x = r.rui_ro / g - 1; return (x > 0 ? 'đã dưới ' : gon ? 'còn ' : 'còn cách ') + (gon ? '' : '<span class="an-hep">ngưỡng </span>') + pct(x).slice(1); }
  function dongKhach(o) {
    var r = o.r;
    return dongViec(o, 'BOT', '<span class="vh-n ' + { neg: 'do', mid: 'cam', pos: 'xanh' }[o.tt[2]] + '" title="' + o.tt[1] + '">' + o.tt[1].replace(' rủi ro', '') + '</span>',
      '<span class="s">' + fmt(o.g) + '<small title="Ngưỡng rủi ro ' + fmt(r.rui_ro) + '">' + toiRuiRo(r, o.g) + '</small></span>');
  }
  // o: {cls, ten, title, ds, dong, trong, ghi, chan}
  function cotViec(khung, o) {
    var khoa = khung + ':' + o.cls, ds = o.ds.filter(function (x) { return !daXong(x); }), con = ds.length; ds = ds.concat(o.ds.filter(daXong));   // đã xử lý xuống cuối
    var het = ds.length <= GON, xong = ds.length - con, chan = (het ? '' : '<button type="button" class="vh-them" data-het="' + khoa + '">' + (MO[khoa] ? 'Thu gọn' : 'Xem tất cả ' + ds.length) + '</button>') + (o.chan || '');
    return '<section class="vh-cot ' + o.cls + (con ? '' : ' rong') + '"><h3 title="' + esc(o.title) + '">' + o.ten + ' <b>' + con + '</b>' + (xong ? '<small>đã xử lý ' + xong + '</small>' : '') + '</h3>' + (o.ghi ? '<p>' + o.ghi + '</p>' : '') +
      (ds.length ? (het || MO[khoa] ? ds : ds.slice(0, GON)).map(o.dong).join('') : '<div class="vh-trong">' + o.trong + '</div>') + (chan ? '<div class="vh-chan">' + chan + '</div>' : '') + '</section>';
  }
  function cotBanMua(khung, v, chanMua) {
    var ty = v.mua.some(function (o) { return o.ty; });
    var sat = v.ban.length && v.ban.every(function (o) { return o.md; });   // chưa mã nào báo bán: đừng gọi là Cần bán
    return cotViec(khung, { cls: 'vh-ban' + (sat ? ' sat' : ''), ten: sat ? 'Sát cắt lỗ' : 'Cần bán', title: 'Đỏ: bán phiên tới. Cam: sát cắt lỗ.', ds: v.ban, dong: dongBan, trong: 'Không có mã nào phải bán.' }) +
      cotViec(khung, { cls: 'vh-mua', ten: 'Mua mới', title: 'Xanh: đóng cửa ' + ngayVN(v.ngay) + '. Cam: trong phiên. Viền đứt: tham khảo hoặc chạy thử.', ds: v.mua, dong: dongMua, trong: 'Chưa có mã nào báo mua.', ghi: ty ? '% vốn: gợi ý từ backtest' : '', chan: chanMua });
  }

  // ---- Đang giữ: bảng đủ bề ngang, xếp theo cột (nhớ trên máy)
  var XEP = (function () { try { return JSON.parse(localStorage.getItem('itcc_giu_xep')) || {}; } catch (e) { return {}; } })();
  if (['nm', 'lai', 'cat'].indexOf(XEP.k) < 0) XEP = { k: 'nm', g: -1 };   // mặc định: mua gần nhất lên đầu
  function xepGiu(k) {
    XEP = { k: k, g: XEP.k === k ? -XEP.g : k === 'nm' ? -1 : 1 };   // lần đầu: lỗ nhiều nhất, sát cắt lỗ nhất lên đầu
    try { localStorage.setItem('itcc_giu_xep', JSON.stringify(XEP)); } catch (e) {}
    ve(DANG); var n = $('xem-' + DANG).querySelector('[data-xep="' + k + '"]'); if (n) n.focus({ preventScroll: true });
  }
  function bangGiu(khung, v) {
    var khoa = khung + ':vh-giu', nam = v.ngay.slice(0, 4), ngD = function (s) { return s ? ngan(s) + (s.slice(0, 4) !== nam ? '/' + s.slice(0, 4) : '') : '—'; };   // khác năm thì ghi năm
    var canh = function (n, cat) { return cat != null && cat < SAT ? 'Sát cắt lỗ: cách ' + khongDau(cat) : n.md === 2 ? 'Cảnh báo: giá dưới MA20' : ''; };
    var ds = v.giu.map(function (o) { var x = giaPhien(o.ma, o.ngay), n = o.chon, g = x ? x.gia : o.gia; return { o: o, n: n, x: x, g: g, nm: n.nm, lai: n.gv ? g / n.gv - 1 : null, cat: n.muc ? g / n.muc - 1 : null }; });
    ds.sort(function (a, b) { var p = a[XEP.k], q = b[XEP.k]; return (p == null) - (q == null) || (p < q ? -1 : p > q ? 1 : 0) * XEP.g || a.o.ma.localeCompare(b.o.ma); });
    var het = ds.length <= GON_GIU, gio = ds.reduce(function (m, d) { return d.x && d.x.gio > m ? d.x.gio : m; }, '');
    var cot = function (k, ten) { var on = XEP.k === k; return '<button type="button" class="c" data-xep="' + k + '" aria-pressed="' + on + '" title="Xếp theo ' + ten.toLowerCase() + '">' + ten + '<i aria-hidden="true">' + (on ? (XEP.g < 0 ? '↓' : '↑') : '') + '</i></button>'; };
    return '<section class="vh-cot vh-giu' + (ds.length ? '' : ' rong') + '"><h3 title="Cam: giá dưới MA20 hoặc sát cắt lỗ">Đang giữ <b>' + ds.length + '</b>' + (ds.length ? '<small>' + (gio ? 'Giá trong phiên lúc ' + gio : 'Theo giá đóng cửa ' + ngayVN(v.ngay)) + '</small>' : '') + '</h3>' +
      (ds.length ? '<div class="vh-gh"><span>Mã</span><span>Phương pháp</span>' + cot('nm', 'Giữ từ') + '<span class="c">Giá vốn</span><span class="c">Giá hiện tại</span>' + cot('lai', 'Lãi/lỗ') + cot('cat', 'Tới cắt lỗ') + '</div>' : '') +
      (ds.length ? (het || MO[khoa] ? ds : ds.slice(0, GON_GIU)).map(function (d) {
        var o = d.o, n = d.n, c = canh(n, d.cat), sat = d.cat != null && d.cat < SAT, cat = d.cat == null ? '<span title="Phương pháp này không có mức cắt lỗ">—</span>' : pct(d.cat);
        var pop = o.khac.length ? '<span class="vh-n them vh-pop" data-pop tabindex="0" aria-label="' + o.khac.length + ' phương pháp khác">+' + o.khac.length + '<span class="pop">' +
          o.khac.map(function (k) { var ck = canh(k, k.muc ? d.g / k.muc - 1 : null); return '<b>' + esc(tenV(k.pp)) + '</b>: mua ' + ngD(k.nm) + ', vốn ' + fmt(k.gv) + (ck ? ' · <i>' + esc(ck) + '</i>' : ''); }).join('<br>') + '</span></span>' : '';
        return '<button type="button" class="vh-d vh-gd" data-ma="' + esc(o.ma) + '" data-pp="' + esc(n.pp) + '"><span class="m">' + esc(o.ma) + '</span><span class="n"><span class="vh-n' + (c ? ' cam' : '') + '"' + (c ? ' title="' + esc(c) + '"' : '') + '>' + esc(tenV(n.pp)) + '</span>' + pop + '</span>' +
          '<span class="c">' + ngD(n.nm) + '</span><span class="c">' + fmt(n.gv) + '</span><span class="c">' + fmt(d.g) + '</span><span class="l">' + so(d.lai) + '<small class="chi-hep' + (sat ? ' cam' : '') + '">cắt lỗ ' + cat + '</small></span><span class="c' + (sat ? ' cam' : '') + '">' + cat + '</span>' +
          '<span class="ct">Từ ' + ngD(n.nm) + ' · vốn ' + fmt(n.gv) + ' · giá ' + fmt(d.g) + '</span></button>';
      }).join('') : '<div class="vh-trong">Chưa giữ mã nào.</div>') +
      (het ? '' : '<div class="vh-chan"><button type="button" class="vh-them" data-het="' + khoa + '">' + (MO[khoa] ? 'Thu gọn' : 'Xem tất cả ' + ds.length) + '</button></div>') + '</section>';
  }

  // ===== Khung Hôm nay và Chạy thử =====
  VE['hom-nay'] = function () {
    if (!V) return;
    var c = V.chinh, kh = khachCanXem(), n = V.sap.length, chuaDK = D.dk === null;
    var sap = n ? '<button type="button" class="vh-sap" data-di="sap" title="Chỉ tính phương pháp chính, bỏ mã đã báo mua; tab Sắp có tín hiệu gồm cả phương pháp chạy thử"><span>Sắp có (phương pháp chính): ' + V.sap.slice(0, 3).map(function (o) { return '<b>' + esc(o.ma) + '</b>' + (o.moi ? MOI : ''); }).join(', ') + (n > 3 ? ' và ' + (n - 3) + ' mã' : '') + '</span><svg width="14" height="14" viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5 8 6l-3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' : '';
    var khong = !c.ban.length && !c.mua.length && !kh.length && !chuaDK && D.dk !== false;
    $('vh').innerHTML = (khong ? '<div class="vh-khong"><p>Không có việc cần làm hôm nay</p>' + (n ? '<button type="button" class="th-nut" data-di="sap">Xem ' + n + ' mã sắp có tín hiệu</button>' : '') + '</div>' :
      '<div class="vh-viec">' + cotBanMua('hom-nay', c, sap) +
      cotViec('hom-nay', { cls: 'vh-khach', ten: 'Khách cần xem lại', title: 'Danh mục khách ở trạng thái dưới ngưỡng rủi ro, sát ngưỡng hoặc đạt mục tiêu.', ds: kh, dong: dongKhach, trong: chuaDK ? 'Đang tải…' : D.dk === false ? 'Không tải được danh mục khách.' : 'Không có mã nào cần xem lại.', chan: '<button type="button" class="vh-them" data-di="khach">Xem cả danh mục</button>' }) + '</div>') +
      bangGiu('hom-nay', c) + '<p class="sub">' + (c.ngay ? 'Số theo giá đóng cửa ' + ngayVN(c.ngay) + '. ' : '') + 'Thông tin tham khảo, không phải khuyến nghị đầu tư.</p>';
  };
  VE.thu = function () { if (V) $('vh-thu').innerHTML = '<div class="vh-viec hai">' + cotBanMua('thu', V.thu, '') + '</div>' + bangGiu('thu', V.thu) + sub('Phương pháp đang chạy thử, chưa dùng để tư vấn.'); };

  // ===== Sắp có tín hiệu mua (tin-hieu.md 9.2): máy nhà ghi them.sap (câu còn thiếu + độ gần), web chỉ xếp và vẽ.
  // Hưng 10/12/2026: mọi mã "Sắp có tín hiệu mua" đều hiện, không giới hạn số mã. Nhóm: -1 đã báo mua trong phiên từ 14:00; 0 giá trong phiên đủ để EMA9 cắt lên EMA26 (tạm tính);
  // 1 vừa cắt; 2 sắp cắt, đủ điều kiện; 3 sắp cắt, còn thiếu; 4 phương pháp khác; 5 SEPA gần pivot =====
  var NHOM_SAP = { '-1': 'Mua (xác nhận trong phiên từ 14:00)', 0: 'Có thể cắt hôm nay (tạm tính)', 1: 'Vừa cắt', 2: 'Sắp cắt · đủ điều kiện', 3: 'Sắp cắt · còn thiếu điều kiện', 4: 'Gần đủ điều kiện mua', 5: 'SEPA · Gần pivot' }, sapLoc = '';
  function tpSap(r) { var x = giaPhien(r.ma, r.ngay); return x && r.sap.loai === 'sap' && r.sap.gia_cat && x.gia >= r.sap.gia_cat ? x : null; }
  function xnSap(r) { return XN_PP.indexOf(r.phuong_phap) >= 0 && (D.cb || []).filter(function (x) { return x.ma === r.ma && x.phuong_phap === r.phuong_phap && x.ngay > r.ngay && String(x.gio || '') >= '14:00'; })[0] || null; }
  function nhomSap(r) { var l = r.sap.loai; return xnSap(r) ? -1 : tpSap(r) ? 0 : l === 'vua' ? 1 : l === 'sap' ? (r.sap.du ? 2 : 3) : l === 'pivot' ? 5 : 4; }
  // Câu của máy nhà, các ý cách nhau "; " → ý chính, điều kiện còn thiếu, ý khác, lý do phiên cắt không mua
  function tachSap(cau) {
    var o = { chinh: '', thieu: [], khac: [], lyDo: '' };
    cau.split('; ').forEach(function (y, i) {
      if (!i) o.chinh = y.replace(/^Vừa cắt lên /, 'Cắt lên ').replace(/^Sắp cắt: /, '');
      else if (y.indexOf('chưa đủ: ') === 0) o.thieu = y.slice(9).split(', ');
      else if (y.indexOf('phiên cắt ') === 0) o.lyDo = y.charAt(0).toUpperCase() + y.slice(1);
      else if (y.indexOf('ngoài phạm vi') !== 0) o.khac.push(y);   // ngoài phạm vi đã có nhãn riêng
    });
    return o;
  }
  function gomSap(mua) {   // gộp theo mã cho dòng "Sắp có" ở Hôm nay: chỉ phương pháp chính, bỏ mã đã báo mua; mới, tạm tính cắt, gần nhất lên trước
    var M = {}, co = {}; mua.forEach(function (o) { co[o.ma] = 1; });
    D.sap.forEach(function (r) {
      if (nhomPP(r.phuong_phap) === 1 || co[r.ma]) return;
      var x = { ma: r.ma, gan: r.sap.gan, tam: nhomSap(r) === 0, moi: r.sap.loai === 'vua' && laMoi('V', r.phuong_phap, r.ma, r.sap.ngay_cat) }, o = M[r.ma];
      if (!o || soSap(x, o) < 0) M[r.ma] = x;
    });
    return Object.keys(M).map(function (k) { return M[k]; }).sort(function (a, b) { return soSap(a, b) || a.ma.localeCompare(b.ma); });
  }
  function soSap(a, b) { return b.moi - a.moi || b.tam - a.tam || b.gan - a.gan; }
  VE.sap = function () {
    var el = $('sap-box'); if (D.sapTT === null) return;
    if (!D.sapTT) { el.innerHTML = LOI_TAI; return; }
    if (!D.sap.length) { el.innerHTML = sub('Phiên này chưa có mã nào gần đủ điều kiện mua.'); return; }
    var pps = PP_HIEN.filter(function (p) { return D.sap.some(function (r) { return r.phuong_phap === p.ma; }); });
    var ds = D.sap.filter(function (r) { return !sapLoc || r.phuong_phap === sapLoc; }).map(function (r) { return { r: r, nh: nhomSap(r) }; }).sort(function (a, b) { return a.nh - b.nh || b.r.sap.gan - a.r.sap.gan; });
    var truoc = null, coNhom = ds.some(function (o) { return o.nh < 4; });
    el.innerHTML = '<div class="th-loc" role="group" aria-label="Lọc theo phương pháp">' + (pps.length > 1 ? '<button type="button" data-l="" aria-pressed="' + !sapLoc + '">Tất cả</button>' + pps.map(function (p) { return '<button type="button" data-l="' + p.ma + '" aria-pressed="' + (sapLoc === p.ma) + '" title="' + p.ma + ' · ' + esc(p.mo) + '">' + esc(p.ten) + '</button>'; }).join('') : '') +
      '<span class="sub">Tính lúc đóng cửa ' + ngayVN(maxNgay(D.sap)) + '. Thanh dài là rất gần.</span></div>' +
      '<div class="th-cuon"><table class="rt sap-b"><thead><tr><th>Mã</th><th class="an-hep">Phương pháp</th><th>Còn thiếu</th><th class="r an-hep">Giá</th></tr></thead><tbody>' + ds.map(function (o) {
        var dau = coNhom && o.nh !== truoc ? '<tr class="sap-nh"><th colspan="4">' + NHOM_SAP[o.nh] + ' <b>' + ds.filter(function (x) { return x.nh === o.nh; }).length + '</b></th></tr>' : ''; truoc = o.nh; return dau + dongSap(o.r, o.nh); }).join('') + '</tbody></table></div>';
  };
  function dongSap(r, nh) {
    var s = r.sap, tp = tpSap(r), xn = nh < 0 && xnSap(r), c = tachSap(s.cau), chinh = [c.chinh].concat(c.khac).join(' · '), k = esc(r.phuong_phap), ten = esc(PPM[r.phuong_phap] ? PPM[r.phuong_phap].ten : r.phuong_phap);
    var cat = s.loai === 'sap' && s.gia_cat && r.gia && !tp && !xn, gio = xn ? esc(String(xn.gio).slice(0, 5)) : '';
    var nhan = xn ? '<span class="tag pos">Mua (xác nhận ' + gio + ')</span>' : s.loai ? '<span class="tag ' + (s.loai === 'vua' ? 'pos' : 'mid') + '">' + (s.loai === 'vua' ? 'Vừa cắt' : s.loai === 'pivot' ? 'Gần pivot' : 'Sắp cắt') + '</span>' + (s.ngoai_pv ? '<span class="tag xam" title="' + esc(s.ngoai_pv) + '">Ngoài phạm vi</span>' : '') : '';
    var chu = xn ? '<b>Đã mua giá ' + fmt(xn.gia) + ' lúc ' + gio + ' (đủ điều kiện từ 14:00).</b>' :
      (tp ? '<b>Giá ' + fmt(tp.gia) + ' lúc ' + tp.gio + ' ≥ ' + fmt(s.gia_cat) + ': EMA9 tạm tính cắt lên EMA26.</b> ' : '') + (c.thieu.length ? '<b>Thiếu:</b> ' + esc(c.thieu.join(', ')) + ' · ' : '') + esc(chinh);
    return '<tr tabindex="0" data-ma="' + esc(r.ma) + '" data-pp="' + k + '"><td><b>' + esc(r.ma) + '</b>' + (s.loai === 'vua' && laMoi('V', r.phuong_phap, r.ma, s.ngay_cat) ? MOI : '') + '</td>' +
      '<td class="an-hep" title="' + k + ' · ' + esc(moTaPP(r.phuong_phap)) + '">' + ten + '</td>' +
      '<td class="ghi"><div class="sap-d"><span class="gan-n" aria-hidden="true"><i style="width:' + Math.round(Math.max(0.06, Math.min(1, s.gan)) * 100) + '%"></i></span>' + nhan + '<span class="sap-c" title="' + esc([chinh, c.thieu.length ? 'Còn thiếu: ' + c.thieu.join(', ') : '', c.lyDo].filter(Boolean).join('. ')) + '">' + chu + '</span></div>' +
      '<small class="chi-hep"><b>' + ten + '</b> · giá ' + fmt(r.gia) + (cat ? ', cắt khi ≥ ' + fmt(s.gia_cat) : '') + '</small></td>' +
      '<td class="r an-hep"><b>' + fmt(r.gia) + '</b>' + (cat ? '<small title="Giá đóng cửa để EMA9 cắt lên EMA26">cắt khi ≥ ' + fmt(s.gia_cat) + ' (' + pct(s.gia_cat / r.gia - 1) + ')</small>' : '') + '</td></tr>';
  }

  // ===== Danh mục khách (tin-hieu.md mục 16): máy nhà ghi danh_muc_khach mỗi tối, giá trong phiên từ gia_hien_tai =====
  // trạng thái theo mức giá: [thứ tự gấp, chữ, màu nhãn]; 0–2 là cần xem lại
  function ttKhach(r, g) {
    if (r.rui_ro == null) return [6, 'Chưa đặt mức', 'xam'];
    if (g < r.rui_ro) return [0, 'Dưới ngưỡng rủi ro', 'neg'];
    if (g / r.rui_ro - 1 <= 0.03) return [1, 'Sát ngưỡng rủi ro', 'mid'];
    if (g >= r.muc_tieu) return [2, 'Đạt mục tiêu', 'pos'];
    return g < r.vung_duoi ? [3, 'Dưới vùng tích lũy', 'mid'] : g <= r.vung_tren ? [4, 'Trong vùng tích lũy', 'pos'] : [5, 'Trên vùng tích lũy', 'xam'];
  }
  function dsKhach() {
    return (D.dk || []).map(function (r) { var x = giaPhien(r.ma, r.ngay), g = x ? x.gia : +r.gia; return { ma: r.ma, khoa: 'K:' + r.ma + ':' + (x ? x.phien : r.ngay), r: r, x: x, g: g, pct: x ? x.pct : r.pct, tt: ttKhach(r, g) }; })
      .sort(function (a, b) { return a.tt[0] - b.tt[0] || a.r.thu_tu - b.r.thu_tu; });
  }
  function khachCanXem() { return dsKhach().filter(function (o) { return o.tt[0] <= 2; }); }
  function thuocGia(r, g) {
    if (r.rui_ro == null) return '';
    var a = Math.min(r.rui_ro, g) * 0.985, b = Math.max(r.muc_tieu, g) * 1.015, x = function (v) { return ((v - a) / (b - a) * 100).toFixed(1) + '%'; };
    return '<span class="dk-t" role="img" aria-label="Ngưỡng rủi ro ' + fmt(r.rui_ro) + ', vùng tích lũy ' + fmt(r.vung_duoi) + ' đến ' + fmt(r.vung_tren) + ', mục tiêu ' + fmt(r.muc_tieu) + ', giá ' + fmt(g) + '" title="Rủi ro ' + fmt(r.rui_ro) + ' · tích lũy ' + fmt(r.vung_duoi) + '–' + fmt(r.vung_tren) + ' · mục tiêu ' + fmt(r.muc_tieu) + '">' +
      '<i class="v" style="left:' + x(r.vung_duoi) + ';width:' + ((r.vung_tren - r.vung_duoi) / (b - a) * 100).toFixed(1) + '%"></i><i class="r" style="left:' + x(r.rui_ro) + '"></i><i class="m" style="left:' + x(r.muc_tieu) + '"></i><i class="g" style="left:' + x(g) + '"></i></span>';
  }
  VE.khach = function () {
    var el = $('dk-box'), ds = dsKhach(); if (!D.dk) return;
    if (!ds.length) { el.innerHTML = sub('Chưa có danh mục. Tạo Watchlist có tên bắt đầu bằng "Khuyến nghị", khối này hiện sau lần cập nhật buổi tối.'); return; }
    var gio = ds.reduce(function (a, o) { return o.x && o.x.gio > a ? o.x.gio : a; }, '');
    el.innerHTML = '<p class="sub dk-cg">' + (gio ? 'Giá trong phiên lúc ' + gio : 'Giá đóng cửa ' + ngayVN(maxNgay(D.dk))) + '<span><i class="r"></i>Ngưỡng rủi ro</span><span><i class="v"></i>Vùng tích lũy</span><span><i class="m"></i>Mục tiêu</span><span><i class="g"></i>Giá</span></p>' +
      '<div class="th-cuon"><table class="rt dk"><thead><tr><th>Mã</th><th class="r an-hep">Giá</th><th>Vị trí giá</th><th class="r an-hep">Tới rủi ro</th><th class="r an-hep">Tới mục tiêu</th><th class="an-hep an-vua">Sự kiện gần nhất</th></tr></thead><tbody>' + ds.map(function (o) {
        var r = o.r, co = r.rui_ro != null, rr = co ? toiRuiRo(r, o.g, 1) : '—', mt = co ? pct(r.muc_tieu / o.g - 1) : '—', sk = r.sk && r.sk.length ? esc(r.sk.join(', ').replace(/(🟢|🔴|🎯) /g, '')) : '';
        return '<tr tabindex="0" data-ma="' + esc(r.ma) + '" data-pp="BOT"><td><b>' + esc(r.ma) + '</b><small class="chi-hep">' + fmt(o.g) + ' ' + so(o.pct) + '</small></td><td class="r an-hep"><b>' + fmt(o.g) + '</b><small>' + so(o.pct) + '</small></td>' +
          '<td><span class="dk-v"><span class="tag ' + o.tt[2] + '">' + o.tt[1] + '</span>' + thuocGia(r, o.g) + '</span>' + (co ? '<small class="chi-hep">Rủi ro: ' + rr + '<br>Mục tiêu: ' + mt + '</small>' : '') + '</td>' +
          '<td class="r an-hep">' + rr + (co ? '<small>' + fmt(r.rui_ro) + '</small>' : '') + '</td><td class="r an-hep">' + mt + (co ? '<small>' + fmt(r.muc_tieu) + '</small>' : '') + '</td>' +
          '<td class="an-hep an-vua dk-sk" title="' + sk + '">' + (sk ? '<b>' + ngan(r.sk_ngay) + '</b> ' + sk : '—') + '</td></tr>'; }).join('') + '</tbody></table></div>';
  };

  // ===== Biểu đồ (kich-ban.js vẽ) và chú giải phương pháp (tin-hieu.md 9.1): luật lấy từ them.luat trong kich_ban, backtest từ bảng backtest =====
  var BD = { ma: '', pp: '' }, choMa = '', luatPP = {};   // BD: mã, phương pháp đang vẽ; choMa: mã vừa yêu cầu, chưa biết biểu đồ có hay không
  function moBieuDo(ma, pp) {
    xem('bieu-do', 'moi'); choMa = ma; $('kb-bao').hidden = true;
    if (window.ITCC_KB && ITCC_KB.chonMa) { ITCC_KB.chonMa(ma, pp); if (choMa) thieuBieuDo(); }
    else history.replaceState(history.state, '', '#bieu-do&ma=' + ma + '&pp=' + pp);   // biểu đồ chưa nạp xong: kich-ban.js đọc mã từ địa chỉ
  }
  function thieuBieuDo() { var e = $('kb-bao'); e.textContent = 'Chưa có biểu đồ ' + choMa + ' trong danh sách tín hiệu. Mở Soi mã để xem mã này.'; e.hidden = false; choMa = ''; }
  function htmlLuat(p) {
    var b = D.bt[p.ma], c = D.ct[p.ma];
    return '<p><b>' + p.ma + ' · ' + esc(p.mo) + '</b> · ' + ['phương pháp chính', 'đang chạy thử (theo dõi)', 'tham khảo'][p.nhom] + '</p>' + (luatPP[p.ma] ? '<p>' + esc(luatPP[p.ma]) + '</p>' : '<p class="ghi">' + (p.ma in luatPP ? 'Chưa có mô tả luật.' : 'Đang tải luật…') + '</p>') +
      (b ? '<p class="ghi">Backtest: ' + fmt(b.so_lenh) + ' lệnh, thắng ' + Math.round(b.thang * 100) + '%, lãi TB ' + pct(b.lai_tb) + '/lệnh (sau phí).</p>' : '') +
      (c && c.chuoi_thua != null ? '<p class="ghi">Thua liên tiếp dài nhất: ' + fmt(c.chuoi_thua) + ' lệnh (gộp ' + fmt(c.so_lenh) + ' lệnh của các mã trong phạm vi từ 2012, xếp theo ngày bán).</p>' : '');
  }
  function datLuat(d) {   // hàng chip cuộn ngang nên ô luật đặt cố định theo màn hình, ngay dưới chip
    var o = d.querySelector('.luat'), r = d.querySelector('summary').getBoundingClientRect(), w = document.documentElement.clientWidth;
    o.style.top = Math.round(r.bottom) + 'px'; o.style.left = Math.max(16, Math.min(r.left, w - o.offsetWidth - 16)) + 'px';
  }
  function chuGiaiPP() {
    var el = $('th-cg'), nhomTruoc = -1;
    el.innerHTML = PP_HIEN.map(function (p) {
      var dau = p.nhom !== nhomTruoc ? '<span class="nh">' + TEN_NHOM[p.nhom] + '</span>' : ''; nhomTruoc = p.nhom;
      return dau + '<details data-pp="' + p.ma + '"><summary class="' + ['', 'thu', 'tk'][p.nhom] + '" aria-label="' + p.ma + ', ' + esc(p.mo) + '"><b>' + p.ma + '</b><span class="ten">' + esc(p.mo) + '</span></summary><div class="luat"></div></details>'; }).join('');
    var dong = function (tru) { el.querySelectorAll('details[open]').forEach(function (x) { if (x !== tru) x.open = false; }); };
    var moLuat = function (d) {
      var p = PPM[d.getAttribute('data-pp')], o = d.querySelector('.luat');
      o.innerHTML = htmlLuat(p); datLuat(d);
      var lai = function () { if (d.open) o.innerHTML = htmlLuat(p); };
      if (!(p.ma in luatPP)) lay('kich_ban?select=luat:them->>luat&phuong_phap=eq.' + p.ma + '&them->>luat=not.is.null&limit=1').then(function (a) { luatPP[p.ma] = (a[0] || {}).luat || ''; lai(); }, function () { o.innerHTML = '<p class="ghi">Không tải được luật.</p>'; });
      napBacktest().then(lai);
    };
    var chuot = window.matchMedia && matchMedia('(hover:hover)').matches;
    el.querySelectorAll('details').forEach(function (d) {
      var luc = 0;
      d.addEventListener('toggle', function () { if (d.open) { dong(d); moLuat(d); } });
      if (chuot) { d.addEventListener('mouseenter', function () { luc = Date.now(); d.open = true; }); d.addEventListener('mouseleave', function () { d.open = false; }); }
      d.querySelector('summary').addEventListener('click', function (e) { if (window.ITCC_KB && ITCC_KB.chonPP) ITCC_KB.chonPP(d.getAttribute('data-pp')); if (d.open && Date.now() - luc < 800) e.preventDefault(); });   // vừa rê chuột mở thì bấm không đóng lại
    });
    window.addEventListener('scroll', function () { dong(); }, { passive: true }); el.addEventListener('scroll', function () { if (Date.now() - tuCuon > 150) dong(); }, { passive: true });
    document.addEventListener('click', function (e) { if (!e.target.closest || !e.target.closest('#th-cg')) dong(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') dong(); });
  }
  var tuCuon = 0;   // hàng chip đang được mã cuộn (không phải người dùng): đừng đóng ô luật vừa mở
  function giuaChip() {   // chip đang chọn luôn nằm trong tầm nhìn của hàng chip
    var el = $('th-cg'), d = el.querySelector('.chon'); if (!d || !el.clientWidth) return;
    if (window.matchMedia && matchMedia('(hover:hover)').matches && d.offsetLeft >= el.scrollLeft && d.offsetLeft + d.offsetWidth <= el.scrollLeft + el.clientWidth) return;   // đang thấy rồi: đừng cuộn chip khỏi con trỏ
    tuCuon = Date.now(); el.scrollLeft = d.offsetLeft - (el.clientWidth - d.offsetWidth) / 2;
    el.querySelectorAll('details[open]').forEach(datLuat);
  }
  // Bảng cảnh báo do canh-bao.js vẽ (dùng chung với trang mã): ở đây rút gọn câu hướng dẫn, thêm lối đi khi chưa có cảnh báo nào
  function gonCanhBao() {
    var el = $('cbg-box'), g = el.querySelector('.cbg-ghi:not([data-gon])'); if (!g) return;
    var i = g.textContent.indexOf('Đặt cảnh báo bằng'); g.setAttribute('data-gon', '');
    g.textContent = (i > 0 ? g.textContent.slice(0, i) : '') + 'Nhấn giữ (máy tính: chuột phải) lên biểu đồ để đặt mức. Giá chạm mức thì báo Telegram một lần, kiểm 5 phút một lần trong phiên.';
    if (!el.querySelector('table')) el.insertAdjacentHTML('beforeend', '<button type="button" class="th-nut" data-di="bieu-do">Mở biểu đồ để đặt cảnh báo</button>');
  }
  function napBieuDo() {
    var kbb = $('kb-box');
    napJS(['assets/vendor/lightweight-charts-5.4.0.js', 'assets/chi-bao.js?v=5328faa2', 'assets/canh-bao.js?v=196ff88d', 'assets/ve-lop.js?v=4441959b', 'assets/kich-ban.js?v=538e2736']).then(function () {
      if (window.ITCC_CANH_BAO) new MutationObserver(gonCanhBao).observe($('cbg-box'), { childList: true });
      if (window.ITCC_CANH_BAO) ITCC_CANH_BAO.bang($('cbg-box'), function (ma) { var P = window.ITCC_PAGES || {}; if (P[ma]) location.href = P[ma]; else moBieuDo(ma, 'BOT'); });
      ITCC_KB.khiDoi = function (ma, pp) {
        var dau = !BD.ma; BD = { ma: ma, pp: pp }; if (choMa && choMa !== ma) thieuBieuDo(); else { choMa = ''; $('kb-bao').hidden = true; }
        $('th-cg').querySelectorAll('details').forEach(function (d) { d.classList.toggle('chon', d.getAttribute('data-pp') === pp); }); giuaChip();
        if (soiTay && (dau || DANG === 'soi')) soiTheo = ma;   // người dùng đã tự gõ mã: biểu đồ nạp xong hay đổi mã không được ghi đè
        else if (DANG === 'soi') soiTheoBieuDo();
      };
      ITCC_KB(kbb, api, tokenDau);
      var doi = function () {   // bảng lọc mọi mã gập lại dưới biểu đồ, vẫn trong khung của kich-ban.js để các bộ chọn của nó còn thấy
        var l = kbb.querySelector('.kb-loc'); if (!l) return false;
        var tt0 = kbb.querySelector('.kb-ttt'); if (tt0 && tt0.style.display !== 'none') chuyenTTT(tt0);
        var d = document.createElement('details'), sp = kbb.querySelector('.kb-ppc'), ten = sp && sp.selectedIndex >= 0 ? sp.options[sp.selectedIndex].text.replace(/ \(\d+\)$/, '') : '';
        d.id = 'ct-loc'; d.innerHTML = '<summary>Xem tất cả mã · <span class="kb-ten-pp">' + esc(ten) + '</span></summary>'; d.appendChild(l); kbb.querySelector('.kb').appendChild(d); return true;
      };
      if (!doi()) { var mo = new MutationObserver(function () { if (doi()) mo.disconnect(); }); mo.observe(kbb, { childList: true, subtree: true }); }
    }).catch(function () { kbb.innerHTML = sub('Không tải được thư viện biểu đồ.'); });
  }
  NAP['bieu-do'] = function () { requestAnimationFrame(giuaChip); };

  // ===== Soi mã (tin-hieu.md 9.3): mọi dòng kich_ban của mã + backtest_ma (tính sẵn ở máy nhà); giá vốn khách không lưu =====
  var TT_SOI = { MUA: ['pos', 'Báo mua'], MUA_SOM: ['pos', 'Báo mua sớm'], MUA_GIA_TANG: ['pos', 'Giữ · mua thêm'], MUA_LAI: ['pos', 'Báo mua lại'], DANG_GIU: ['pos', 'Đang giữ'],
    BAN_SOM: ['mid', 'Giữ · cảnh báo'], BAN_MOT_PHAN: ['neg', 'Bán bớt'], BAN: ['neg', 'Báo bán'], THUNG_CAT_LO: ['neg', 'Thủng cắt lỗ'], SAP_MUA: ['mid', 'Sắp có tín hiệu'], CHO_GIAO_CAT: ['mid', 'Chờ giao cắt'],
    CHO: ['mid', 'Chờ về vùng mua'], CHO_VUOT: ['mid', 'Chờ vượt nền'] };
  var GIU = ['DANG_GIU', 'MUA_GIA_TANG', 'BAN_SOM', 'BAN_MOT_PHAN'], BAO_MUA = ['MUA', 'MUA_SOM', 'MUA_LAI'], soiTheo = '', soiTay = false, soiLuot = 0;
  function soGV(s) { s = String(s || '').trim().replace(/\s/g, ''); if (!s) return null; s = /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s) ? s.replace(/\./g, '').replace(',', '.') : s.replace(',', '.'); var x = parseFloat(s); return !(x > 0) ? NaN : x < 1000 ? x * 1000 : x; }
  function maTB(c, n) { return c.length < n ? null : tb(c.slice(-n)); }
  function soiTheoBieuDo() {   // mở Soi mã: điền và soi mã đang xem ở Biểu đồ nếu ô còn trống hoặc mã đã đổi
    var o = $('soi-ma'); if (!/^[A-Z0-9]{3,5}$/.test(BD.ma) || (o.value.trim() && BD.ma === soiTheo)) return;
    if (o.value.trim().toUpperCase() !== BD.ma) $('soi-gv').value = '';   // giá vốn là của mã trước
    soiTay = false; soiTheo = o.value = BD.ma; soiMa(BD.ma, soGV($('soi-gv').value));
  }
  function soiMa(ma, gv) {
    var el = $('soi-box'), luot = ++soiLuot; if (!ma) { el.innerHTML = ''; return; }
    if (!/^[A-Z0-9]{3,5}$/.test(ma)) { el.innerHTML = sub('Mã không hợp lệ.'); return; }
    if (gv !== null && isNaN(gv)) { el.innerHTML = sub('Giá vốn không hợp lệ. Nhập dạng 72.000 hoặc 72.'); return; }
    el.innerHTML = sub('Đang soi ' + ma + '…');
    Promise.all([
      lay('kich_ban?select=phuong_phap,trang_thai,gia,ngay,cat_loi1,chot_loi,ghi_chu,ngay_tin_hieu,vt:them->vt,lb:them->lenh_ban,sap:them->sap,nen&ma=eq.' + ma),
      lay('backtest_ma?select=phuong_phap,so_lenh,thang,lai_tb,chuoi_thua,tu,den&ma=eq.' + ma).catch(function () { return []; }),
      fetch('assets/data/' + ma.toLowerCase() + '.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
    ]).then(function (kq) { if (luot === soiLuot) el.innerHTML = htmlSoi(ma, gv, kq[0], kq[1], kq[2]); }, function () { if (luot === soiLuot) el.innerHTML = LOI_TAI; });
  }
  function htmlSoi(ma, gv, rows, bt, nj) {
    var theo = {}; rows.forEach(function (r) { theo[r.phuong_phap] = r; });
    var nen = nj && nj.bars || (theo.BOT || {}).nen || [], c = nen.map(function (b) { return b[4]; });
    if (!rows.length && !c.length) return sub('<b>' + ma + '</b>: ngoài phạm vi theo dõi (thanh khoản/giá) và chưa có dữ liệu giá trên trang.');
    var gia = rows.length ? +rows[0].gia : c[c.length - 1], ngay = rows.length ? rows[0].ngay : nen[nen.length - 1][0];
    var co = PP_HIEN.filter(function (p) { return theo[p.ma]; }), giu = [], mua = [], ban = [];
    co.forEach(function (p) { var r = theo[p.ma], t = r.trang_thai; if (GIU.indexOf(t) >= 0 || (r.vt && t !== 'BAN')) giu.push(p.ma); else if (BAO_MUA.indexOf(t) >= 0) mua.push(p.ma); else if (t === 'BAN') ban.push(p.ma); });
    var ke = function (ds) { return ds.length ? ' (' + ds.map(function (k) { return esc(PPM[k].ten); }).join(', ') + ')' : ''; };
    var ma3 = [20, 50, 200].map(function (n) { var m = maTB(c, n); return m == null ? '' : (gia >= m ? 'trên' : 'dưới') + ' MA' + n + ' (' + fmt(Math.round(m / 10) * 10) + ')'; }).filter(Boolean);
    var tom = (window.ITCC_SAO ? window.ITCC_SAO(ma) + ' ' : '') + '<b>' + ma + ' ' + fmt(gia) + '</b>' + (ngay ? ' (' + ngayVN(ngay) + ')' : '') + ' · ' +
      (rows.length ? '<b>' + giu.length + '/' + PP_HIEN.length + '</b> phương pháp đang giữ' + ke(giu) + ', <b>' + mua.length + '</b> báo mua' + ke(mua) + ', <b>' + ban.length + '</b> báo bán' + ke(ban) + '. '
        : '<span class="cam">ngoài phạm vi theo dõi (thanh khoản/giá)</span>: không có trạng thái theo phương pháp. ') + (ma3.length ? 'Giá ' + ma3.join(', ') + '.' : '');
    if (gv) {
      var cat = co.map(function (p) { var r = theo[p.ma]; return r.cat_loi1 && !/^KHONG/.test(r.trang_thai) ? [+r.cat_loi1, p.ma] : null; }).filter(function (x) { return x && x[0] < gia; }).sort(function (a, b) { return b[0] - a[0]; })[0];
      tom += '<br>Khách vốn ' + fmt(gv) + ': đang ' + (gia >= gv ? 'lãi ' : 'lỗ ') + pct(gia / gv - 1) + '. ' + (cat ? 'Mức cắt lỗ gần nhất trong các phương pháp: ' + fmt(cat[0]) + ' (' + esc(PPM[cat[1]].ten) + '), ' + (cat[0] < gv ? 'thấp hơn vốn khách ' + khongDau(1 - cat[0] / gv) : 'cao hơn vốn khách ' + pct(cat[0] / gv - 1)) + '.' : 'Chưa phương pháp nào có mức cắt lỗ dưới giá hiện tại.');
    }
    // Trạng thái theo từng phương pháp; phương pháp không có tín hiệu gập lại
    var khong = function (p) { return /^KHONG/.test(theo[p.ma].trang_thai) && !(theo[p.ma].lb && theo[p.ma].lb.ten); };
    var bang = function (ds) { return '<div class="th-cuon"><table class="rt soi-bang"><thead><tr><th>Phương pháp</th><th>Trạng thái</th><th class="r">Cắt lỗ</th><th class="r">Chốt lời</th><th>Đang thiếu / lý do</th></tr></thead><tbody>' + ds.map(function (p) {
      var r = theo[p.ma], tg = r.lb && r.lb.ten ? [r.lb.loai === 'chot_loi' ? 'pos' : 'neg', r.lb.ten + (r.lb.da_khop ? ' · đã bán ' + ngan(r.lb.ngay_ban) : ' · bán phiên tới')] : TT_SOI[r.trang_thai] || ['xam', khong(p) ? 'Không có' : r.trang_thai], m = !/^KHONG/.test(r.trang_thai) && r.trang_thai !== 'SAP_MUA';
      return '<tr tabindex="0" data-ma="' + ma + '" data-pp="' + p.ma + '"' + (m && (r.cat_loi1 || r.chot_loi) ? '' : ' class="trong"') + '><td title="' + p.ma + ' · ' + esc(p.mo) + '"><b>' + esc(p.ten) + '</b>' + (p.nhom ? ' <small>' + ['', 'thử', 'tham khảo'][p.nhom] + '</small>' : '') + '</td><td><span class="tag ' + tg[0] + '">' + esc(tg[1]) + '</span></td><td class="r" data-l="Cắt lỗ">' + (m && r.cat_loi1 ? fmt(r.cat_loi1) : '—') + '</td><td class="r" data-l="Chốt lời">' + (m && r.chot_loi ? fmt(r.chot_loi) : '—') + '</td><td class="ghi">' + (esc((r.ghi_chu || '').split('; ')[0] || (r.trang_thai === 'SAP_MUA' && r.sap && r.sap.cau) || '') || '—') + '</td></tr>'; }).join('') + '</tbody></table></div>'; };
    var coTH = co.filter(function (p) { return !khong(p); }), kTH = co.filter(khong);
    var trai = rows.length ? '<h3>Trạng thái theo từng phương pháp</h3>' + (coTH.length ? bang(coTH) : sub('Chưa phương pháp nào có tín hiệu.')) + (kTH.length ? '<details><summary>' + kTH.length + ' phương pháp không có tín hiệu <small>' + kTH.map(function (p) { return esc(p.ten); }).join(', ') + '</small></summary>' + bang(kTH) + '</details>' : '') : '';
    bt = bt.filter(function (b) { return PPM[b.phuong_phap] && PP_AN.indexOf(b.phuong_phap) < 0 && b.so_lenh > 0; });
    var phai = bt.length ? soiBacktest(ma, bt) : rows.length ? sub('Chưa có kết quả backtest theo mã cho ' + ma + '.') : '';
    return '<div class="soi-tom">' + tom + '</div><div class="soi-2' + (bt.length && trai ? '' : ' mot') + '"><div>' + trai + '</div><div>' + phai + '</div></div>';
  }
  function soiBacktest(ma, bt) {
    var du = bt.filter(function (b) { return b.so_lenh >= 10; }).sort(function (a, b) { return b.lai_tb - a.lai_tb; }), it = bt.filter(function (b) { return b.so_lenh < 10; }).sort(function (a, b) { return b.so_lenh - a.so_lenh; });
    var rat = it.filter(function (b) { return b.so_lenh < 5; }), tu = bt.map(function (b) { return b.tu; }).filter(Boolean).sort()[0], den = bt.map(function (b) { return b.den; }).filter(Boolean).sort().pop();
    var dau = '<div class="th-cuon"><table class="rt bt"><thead><tr><th>Phương pháp</th><th class="r">Lệnh</th><th class="r">Thắng</th><th class="r">Lãi TB<span class="ten-dai">/lệnh</span></th></tr></thead><tbody>', ten = function (k) { return ' title="' + esc(k + ' · ' + moTaPP(k)) + '"><b>' + esc(PPM[k].ten) + '</b>'; };
    var dong = function (b, i) {
      var ok = b.so_lenh >= 10;
      return '<tr class="' + (ok && i === 0 && b.lai_tb > 0 ? 'tot' : ok ? '' : 'it') + '"><td' + ten(b.phuong_phap) + (b.chuoi_thua != null ? '<small class="ct">thua liên tiếp tối đa ' + b.chuoi_thua + ' lệnh</small>' : '') + '</td><td class="r">' + fmt(b.so_lenh) + '</td><td class="r">' + Math.round(b.thang * 100) + '%</td><td class="r">' + (ok ? so(b.lai_tb) : '<span class="ten-dai">ít lệnh, </span>không xếp') + '</td></tr>'; };
    // Hiện GON_BT phương pháp lãi nhất có từ 10 lệnh (không có thì lấy ít lệnh); còn lại gập để khung không dài quá
    var GON_BT = 6, ds = du.concat(it.filter(function (b) { return b.so_lenh >= 5; })), n = ds.length <= GON_BT + 1 ? ds.length : Math.min(GON_BT, Math.max(du.length, 3)), con = ds.slice(n);
    var ratHtml = rat.length ? '<tr class="it"><td colspan="4">Dưới 5 lệnh, không nên dựa vào: ' + rat.map(function (b) { return '<span' + ten(b.phuong_phap) + ' ' + b.so_lenh + '</span>'; }).join(', ') + '</td></tr>' : '';
    return '<h3>Phương pháp nào hợp với ' + ma + ' trong quá khứ?</h3>' + dau + ds.slice(0, n).map(dong).join('') + (con.length ? '' : ratHtml) + '</tbody></table></div>' +
      (con.length ? '<details><summary>Xem thêm ' + con.length + ' phương pháp <small>lãi thấp hơn hoặc dưới 10 lệnh</small></summary>' + dau + con.map(function (b) { return dong(b, 1); }).join('') + ratHtml + '</tbody></table></div></details>' : '') +
      sub((tu ? tu.slice(0, 4) : '2012') + '–' + (den ? den.slice(0, 4) : '') + ', đã trừ phí. Dưới 10 lệnh không xếp hạng. Cập nhật mỗi tuần.');
  }

  // ===== Nhịp bán tháo (dac-ta/nhip-ban-thao.md) =====
  var TEN_NBT = { BINH: 'Bình thường', CB: 'Áp lực bán', BT: 'Bán tháo', HET: 'Vừa hết bán tháo' };
  function oSo(nhan, gt, ghi, dat) { return '<div><span>' + nhan + '</span><b' + (dat ? ' class="dat"' : '') + '>' + gt + '</b><small>' + ghi + '</small></div>'; }
  VE['thi-truong'] = function () {
    var el = $('th-nbt'), a = D.nbt; if (a === null) return;
    if (!a) { $('nbt-trong').innerHTML = LOI_TAI; return; }
    if (!a.length) { $('nbt-trong').innerHTML = sub('Chưa có số liệu nhịp bán tháo.'); return; }
    var c = a[0], th = c.them || {}, ng = th.nguong || {}, het = ng.het || 15, ls = a.slice().reverse(), bt = th.bt, k = bt && bt.kiem, xa = th.xa || [], khoe = th.khoe || [], dem = {};
    ls.forEach(function (r) { dem[r.tt] = (dem[r.tt] || 0) + 1; });
    var cuoi = a.map(function (r) { return r.tt; }).indexOf('BT');
    var MO_TA = { BINH: 'Chưa có dấu hiệu bán mạnh.',
      CB: 'Chỉ số cách đỉnh 20 phiên từ ' + pctTron(ng.cb_dd) + ', dưới ' + pctTron(ng.cb_rong) + ' mã trên MA50.',
      BT: 'Cách đỉnh từ ' + pctTron(ng.dd) + ', trong 5 phiên có phiên từ ' + pctTron(ng.g5) + ' mã giảm 5%, dưới ' + pctTron(ng.rong) + ' mã trên MA50.',
      HET: 'Trong ' + het + ' phiên sau phiên bán tháo gần nhất; phương pháp XA còn xét tín hiệu.' };
    var them = c.tt === 'BT' ? 'Bán tháo ' + (th.so_phien_bt || 1) + ' phiên liên tiếp.' : c.tt === 'HET' && cuoi > 0 ? 'Phiên bán tháo gần nhất ' + ngan(a[cuoi].ngay) + ', cách ' + cuoi + ' phiên.' : c.tt === 'CB' && cuoi > 0 && cuoi < het ? 'Phiên bán tháo gần nhất ' + ngan(a[cuoi].ngay) + ', cách ' + cuoi + ' phiên: phương pháp XA vẫn xét tín hiệu.' : '';
    var ngayXA = function (x) {   // x.ngay là phiên tín hiệu; vị thế được mua ở phiên sau, lấy ngày mua từ kich_ban
      if (x.tt === 'MUA') return 'Mua mới' + (x.ngay ? ' ' + ngan(x.ngay) : '');
      var v = (D.kb || []).filter(function (r) { return r.ma === x.ma && r.phuong_phap === 'XA' && r.vt; })[0];
      return v && v.vt.ngay_mua ? 'Đang giữ từ ' + ngan(v.vt.ngay_mua) : 'Đang giữ' + (x.ngay ? ' · tín hiệu ' + ngan(x.ngay) : ''); };
    var nutMa = function (ma, pp, chu) { return '<button type="button" data-ma="' + esc(ma) + '" data-pp="' + pp + '"><b>' + esc(ma) + '</b>' + chu + '</button>'; };
    el.innerHTML = '<div class="nbt"><p class="nbt-dau"><span class="nbt-nhan t-' + c.tt + '">' + TEN_NBT[c.tt] + '</span><small>Phiên ' + ngayVN(c.ngay) + '</small></p>' +
      '<ol class="nbt-thang" aria-label="Thang trạng thái thị trường">' + ['BINH', 'CB', 'BT', 'HET'].map(function (x) { var on = x === c.tt; return '<li class="t-' + x + (on ? ' on" aria-current="step' : '') + '" title="' + esc(MO_TA[x]) + '"><b>' + TEN_NBT[x] + '</b>' + (on ? '<span>' + MO_TA[x] + (them ? ' ' + them : '') + '</span>' : '') + '</li>'; }).join('') + '</ol>' +
      '<div class="nbt-so">' +
      oSo('VN-Index ' + fmt(c.vni), pct(c.d1), '5 phiên ' + pct(c.r5) + (c.giam_lien > 1 ? ' · giảm ' + c.giam_lien + ' phiên liền' : '')) +
      oSo('Cách đỉnh 20 phiên', pct(c.dd20), 'mức bán tháo: từ −' + pctTron(ng.dd), c.dd20 != null && c.dd20 <= ng.dd) +
      oSo('Mã trên MA50', pctTron(c.rong), 'mức bán tháo: dưới ' + pctTron(ng.rong), c.rong != null && c.rong < ng.rong) +
      oSo('Mã giảm từ 5%', pctTron(c.g5), 'mức bán tháo: từ ' + pctTron(ng.g5) + ' · sát sàn ' + pctTron(c.san), c.g5 != null && c.g5 >= ng.g5) +
      oSo('Giá trị giao dịch', c.kl == null ? '—' : c.kl.toFixed(1).replace('.', ',') + ' lần', 'so với trung bình 20 phiên · ' + (th.n || '—') + ' mã') + '</div>' +
      '<div class="nbt-lich"><div class="nbt-dai" role="img" aria-label="Trạng thái ' + ls.length + ' phiên gần nhất: ' + ['BT', 'HET', 'CB', 'BINH'].map(function (x) { return (dem[x] || 0) + ' phiên ' + TEN_NBT[x].toLowerCase(); }).join(', ') + '">' +
      ls.map(function (r) { return '<i class="t-' + r.tt + '" title="' + ngayVN(r.ngay) + ': ' + TEN_NBT[r.tt] + ', cách đỉnh ' + pct(r.dd20) + '"></i>'; }).join('') + '</div>' +
      '<div class="nbt-truc"><span>' + ngayVN(ls[0].ngay) + '</span><span class="nbt-cg">' + ['BT', 'HET', 'CB', 'BINH'].map(function (x) { return '<span><i class="t-' + x + '"></i>' + TEN_NBT[x] + ' ' + (dem[x] || 0) + '</span>'; }).join('') + '</span><span>' + ngayVN(c.ngay) + '</span></div></div>' +
      '<div class="nbt-2"><div><h3>Tín hiệu Xả đáy khối lượng lớn (XA)</h3><p class="sub">Mã giảm từ 12% trong 5 phiên, đóng cửa sát đáy phiên, khối lượng từ 2 lần trung bình, khi thị trường có phiên bán tháo trong ' + het + ' phiên. Đang chạy thử.</p>' +
      (xa.length ? '<div class="nbt-ma">' + xa.map(function (x) { return nutMa(x.ma, 'XA', ngayXA(x) + (x.gia ? ' · giá ' + fmt(x.gia) : '') + (x.cat ? ' · cắt lỗ dưới ' + fmt(x.cat) : '')); }).join('') + '</div><p class="sub nbt-ty">Gợi ý 5% vốn mỗi mã, tối đa 4 mã, chỉ dùng tiền đang rảnh.</p>' : sub('Chưa có mã nào có tín hiệu.')) + '</div>' +
      '<div><h3>Mã khỏe hơn chỉ số</h3><p class="sub">Lãi 20 phiên cao hơn VN-Index, giá trên MA50. Chỉ để theo dõi: mua theo danh sách này không có lợi thế trong quá khứ.</p>' +
      (khoe.length ? '<div class="nbt-ma">' + khoe.map(function (x) { return nutMa(x.ma, 'BOT', so(x.lai)); }).join('') + '</div>' : sub('Không có mã nào đạt.')) + '</div></div>' +
      '<p class="nbt-ghi">' + (bt ? 'Backtest XA từ ' + bt.tu + ', đã trừ phí: ' + fmt(bt.so_lenh) + ' lệnh ở ' + bt.so_nhip + ' nhịp, thắng ' + Math.round(bt.thang * 100) + '%, lãi trung bình ' + pct(bt.lai_tb) + '/lệnh, lệnh xấu nhất ' + pct(bt.xau_nhat) + (k ? ' (từ ' + k.tu + ': ' + k.so_lenh + ' lệnh, ' + pct(k.lai_tb) + '/lệnh)' : '') + '. <b>Ít mẫu</b>, luật tìm ra sau khi xem số nên kết quả thật có thể kém hơn. ' : '') + 'Thông tin tham khảo, không phải khuyến nghị đầu tư.</p></div>';
    $('nbt-trong').hidden = true; el.hidden = false;
  };
  // So nhịp hiện tại với các nhịp bán tháo cũ (them.so, máy nhà tính; nhip-ban-thao.md mục 9)
  VE['nhip-cu'] = function () {
    var el = $('nc-box'); if (D.nbt === null) return;
    if (!D.nbt) { el.innerHTML = LOI_TAI; return; }
    var c = D.nbt[0] || {}, s = (c.them || {}).so;
    if (c.tt === 'BINH') { el.innerHTML = sub('Thị trường đang bình thường, không có nhịp giảm nào để so.'); return; }
    if (!s || !s.dai || !s.duong || !s.duong.length) { el.innerHTML = sub('Phiên này chưa có số so sánh với các nhịp cũ.'); return; }
    var ds = s.do_sau || {}, td = s.toi_day || {}, tg = s.tuong_duong || {}, gt = tg.giam_them;
    var diem = s.dinh.vni == null ? '' : ' (' + Number(s.dinh.vni).toLocaleString('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' điểm)';
    var hang = [5, 10, 20].map(function (k) { var x = (tg.sau || {})[k]; return x ? '<tr><td>' + k + ' phiên</td><td>' + pct(x.giua) + '</td><td>' + x.tang + '/' + x.n + '</td><td>' + pct(x.xau) + '</td><td>' + pct(x.tot) + '</td></tr>' : ''; }).join('');
    el.innerHTML = '<div class="nbt-sn"><h3>Nhịp này so với ' + s.n + ' nhịp bán tháo từ ' + s.tu + '</h3><div class="nbt-so nbt-so3">' +
      oSo('Đã giảm từ đỉnh', pct(s.dd), 'đỉnh ' + ngayVN(s.dinh.ngay) + diem + ', ' + s.so_phien + ' phiên' + (s.sau_nhat < s.dd - 0.0005 ? '; lúc sâu nhất ' + pct(s.sau_nhat) : '')) +
      oSo('Độ sâu ' + s.n + ' nhịp cũ', pct(ds.p50), 'số giữa; nửa số nhịp từ ' + pct(ds.p25) + ' tới ' + pct(ds.p75) + ', sâu nhất ' + pct(ds.sau_nhat) + ' · ' + ds.sau_hon + '/' + s.n + ' nhịp sâu hơn nhịp này') +
      oSo('Từ đỉnh tới đáy', td.p50 + ' phiên', 'số giữa; nửa số nhịp từ ' + td.p25 + ' tới ' + td.p75 + ' phiên, dài nhất ' + td.dai_nhat) + '</div>' +
      '<div class="nbt-sn-2"><div>' + svgNhipCu(s) + '<p class="nbt-sn-cg"><span><i class="ht"></i>Nhịp hiện tại</span><span><i class="g"></i>Số giữa nhịp cũ</span><span><i class="d1"></i>Nửa số nhịp</span><span><i class="d2"></i>8 trên 10 nhịp</span></p></div>' +
      '<div>' + (tg.n ? '<p class="nbt-sn-t"><b>' + tg.n + '/' + s.n + ' nhịp cũ</b> từng giảm tới mức hiện tại (' + pct(s.dd) + ' từ đỉnh). Kể từ phiên đó, VN-Index đi tiếp:</p>' +
        '<table class="nbt-sn-b"><thead><tr><th>Sau</th><th>Số giữa</th><th>Nhịp tăng</th><th>Xấu nhất</th><th>Tốt nhất</th></tr></thead><tbody>' + hang + '</tbody></table>' +
        (gt ? '<p class="nbt-sn-t">Trong 20 phiên kế tiếp, <b>' + gt.tu3 + '/' + tg.n + ' nhịp còn giảm thêm từ 3%</b>, ' + gt.tu5 + '/' + tg.n + ' nhịp từ 5%; số giữa giảm thêm ' + pct(gt.giua) + ', xấu nhất ' + pct(gt.xau) + '.</p>' : '')
        : '<p class="nbt-sn-t">Chưa nhịp nào trong ' + s.n + ' nhịp cũ giảm sâu bằng mức hiện tại (' + pct(s.dd) + ' từ đỉnh), nên không có số so sánh cho các phiên tới.</p>') + '</div></div>' +
      '<p class="nbt-ghi"><b>' + s.n + ' nhịp là ít mẫu.</b> Các nhịp cũ đều đã thành bán tháo nên dải của chúng sâu hơn một đợt giảm thông thường' + (s.co_bt ? '' : '; nhịp hiện tại chưa có phiên bán tháo, tính từ đỉnh 20 phiên gần nhất') + '. Đỉnh của mỗi nhịp là mức đóng cửa cao nhất trong 20 phiên trước phiên bán tháo đầu tiên. Thống kê quá khứ, không phải dự báo, không phải khuyến nghị đầu tư.</p></div>';
  };
  function svgNhipCu(s) {
    var hep = window.innerWidth < 700, W = hep ? 340 : 640, H = hep ? 204 : 264, L = 40, R = 10, T = 10, B = 42, K = s.k || 60, d = s.dai, n = s.duong.length - 1;
    var all = d.p10.concat(d.p90, s.duong).filter(function (x) { return x != null; });
    var lo = Math.floor(Math.min.apply(null, all) * 20) / 20, hi = Math.max(0.05, Math.ceil(Math.max.apply(null, all) * 20) / 20);
    var X = function (k) { return (L + k / K * (W - L - R)).toFixed(1); }, Y = function (v) { return (T + (hi - v) / (hi - lo) * (H - T - B)).toFixed(1); };
    var dg = function (a) { return a.map(function (v, k) { return v == null ? null : X(k) + ',' + Y(v); }).filter(Boolean); }, vung = function (tr, du) { return dg(tr).concat(dg(du).reverse()).join(' '); };
    var luoi = '', truc = '', g, k;
    for (g = hi; g >= lo - 1e-9; g -= 0.05) luoi += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(g) + '" y2="' + Y(g) + '" stroke="currentColor" stroke-opacity="' + (Math.abs(g) < 1e-9 ? '.55' : '.12') + '"/><text x="' + (L - 5) + '" y="' + (+Y(g) + 4) + '" text-anchor="end">' + String(Math.round(g * 100)).replace('-', '−') + '%</text>';
    for (k = 0; k <= K; k += hep ? 20 : 10) truc += '<text x="' + X(k) + '" y="' + (H - 25) + '" text-anchor="' + (k === 0 ? 'start' : k === K ? 'end' : 'middle') + '">' + k + '</text>';
    return '<svg class="nbt-sn-bd" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="VN-Index so với đỉnh theo số phiên: nhịp hiện tại ' + pct(s.dd) + ' sau ' + s.so_phien + ' phiên; số giữa của ' + s.n + ' nhịp cũ ở cùng số phiên ' + pct(d.p50[Math.min(n, K)]) + '">' +
      luoi + truc + '<text x="' + (W - R) + '" y="' + (H - 5) + '" text-anchor="end">số phiên sau đỉnh</text>' +
      '<polygon points="' + vung(d.p90, d.p10) + '" fill="currentColor" fill-opacity=".10"/><polygon points="' + vung(d.p75, d.p25) + '" fill="currentColor" fill-opacity=".16"/>' +
      '<polyline points="' + dg(d.p50).join(' ') + '" fill="none" stroke="currentColor" stroke-opacity=".6" stroke-width="1.5" stroke-dasharray="5 4"/>' +
      '<polyline class="ht" points="' + dg(s.duong).join(' ') + '" fill="none" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/><circle class="ht" cx="' + X(Math.min(n, K)) + '" cy="' + Y(s.duong[n]) + '" r="4"/></svg>';
  }

  // ===== Theo ngành (Hưng 16/12/2026): số mã Mua mới / Bán phiên tới / Đang giữ, chỉ phương pháp chính. Ngành lấy từ loc-co-phieu.json (mọi mã HOSE) =====
  var nganhMa = null, nganhXep = 'tong';
  VE.nganh = function () {
    var el = $('nganh-box'); if (!V) return;
    nganhMa = nganhMa || fetch('assets/data/loc-co-phieu.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) { var i = d.cot.indexOf('nganh'), o = {}; d.ma.forEach(function (x) { o[x[0]] = d.nganh[x[i]] || x[i] || 'Khác'; }); return o; });
    nganhMa.then(function (ng) { giuTieuDiem(function () {
      var T = {}, v = V.chinh, k = nganhXep, tong = function (o) { return o.mua.length + o.giu.length - o.ban.length; };
      var them = function (ma, c, pp) { var n = ng[ma] || 'Khác', o = T[n] = T[n] || { ten: n, mua: [], ban: [], giu: [] }; o[c].push({ ma: ma, pp: pp }); };
      v.mua.forEach(function (o) { if (o.nhan.some(function (n) { return nhomPP(n.pp) !== 2; })) them(o.ma, 'mua', o.nhan[0].pp); });
      v.ban.forEach(function (o) { if (o.md === 0) them(o.ma, 'ban', o.nhan[0].pp); }); v.giu.forEach(function (o) { them(o.ma, 'giu', o.chon.pp); });
      var ds = Object.keys(T).map(function (n) { return T[n]; }).sort(function (a, b) { return (k === 'tong' ? tong(b) - tong(a) : b[k].length - a[k].length) || b.giu.length - a.giu.length || b.mua.length - a.mua.length || a.ten.localeCompare(b.ten, 'vi'); });
      if (!ds.length) { el.innerHTML = sub('Chưa có mã nào đang mua, bán hay giữ.'); return; }
      var COT = { mua: 'Mua mới', giu: 'Đang giữ', ban: 'Bán', tong: 'Ròng' }, soN = function (a, c) { return '<td class="r">' + (a.length ? '<b class="' + c + '">' + a.length + '</b>' : '<span class="kh">0</span>') + '</td>'; };
      el.innerHTML = '<div class="th-cuon th-ng"><table class="rt"><thead><tr><th>Ngành</th>' + Object.keys(COT).map(function (c) { return '<th class="r"><button type="button" data-sx="' + c + '" aria-pressed="' + (k === c) + '">' + COT[c] + (k === c ? ' ↓' : '') + '</button></th>'; }).join('') + '<th class="an-hep">Mã</th></tr></thead><tbody>' +
        ds.map(function (x) {
          var r = tong(x);
          return '<tr><td><b>' + esc(x.ten) + '</b><small class="chi-hep">' + esc(duyNhat(x.mua.concat(x.giu, x.ban).map(function (m) { return m.ma; })).join(' · ')) + '</small></td>' + soN(x.mua, 'tang') + soN(x.giu, '') + soN(x.ban, 'giam') + '<td class="r"><b class="' + (r ? lopSo(r) : '') + '">' + (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r) + '</b></td>' +
            '<td class="an-hep ma">' + ['mua', 'giu', 'ban'].map(function (c) { return x[c].map(function (m) { return '<button type="button" class="' + c + '" data-ma="' + esc(m.ma) + '" data-pp="' + esc(m.pp) + '" title="' + COT[c] + '">' + esc(m.ma) + '</button>'; }).join(''); }).join('') + '</td></tr>'; }).join('') +
        '</tbody></table></div>' + sub('Ròng = Mua mới + Đang giữ − Bán. Không tính phương pháp chạy thử.');
    }); }).catch(function () { nganhMa = null; el.innerHTML = sub('Không tải được danh sách ngành.'); });
  };

  // ===== Hiệu quả: bốn khung Phương pháp, Vị thế, Báo trong phiên, Backtest. Bộ lọc "Chỉ 99 mã theo dõi" và phương pháp lưu trên trình duyệt =====
  var LOC = (function () { try { return JSON.parse(localStorage.getItem('itcc_vithe')) || {}; } catch (e) { return {}; } })(), hqNhom = 0, hqMo = null, vtHet = false, GON_VT = 15;
  function trong99() { return LOC.td !== false; }
  function datLoc(k, v) { LOC[k] = v; try { localStorage.setItem('itcc_vithe', JSON.stringify({ pp: LOC.pp, td: LOC.td })); } catch (e) {} ve('vi-the'); ve('hieu-qua'); }
  function o99(id) { return '<label><input type="checkbox" id="' + id + '" data-99' + (trong99() ? ' checked' : '') + '> Chỉ 99 mã theo dõi</label>'; }
  var hoiBT = null;
  function napBacktest() {   // backtest và chuỗi thua: dùng ở ô luật, Phương pháp, Backtest
    return hoiBT || (hoiBT = Promise.all([
      lay('backtest?select=ten,ket_qua').then(function (a) { D.btGoc = a; D.bt = tomBT(a.filter(function (b) { return !boBT(b); })); }, function () { D.btGoc = false; }),
      lay('backtest_ma?select=phuong_phap,chuoi_thua,so_lenh&ma=eq.TAT_CA').then(function (a) { a.forEach(function (r) { D.ct[r.phuong_phap] = r; }); }, function () {})
    ]).then(function () { ve('hieu-qua'); ve('backtest'); }));
  }
  NAP['hieu-qua'] = function () {
    napBacktest();
    var cot = 'ma,phuong_phap,ngay_mua,ngay_ban,gia_von,gia_ban,lai,ly_do,so_phien';
    lay('lenh_dong?select=' + cot + ',ty_trong,theo_doi&order=ngay_ban.desc&limit=5000').then(function (a) { D.lenh = a.filter(conDung); ve('hieu-qua'); }, function () { $('ls-box').innerHTML = LOI_TAI; });
    // Sổ lệnh thật (chỉ ghi thêm): lệnh có cả mua lẫn bán được ghi đúng phiên. lenh_dong = mô phỏng lại theo luật hôm nay
    lay('lenh_that?select=' + cot + ',theo_doi&ngay_ban=not.is.null&order=ngay_ban.desc&limit=5000').then(function (a) { D.that = a.filter(conDung); ve('hieu-qua'); }, function () { D.that = null; ve('hieu-qua'); });
  };
  NAP.backtest = function () { napBacktest(); ve('backtest'); };
  NAP['trong-phien'] = function () {
    lay('tin_hieu?select=*&order=ngay.desc,ma.asc&limit=200').then(function (th) {
      var tag = { MUA: '<span class="tag pos">Mua</span>', BAN: '<span class="tag neg">Bán</span>', THEO_DOI: '<span class="tag mid">Theo dõi</span>' }, lop = { UP: 'Uptrend', SIDE2: 'Sideway' };
      $('th-bot').innerHTML = th && th.length ? '<details><summary>Tín hiệu Bot 3 lớp gần đây <small>' + th.length + ' tín hiệu, mới nhất ' + ngayVN(th[0].ngay) + '</small></summary><div class="th-cuon"><table class="rt"><thead><tr><th>Ngày</th><th>Mã</th><th>Tín hiệu</th><th>Lớp</th><th class="r">Giá</th><th>Ghi chú</th></tr></thead><tbody>' +
        th.map(function (s) { return '<tr tabindex="0" data-ma="' + esc(s.ma) + '" data-pp="' + (s.lop === 'SIDE2' ? 'SW' : 'BOT') + '"><td>' + ngayVN(s.ngay) + '</td><td><b>' + esc(s.ma) + '</b></td><td>' + (tag[s.hanh_dong] || esc(s.hanh_dong)) + '</td><td>' + (lop[s.lop] || esc(s.lop)) + '</td><td class="r">' + fmt(s.gia) + '</td><td class="dai">' + esc(s.ghi_chu || '') + '</td></tr>'; }).join('') + '</tbody></table></div></details>' : '';
    }).catch(function () {});
  };

  // ---- Báo trong phiên. Từ 14:00 (Hưng 10/12/2026): đủ điều kiện là mua chính thức ở giá lúc báo; đóng cửa không còn đủ điều kiện thì vẫn đã mua (ghi chú)
  VE['trong-phien'] = function () {
    var a = D.cb, el = $('tp-box'); if (!a) return;
    if (D.cbLoi) { el.innerHTML = LOI_TAI; return; }
    if (!a.length) { el.innerHTML = sub('Chưa có tín hiệu nào được báo trong phiên.'); return; }
    var kq = function (x) {
      return laXN(x.phuong_phap, x.gio) ? '<span class="tag pos">Mua (xác nhận ' + esc(String(x.gio).slice(0, 5)) + ')</span>' + (x.xac_nhan === false ? ' <span class="tag mid">Đóng cửa không còn đủ điều kiện</span>' : '') :
        x.xac_nhan === true ? '<span class="tag pos">Đã xác nhận</span>' : x.xac_nhan === false ? '<span class="tag neg">Không giữ được tới đóng cửa</span>' : '<span class="tag mid">Tạm tính</span>'; };
    // phần mới của tin báo (mức cắt lỗ, chốt lời, lý do), bỏ đoạn lặp lại kết quả và tên phương pháp
    var ghiCB = function (x) { var p = PPM[x.phuong_phap] || {}; return esc(String(x.noi_dung || '').split(' · ').filter(function (y) { return !/^(Mua|Bán)( |$)/.test(y) && [p.ma, p.ten, p.mo].indexOf(y) < 0; }).join(' · ')); };
    var bang = function (ds) { return '<div class="th-cuon"><table class="rt tp-b"><thead><tr><th>Giờ báo</th><th>Mã</th><th>Kết quả</th><th class="an-hep">Phương pháp</th><th class="r an-hep">Giá lúc báo</th><th class="an-hep">Ghi chú</th></tr></thead><tbody>' +
      ds.map(function (x) { return '<tr tabindex="0" data-ma="' + esc(x.ma) + '" data-pp="' + esc(x.phuong_phap) + '"><td>' + esc(x.gio || '') + '</td><td><b>' + esc(x.ma) + '</b></td><td>' + kq(x) + '<small class="chi-hep">' + esc(tenPP(x.phuong_phap)) + ' · giá ' + fmt(x.gia) + (ghiCB(x) ? '<br>' + ghiCB(x) : '') + '</small></td><td class="an-hep">' + esc(tenPP(x.phuong_phap)) + '</td><td class="r an-hep">' + fmt(x.gia) + '</td><td class="dai an-hep">' + (ghiCB(x) || '—') + '</td></tr>'; }).join('') + '</tbody></table></div>'; };
    var ngays = duyNhat(a.map(function (x) { return x.ngay; })).slice(0, 5), cua = function (d) { return a.filter(function (x) { return x.ngay === d; }); }, hn = cua(ngays[0]);
    el.innerHTML = sub('Phiên ' + ngayVN(ngays[0]) + ': ' + hn.length + ' mã đã báo Telegram' + (hn.some(function (x) { return x.xac_nhan == null; }) ? '.' : ', đã đối chiếu giá đóng cửa.')) + bang(hn) +
      ngays.slice(1).map(function (d) { var ds = cua(d), ok = ds.filter(function (x) { return x.xac_nhan === true; }).length; return '<details><summary>Phiên ' + ngayVN(d) + ' <small>' + ds.length + ' mã · giữ được ' + ok + '/' + ds.length + '</small></summary>' + bang(ds) + '</details>'; }).join('');
  };

  // ---- Backtest từng bước
  function ppBT(b) { return /tham khảo|không dùng/i.test(b.ten) ? null : PP.filter(function (p) { return p.nhom < 2 && p.bt.test(b.ten); })[0]; }
  function dungBT(b) { var p = ppBT(b); return !!p && PP_AN.indexOf(p.ma) >= 0; }   // phương pháp đã dừng
  function boBT(b) { return /không dùng/i.test(b.ten) || dungBT(b); }
  function tenBT(b) {   // vai trò theo bảng PP ở đầu file, không theo chữ trong tên dòng (tên ghi lúc chạy backtest)
    var p = ppBT(b), t = b.ten.replace(/\s*[—–-]?\s*\(?đã thử, không dùng\)?/i, ''), goc = t.replace(/\s*\(đang chạy thử\)/i, '');
    return !p ? t : dungBT(b) ? goc + ' (đã dừng)' : p.nhom === 1 ? goc + ' (đang chạy thử)' : goc;
  }
  function dongChay(d) { return d.filter(function (x) { return /đang chạy/i.test(x.ten); })[0] || d[d.length - 1]; }
  function tomBT(bt) {   // số đang chạy của từng phương pháp, để đặt cạnh lệnh thực tế
    var o = {};
    bt.forEach(function (b) {
      var d = (b.ket_qua || {}).dong || [];
      if (PPM.MA.bt.test(b.ten)) { o.MA = d.filter(function (x) { return /đang dùng/i.test(x.ten); })[0] || d[d.length - 1]; return; }   // tham khảo MA: không có lệnh thực tế
      if (/tham khảo/i.test(b.ten)) { d.forEach(function (x) { PP.forEach(function (p) { if (p.nhom === 2 && p.ma !== 'MA' && p.bt.test(x.ten)) o[p.ma] = x; }); }); return; }
      var p = PP.filter(function (x) { return x.nhom < 2 && x.bt.test(b.ten); })[0], dg = dongChay(d); if (!p) return;
      o[p.ma] = dg && b.ket_qua.xh ? Object.assign({}, dg, { xh: b.ket_qua.xh }) : dg;   // xh: hạng và đề xuất do máy nhà tính mỗi tối
    });
    return o;
  }
  VE.backtest = function () {
    var el = $('bt-box'), bt = D.btGoc; if (bt === undefined) return;
    if (!bt) { el.innerHTML = LOI_TAI; return; }
    if (!bt.length) { el.innerHTML = sub('Chưa có kết quả backtest.'); return; }
    var phu = function (b) { return /tham khảo/i.test(b.ten) ? 2 : (ppBT(b) || { nhom: 0 }).nhom; }, thu = bt.filter(boBT), dung = bt.filter(function (b) { return !boBT(b); }).sort(function (a, b) { return phu(a) - phu(b); });
    var veBT = function (b) {
      var k = b.ket_qua || {}, d = k.dong || [], c = dongChay(d);
      return '<details><summary>' + esc(tenBT(b)) + (c ? ' <small>' + fmt(c.so_lenh) + ' lệnh · thắng ' + Math.round(c.thang * 100) + '% · lãi TB ' + pct(c.lai_tb) + '/lệnh</small>' : '') + '</summary><div class="th-cuon"><table class="rt"><thead><tr><th>Nhóm lệnh</th><th class="r">Số lệnh</th><th class="r">Thắng</th><th class="r">Lãi TB/lệnh</th></tr></thead><tbody>' +
        d.map(function (x) { return '<tr' + (x === c ? ' class="dang"' : '') + '><td class="dai">' + esc(x.ten) + '</td><td class="r">' + fmt(x.so_lenh) + '</td><td class="r">' + Math.round(x.thang * 100) + '%</td><td class="r">' + pct(x.lai_tb) + '</td></tr>'; }).join('') + '</tbody></table></div>' + (k.ghi_chu ? sub(esc(k.ghi_chu)) : '') + '</details>'; };
    el.innerHTML = sub('Kết quả kiểm tra luật trên dữ liệu quá khứ, đã trừ phí. Bấm một dòng để xem từng bước.') + '<div class="th-ds">' + dung.map(veBT).join('') +
      (thu.length ? '<details class="bt-thu"><summary>Đã dừng hoặc đã thử, không dùng <small>' + thu.length + ' cách</small></summary><div class="th-ds">' + thu.map(veBT).join('') + '</div></details>' : '') + '</div>';
  };

  // ---- Vị thế đang giữ của mọi phương pháp (kich_ban.them.vt)
  var TEN_TT_VT = { DANG_GIU: 'Đang giữ', MUA_GIA_TANG: 'Mua gia tăng', BAN: 'Bán phiên tới', BAN_SOM: 'Đang giữ', BAN_MOT_PHAN: 'Bán bớt' };
  VE['vi-the'] = function () {
    if (!D.kb) return;
    var mo = D.kb.filter(function (r) { return r.vt && (!trong99() || r.vt.td); }).map(function (r) {
      var x = giaPhien(r.ma, r.ngay), g = x ? x.gia : +r.gia, cat = r.cat_loi1 && g ? g / r.cat_loi1 - 1 : null;
      return { r: r, v: r.vt, x: x, g: g, lai: x && +r.vt.gia_von ? g / r.vt.gia_von - 1 : r.vt.lai, cat: cat, md: mucDo(r.trang_thai, cat) }; });
    var dt = {}; mo.forEach(function (o) { dt[o.r.ma] = (dt[o.r.ma] || 0) + 1; });   // đồng thuận: số phương pháp cùng giữ mã
    var dsPP = duyNhat(mo.map(function (o) { return o.r.phuong_phap; })).sort(function (a, b) { return thuTu(a) - thuTu(b); }), pp = dsPP.indexOf(LOC.pp) >= 0 ? LOC.pp : 'ALL';
    var nut = function (k, ten, a) { var l = a.map(function (o) { return o.lai; }), t = tb(l); return '<button type="button" data-vtpp="' + k + '" aria-pressed="' + (pp === k) + '" title="' + a.length + ' vị thế, đang lãi ' + l.filter(function (x) { return x > 0; }).length + '/' + a.length + ', lãi/lỗ trung bình ' + pct(t) + '">' + ten + ' ' + a.length + (t == null ? '' : ' ' + so(t)) + '</button>'; };
    var hang = $('vt-loc').firstChild, cuon = hang ? hang.scrollLeft : 0;
    $('vt-loc').innerHTML = '<div class="th-loc-n" role="group" aria-label="Lọc theo phương pháp">' + nut('ALL', 'Tất cả', mo) + dsPP.map(function (k) { return nut(k, esc(tenPP(k)), mo.filter(function (o) { return o.r.phuong_phap === k; })); }).join('') + '</div>' + o99('vt-td');
    $('vt-loc').firstChild.scrollLeft = cuon;   // điện thoại: hàng nút cuộn ngang, giữ chỗ sau khi bấm
    var ds = mo.filter(function (o) { return pp === 'ALL' || o.r.phuong_phap === pp; }).sort(function (a, b) { return dt[b.r.ma] - dt[a.r.ma] || a.r.ma.localeCompare(b.r.ma) || thuTu(a.r.phuong_phap) - thuTu(b.r.phuong_phap); });
    var het = vtHet || ds.length <= GON_VT + 3, gio = ds.reduce(function (m, o) { return o.x && o.x.gio > m ? o.x.gio : m; }, '');
    $('vt-box').innerHTML = !ds.length ? sub('Không có vị thế.') : '<div class="th-cuon"><table class="rt vt-b"><thead><tr><th>Mã</th><th>Phương pháp</th><th class="an-hep an-vua">Trạng thái</th><th class="r an-hep an-vua" title="Số phương pháp cùng đang giữ mã này">Đồng thuận</th><th class="r an-hep">Ngày mua</th><th class="r an-hep an-vua">Số phiên</th><th class="r an-hep an-vua">Tỷ trọng</th><th class="r an-hep">Giá vốn</th><th class="r an-hep">Giá hiện tại</th><th class="r">Lãi/lỗ</th><th class="r an-hep">Tới cắt lỗ</th></tr></thead><tbody>' +
      (het ? ds : ds.slice(0, GON_VT)).map(function (o) {
        var r = o.r, lb = r.trang_thai === 'BAN' && r.lb && r.lb.ten, nhan = [['neg', 'Cần xử lý'], ['mid', 'Sát cắt lỗ'], ['mid', 'Dưới MA20']][o.md];
        var tag = nhan ? ' <span class="tag ' + nhan[0] + '">' + nhan[1] + '</span>' : '', tt = lb ? esc(lb) + ' · bán phiên tới' : esc(TEN_TT_VT[r.trang_thai] || r.trang_thai), gia = fmt(o.g) + (o.x ? '*' : ''), ty = esc(o.v.ty_trong || ''), sp = o.v.so_phien != null ? o.v.so_phien : '';
        return '<tr tabindex="0" data-ma="' + esc(r.ma) + '" data-pp="' + esc(r.phuong_phap) + '"><td><b>' + esc(r.ma) + '</b>' + '</td><td>' + esc(tenPP(r.phuong_phap)) + '<span class="chi-hep chi-vua">' + tag + '</span><small class="chi-hep">' + (lb ? tt + '<br>' : '') + 'Mua ' + ngan(o.v.ngay_mua) + (String(o.v.ngay_mua).slice(0, 4) !== r.ngay.slice(0, 4) ? '/' + o.v.ngay_mua.slice(0, 4) : '') + (sp !== '' ? ' · ' + sp + ' phiên' : '') + '<br>Vốn ' + fmt(o.v.gia_von) + ' · giá ' + gia + '<br>Đồng thuận ' + dt[r.ma] + (ty && ty !== '100%' ? ' · tỷ trọng ' + ty : '') + '</small></td>' +
          '<td class="an-hep an-vua">' + tt + tag + '</td><td class="r an-hep an-vua">' + dt[r.ma] + '</td><td class="r an-hep">' + ngayVN(o.v.ngay_mua) + '</td><td class="r an-hep an-vua">' + sp + '</td><td class="r an-hep an-vua">' + ty + '</td><td class="r an-hep">' + fmt(o.v.gia_von) + '</td><td class="r an-hep">' + gia + '</td><td class="r">' + so(o.lai) + '<small class="chi-hep">cắt lỗ ' + pct(o.cat) + '</small></td><td class="r an-hep">' + pct(o.cat) + '</td></tr>'; }).join('') +
      '</tbody></table></div>' + (het ? '' : '<button type="button" class="th-nut" id="vt-het">Xem tất cả ' + ds.length + ' vị thế</button>') + (gio ? sub('* Giá trong phiên, tạm tính lúc ' + gio + '. Số chốt phiên cập nhật buổi tối.') : '');
  };

  // ---- Phương pháp: mỗi phương pháp một dòng, backtest cạnh mô phỏng lại và lệnh thật; bấm dòng mở danh sách lệnh.
  // Xếp hạng (dac-ta/tin-hieu-xep-hang-pp.md): web chỉ đọc hạng, nhãn và câu lý do máy nhà đã tính
  var IT = 10, SO_TU = '2026-12-23', DX = { GIU: ['Giữ', 'xam'], LEN: ['Xét lên hạng', 'pos'], XUONG: ['Xét xuống hạng', 'mid'], DUNG: ['Xét dừng', 'neg'] };
  function nhanDX(x) { var d = x && DX[x.de_xuat]; return d ? '<span class="tag ' + d[1] + '" title="' + esc(x.ly_do || '') + '">' + d[0] + '</span>' : ''; }
  function conHan(x) { var h = new Date(); return x && x.han ? Math.round((Date.parse(x.han) - Date.UTC(h.getFullYear(), h.getMonth(), h.getDate())) / 864e5) : null; }
  function tomLenh(a) { var l = a.map(function (r) { return r.lai; }); return { n: l.length, thang: l.length ? l.filter(function (x) { return x > 0; }).length / l.length : 0, lai: tb(l) }; }
  function baO(n, thang, lai, lop) { var c = '<td class="r' + (lop || '') + (n ? '' : ' rong') + '">'; return n ? c + fmt(n) + '</td>' + c + Math.round(thang * 100) + '%</td>' + c + so(lai) + '</td>' : c + '—</td>' + c + '—</td>' + c + '—</td>'; }
  function oThat(a) {   // luôn kèm số lệnh; dưới IT lệnh in nhạt, không tô xanh đỏ; đếm riêng lệnh đóng vì đổi luật / ra khỏi phạm vi
    if (D.that === undefined) return '<td class="nhat">Đang tải…</td>';
    if (D.that === null) return '<td class="nhat">Không tải được</td>';
    if (!a.length) return '<td class="nhat">Chưa có lệnh thật</td>';
    var t = tomLenh(a), it = t.n < IT, dl = a.filter(function (r) { return /^Đổi luật/.test(r.ly_do || ''); }).length, pv = a.filter(function (r) { return /^Ra khỏi phạm vi/.test(r.ly_do || ''); }).length;
    var phu = [dl ? dl + ' lệnh đóng vì đổi luật' : '', pv ? pv + ' lệnh ra khỏi phạm vi' : ''].filter(Boolean).join(', ');
    return '<td' + (it ? ' class="nhat"' : '') + '>' + fmt(t.n) + ' lệnh · thắng ' + Math.round(t.thang * 100) + '% · ' + (it ? '<span>' + pct(t.lai) + '/lệnh</span> <span class="tag mid">ít lệnh</span>' : '<span class="' + lopSo(t.lai) + '">' + pct(t.lai) + '/lệnh</span>') + (phu ? '<small>trong đó ' + phu + '</small>' : '') + '</td>';
  }
  function o6Thang(x) {
    if (!x) return '<td></td>';
    if (x.n6 < IT) return '<td class="nhat">' + (x.n6 ? 'ít lệnh (' + x.n6 + ')' : 'Không có lệnh') + '</td>';
    return '<td>' + fmt(x.n6) + ' lệnh · thắng ' + Math.round(x.thang6 * 100) + '% · <span class="' + lopSo(x.lai6) + '">' + pct(x.lai6) + '/lệnh</span></td>';
  }
  function bangLenh(a, rong) {
    return '<div class="th-cuon"><table class="rt"><thead><tr><th>Mã</th><th>Ngày mua</th><th>Ngày bán</th><th class="r">Giá vốn</th><th class="r">Giá bán</th><th class="r">Lãi/lỗ</th><th class="r">Số phiên</th><th>Lý do bán</th></tr></thead><tbody>' +
      (a.length ? a.slice(0, 100).map(function (r) { var ly = esc(r.ly_do || ''); return '<tr tabindex="0" data-ma="' + esc(r.ma) + '" data-pp="' + esc(r.phuong_phap) + '"><td><b>' + esc(r.ma) + '</b></td><td>' + ngayVN(r.ngay_mua) + '</td><td>' + ngayVN(r.ngay_ban) + '</td><td class="r">' + fmt(r.gia_von) + '</td><td class="r">' + fmt(r.gia_ban) + '</td><td class="r">' + so(r.lai) + '</td><td class="r">' + (r.so_phien != null ? r.so_phien : '') + '</td><td class="dai">' + (/^(Đổi luật|Ra khỏi phạm vi)/.test(r.ly_do || '') ? '<span class="tag mid">' + ly + '</span>' : ly) + '</td></tr>'; }).join('') : '<tr><td colspan="8" class="nhat">' + rong + '</td></tr>') +
      '</tbody></table></div>' + (a.length > 100 ? sub('100 lệnh gần nhất trong ' + a.length + ' lệnh.') : '');
  }
  VE['hieu-qua'] = function () {
    if (!D.lenh) return;
    var loc = function (r) { return !trong99() || r.theo_doi; }, dong = D.lenh.filter(loc), that = (D.that || []).filter(loc), xh = function (k) { return (D.bt[k] || {}).xh; }, hang = function (k) { return (xh(k) || {}).hang || 99; };
    var moi = duyNhat(dong.map(function (r) { return r.phuong_phap; }).concat(Object.keys(D.bt))).filter(function (k) { return D.bt[k] || dong.length; }).sort(function (a, b) { return hang(a) - hang(b) || thuTu(a) - thuTu(b); });
    var pps = moi.filter(function (k) { return hqNhom === 'ALL' || nhomPP(k) === hqNhom; });
    var dem = function (f) { return moi.filter(function (k) { return xh(k) && f(xh(k)); }).length; };   // câu tổng đếm mọi phương pháp, không theo nhóm đang lọc
    var tt = [['XUONG', 'xét xuống hạng'], ['LEN', 'xét lên hạng'], ['DUNG', 'xét dừng']].map(function (c) { return [dem(function (x) { return x.de_xuat === c[0]; }), c[1]]; }).concat([[dem(function (x) { return conHan(x) != null && conHan(x) < 0; }), 'quá hạn thử']]).filter(function (c) { return c[0]; });
    var tuMP = dong.reduce(function (m, r) { return r.ngay_mua < m ? r.ngay_mua : m; }, '9'), hoi = function (c) { return '<small>' + c + '</small>'; };
    var h = '<div class="th-loc" role="group" aria-label="Lọc nhóm phương pháp">' + [0, 1, 2, 'ALL'].map(function (n) { return '<button type="button" data-hqn="' + n + '" aria-pressed="' + (hqNhom === n) + '">' + (n === 'ALL' ? 'Tất cả' : TEN_NHOM[n]) + ' ' + (n === 'ALL' ? moi : moi.filter(function (k) { return nhomPP(k) === n; })).length + '</button>'; }).join('') + o99('hq-td') + '</div>' +
      (tt.length ? '<p class="hq-tom">' + tt.map(function (c, i) { return c[0] + (i ? ' ' : ' phương pháp ') + c[1]; }).join(' · ') + '</p>' : '') +
      '<div class="th-cuon"><table class="rt th-hq"><thead><tr><th rowspan="2">Phương pháp</th><th colspan="3" class="nhom hq-bt">Backtest' + hoi('Luật hôm nay chạy trên nhiều năm thì ra sao?') + '</th><th colspan="3" class="nhom">Mô phỏng' + (tuMP < '9' ? ' từ ' + tuMP.slice(5, 7) + '/' + tuMP.slice(0, 4) : ' lại') + hoi('Luật hôm nay áp cho giai đoạn gần đây thì ra sao?') + '</th><th rowspan="2">Thực tế' + hoi('Tín hiệu đã phát thật, làm theo thì lãi lỗ thế nào?') + '</th><th rowspan="2">6 tháng gần nhất' + hoi('Gần đây có còn hiệu quả không?') + '</th></tr><tr><th class="r hq-bt">Số lệnh</th><th class="r hq-bt">Thắng</th><th class="r hq-bt">Lãi TB</th><th class="r">Số lệnh</th><th class="r">Thắng</th><th class="r">Lãi TB</th></tr></thead><tbody>' +
      (pps.length ? pps.map(function (k) {
        var cua = function (r) { return r.phuong_phap === k; }, b = D.bt[k] || {}, a = dong.filter(cua), t = tomLenh(a), at = that.filter(cua), x = xh(k), mo = hqMo === k, n = conHan(x), ct = D.ct[k];
        var phu = [n == null ? '' : n < 0 ? '<span class="cam">Quá hạn ' + (-n) + ' ngày</span>' : 'Thử từ ' + ngayVN(x.thu_tu) + ' · còn ' + n + ' ngày', ct && ct.chuoi_thua != null ? '<span title="Thua liên tiếp dài nhất">Thua liên tiếp ' + ct.chuoi_thua + '</span>' : ''].filter(Boolean).join(' · ');
        return '<tr class="hq-dong" tabindex="0" data-hq="' + esc(k) + '" aria-expanded="' + mo + '"><td><b class="hq-ten">' + (mo ? '▾ ' : '▸ ') + (x && x.hang ? x.hang + '. ' : '') + esc(tenPP(k)) + '</b>' + (x ? ' <span class="hq-nhan">' + nhanDX(x) + '</span>' : '') + (phu ? '<small>' + phu + '</small>' : '') + '</td>' + baO(b.so_lenh, b.thang, b.lai_tb, ' hq-bt') + baO(t.n, t.thang, t.lai) + oThat(at) + o6Thang(x) + '</tr>' +
          (mo ? '<tr class="hq-mo"><td colspan="9">' + (x ? '<p>' + nhanDX(x) + ' ' + esc(x.ly_do || '') + '</p>' : '') + '<p><b>Lệnh thật</b> (' + at.length + ' lệnh, đếm từ ' + ngayVN(SO_TU) + ')</p>' + bangLenh(at, 'Chưa có lệnh thật đã đóng.') + '<p><b>Mô phỏng lại</b> (' + a.length + ' lệnh, theo luật hôm nay)</p>' + bangLenh(a, 'Chưa có lệnh đã đóng.') + '</td></tr>' : ''); }).join('') : '<tr><td colspan="9" class="nhat">Nhóm này chưa có phương pháp nào có số.</td></tr>') + '</tbody></table></div>';
    h += '<details><summary>Cách đọc bảng</summary><p class="sub">Mô phỏng lại và Thực tế chưa trừ phí, backtest đã trừ phí. Lệnh thật đếm từ ' + ngayVN(SO_TU) + ' (ngày bắt đầu ghi sổ), không tính lại khi đổi luật. Mô phỏng lại được tính lại mỗi tối theo luật hôm nay. Dưới ' + IT + ' lệnh thật: chưa đủ để kết luận. Hạng, 6 tháng gần nhất và Đề xuất do máy tính mỗi tối trên mọi mã, không theo ô lọc; phương pháp chưa đủ ' + IT + ' lệnh thật thì tính theo lệnh mô phỏng lại. Thua liên tiếp: số lệnh thua liền nhau dài nhất trong backtest. Máy chỉ đề xuất, không tự đổi vai trò.</p></details>' + theoThang(dong, pps);
    $('ls-box').innerHTML = h;
  };
  function theoThang(dong, pps) {
    var T = {}, cot = pps.filter(function (k) { return dong.some(function (r) { return r.phuong_phap === k; }); }); if (!cot.length) return '';
    dong.forEach(function (r) { var k = r.ngay_ban.slice(0, 7); T[k] = T[k] || {}; (T[k][r.phuong_phap] = T[k][r.phuong_phap] || []).push(r); });
    return '<details><summary>Lệnh đã đóng theo tháng <small>mô phỏng lại, 12 tháng gần nhất</small></summary><div class="th-cuon"><table class="rt"><thead><tr><th>Tháng</th>' + cot.map(function (k) { return '<th class="r">' + esc(tenPP(k)) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      Object.keys(T).sort().reverse().slice(0, 12).map(function (k) { return '<tr><td>' + k.slice(5) + '/' + k.slice(0, 4) + '</td>' + cot.map(function (p) { var a = T[k][p], t = a && tomLenh(a); return '<td class="r">' + (t ? t.n + ' lệnh · ' + Math.round(t.thang * 100) + '% thắng · ' + so(t.lai) : '—') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></details>';
  }
  function suKienBang() {   // nút lọc, ô chọn, dòng mở rộng của các khung trên
    var moHQ = function (tr) { var k = tr.getAttribute('data-hq'); hqMo = hqMo === k ? null : k; VE['hieu-qua'](); var n = document.querySelector('tr[data-hq="' + k + '"]'); if (n) n.focus({ preventScroll: true }); };
    khungEl.addEventListener('click', function (e) {
      var t = e.target, x;
      if ((x = t.closest('[data-l]')) && x.tagName === 'BUTTON') { sapLoc = x.getAttribute('data-l'); ve('sap'); }
      else if ((x = t.closest('[data-sx]'))) { nganhXep = x.getAttribute('data-sx'); ve('nganh'); }
      else if ((x = t.closest('[data-vtpp]'))) datLoc('pp', x.getAttribute('data-vtpp'));
      else if ((x = t.closest('[data-hqn]'))) { hqNhom = x.getAttribute('data-hqn') === 'ALL' ? 'ALL' : +x.getAttribute('data-hqn'); ve('hieu-qua'); }
      else if (t.closest('#vt-het')) { vtHet = true; ve('vi-the'); }
      else if ((x = t.closest('tr[data-hq]'))) moHQ(x);
    });
    khungEl.addEventListener('change', function (e) { if (e.target.hasAttribute('data-99')) datLoc('td', e.target.checked); });
    khungEl.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('tr[data-hq]')) { e.preventDefault(); moHQ(e.target); } });
    $('soi-ma').addEventListener('input', function () { soiTay = true; });
    $('soi-form').addEventListener('submit', function (e) { e.preventDefault(); soiTay = true; soiMa($('soi-ma').value.trim().toUpperCase(), soGV($('soi-gv').value)); });
  }

  window.ITCC_TIN_HIEU = function (tt) {
    box = $('tin-hieu'); if (!box) return;
    if (!tt || tt.role !== 'admin') { box.innerHTML = '<p>Trang này chỉ dành cho quản trị viên. <a href="dang-nhap.html?ve=tin-hieu.html">Đăng nhập</a></p>'; return; }
    tokenDau = tt.p.access_token;
    window.ITCC_VE_VIEC = function () { tinh(); ve('sap'); };   // auth.js gọi khi có khóa tín hiệu mới
    dungKhung(); dieuHuong(); suKienBang(); chuGiaiPP(); oTimMa();
    xem(khoaDC(), 'de');
    napDau(); napBieuDo();   // thư viện biểu đồ tải song song với dữ liệu
  };
})();
