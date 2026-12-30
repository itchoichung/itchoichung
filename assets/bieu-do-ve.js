/* itchoichung — Khối Biểu đồ giá trang hồ sơ mã (build/chartblock.html, #bd-goc[data-nhung]): nến D/W/M, chỉ báo Fx,
   công cụ vẽ (cột 5 nút trên máy tính, nút Vẽ trên điện thoại), bảng Đối tượng, gõ mã đổi trang. Đặc tả: dac-ta/ho-so-ma.md mục 7b, 7c; dac-ta/bieu-do-ve.md (phần lưu hình).
   Trang riêng bieu-do.html đã bỏ 13/12/2026 (Hưng), nên file này chỉ chạy trên trang mã.
   Nến ngày từ assets/data/<mã>.json. Hình vẽ neo theo (ngày, giá) nên đổi khung nhìn vẫn đúng chỗ.
   Lưu theo tài khoản ở bảng Supabase hinh_ve (chỉ admin). Phiên đăng nhập lấy qua window.ITCC_PHIEN của auth.js.
   Thư viện Lightweight Charts 5 (dac-ta/bieu-do-tradingview.md, 18/12/2026): RSI/MACD ở khung (pane) riêng; nến cũ hơn 2 năm
   ở assets/data/lich-su/<mã>.json, chỉ nạp khi bấm 1W/1M hoặc kéo tới mép trái (napLichSu). */
(function () {
  'use strict';
  if (!window.LightweightCharts) { // trang mã nạp thư viện biểu đồ bất đồng bộ (không chặn dựng phần còn lại của trang)
    var s0 = document.createElement('script'); s0.src = 'assets/vendor/lightweight-charts-5.4.0.js';
    s0.onload = chay; s0.onerror = function () { var g = document.getElementById('bd-goc'); if (g && g.dataset.nhung) g.style.display = 'none'; };
    document.head.appendChild(s0);
  } else chay();
  function chay() {
  var URL_SB = 'https://jbsvjwcjbeoeqzdzrlbt.supabase.co';
  var KEY = 'sb_publishable_lWtx4QgQ4d80zVLt2K7XsA_-nDLBUzc'; // khóa công khai (giống auth.js); dữ liệu được bảo vệ bằng RLS
  var SVGNS = 'http://www.w3.org/2000/svg';
  var MAU = ['#D71920', '#1565C0', '#0B7A35', '#E08A00', '#7B1FA2', '#111111'];
  var FIB = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
  var CONG_CU = {
    tro: { ten: 'Con trỏ', diem: 0 },
    xu_huong: { ten: 'Đường xu hướng', diem: 2 },
    ngang: { ten: 'Đường ngang', diem: 1 },
    tia: { ten: 'Tia', diem: 2 },
    chu_nhat: { ten: 'Hình chữ nhật', diem: 2 },
    fibo: { ten: 'Fibonacci thoái lui', diem: 2 },
    chu: { ten: 'Chữ ghi chú', diem: 1 },
    do: { ten: 'Đo khoảng giá', diem: 2 },
    tron: { ten: 'Vòng tròn', diem: 2 },
    duong_dan: { ten: 'Đường dẫn', diem: -1 }
  };
  var nf = new Intl.NumberFormat('vi-VN');
  var SVG_I = function (d) { return '<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>'; };
  var THUNG_RAC = 'M4 6h12M8 6V4h4v2M6 6l1 11h6l1-11';
  var $ = function (id) { return document.getElementById(id); };

  var vung = $('bd-vung'), khung = $('bd-khung'), svg = $('bd-ve'), trangThai = $('bd-trang-thai');
  if (!vung || !window.LightweightCharts) return;
  var goc = $('bd-goc'), NHUNG = !!(goc && goc.dataset.nhung); // chỉ chạy trong khối biểu đồ trang hồ sơ mã
  if (!NHUNG) return;
  if (NHUNG) { delete CONG_CU.ngang; delete CONG_CU.tia; MAU = ['#F23645', '#FF9800', '#FFD600', '#22AB94', '#2962FF', '#9C27B0', '#787B86', '#FFFFFF']; } // trang mã: bỏ Đường ngang, Tia (Hưng 13/12/2026)
  var nf2 = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });
  function toi() { return !!(window.itccToi && itccToi()); }
  var moVe = true;                                             // thanh công cụ luôn hiện (Hưng 11/12/2026, cả trên trang mã)

  var MA = (goc.dataset.ma || 'HPG').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'HPG';
  // VN-Index dùng chung khối biểu đồ này trên vnindex.html (dac-ta/vnindex-trong-bieu-do.md): file giá cùng dạng, điểm nhân 1.000.
  // Khác trang mã: không cảnh báo giá, không chỉ báo So với VN-Index, nến tạm tính chỉ có điểm hiện tại.
  var CHI_SO = MA === 'VNINDEX';
  // Hưng 16/12/2026 (khung livestream): biểu đồ cao vừa màn hình dưới đầu trang dính (tm-dau), cả khối hiện trọn kể cả khối lượng;
  // đổi mã (watchlist, gõ mã) thì trang mới giữ khối biểu đồ đúng chỗ cũ trên màn hình thay vì cuộn về đầu.
  // Hưng 24/12/2026 (dac-ta/nang-cap-giao-dien-2027.md 8.2 B, thay quyết định 16/12): mở trang lần đầu KHÔNG tự cuộn, người xem thấy menu và ô tìm;
  // khối biểu đồ khi đó cao vừa phần màn hình còn lại dưới menu, đầu trang mã và tab. Chỉ khi đổi mã từ một trang đang cuộn (livestream) mới giữ chỗ và cao trọn màn hình như cũ.
  var vtCu = null; try { vtCu = JSON.parse(sessionStorage.getItem('itcc_bd_vt') || 'null'); sessionStorage.removeItem('itcc_bd_vt'); } catch (e) {}
  if (vtCu && (vtCu.m === MA || Date.now() - vtCu.t > 20000)) vtCu = null;
  // Trang mã (Hưng 26/12/2026): tab Kỹ thuật vừa đúng một màn hình, không cuộn, nên luôn tính như mở ở đầu trang.
  var TU_DAU = !CHI_SO || !vtCu || !(vtCu.s >= 2);                       // trang mở ở đầu (không phải đổi mã từ trang đang cuộn)
  function dauDinh() { var d = document.querySelector('.tm-dau'); return d && getComputedStyle(d).position === 'sticky' ? d.offsetHeight : 0; }
  function coKhung() {
    if (window.innerWidth <= 600) { khung.style.height = ''; return; }   // điện thoại: chiều cao theo CSS (100svh), không đổi khi thanh địa chỉ co lại
    if (!goc.offsetParent) return;                              // tab khác đang mở: đo được khi khối hiện ra (ResizeObserver bên dưới)
    // Đáy biểu đồ chạm đáy màn hình. Mở ở đầu trang: trừ menu, tab nằm trên khối. Bảng Đọc vùng nằm dưới biểu đồ, không tính vào.
    var y = khung.getBoundingClientRect().top, tren = TU_DAU ? y + window.scrollY : dauDinh() + y - goc.getBoundingClientRect().top;
    khung.style.height = Math.max(420, Math.min(1600, Math.floor(window.innerHeight - tren))) + 'px';
  }
  coKhung();
  var henCo = 0;
  window.addEventListener('resize', function () { clearTimeout(henCo); henCo = setTimeout(coKhung, 120); });
  if (window.ResizeObserver && document.querySelector('.tm-dau')) {
    var qsCo = new ResizeObserver(function () { clearTimeout(henCo); henCo = setTimeout(coKhung, 60); });
    qsCo.observe(document.querySelector('.tm-dau')); qsCo.observe(vung);   // vung: từ tab khác chuyển sang Kỹ thuật, hoặc mở/đóng thanh bên
  }
  window.addEventListener('pagehide', function () {
    if (!goc.offsetParent) return;
    try { sessionStorage.setItem('itcc_bd_vt', JSON.stringify({ t: Date.now(), m: MA, y: Math.round(goc.getBoundingClientRect().top), s: window.scrollY })); } catch (e) {}
  });
  (function () {   // đổi mã từ trang đang cuộn: giữ chỗ cũ, cuộn vừa đủ để cả khối biểu đồ, kể cả khối lượng, nằm trọn trên màn hình (Hưng 16/12/2026); mở lần đầu chỉ đặt chiều cao
    var v = vtCu;
    var nv = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (nv && nv.type === 'back_forward') return;               // quay lại: để trình duyệt tự giữ chỗ
    if (window.innerWidth <= 600) return;                        // điện thoại: không tự cuộn
    function dat() {
      if (!goc.offsetParent) return;
      coKhung();
      if (TU_DAU) return;                                         // mở lần đầu, hoặc đổi mã khi trang trước cũng đang ở đầu: không cuộn
      if (v) window.scrollTo(0, Math.max(0, goc.getBoundingClientRect().top + window.scrollY - v.y));   // đổi mã: giữ chỗ cũ
      var r = goc.getBoundingClientRect(), d = dauDinh();
      if (r.bottom > window.innerHeight) window.scrollBy(0, Math.min(r.bottom - window.innerHeight + 4, r.top - d - 4));
      else if (r.top < d) window.scrollBy(0, r.top - d - 4);
    }
    dat(); requestAnimationFrame(dat);
    if (document.readyState !== 'complete') window.addEventListener('load', function () { requestAnimationFrame(dat); });
    if (window.ResizeObserver) {                                // thanh bên, tab, ảnh nạp sau làm trang xô lệch: giữ chỗ thêm 3 giây
      var ro = new ResizeObserver(function () { requestAnimationFrame(dat); }), thoi = function () { ro.disconnect(); };
      ro.observe(document.body); setTimeout(thoi, 3000);
      ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (e) { window.addEventListener(e, thoi, { once: true, passive: true }); });
    }
  })();

  var S = { cc: 'tro', mau: '#FFD600', w: 2, hinh: [], chon: -1, tam: null, hoan_tac: [], lam_lai: [], giu: false, an_hinh: 0, dn: null, luu_hen: 0, da_tai: false };
  var bars = [], idx = {}, chart, nen, kl, duongMA = {};
  var ngay = [], KHUNG = 'D';                                   // ngay: nến ngày gốc; bars: nến theo khung đang xem (D/W/M)
  function buoc() { return KHUNG === 'W' ? 5 : KHUNG === 'M' ? 21 : 1; } // số phiên mỗi nến, dùng cho điểm vẽ sau phiên cuối
  function gop() {
    if (KHUNG === 'D') return ngay.slice();
    var o = [], key = null;
    ngay.forEach(function (b) {
      var k;
      if (KHUNG === 'W') { var d = new Date(b.time + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); k = d.toISOString().slice(0, 10); }
      else k = b.time.slice(0, 7);
      var c = o[o.length - 1];
      if (k !== key) { key = k; o.push({ time: b.time, open: b.open, high: b.high, low: b.low, close: b.close, vol: b.vol, tam: b.tam }); }
      else { c.high = Math.max(c.high, b.high); c.low = Math.min(c.low, b.low); c.close = b.close; c.vol += b.vol; if (b.tam) c.tam = b.tam; }
    });
    return o;
  }
  // Ngày nghỉ lễ sàn ngoài thứ Bảy, Chủ nhật (giống NGHI_LE trong cong-cu-moi/su-kien/vsdc_co_tuc.py; sửa khi có lịch nghỉ năm sau)
  var NGHI_LE = ('2026-01-01 2026-01-02 2026-02-16 2026-02-17 2026-02-18 2026-02-19 2026-02-20 2026-04-27 2026-04-30 2026-05-01 ' +
    '2026-08-31 2026-09-01 2026-09-02 2027-01-01 2027-02-04 2027-02-05 2027-02-08 2027-02-09 2027-02-10 2027-04-16 2027-04-30 2027-05-03 2027-09-02 2027-09-03').split(' ');
  function phienTruoc(d) { // phiên giao dịch liền trước ngày d (yyyy-mm-dd)
    var t = new Date(d + 'T00:00:00Z'), s, w;
    do { t.setUTCDate(t.getUTCDate() - 1); s = t.toISOString().slice(0, 10); w = t.getUTCDay(); } while (w === 0 || w === 6 || NGHI_LE.indexOf(s) >= 0);
    return s;
  }
  function phanTram(v) { return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2).replace('.', ',') + '%'; }
  // Mốc tính % của một nến (Hưng 16/12/2026: file giá thiếu phiên làm % nến tạm tính sai, có mã vượt biên độ).
  // Nến tạm tính: giá tham chiếu của phiên (giá trong phiên); không có thì nến trước chỉ khi đúng là phiên liền kề; còn lại không ghi %.
  function mocPct(b) {
    if (b.ref) return b.ref;
    var i = idx[b.time], tr = i ? bars[i - 1] : null;
    if (!tr || (b.tam && KHUNG === 'D' && tr.time !== phienTruoc(b.time))) return null;
    return tr.close;
  }
  function napBars() { bars = gop(); idx = {}; bars.forEach(function (b, i) { idx[b.time] = i; }); }

  // ---------- ngày <-> chỉ số phiên (logical) ----------
  function ngayCong(d, n) { // cộng n ngày làm việc (bỏ thứ 7, CN) cho ngày sau phiên cuối
    var t = new Date(d + 'T00:00:00Z');
    while (n > 0) { t.setUTCDate(t.getUTCDate() + 1); var w = t.getUTCDay(); if (w !== 0 && w !== 6) n--; }
    return t.toISOString().slice(0, 10);
  }
  function soNgayLam(a, b) { // số ngày làm việc từ a (không tính) đến b
    var t = new Date(a + 'T00:00:00Z'), e = new Date(b + 'T00:00:00Z'), n = 0;
    while (t < e) { t.setUTCDate(t.getUTCDate() + 1); var w = t.getUTCDay(); if (w !== 0 && w !== 6) n++; }
    return n;
  }
  function ngayRaL(d) {
    if (d in idx) return idx[d];
    var cuoi = bars[bars.length - 1].time;
    if (d > cuoi) return bars.length - 1 + Math.round(soNgayLam(cuoi, d) / buoc());
    var lo = 0, hi = bars.length - 1;                       // ngày nghỉ: lấy phiên liền trước
    while (lo < hi) { var m = (lo + hi + 1) >> 1; if (bars[m].time <= d) lo = m; else hi = m - 1; }
    return lo;
  }
  function lRaNgay(l) {
    l = Math.round(l);
    if (l < 0) l = 0;
    if (l <= bars.length - 1) return bars[l].time;
    return ngayCong(bars[bars.length - 1].time, (l - (bars.length - 1)) * buoc());
  }
  function raXY(pt) {
    var x = chart.timeScale().logicalToCoordinate(ngayRaL(pt.t)), y = nen.priceToCoordinate(pt.p);
    return (x === null || y === null) ? null : { x: x, y: y };
  }
  function tuXY(x, y) {
    var l = chart.timeScale().coordinateToLogical(x), p = nen.coordinateToPrice(y);
    if (l === null || p === null) return null;
    return { t: lRaNgay(l), p: Math.round(p * 100) / 100 };
  }

  // ---------- vẽ SVG ----------
  function el(tag, at, cha) { var e = document.createElementNS(SVGNS, tag); for (var k in at) e.setAttribute(k, at[k]); (cha || svg).appendChild(e); return e; }
  function rong() { var w = khung.clientWidth; try { w -= chart.priceScale('right').width(); } catch (e) {} return w; } // vùng vẽ, không tính cột giá
  function cao() { return khung.clientHeight; }
  function caoNen() { try { var p = chart.panes(); if (p.length > 1) return p[0].getHeight(); } catch (e) {} return cao(); } // khung giá (pane 0): hình vẽ chỉ nằm trong khung này
  function dinhPane(i) { var y = 0, p = chart.panes(); for (var j = 0; j < i && j < p.length; j++) y += p[j].getHeight() + 1; return y; } // tọa độ y đỉnh pane i (vạch ngăn 1px)
  function veHinh(h, chon, tam) {
    var g = el('g', { 'data-i': '1' });
    var w = (h.w || 2) + (chon ? 1 : 0), mau = h.m || S.mau, A = h.a.map(raXY);
    if (A.some(function (a) { return !a; })) { g.remove(); return; }
    var net = { stroke: mau, 'stroke-width': w, fill: 'none', 'stroke-linecap': 'round' };
    var dut = tam ? '5 4' : h.n === 2 ? (w * 3) + ' ' + (w * 2.5) : h.n === 1 ? '0.1 ' + (w * 2.2) : '';   // kiểu nét: đứt, chấm
    if (dut) net['stroke-dasharray'] = dut;
    var a = A[0], b = A[1];
    if (h.k === 'xu_huong') el('line', Object.assign({ x1: a.x, y1: a.y, x2: b.x, y2: b.y }, net), g);
    else if (h.k === 'tia') {
      var dx = b.x - a.x, dy = b.y - a.y, k = Math.abs(dx) < 1e-6 ? 1e4 : (dx > 0 ? (rong() - a.x) : -a.x) / dx;
      if (Math.abs(dx) < 1e-6) { el('line', Object.assign({ x1: a.x, y1: a.y, x2: a.x, y2: dy > 0 ? cao() : 0 }, net), g); }
      else el('line', Object.assign({ x1: a.x, y1: a.y, x2: a.x + dx * k, y2: a.y + dy * k }, net), g);
    } else if (h.k === 'ngang') {
      el('line', Object.assign({ x1: 0, y1: a.y, x2: rong(), y2: a.y }, net), g);
      nhan(g, rong() - 6, a.y - 6, nf.format(Math.round(h.a[0].p)), mau, 'end');
    } else if (h.k === 'chu_nhat') {
      el('rect', { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(b.x - a.x), height: Math.abs(b.y - a.y),
        stroke: mau, 'stroke-width': w, fill: mau, 'fill-opacity': h.o >= 0 ? h.o : 0.08, 'stroke-dasharray': dut, 'stroke-linecap': 'round' }, g);
    } else if (h.k === 'fibo') {
      var x1 = Math.min(a.x, b.x), x2 = Math.max(Math.max(a.x, b.x), rong() - 70);
      FIB.forEach(function (f) {
        var p = h.a[1].p + (h.a[0].p - h.a[1].p) * f, y = nen.priceToCoordinate(p);
        if (y === null) return;
        el('line', { x1: x1, y1: y, x2: x2, y2: y, stroke: mau, 'stroke-width': f === 0 || f === 1 ? w : 1, 'stroke-opacity': f === 0.5 || f === 0.618 ? 1 : 0.75, 'stroke-dasharray': dut, 'stroke-linecap': 'round' }, g);
        nhan(g, Math.max(4, Math.min(x1 + 4, rong() - 112)), y - 4, (f * 100).toFixed(1).replace('.', ',').replace(',0', '') + '% · ' + nf.format(Math.round(p)), mau, 'start');
      });
      el('line', Object.assign({ x1: a.x, y1: a.y, x2: b.x, y2: b.y }, net, { 'stroke-dasharray': '3 4', 'stroke-width': 1 }), g);
    } else if (h.k === 'tron') {
      el('circle', { cx: a.x, cy: a.y, r: Math.hypot(b.x - a.x, b.y - a.y), stroke: mau, 'stroke-width': w, fill: mau, 'fill-opacity': h.o >= 0 ? h.o : 0.15, 'stroke-dasharray': dut, 'stroke-linecap': 'round' }, g);
    } else if (h.k === 'duong_dan') { // nhiều điểm, mũi tên ở điểm cuối
      el('path', Object.assign({ d: 'M' + A.map(function (p) { return p.x + ' ' + p.y; }).join('L'), 'stroke-linejoin': 'round' }, net), g);
      var q = A[A.length - 1], j = A.length - 2; while (j > 0 && Math.hypot(A[j].x - q.x, A[j].y - q.y) < 1) j--;
      var p0 = A[j];
      if (p0 && Math.hypot(q.x - p0.x, q.y - p0.y) >= 1) {
        var g0 = Math.atan2(q.y - p0.y, q.x - p0.x), L = 10 + w * 2;
        el('path', Object.assign({ d: 'M' + (q.x - L * Math.cos(g0 - 0.45)) + ' ' + (q.y - L * Math.sin(g0 - 0.45)) + 'L' + q.x + ' ' + q.y + 'L' + (q.x - L * Math.cos(g0 + 0.45)) + ' ' + (q.y - L * Math.sin(g0 + 0.45)), 'stroke-linejoin': 'round' }, net, { 'stroke-dasharray': '' }), g);
      }
    } else if (h.k === 'do' && NHUNG) { // đo khoảng giá (Hưng 13/12/2026): hai vạch ngang, mũi tên dọc, nhãn chênh giá (%)
      var len2 = h.a[1].p >= h.a[0].p, xa = Math.min(a.x, b.x), xb = Math.max(a.x, b.x);
      if (xb - xa < 24) { xa -= 12; xb += 12; }
      var xg = (xa + xb) / 2, dd = len2 ? 8 : -8;
      el('line', { x1: xa, y1: a.y, x2: xb, y2: a.y, stroke: mau, 'stroke-width': w }, g);
      el('line', { x1: xa, y1: b.y, x2: xb, y2: b.y, stroke: mau, 'stroke-width': w }, g);
      el('line', { x1: xg, y1: a.y, x2: xg, y2: b.y, stroke: mau, 'stroke-width': w, 'stroke-dasharray': tam ? '5 4' : '' }, g);
      el('path', { d: 'M' + (xg - 6) + ' ' + (b.y + dd) + 'L' + xg + ' ' + b.y + 'L' + (xg + 6) + ' ' + (b.y + dd), stroke: mau, 'stroke-width': w, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
      hop(g, xg, len2 ? b.y - 14 : b.y + 24, chuDo(h));
    } else if (h.k === 'do') { // đo % giữa hai mức giá: tô xanh khi tăng, đỏ khi giảm, nhãn % · chênh giá · số phiên
      var len = h.a[1].p >= h.a[0].p, md = len ? '#0B7A35' : '#D71920', y0 = Math.min(a.y, b.y), y1 = Math.max(a.y, b.y), xm = (a.x + b.x) / 2;
      el('rect', { x: Math.min(a.x, b.x), y: y0, width: Math.abs(b.x - a.x), height: y1 - y0, fill: md, 'fill-opacity': 0.12, stroke: md, 'stroke-width': chon ? 2 : 1, 'stroke-dasharray': tam ? '5 4' : '' }, g);
      el('line', { x1: xm, y1: a.y, x2: xm, y2: b.y, stroke: md, 'stroke-width': 1.5 }, g);
      el('path', { d: 'M' + (xm - 5) + ' ' + (b.y + (len ? 7 : -7)) + 'L' + xm + ' ' + b.y + 'L' + (xm + 5) + ' ' + (b.y + (len ? 7 : -7)), stroke: md, 'stroke-width': 1.5, fill: 'none' }, g);
      var lx = Math.max(90, Math.min(xm, rong() - 90));
      nhan(g, lx, len ? y0 - 8 : y1 + 16, chuDo(h), md, 'middle', 12, true);
    } else if (h.k === 'chu') {
      var t = nhan(g, a.x, a.y, h.s || '', mau, 'start', 14, true);
      if (chon && t) { var bb = t.getBBox(); el('rect', { x: bb.x - 4, y: bb.y - 3, width: bb.width + 8, height: bb.height + 6, fill: 'none', stroke: mau, 'stroke-dasharray': '3 3' }, g); }
    }
    if (chon) A.forEach(function (p) { el('circle', { cx: p.x, cy: p.y, r: 5, fill: '#FFFFFF', stroke: mau, 'stroke-width': 2 }, g); });
  }
  function hop(g, x, y, s) { // nhãn chữ trắng trên hộp tối, không tràn khỏi vùng vẽ
    var t = el('text', { x: x, y: y, fill: '#FFFFFF', 'font-size': 12, 'font-weight': 600, 'text-anchor': 'middle' }, g); t.textContent = s;
    var bb = t.getBBox(), dx = Math.max(4 - (bb.x - 8), Math.min(0, rong() - 4 - (bb.x + bb.width + 8)));
    if (dx) { t.setAttribute('x', x + dx); bb = t.getBBox(); }
    var r = el('rect', { x: bb.x - 8, y: bb.y - 4, width: bb.width + 16, height: bb.height + 8, rx: 6, fill: '#2A2E39', 'fill-opacity': 0.95 }, g);
    g.insertBefore(r, t);
  }
  function chuDo(h) {
    var p0 = h.a[0].p, p1 = h.a[1].p, pct = p0 ? (p1 / p0 - 1) * 100 : 0, n = Math.abs(ngayRaL(h.a[1].t) - ngayRaL(h.a[0].t)), d = p1 - p0;
    var dv = KHUNG === 'W' ? ' tuần' : KHUNG === 'M' ? ' tháng' : ' phiên';
    if (NHUNG) return (d >= 0 ? '+' : '−') + nf.format(Math.abs(Math.round(d))) + ' (' + phanTram(pct) + ') · ' + n + dv;
    return phanTram(pct) + ' · ' + (d >= 0 ? '+' : '−') + nf.format(Math.abs(Math.round(d))) + ' · ' + n + dv;
  }
  function nhan(g, x, y, s, mau, neo, co, dam) {
    var t = el('text', { x: x, y: y, fill: mau, 'font-size': co || 11, 'font-weight': dam ? 700 : 500, 'text-anchor': neo, 'paint-order': 'stroke', stroke: toi() ? '#131316' : '#FFFFFF', 'stroke-width': 3, 'stroke-linejoin': 'round' }, g);
    t.textContent = s; return t;
  }
  var chuKy = '';
  function veLai() {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var W0 = Math.max(0, rong()), H0 = Math.max(0, caoNen()); // khung tạm co lại (đổi cỡ cửa sổ, chụp trang) có thể cho số âm
    svg.setAttribute('width', W0); svg.setAttribute('height', H0); svg.style.width = W0 + 'px'; svg.style.height = H0 + 'px';
    if (!S.an_hinh) S.hinh.forEach(function (h, i) { if (!h.an) veHinh(h, i === S.chon, false); });
    if (S.tam) veHinh(S.tam, false, true);
    viTriPop(); veMat();
    if (window.ITCC_BD && ITCC_BD.ve) ITCC_BD.ve();               // dấu sự kiện (assets/su-kien.js) vẽ lại theo khung nhìn
    if (window.ITCC_BD && ITCC_BD.ve2) ITCC_BD.ve2();             // dải tô của Đọc vùng giá (assets/doc-vung.js)
  }
  function theoDoiKhung() { // vẽ lại khi khung nhìn hoặc thang giá đổi (kéo trục giá không có sự kiện riêng)
    if (bars.length) {
      var ts = chart.timeScale(), k = [ts.logicalToCoordinate(0), ts.logicalToCoordinate(bars.length - 1), nen.priceToCoordinate(bars[bars.length - 1].close), nen.priceToCoordinate(bars[bars.length - 1].close * 1.1), rong(), cao(), caoNen(), dinhPane(2)].join('|');
      if (k !== chuKy) { chuKy = k; veLai(); }
    }
    requestAnimationFrame(theoDoiKhung);
  }

  // ---------- chọn hình (chạm gần hình) ----------
  function kc(px, py, a, b) {
    var dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / l2)) : 0;
    return Math.hypot(px - a.x - t * dx, py - a.y - t * dy);
  }
  function trungHinh(x, y, tay) {
    var tot = -1, min = tay || 10;
    if (S.an_hinh) return -1;
    S.hinh.forEach(function (h, i) {
      if (h.an) return;
      var A = h.a.map(raXY); if (A.some(function (a) { return !a; })) return;
      var a = A[0], b = A[1], d = 1e9;
      if (h.k === 'xu_huong') d = kc(x, y, a, b);
      else if (h.k === 'tia') { var dx = b.x - a.x, dy = b.y - a.y, k = Math.abs(dx) < 1e-6 ? 1e4 : Math.abs((dx > 0 ? rong() - a.x : a.x) / dx); d = kc(x, y, a, { x: a.x + dx * k, y: a.y + dy * k }); }
      else if (h.k === 'ngang') d = Math.abs(y - a.y);
      else if (h.k === 'chu_nhat') {
        var x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), y0 = Math.min(a.y, b.y), y1 = Math.max(a.y, b.y);
        d = (x >= x0 - 6 && x <= x1 + 6 && y >= y0 - 6 && y <= y1 + 6) ? Math.min(Math.abs(x - x0), Math.abs(x - x1), Math.abs(y - y0), Math.abs(y - y1), 8) : 1e9;
      } else if (h.k === 'fibo') {
        if (x >= Math.min(a.x, b.x) - 6) FIB.forEach(function (f) { var yy = nen.priceToCoordinate(h.a[1].p + (h.a[0].p - h.a[1].p) * f); if (yy !== null) d = Math.min(d, Math.abs(y - yy)); });
      } else if (h.k === 'do') d = (x >= Math.min(a.x, b.x) - 6 && x <= Math.max(a.x, b.x) + 6 && y >= Math.min(a.y, b.y) - 6 && y <= Math.max(a.y, b.y) + 6) ? 0 : 1e9;
      else if (h.k === 'tron') { var rr = Math.hypot(b.x - a.x, b.y - a.y), dc = Math.hypot(x - a.x, y - a.y); d = dc <= rr ? Math.min(Math.abs(dc - rr), 8) : dc - rr; }
      else if (h.k === 'duong_dan') { for (var j = 1; j < A.length; j++) d = Math.min(d, kc(x, y, A[j - 1], A[j])); }
      else if (h.k === 'chu') d = (x >= a.x - 6 && x <= a.x + 9 * (h.s || '').length + 6 && y >= a.y - 18 && y <= a.y + 6) ? 0 : 1e9;
      if (d < min) { min = d; tot = i; }
    });
    return tot;
  }

  // ---------- thao tác ----------
  // Hoàn tác và làm lại dùng chung cho hình vẽ lẫn chỉ báo (dac-ta/bieu-do-gia-nang-cap.md 2c.3): mỗi bước là ảnh chụp cả hai, nhớ 50 bước
  function anhChup() { return JSON.stringify({ h: S.hinh, d: DS.map(cbLuu), a: AN }); }
  function ghiHoanTac() { S.hoan_tac.push(anhChup()); if (S.hoan_tac.length > 50) S.hoan_tac.shift(); S.lam_lai = []; nutTrangThai(); }
  function khoiPhuc(a) {
    var o = JSON.parse(a), cb = JSON.stringify(DS.map(cbLuu)) !== JSON.stringify(o.d) || AN !== o.a;
    xongChu(false); S.hinh = o.h; S.chon = -1; S.tam = null; popCB = null;
    if (cb) { DS = []; o.d.forEach(function (x) { themCB(x.loai, x); }); AN = o.a; luuCB(); if (chart) apDungCB(); veBang(); }
    doi();
  }
  function doi() { veLai(); nutTrangThai(); henLuu(); }
  function datCongCu(cc) {
    S.cc = cc; S.tam = null; if (cc !== 'tro' && popCB) { popCB = null; lamNoi(); }
    if (cc === 'tro') S.giu = false;
    document.querySelectorAll('#bd-cong-cu [data-cc], .bd-tam [data-cc]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.cc === cc ? 'true' : 'false'); b.classList.toggle('giu', S.giu && b.dataset.cc === cc); });
    veDangVe();
    svg.style.pointerEvents = cc === 'tro' ? 'none' : 'auto';
    svg.style.cursor = cc === 'tro' ? '' : 'crosshair';
    if ($('bd-goi-y')) $('bd-goi-y').textContent = cc === 'tro' ? 'Chạm vào một hình để chọn; kéo chấm tròn để sửa điểm, kéo thân hình để dời; đổi màu hoặc xóa.'
      : CONG_CU[cc].diem === -1 ? CONG_CU[cc].ten + ': chạm từng điểm, bấm đúp hoặc Enter để kết thúc.' : CONG_CU[cc].diem === 2 ? CONG_CU[cc].ten + ': chạm điểm đầu, rồi chạm điểm cuối.' : CONG_CU[cc].ten + ': chạm vào vị trí cần đặt.';
    veLai();
  }
  function xongHinh() { // vẽ xong một hình: thường thì về con trỏ; đang giữ công cụ (bấm đúp) thì vẽ tiếp hình nữa
    S.an_hinh = 0; if (S.giu) { S.tam = null; S.chon = -1; } else datCongCu('tro'); doi();
  }
  function veDangVe() { // nhãn góc trái biểu đồ khi đang cầm công cụ vẽ
    var d = vung.querySelector('.bd-dang-ve');
    if (S.cc === 'tro') { if (d) d.hidden = true; return; }
    if (!d) {
      d = document.createElement('div'); d.className = 'bd-dang-ve'; d.innerHTML = '<span></span><button type="button" title="Thôi vẽ (Esc)" aria-label="Thôi vẽ">' + SVG_I('M5 5l10 10M15 5L5 15') + '</button>';
      vung.appendChild(d); d.querySelector('button').addEventListener('click', function () { datCongCu('tro'); });
      ['pointerdown', 'mousedown', 'touchstart'].forEach(function (t) { d.addEventListener(t, function (ev) { ev.stopPropagation(); }); });
    }
    d.firstChild.textContent = 'Đang vẽ: ' + CONG_CU[S.cc].ten + (S.giu ? ' (giữ)' : ''); d.hidden = false;
  }
  function viTri(ev) { var r = svg.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }
  svg.addEventListener('pointerdown', function (ev) {
    if (S.cc === 'tro') return;
    ev.preventDefault();
    var v = viTri(ev), pt = tuXY(v.x, v.y); if (!pt) return;
    var cc = CONG_CU[S.cc];
    if (cc.diem === 1) {
      var h = { k: S.cc, m: S.mau, w: S.w, a: [pt] };
      if (S.cc === 'chu') { if (!S.giu) datCongCu('tro'); moChu(pt, -1); return; }
      ghiHoanTac(); S.hinh.push(h); S.chon = S.hinh.length - 1; xongHinh(); return;
    }
    if (cc.diem === -1) {
      if (!S.tam) { S.tam = { k: S.cc, m: S.mau, w: S.w, a: [pt, pt] }; veLai(); return; }
      var nt = S.tam.a.length, truoc = raXY(S.tam.a[nt - 2]);
      if ((truoc && Math.hypot(truoc.x - v.x, truoc.y - v.y) < 5) || nt >= 30) { xongDuong(); return; }
      S.tam.a[nt - 1] = pt; S.tam.a.push(pt); veLai(); return;
    }
    if (!S.tam) { S.tam = { k: S.cc, m: S.mau, w: S.w, a: [pt, pt] }; veLai(); return; }
    S.tam.a[1] = pt;
    if (S.tam.a[0].t === pt.t && S.tam.a[0].p === pt.p) return;          // chạm lại đúng điểm đầu: chờ điểm khác
    ghiHoanTac(); S.hinh.push(S.tam); S.chon = S.hinh.length - 1; S.tam = null; xongHinh();
  });
  svg.addEventListener('pointermove', function (ev) {
    if (!S.tam) return;
    var v = viTri(ev), pt = tuXY(v.x, v.y); if (pt) { S.tam.a[S.tam.a.length - 1] = pt; veLai(); }
  });
  function xongDuong() { // kết thúc đường dẫn: bỏ điểm đang rê, cần ít nhất 2 điểm
    if (!S.tam || CONG_CU[S.tam.k].diem !== -1) return;
    S.tam.a.pop();
    if (S.tam.a.length < 2) { S.tam = null; veLai(); return; }
    ghiHoanTac(); S.hinh.push(S.tam); S.chon = S.hinh.length - 1; S.tam = null; xongHinh();
  }
  function chonTai(x, y) {
    S.chon = trungHinh(x, y); popCB = null;
    if (S.chon < 0 && NHUNG) { popCB = cbTai(x, y); popXY = { x: x, y: y }; }
    lamNoi(); veLai(); nutTrangThai();
  }

  // ---------- sửa hình đã vẽ (Hưng 11/12/2026): kéo chấm tròn để dời một điểm, kéo thân hình để dời cả hình ----------
  var keo = null;
  function lp(x, y) { var l = chart.timeScale().coordinateToLogical(x), p = nen.coordinateToPrice(y); return (l === null || p === null) ? null : { l: l, p: p }; }
  function viTriKhung(ev) { var r = khung.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }
  vung.addEventListener('pointerdown', function (ev) {
    if (S.cc !== 'tro' || !bars.length || ev.button > 0 || (pop && pop.contains(ev.target)) || ev.target.closest('.bd-gon')) return;
    var v = viTriKhung(ev); if (v.x > rong()) return;
    var tay = ev.pointerType === 'touch' ? 18 : 9, i = -1, k = -1;
    if (S.chon >= 0) S.hinh[S.chon].a.map(raXY).forEach(function (a, j) { if (a && Math.hypot(a.x - v.x, a.y - v.y) <= tay) k = j; });
    i = k >= 0 ? S.chon : trungHinh(v.x, v.y, tay);
    if (i < 0) return;                                        // không trúng hình: để biểu đồ kéo/phóng như thường
    var q = lp(v.x, v.y); if (!q) return;
    ev.stopPropagation(); ev.preventDefault();
    S.chon = i; popCB = null; lamNoi(); keo = { i: i, k: k, q: q, goc: JSON.stringify(S.hinh[i].a), da: false };
    veLai(); nutTrangThai();
  }, true);
  ['mousedown', 'touchstart'].forEach(function (t) { // chặn thư viện biểu đồ kéo khung nhìn / trang cuộn khi đang kéo hình
    vung.addEventListener(t, function (ev) { if (keo) { ev.stopPropagation(); if (ev.cancelable) ev.preventDefault(); } }, { capture: true, passive: false });
  });
  window.addEventListener('pointermove', function (ev) {
    if (!keo) return;
    var v = viTriKhung(ev), q = lp(v.x, v.y); if (!q) return;
    var h = S.hinh[keo.i], goc = JSON.parse(keo.goc);
    if (!keo.da) { if (Math.abs(q.l - keo.q.l) < 0.5 && Math.abs(nen.priceToCoordinate(q.p) - nen.priceToCoordinate(keo.q.p)) < 3) return; ghiHoanTac(); keo.da = true; } // lưu trạng thái trước khi kéo để hoàn tác
    if (keo.k >= 0) h.a[keo.k] = { t: lRaNgay(q.l), p: Math.round(q.p * 100) / 100 };
    else {
      var dl = Math.round(q.l - keo.q.l), dp = q.p - keo.q.p;
      h.a = goc.map(function (pt) { return { t: lRaNgay(ngayRaL(pt.t) + dl), p: Math.round((pt.p + dp) * 100) / 100 }; });
    }
    veLai();
  });
  window.addEventListener('pointerup', function () { if (!keo) return; var da = keo.da; keo = null; if (da) doi(); else veLai(); });
  function suaChu() { var h = S.hinh[S.chon]; if (h && h.k === 'chu') moChu(null, S.chon); }
  // Ô nhập chữ ngay tại chỗ (2c.5): Enter hoặc bấm ra ngoài là xong, Esc là bỏ. pt: điểm đặt chữ mới; i: hình chữ đang sửa
  var oChu = null;
  function moChu(pt, i) {
    xongChu(true);
    var h = i >= 0 ? S.hinh[i] : null, p = raXY(h ? h.a[0] : pt); if (!p) return;
    var o = document.createElement('input'); o.type = 'text'; o.className = 'bd-chu-o'; o.maxLength = 80; o.value = h ? h.s || '' : ''; o.placeholder = 'Ghi chú';
    o.setAttribute('aria-label', 'Nội dung ghi chú, tối đa 80 ký tự');
    o.style.left = Math.max(4, Math.min(p.x - 6, rong() - 204)) + 'px'; o.style.top = Math.max(4, Math.min(p.y - 24, caoNen() - 36)) + 'px';
    vung.appendChild(o); oChu = { o: o, pt: pt, i: i };
    o.addEventListener('keydown', function (ev) { ev.stopPropagation(); if (ev.key === 'Enter') { ev.preventDefault(); xongChu(true); } else if (ev.key === 'Escape') xongChu(false); });
    var t0 = Date.now();                                        // cú bấm đặt chữ còn nhả chuột sau khi ô hiện: mất tiêu điểm ngay lúc đó thì lấy lại, không coi là xong
    o.addEventListener('blur', function () { if (Date.now() - t0 < 400) setTimeout(function () { if (oChu && oChu.o === o) o.focus(); }, 0); else xongChu(true); });
    ['pointerdown', 'mousedown', 'touchstart', 'click', 'dblclick'].forEach(function (t) { o.addEventListener(t, function (ev) { ev.stopPropagation(); }); });
    setTimeout(function () { o.focus(); o.select(); }, 0);
    veLai();
  }
  function xongChu(luu) {
    if (!oChu) return;
    var c = oChu, s = c.o.value.trim().slice(0, 80); oChu = null; c.o.remove();
    if (!luu || !s) { veLai(); return; }
    if (c.i >= 0) { var h = S.hinh[c.i]; if (!h || h.s === s) { veLai(); return; } ghiHoanTac(); h.s = s; }
    else { ghiHoanTac(); S.an_hinh = 0; S.hinh.push({ k: 'chu', m: S.mau, w: S.w, a: [c.pt], s: s }); S.chon = S.giu ? -1 : S.hinh.length - 1; }
    doi();
  }
  vung.addEventListener('dblclick', function (ev) { if (S.cc !== 'tro') return; var v = viTriKhung(ev), i = trungHinh(v.x, v.y); if (i >= 0 && S.hinh[i].k === 'chu') { S.chon = i; suaChu(); } });

  function xoaChon() { if (S.chon < 0) return; ghiHoanTac(); S.hinh.splice(S.chon, 1); S.chon = -1; doi(); }
  function xoaHet() { // không hỏi lại: xóa ngay, báo 6 giây kèm nút Hoàn tác
    var n = S.hinh.length; if (!n) return;
    ghiHoanTac(); S.hinh = []; S.chon = -1; doi(); baoTam('Đã xóa ' + n + ' hình');
  }
  function hoanTac() { if (!S.hoan_tac.length) return; S.lam_lai.push(anhChup()); anBao(); khoiPhuc(S.hoan_tac.pop()); }
  function lamLai() { if (!S.lam_lai.length) return; S.hoan_tac.push(anhChup()); khoiPhuc(S.lam_lai.pop()); }
  function nhanDoi() { // bản sao lệch 3 nến sang phải và thấp hơn 1,5% để thấy ngay, đang được chọn
    var h = S.hinh[S.chon]; if (!h) return;
    ghiHoanTac(); var c = JSON.parse(JSON.stringify(h));
    c.a = h.a.map(function (pt) { return { t: lRaNgay(ngayRaL(pt.t) + 3), p: Math.round(pt.p * 0.985 * 100) / 100 }; });
    S.hinh.push(c); S.chon = S.hinh.length - 1; doi();
  }
  var henBao = 0;
  function baoTam(chu) { // dòng báo 6 giây ở đáy biểu đồ, kèm nút Hoàn tác (thay hộp xác nhận của trình duyệt)
    var b = vung.querySelector('.bd-bao'); if (!b) { b = document.createElement('div'); b.className = 'bd-bao'; b.setAttribute('role', 'status'); vung.appendChild(b); b.addEventListener('click', function (ev) { if (ev.target.closest('button')) hoanTac(); }); }
    b.innerHTML = '<span></span><button type="button">Hoàn tác</button>'; b.firstChild.textContent = chu; b.hidden = false;
    clearTimeout(henBao); henBao = setTimeout(anBao, 6000);
  }
  function baoChu(chu) { // dòng báo 6 giây, không kèm nút
    baoTam(chu); var n = vung.querySelector('.bd-bao button'); if (n) n.remove();
  }
  function anBao() { clearTimeout(henBao); var b = vung.querySelector('.bd-bao'); if (b) b.hidden = true; }
  function nutTrangThai() {
    var sc = $('bd-sua-chu'); if (sc) sc.disabled = !(S.chon >= 0 && S.hinh[S.chon].k === 'chu');
    var tat = { 'hoan-tac': !S.hoan_tac.length, 'lam-lai': !S.lam_lai.length, 'xoa-het': !S.hinh.length, 'an-hinh': !S.hinh.length };
    goc.querySelectorAll('[data-lenh]').forEach(function (b) {
      var l = b.dataset.lenh; if (l in tat) b.disabled = tat[l];
      if (l === 'an-hinh' && b.classList.contains('bd-nut')) { b.title = S.an_hinh ? 'Hiện lại mọi hình vẽ' : 'Ẩn mọi hình vẽ'; b.setAttribute('aria-label', b.title); b.setAttribute('aria-pressed', S.an_hinh ? 'true' : 'false'); b.innerHTML = bieuTuong(S.an_hinh ? 'mat_tat' : 'mat', 18); }
    });
    demDT();
  }
  function datMau(m) {
    S.mau = m;
    document.querySelectorAll('#bd-mau button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.m === m ? 'true' : 'false'); });
    if (S.chon >= 0 && S.hinh[S.chon].m !== m) { ghiHoanTac(); S.hinh[S.chon].m = m; doi(); }
  }

  // ---------- lưu theo tài khoản ----------
  function api(path, opt, token) {
    opt = opt || {};
    var h = Object.assign({ apikey: KEY, 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, opt.headers || {});
    return fetch(URL_SB + path, Object.assign({}, opt, { headers: h })).then(function (r) {
      return r.text().then(function (t) { if (!r.ok) throw new Error(t || r.status); return t ? JSON.parse(t) : null; });
    });
  }
  function phien() {
    if (typeof window.ITCC_PHIEN === 'function') return window.ITCC_PHIEN();
    // vnindex.html: thư viện biểu đồ có sẵn nên file này chạy trước auth.js (cuối trang) → chờ trang đọc xong rồi mới hỏi phiên
    if (document.readyState === 'loading') return new Promise(function (ok) { document.addEventListener('DOMContentLoaded', function () { ok(typeof window.ITCC_PHIEN === 'function' ? window.ITCC_PHIEN() : null); }); });
    return Promise.resolve(null);
  }
  function bao(s, loai) { if (!trangThai) return; trangThai.innerHTML = s; trangThai.className = 'bd-trang-thai' + (loai ? ' ' + loai : ''); }
  function moiDangNhap() { bao('Hình vẽ chỉ hiện tạm trên trang này, tải lại trang sẽ mất.', 'canh'); }
  // Hình của khách và thành viên: lưu ngay trên máy đó theo mã (dac-ta/bieu-do-gia-nang-cap.md 2c.7), nhớ 80 mã vẽ gần nhất, mỗi mã tối đa 200 hình
  function hinhDung(h) { return h && CONG_CU[h.k] && Array.isArray(h.a); }
  function docMay() { try { var d = JSON.parse(localStorage.getItem('itcc_bd_hinh') || '{}'); return d && typeof d === 'object' ? d : {}; } catch (e) { return {}; } }
  function luuMay() {
    try {
      var d = docMay(); if (S.hinh.length) d[MA] = { t: Date.now(), hinh: S.hinh.slice(-200) }; else delete d[MA];
      var ks = Object.keys(d); if (ks.length > 80) ks.sort(function (a, b) { return (d[a].t || 0) - (d[b].t || 0); }).slice(0, ks.length - 80).forEach(function (k) { delete d[k]; });
      localStorage.setItem('itcc_bd_hinh', JSON.stringify(d));
    } catch (e) {}
  }
  function henLuu() { // chỉ tài khoản quản trị viên được lưu hình (Hưng 11/12/2026)
    if (!S.da_tai) return;
    if (!S.dn) { luuMay(); return; }
    clearTimeout(S.luu_hen); bao('Đang lưu…');
    S.luu_hen = setTimeout(luu, 700);
  }
  function luu() {
    phien().then(function (p) {
      if (!p || !S.dn) { S.dn = null; moiDangNhap(); return; }
      var t = p.access_token;
      var vl = S.hinh.length
        ? api('/rest/v1/hinh_ve?on_conflict=user_id,ma', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
            body: JSON.stringify({ ma: MA, du_lieu: { v: 1, hinh: S.hinh }, cap_nhat: new Date().toISOString() }) }, t)
        : api('/rest/v1/hinh_ve?ma=eq.' + MA, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }, t);
      return vl.then(function () {
        var d = new Date(); bao('Đã lưu vào tài khoản lúc ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + '.', 'tot');
      });
    }).catch(function () { bao('Chưa lưu được (mất kết nối?). Hình vẫn còn trên trang, sẽ thử lại ở lần vẽ tiếp theo.', 'loi'); });
  }
  // Cảnh báo giá (dac-ta/canh-bao-gia.md, chỉ admin): chuột phải lên biểu đồ để đặt mức, máy nhà nhắn Telegram khi giá đi qua.
  // Lớp dùng chung với trang Tín hiệu ở assets/canh-bao.js (sửa tay ở kho web); đổi file đó thì đổi ?v= ở đây và trong auth.js.
  function napCanhBao() {
    if (napCanhBao.da) return; napCanhBao.da = true;
    var s = document.createElement('script'); s.src = 'assets/canh-bao.js?v=196ff88d';
    s.onload = function () { if (window.ITCC_CANH_BAO) ITCC_CANH_BAO.gan({ chart: chart, nen: nen, vung: vung, ma: MA, bars: function () { return bars; }, ban: function () { return S.cc !== 'tro' || !!S.tam; } }); };
    document.head.appendChild(s);
  }
  function taiHinh() {
    return phien().then(function (p) {
      if (!p) return null;
      return api('/rest/v1/rpc/la_admin', { method: 'POST', body: '{}' }, p.access_token).then(function (ad) { return ad === true ? p : null; }, function () { return null; });
    }).then(function (p) {
      S.dn = p;
      if (!p) {                                                 // khách, thành viên: mở lại hình đã vẽ trên máy này
        var m = docMay()[MA];
        if (m && Array.isArray(m.hinh) && !S.hinh.length) S.hinh = m.hinh.filter(hinhDung);
        S.da_tai = true; veLai(); nutTrangThai(); return;
      }
      napCanhBao();                                             // chỉ số cũng đặt được cảnh báo, mức theo điểm (đợt 2, 25/12/2026)
      return api('/rest/v1/hinh_ve?select=du_lieu,cap_nhat&ma=eq.' + MA, {}, p.access_token).then(function (r) {
        var d = r && r[0] && r[0].du_lieu;
        S.hinh = (d && Array.isArray(d.hinh)) ? d.hinh.filter(function (h) { return h && CONG_CU[h.k] && Array.isArray(h.a); }) : [];
        S.da_tai = true; veLai(); nutTrangThai();
        bao(S.hinh.length ? 'Đã mở ' + S.hinh.length + ' hình đã lưu cho ' + MA + '. Hình tự lưu sau mỗi lần vẽ.' : 'Hình bạn vẽ sẽ tự lưu vào tài khoản.', 'tot');
        nutTrangThai();
      });
    }).catch(function () { S.da_tai = true; bao('Không tải được hình đã lưu. Thử tải lại trang.', 'loi'); });
  }

  // ---------- biểu đồ ----------
  function trungBinh(n) {
    var out = [], s = 0;
    for (var i = 0; i < bars.length; i++) { s += bars[i].close; if (i >= n) s -= bars[i - n].close; if (i >= n - 1) out.push({ time: bars[i].time, value: s / n }); }
    return out;
  }
  function mauNen() { // nến hôm nay trong phiên (tam) vẽ nhạt hơn cho tới khi có số chốt phiên
    return toi() ? { up: '#26D980', dn: '#FF4D5A', upT: '#8DEBBE', dnT: '#FF9EA5', klU: 'rgba(38,217,128,', klD: 'rgba(255,77,90,', a: '.6', aT: '.3' }
      : { up: '#0B7A35', dn: '#D71920', upT: '#7CC49A', dnT: '#EE8A8E', klU: 'rgba(11,122,53,', klD: 'rgba(215,25,32,', a: '.35', aT: '.18' };
  }
  // Số trên trục giá: thang giá kéo xuống dưới 0 (1M của mã từng có giá thấp) thì không ghi số âm
  function soGia(p) { return nf.format(Math.round(p)); }
  var LOG = 0; try { LOG = NHUNG && localStorage.getItem('itcc_bd_log') === '1' ? 1 : 0; } catch (e) {}
  function datLog() { if (chart) chart.priceScale('right').applyOptions({ mode: LOG ? 1 : 0 }); var b = $('bd-log'); if (b) b.setAttribute('aria-pressed', LOG ? 'true' : 'false'); chuKy = ''; }
  function soDiem(p) { return (p / 1000).toLocaleString('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }   // chỉ số: file ghi điểm nhân 1.000
  var soTruc = CHI_SO ? soDiem : soGia;
  // So sánh (dac-ta/so-sanh-bieu-do.md): đang chồng đường so sánh thì trục giá ghi % so với giá đóng cửa nến đầu vùng đang xem (SS.goc)
  var SS = { ds: [], sr: {}, dl: {}, gia: {}, goc: 0, i0: -1, vach: null, hen: 0 };
  function ssPct(v) { var a = Math.abs(v); return (v >= 0.05 ? '+' : v <= -0.05 ? '−' : '') + (a >= 100 ? nf.format(Math.round(a)) : a.toFixed(1).replace('.', ',')) + '%'; }
  function trucChu(p) { return SS.goc ? ssPct((p / SS.goc - 1) * 100) : soTruc(p); }
  var PF0 = { type: 'custom', minMove: 1, formatter: soTruc };   // khung phụ (MACD): không đổi theo So sánh
  var PF = { type: 'custom', minMove: 1, formatter: trucChu };
  var PF_GIA = { type: 'custom', minMove: 1, formatter: trucChu, tickmarksFormatter: function (a) { return a.map(function (p) { return p < 0 ? '' : trucChu(p); }); } };
  var PF_RSI = { type: 'custom', minMove: 1, formatter: soGia, tickmarksFormatter: function (a) { return a.map(function () { return ''; }); } };   // trục RSI chỉ ghi 30, 50, 70 (nhãn của vạch) và giá trị hiện tại
  var DS_MA = NHUNG ? [] : [[20, '#E08A00', true], [50, '#1565C0', true], [200, '#7B1FA2', false]];

  // ---------- chỉ báo (nút Fx; Hưng 23/12/2026: danh sách đường, mỗi loại MA/EMA thêm được nhiều đường; dac-ta/bieu-do-tradingview.md mục 2b) ----------
  // ts: tham số mặc định; tsTen: nhãn ô nhập; tsGh: [nhỏ nhất, lớn nhất, bước] (dac-ta/bieu-do-gia-nang-cap.md 2a mục 1)
  // nhom: tb (đường trung bình), muc (dải và mức giá), phu (khung phụ); mo: câu giải thích trong bảng Chỉ báo (cùng câu với trang Tín hiệu)
  // cb: cần công thức dùng chung assets/chi-bao.js (window.ITCC_CB), thiếu thì không hiện trong bảng (dac-ta/bieu-do-gia-nang-cap.md 2a)
  var CB = window.ITCC_CB || null, KY1 = [2, 400, 1];
  var LOAI = {
    ma: { ten: 'MA', ky: 1, nhom: 'tb', mo: 'Trung bình cộng giá đóng cửa, kỳ tự chọn' },
    ema: { ten: 'EMA', ky: 1, nhom: 'tb', mo: 'Trung bình hàm mũ, bám giá nhanh hơn MA' },
    bb: { ten: 'Bollinger', mau: '#8E8E93', w: 1, ts: [20, 2], tsTen: ['Kỳ', 'Độ lệch'], tsGh: [KY1, [0.5, 5, 0.1]], nhom: 'muc', mo: 'MA20 ± 2 độ lệch chuẩn: dải hẹp lại thường báo trước một nhịp biến động mạnh' },
    st: { ten: 'Supertrend', mau: '#0B7A35', w: 2, ts: [10, 3], tsTen: ['Kỳ', 'Hệ số'], tsGh: [KY1, [0.5, 10, 0.1]], nhom: 'muc', cb: 1, mo: 'Đường xanh dưới giá là xu hướng tăng, đường đỏ trên giá là xu hướng giảm' },
    d52: { ten: 'Đỉnh, đáy 52 tuần', mau: '#8D6E63', w: 1, nhom: 'muc', cb: 1, mo: 'Giá cao nhất và thấp nhất 250 phiên gần nhất' },
    ichi: { ten: 'Ichimoku', mau: '#2962FF', w: 1, ts: [9, 26, 52], tsTen: ['Chuyển đổi', 'Cơ sở', 'Mây B'], tsGh: [KY1, KY1, KY1], nhom: 'muc', mo: 'Giá trên mây là xu hướng tăng, dưới mây là xu hướng giảm; mây vẽ trước 26 phiên làm vùng hỗ trợ, kháng cự' },
    vwap: { ten: 'VWAP từ đỉnh, đáy 52 tuần', mau: '#00897B', w: 2, nhom: 'muc', mo: 'Giá bình quân có tính khối lượng, cộng dồn từ ngày lập đỉnh và từ ngày lập đáy 52 tuần' },
    dc: { ten: 'Donchian', mau: '#5C6BC0', w: 1, ts: [20], tsTen: ['Kỳ'], tsGh: [KY1], nhom: 'muc', mo: 'Giá cao nhất và thấp nhất 20 phiên trước đó, không tính phiên đang xem' },
    klma: { ten: 'TB khối lượng', mau: '#E08A00', w: 1, ts: [20], tsTen: ['Kỳ'], tsGh: [KY1], nhom: 'muc', cb: 1, mo: 'Trung bình khối lượng 20 phiên, vẽ trên cột khối lượng: cột vượt đường là khối lượng đột biến' },
    rsi: { ten: 'RSI', mau: '#7E57C2', w: 2, duoi: 1, ts: [14], tsTen: ['Kỳ'], tsGh: [KY1], nhom: 'phu', mo: 'Sức mạnh giá: trên 70 là quá mua, dưới 30 là quá bán' },
    macd: { ten: 'MACD', mau: '#2962FF', w: 2, duoi: 1, ts: [12, 26, 9], tsTen: ['Nhanh', 'Chậm', 'Tín hiệu'], tsGh: [KY1, KY1, KY1], nhom: 'phu', mo: 'Động lượng: MACD cắt lên đường tín hiệu là động lượng tăng' },
    stoch: { ten: 'Stochastic', mau: '#2962FF', w: 2, duoi: 1, ts: [14, 3, 3], tsTen: ['Kỳ', '%K', '%D'], tsGh: [KY1, [1, 50, 1], [1, 50, 1]], nhom: 'phu', cb: 1, mo: 'Vị trí giá trong biên 14 phiên: trên 80 quá mua, dưới 20 quá bán' },
    adx: { ten: 'ADX', mau: '#E08A00', w: 2, duoi: 1, ts: [14], tsTen: ['Kỳ'], tsGh: [KY1], nhom: 'phu', cb: 1, mo: 'Độ mạnh xu hướng: ADX trên 20–25 là có xu hướng; +DI trên −DI là xu hướng tăng' },
    mfi: { ten: 'MFI', mau: '#22AB94', w: 2, duoi: 1, ts: [14], tsTen: ['Kỳ'], tsGh: [KY1], nhom: 'phu', cb: 1, mo: 'RSI có tính khối lượng: trên 80 quá mua, dưới 20 quá bán' },
    rs: { ten: 'So với VN-Index', mau: '#00897B', w: 2, duoi: 1, ts: [20], tsTen: ['Kỳ TB'], tsGh: [KY1], nhom: 'phu', mo: 'Sức mạnh tương đối: giá mã chia VN-Index, một năm trước là 100; đường đi lên là mã mạnh hơn thị trường' },
    atr: { ten: 'ATR %', mau: '#8D6E63', w: 2, duoi: 1, ts: [14], tsTen: ['Kỳ'], tsGh: [KY1], nhom: 'phu', mo: 'Biên dao động trung bình một phiên, % giá đóng cửa, tính cả khoảng trống giá: so được giữa các mã' },
    cmf: { ten: 'CMF', mau: '#00897B', w: 2, duoi: 1, ts: [20], tsTen: ['Kỳ'], tsGh: [KY1], nhom: 'phu', mo: 'Khối lượng 20 phiên nghiêng về phiên đóng cửa gần giá cao nhất (trên 0) hay gần giá thấp nhất (dưới 0)' },
    obv: { ten: 'OBV', mau: '#2962FF', w: 2, duoi: 1, nhom: 'phu', cb: 1, mo: 'Dòng tiền theo khối lượng: OBV đi lên cùng giá là xu hướng được xác nhận' }
  };
  if (!CB) Object.keys(LOAI).forEach(function (k) { if (LOAI[k].cb) delete LOAI[k]; });
  var NHOM_CB = [['tb', 'Đường trung bình'], ['muc', 'Dải và mức giá'], ['phu', 'Khung phụ (bên dưới biểu đồ)']];
  // Bộ mẫu: bấm một lần là có đủ nhóm chỉ báo hay xem cùng nhau; thay danh sách đang dùng, Hoàn tác được (dac-ta/bieu-do-gia-nang-cap.md 2e)
  var MAU_CB = [['Xu hướng', 'MA 20, 50, 200 và ADX', [['ma', 20], ['ma', 50], ['ma', 200], ['adx']]],
    ['Dao động', 'Bollinger, RSI, MACD', [['bb'], ['rsi'], ['macd']]],
    ['Dòng tiền', 'VWAP, TB khối lượng, CMF, OBV', [['vwap'], ['klma'], ['cmf'], ['obv']]],
    ['Sức mạnh', 'MA 50, đỉnh đáy 52 tuần, so với VN-Index', [['ma', 50], ['d52'], ['rs']]]];
  function mauToi() { try { var a = JSON.parse(localStorage.getItem('itcc_bd_mau_toi') || '[]'); return Array.isArray(a) ? a.filter(function (x) { return x && LOAI[x.loai]; }) : []; } catch (e) { return []; } }
  function mauDung(m) { return m[2].filter(function (x) { return LOAI[x[0]] && !(CHI_SO && x[0] === 'rs'); }); }
  function mauBat(m) { var ds = mauDung(m); return ds.length === DS.length && ds.every(function (x) { return DS.some(function (d) { return d.loai === x[0] && (!x[1] || d.ky === x[1]); }); }); }
  function soKhungPhu() { return DS.filter(function (x) { return LOAI[x.loai].duoi; }).length; }
  function khungPhuToiDa() { return window.innerWidth <= 600 ? 2 : 3; }
  function tsDung(L, i, v) { var g = L.tsGh[i]; v = +String(v).replace(',', '.'); if (!isFinite(v)) return null; v = g[2] === 1 ? Math.round(v) : Math.round(v / g[2]) * g[2]; v = +v.toFixed(2); return v >= g[0] && v <= g[1] ? v : null; }
  function cbLuu(x) { return { loai: x.loai, ky: x.ky, mau: x.mau, w: x.w, gon: x.gon, cao: x.cao, ts: x.ts, an: x.an, net: x.net }; }
  // Đường thêm mới lấy lần lượt kỳ và màu ở đây (không có đỏ: đỏ chỉ để báo giảm, he-thong-giao-dien.md 2.3)
  var GOI_Y = { ma: [[20, '#E08A00'], [50, '#2962FF'], [200, '#9C27B0'], [10, '#22AB94'], [100, '#787B86']], ema: [[21, '#00BCD4'], [9, '#22AB94'], [50, '#7E57C2'], [200, '#787B86']] };
  var KY_MAX = 400, DS = [], AN = 0, CU = {}, soId = 0;   // DS: các chỉ báo đang dùng (gon: khung RSI/MACD đang thu gọn); AN: đang ẩn các đường trên giá; CU: lựa chọn lưu theo dạng trước 23/12/2026
  function kyDung(v) { v = Math.round(+v); return v >= 2 && v <= KY_MAX ? v : 0; }
  function themCB(loai, o) { // o: lựa chọn đã lưu (có thể hỏng hoặc thiếu trường)
    var L = LOAI[loai]; if (!L || (!L.ky && timLoai(loai))) return null;
    var x = { id: ++soId, loai: loai, mau: /^#[0-9a-f]{6}$/i.test(o.mau) ? o.mau : L.mau || GOI_Y[loai][0][1], w: [1, 2, 3, 4].indexOf(+o.w) >= 0 ? +o.w : L.w || 2 };
    if (L.ky) x.ky = kyDung(o.ky) || GOI_Y[loai][0][0];
    if (L.ts) x.ts = L.ts.map(function (d, i) { var v = Array.isArray(o.ts) ? tsDung(L, i, o.ts[i]) : null; return v === null ? d : v; });
    if (o.an && !L.duoi) x.an = 1;                              // ẩn riêng một đường trên giá (khung phụ thì dùng thu gọn)
    if (L.ky && (+o.net === 1 || +o.net === 2)) x.net = +o.net; // kiểu nét MA, EMA: 2 đứt, 1 chấm
    if (L.duoi && o.gon) x.gon = 1;
    if (L.duoi && o.cao > 0.05 && o.cao < 0.7) x.cao = +o.cao;     // phần chiều cao khung người xem đã kéo
    DS.push(x); return x;
  }
  function timLoai(loai) { return DS.filter(function (x) { return x.loai === loai; })[0]; }
  function timCB(id) { return DS.filter(function (x) { return x.id === id; })[0]; }
  function tenCB(x) { return LOAI[x.loai].ten + (x.ky ? ' ' + x.ky : x.ts ? ' (' + x.ts.map(function (v) { return String(v).replace('.', ','); }).join(', ') + ')' : ''); }
  function luaCu(loai, ky) { // màu, độ dày đã chọn ở dạng cũ, kể cả của đường đang tắt lúc chuyển
    var k = loai === 'ma' ? 'ma' + ky : loai, c = CU[k] || {};
    return { mau: k === 'ma20' && c.mau === '#E5585E' ? '#E08A00' : c.mau, w: c.w };   // màu MA20 cũ (đỏ hồng) đổi sang cam
  }
  function docCB() {
    var d = null; try { d = JSON.parse(localStorage.getItem('itcc_bd_chi_bao') || 'null'); } catch (e) {}
    if (d && Array.isArray(d.ds)) {
      d.ds.forEach(function (x) { if (x) themCB(x.loai, x); });
      AN = d.an && d.an.gia ? 1 : 0;
      if (d.cu && typeof d.cu === 'object') CU = d.cu;
      return;
    }
    CU = d && typeof d === 'object' ? d : {};                   // dạng cũ {ma20:{bat,mau,w}, …, ema:{…,ky}}: đường đang bật vào danh sách; lần đầu mở: MA20
    [['ma20', 'ma', 20], ['ma50', 'ma', 50], ['ma200', 'ma', 200], ['ema', 'ema', 21], ['bb', 'bb'], ['rsi', 'rsi'], ['macd', 'macd']].forEach(function (a) {
      var c = CU[a[0]] || {}; if (!('bat' in c ? c.bat : a[0] === 'ma20')) return;
      var g = LOAI[a[1]].ky ? GOI_Y[a[1]].filter(function (x) { return x[0] === a[2]; })[0] : null, l = luaCu(a[1], a[2]);
      themCB(a[1], { mau: l.mau || (g && g[1]), w: l.w, ky: c.ky || a[2] });
    });
  }
  function luuCB() {
    try { localStorage.setItem('itcc_bd_chi_bao', JSON.stringify({ v: 3, ds: DS.map(cbLuu), an: { gia: AN }, cu: CU })); } catch (e) {}
  }
  docCB();
  var SR = {}, popCB = null, popXY = null, DUOI = [], vachGia = null, reY = -1;   // popCB: id chỉ báo đang chọn
  function veMat() { // tên khung RSI/MACD ở góc trái; nút thu gọn/mở ở góc phải trên, chỉ hiện khi rê chuột vào khung (Hưng 23/12/2026)
    if (!NHUNG || !chart) return;
    var m = $('bd-mat'); if (!m) { m = document.createElement('div'); m.id = 'bd-mat'; vung.appendChild(m); }
    var ps = chart.panes(), h = DUOI.map(function (x, j) {
      if (!ps[j + 1]) return '';
      var t = (x.gon ? 'Mở lại ' : 'Thu gọn ') + tenCB(x);
      return '<div class="bd-pn" style="top:' + dinhPane(j + 1) + 'px;height:' + ps[j + 1].getHeight() + 'px;width:' + Math.max(0, rong()) + 'px"><span>' + tenCB(x) + '<em data-gt="' + x.id + '"></em></span>' +
        '<button type="button" class="bd-gon" data-gon="' + x.id + '" aria-expanded="' + !x.gon + '" title="' + t + '" aria-label="' + t + '">' + SVG_I(x.gon ? 'M4 13l6-6 6 6' : 'M4 7l6 6 6-6') + '</button></div>';
    }).join('');
    if (m._h !== h) { m.innerHTML = m._h = h; reKhung(); }      // chỉ dựng lại khi đổi, kẻo mất cú bấm và tiêu điểm bàn phím
    ghiTri(null);
  }
  // Giá trị chỉ báo tại nến đang rê chuột (không rê: nến cuối): khung phụ ghi cạnh tên, đường trên giá ghi dưới dòng OHLC
  function triCB(k, t) {
    return (SR[k.id] || []).filter(function (x) { return x._v && t in x._v; }).map(function (x) {
      var f = x.options().priceFormat || {}, v = x._v[t], g = LOAI[k.loai].duoi || k.loai === 'klma';
      return '<b style="color:var(--bd-m,' + x._o.color + ')">' + (!g ? nf2.format(v / 1000) : f.type === 'volume' ? gonKL(v) : k.loai === 'macd' ? nf2.format(v / 1000) : k.loai === 'rs' || !f.formatter ? nf1(v) : /%/.test(f.formatter(v)) || k.loai === 'cmf' ? f.formatter(v) : nf1(v)) + '</b>';
    }).join(' ');
  }
  function nf1(v) { return v.toFixed(1).replace('.', ',').replace('-', '−'); }
  function gonKL(v) { var a = Math.abs(v); return (a >= 1e9 ? nf2.format(v / 1e9) + ' tỷ' : a >= 1e6 ? nf2.format(v / 1e6) + ' tr' : nf.format(Math.round(v))); }
  function ghiTri(b) {
    if (!NHUNG || !chart || !bars.length) return;
    b = b || bars[bars.length - 1];
    vung.querySelectorAll('.bd-pn em').forEach(function (e) { var k = timCB(+e.getAttribute('data-gt')); e.innerHTML = k && !k.gon ? triCB(k, b.time) : ''; });
    var o = $('bd-tri'); if (!o) { o = document.createElement('div'); o.id = 'bd-tri'; $('bd-chu-thich').insertAdjacentElement('afterend', o); }
    var h = DS.filter(function (k) { return !LOAI[k.loai].duoi && !k.an && !AN; }).map(function (k) { var t = triCB(k, b.time); return t ? '<span>' + tenCB(k) + ' ' + t + '</span>' : ''; }).join('');
    if (o._h !== h) o.innerHTML = o._h = h;
  }
  function reKhung() { // khung chỉ báo đang có chuột
    vung.querySelectorAll('.bd-pn').forEach(function (d) { d.classList.toggle('re', reY >= d.offsetTop && reY < d.offsetTop + d.offsetHeight); });
  }
  function lamNoi() { // chỉ báo đang chọn: nét dày hơn, đường khác mờ đi; MA/EMA thêm vạch ngang dóng sang trục giá kèm giá trị hiện tại
    if (vachGia) { vachGia.sr.removePriceLine(vachGia.v); vachGia = null; }
    if (popCB && (!timCB(popCB) || !SR[popCB] || ((AN || timCB(popCB).an) && !LOAI[timCB(popCB).loai].duoi))) popCB = null;   // đã xóa hoặc đang ẩn
    Object.keys(SR).forEach(function (id) { SR[id].forEach(function (x) {
      if (!x._o) return;
      var chon = +id === popCB;
      x.applyOptions({ color: popCB && !chon ? x._o.color + '40' : x._o.color, lineWidth: x._o.lineWidth + (chon ? 1 : 0) });
    }); });
    var c = popCB && timCB(popCB), sr = c && LOAI[c.loai].ky && SR[popCB][0], d = sr && sr.data(), cuoi = d && d[d.length - 1];
    if (cuoi) vachGia = { sr: sr, v: sr.createPriceLine({ price: cuoi.value, color: c.mau, lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: tenCB(c) }) };
  }
  function sma(c, n) { if (CB) return CB.sma(c, n); var o = [], s = 0; for (var i = 0; i < c.length; i++) { s += c[i]; if (i >= n) s -= c[i - n]; o.push(i >= n - 1 ? s / n : null); } return o; }
  function ema(c, n) { if (CB) return CB.ema(c, n); var o = [], k = 2 / (n + 1), e = null; for (var i = 0; i < c.length; i++) { if (i === n - 1) { var s = 0; for (var j = 0; j < n; j++) s += c[j]; e = s / n; } else if (i >= n) e = c[i] * k + e * (1 - k); o.push(i >= n - 1 ? e : null); } return o; }
  function rsi(c, n) {
    var o = [null], g = 0, l = 0;
    for (var i = 1; i < c.length; i++) {
      var d = c[i] - c[i - 1], up = Math.max(d, 0), dn = Math.max(-d, 0);
      if (i <= n) { g += up / n; l += dn / n; } else { g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n; }
      o.push(i >= n ? (l === 0 ? 100 : 100 - 100 / (1 + g / l)) : null);
    }
    return o;
  }
  function nenCB(a) { return a.map(function (b) { return { time: b.time, open: b.open, high: b.high, low: b.low, close: b.close, value: b.vol }; }); }   // dạng nến của chi-bao.js
  function chuoi() { return { c: bars.map(function (b) { return b.close; }), t: bars.map(function (b) { return b.time; }), b: nenCB(bars) }; }
  // ----- chỉ báo đợt 4 (dac-ta/bieu-do-gia-nang-cap.md 2a mục 4, 9, 10): công thức viết tại đây, không cần assets/chi-bao.js -----
  function atr(b, n) { // ATR Wilder: biên thật = lớn nhất của (cao − thấp, |cao − đóng trước|, |thấp − đóng trước|); mồi bằng trung bình n biên đầu
    var o = [], e = 0;
    for (var i = 0; i < b.length; i++) {
      var tr = i ? Math.max(b[i].high - b[i].low, Math.abs(b[i].high - b[i - 1].close), Math.abs(b[i].low - b[i - 1].close)) : b[i].high - b[i].low;
      if (i < n) { e += tr / n; o.push(i === n - 1 ? e : null); } else { e = (e * (n - 1) + tr) / n; o.push(e); }
    }
    return o;
  }
  function donchian(b, n) { // n phiên TRƯỚC phiên đang xét, để nến vượt mép là thấy ngay
    var o = { tren: [], duoi: [] };
    for (var i = 0; i < b.length; i++) {
      if (i < n) { o.tren.push(null); o.duoi.push(null); continue; }
      var h = -Infinity, l = Infinity; for (var j = i - n; j < i; j++) { h = Math.max(h, b[j].high); l = Math.min(l, b[j].low); }
      o.tren.push(h); o.duoi.push(l);
    }
    return o;
  }
  function cmf(b, n) { // tổng n phiên của KL × ((đóng − thấp) − (cao − đóng)) / (cao − thấp), chia tổng KL
    var mf = b.map(function (x) { return x.high > x.low ? x.value * (2 * x.close - x.low - x.high) / (x.high - x.low) : 0; }), o = [], a = 0, v = 0;
    for (var i = 0; i < b.length; i++) { a += mf[i]; v += b[i].value; if (i >= n) { a -= mf[i - n]; v -= b[i - n].value; } o.push(i >= n - 1 && v > 0 ? a / v : null); }
    return o;
  }
  function vwapTu(tu) { // giá bình quân theo khối lượng từ phiên tu (yyyy-mm-dd), cộng dồn trên nến ngày rồi ghi theo nến đang xem
    var a = 0, v = 0, j = 0, o = [];
    for (var i = 0; i < bars.length; i++) {
      var ke = i + 1 < bars.length ? bars[i + 1].time : '9999';
      while (j < ngay.length && ngay[j].time < ke) { var x = ngay[j++]; if (x.time >= tu) { a += (x.high + x.low + x.close) / 3 * x.vol; v += x.vol; } }
      o.push(v ? a / v : null);
    }
    return o;
  }
  function ichimoku(b, n1, n2, n3) { // t: chuyển đổi, k: cơ sở, a và b: hai mép mây (chưa dời), đều là điểm giữa của giá cao nhất và thấp nhất n phiên
    var giua = function (n) {
      return b.map(function (x, i) {
        if (i < n - 1) return null;
        var hi = -Infinity, lo = Infinity; for (var j = i - n + 1; j <= i; j++) { if (b[j].high > hi) hi = b[j].high; if (b[j].low < lo) lo = b[j].low; }
        return (hi + lo) / 2;
      });
    };
    var t = giua(n1), k = giua(n2);
    return { t: t, k: k, a: t.map(function (x, i) { return x === null || k[i] === null ? null : (x + k[i]) / 2; }), b: giua(n3) };
  }
  function tuongLai(n) { // n mốc thời gian sau nến cuối (mây Ichimoku vẽ trước): ngày làm việc, đầu tuần hoặc đầu tháng theo khung đang xem
    var o = [], t = new Date(bars[bars.length - 1].time + 'T00:00:00Z'), s;
    while (o.length < n) {
      if (KHUNG === 'M') { t = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 1)); while (t.getUTCDay() % 6 === 0) t.setUTCDate(t.getUTCDate() + 1); }
      else if (KHUNG === 'W') t.setUTCDate(t.getUTCDate() - (t.getUTCDay() + 6) % 7 + 7);
      else do { t.setUTCDate(t.getUTCDate() + 1); s = t.toISOString().slice(0, 10); } while (t.getUTCDay() % 6 === 0 || NGHI_LE.indexOf(s) >= 0);
      o.push(t.toISOString().slice(0, 10));
    }
    return o;
  }
  function veMay(sr, A, B) { // tô vùng giữa hai mép mây: màu tăng khi mép A ở trên, màu giảm khi ở dưới (thư viện không có sẵn kiểu tô giữa hai đường)
    sr.attachPrimitive({ paneViews: function () { return [{ zOrder: function () { return 'bottom'; }, renderer: function () { return { draw: function (dich) {
      if (!sr.options().visible) return;
      var mn = mauNen();
      dich.useMediaCoordinateSpace(function (kg) {
        var ctx = kg.context, ts = chart.timeScale(), W = kg.mediaSize.width, tr = null;
        var to = function (len, d) { ctx.fillStyle = (len ? mn.klU : mn.klD) + (toi() ? '.2)' : '.13)'); ctx.beginPath(); ctx.moveTo(d[0], d[1]); for (var q = 2; q < d.length; q += 2) ctx.lineTo(d[q], d[q + 1]); ctx.closePath(); ctx.fill(); };
        for (var i = 0; i < A.length; i++) {
          if (A[i] === null || B[i] === null) { tr = null; continue; }
          var p = { x: ts.logicalToCoordinate(i), a: sr.priceToCoordinate(A[i]), b: sr.priceToCoordinate(B[i]), len: A[i] >= B[i] };
          if (p.x === null || p.a === null || p.b === null) { tr = null; continue; }
          if (tr && p.x >= 0 && tr.x <= W) {
            if (tr.len === p.len || tr.a === tr.b) to(p.len, [tr.x, tr.a, p.x, p.a, p.x, p.b, tr.x, tr.b]);
            else { // hai mép cắt nhau giữa hai phiên: tách tại điểm cắt, mỗi nửa một màu
              var u = (tr.a - tr.b) / ((tr.a - tr.b) - (p.a - p.b)), xm = tr.x + u * (p.x - tr.x), ym = tr.a + u * (p.a - tr.a);
              to(tr.len, [tr.x, tr.a, xm, ym, tr.x, tr.b]); to(p.len, [xm, ym, p.x, p.a, p.x, p.b]);
            }
          }
          tr = p;
        }
      });
    } }; } }]; } });
  }
  // Sức mạnh so với VN-Index: giá đóng cửa của mã chia VN-Index cùng ngày, lấy phiên chung đầu tiên làm 100.
  // Nến ngày dùng file 500 phiên; khung tuần, tháng tải thêm file lịch sử. Lấy ngày có đủ hai số cuối cùng của mỗi nến.
  var VNI = null, vniTai = {};
  function taiVNI() {
    var f = KHUNG === 'D' ? 'vnindex' : 'lich-su/vnindex';
    return vniTai[f] || (vniTai[f] = fetch('assets/data/' + f + '.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      VNI = VNI || {}; (d.bars || []).forEach(function (r) { if (r[4] > 0) VNI[r[0]] = r[4] / 1000; });
    }).catch(function () { VNI = VNI || {}; }).then(function () { vniTai[f].xong = 1; }));
  }
  function sucManh() {
    var o = [], j = 0, goc = 0, moc = String(+bars[bars.length - 1].time.slice(0, 4) - 1) + bars[bars.length - 1].time.slice(4);   // mốc 100: một năm trước
    for (var i = 0; i < bars.length; i++) {
      var ke = i + 1 < bars.length ? bars[i + 1].time : '9999', d = null;
      while (j < ngay.length && ngay[j].time < ke) { if (!ngay[j].tam && VNI[ngay[j].time]) d = ngay[j]; j++; }
      var v = d ? d.close / VNI[d.time] : null;
      if (v !== null && (!goc || bars[i].time <= moc)) goc = v;
      o.push(v);
    }
    return o.map(function (v) { return v === null ? null : v / goc * 100; });
  }
  function tbBo(v, n) { // trung bình n điểm gần nhất có số (phiên thiếu số VN-Index thì bỏ qua, không tính là 0)
    var co = [], vt = []; v.forEach(function (x, i) { if (x !== null) { co.push(x); vt.push(i); } });
    var o = v.map(function () { return null; }); sma(co, n).forEach(function (x, i) { o[vt[i]] = x; });
    return o;
  }
  var PF_1 = { type: 'custom', minMove: 0.01, formatter: function (p) { return p.toFixed(1).replace('.', ','); } };
  var PF_2 = { type: 'custom', minMove: 0.01, formatter: function (p) { return p.toFixed(2).replace('.', ',').replace('-', '−'); } };
  var PF_PT = { type: 'custom', minMove: 0.01, formatter: function (p) { return p.toFixed(2).replace('.', ',') + '%'; } };
  function taoDuong(G, k, v, o) { // một đường của chỉ báo k (trong DS); o.pane: khung phụ
    var pn = o && o.pane || 0; if (o) { o = Object.assign({}, o); delete o.pane; }
    var x = chart.addSeries(LightweightCharts.LineSeries, o = Object.assign({ color: k.mau, lineWidth: k.w, priceFormat: pn ? PF0 : PF, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false, visible: !!pn || !(AN || k.an) }, o || {}), pn);
    var d = []; v.forEach(function (y, i) { if (y !== null && isFinite(y)) d.push({ time: G.t[i], value: y }); });
    x.setData(d); x._v = {}; d.forEach(function (p) { x._v[p.time] = p.value; });
    x._o = { color: o.color, lineWidth: o.lineWidth }; (SR[k.id] = SR[k.id] || []).push(x); return x;
  }
  function donSR(het) { // gỡ series của chỉ báo đã xóa và của mọi khung phụ (het: gỡ tất cả)
    Object.keys(SR).forEach(function (id) { var k = timCB(+id); if (het || !k || LOAI[k.loai].duoi) { SR[id].forEach(function (x) { chart.removeSeries(x); }); delete SR[id]; } });
    vachGia = null;
  }
  function dungGia(k, G) { // đường trên giá của một chỉ báo: MA, EMA, Bollinger
    (SR[k.id] || []).forEach(function (x) { chart.removeSeries(x); }); delete SR[k.id]; vachGia = null;
    var c = G.c;
    if (LOAI[k.loai].ky) { taoDuong(G, k, (k.loai === 'ma' ? sma : ema)(c, k.ky), { lineStyle: k.net || 0 }); return; }
    if (k.loai === 'st') { // đường đổi màu theo hướng: xanh khi tăng (dưới giá), đỏ khi giảm (trên giá)
      var st = CB.supertrend(G.b, k.ts[0], k.ts[1]), mn = mauNen(), x = taoDuong(G, k, st.gia), dl = [];
      st.gia.forEach(function (y, i) { if (y !== null && isFinite(y)) dl.push({ time: G.t[i], value: y, color: st.huong[i] > 0 ? mn.up : mn.dn }); });
      x.setData(dl); return;
    }
    if (k.loai === 'd52') { // tính trên nến ngày (250 phiên) dù đang xem tuần hay tháng; kẻ từ phiên lập đỉnh, đáy tới nay
      var dd = CB.dinhDay52(nenCB(ngay.slice(-250)));
      [[dd.dinh, 'Đỉnh 52 tuần'], [dd.day, 'Đáy 52 tuần']].forEach(function (a) {
        if (!a[0]) return;
        var tu = G.t.length - 1; for (var i = 0; i < G.t.length; i++) if (G.t[i] >= a[0].time) { tu = i; break; }
        if (G.t.length - tu < 2) tu = Math.max(0, G.t.length - 2);
        taoDuong(G, k, G.t.map(function (t, i) { return i >= tu ? a[0].gia : null; }), { lineStyle: 2, lastValueVisible: true, title: a[1] });
      });
      return;
    }
    if (k.loai === 'vwap') { // hai mốc neo tính trên nến ngày, 250 phiên gần nhất
      var g250 = ngay.slice(-250), iH = 0, iL = 0; g250.forEach(function (x, i) { if (x.high > g250[iH].high) iH = i; if (x.low < g250[iL].low) iL = i; });
      taoDuong(G, k, vwapTu(g250[iH].time), { lineStyle: 2, lastValueVisible: true, title: 'VWAP từ đỉnh' });
      taoDuong(G, k, vwapTu(g250[iL].time), { lastValueVisible: true, title: 'VWAP từ đáy' }); return;
    }
    if (k.loai === 'dc') { var dn = donchian(G.b, k.ts[0]); taoDuong(G, k, dn.tren); taoDuong(G, k, dn.duoi); return; }
    if (k.loai === 'ichi') { // mây dời tới trước, đường trễ dời về sau (kỳ cơ sở − 1) phiên, tính cả phiên hiện tại như cách đếm quen dùng
      var ic = ichimoku(G.b, k.ts[0], k.ts[1], k.ts[2]), dich = k.ts[1] - 1, mi = mauNen(), rg = [];
      for (var q = 0; q < dich; q++) rg.push(null);
      var G2 = { t: G.t.concat(tuongLai(dich)) }, mA = rg.concat(ic.a), mB = rg.concat(ic.b);
      var sA = taoDuong(G2, k, mA, { color: mi.up, lineWidth: 1 });
      taoDuong(G2, k, mB, { color: mi.dn, lineWidth: 1 });
      veMay(sA, mA, mB);
      taoDuong(G, k, ic.k, { color: '#7E57C2' });
      taoDuong(G, k, ic.t);
      taoDuong(G, k, c.map(function (x, i) { return i + dich < c.length ? c[i + dich] : null; }), { color: '#787B86', lineWidth: 1, lineStyle: 1 });
      return;
    }
    if (k.loai === 'klma') { taoDuong(G, k, CB.sma(bars.map(function (b) { return b.vol; }), k.ts[0]), { priceScaleId: 'kl', priceFormat: { type: 'volume' } }); return; }
    var n = k.ts[0], hs = k.ts[1], m = sma(c, n), sd = m.map(function (x, i) { if (x === null) return null; var s = 0; for (var j = i - n + 1; j <= i; j++) s += (c[j] - x) * (c[j] - x); return Math.sqrt(s / n); });
    taoDuong(G, k, m, { lineStyle: 2, lineWidth: 1 });
    taoDuong(G, k, m.map(function (x, i) { return x === null ? null : x + hs * sd[i]; }));
    taoDuong(G, k, m.map(function (x, i) { return x === null ? null : x - hs * sd[i]; }));
  }
  function dungDuoi(G) { // RSI, MACD: mỗi chỉ báo một khung (pane 1, 2); khung thu gọn xếp dưới cùng
    while (chart.panes().length > 1) chart.removePane(chart.panes().length - 1);
    var duoi = DS.filter(function (x) { return LOAI[x.loai].duoi; }).sort(function (a, b) { return (a.gon || 0) - (b.gon || 0); }); DUOI = duoi;
    var c = G.c, t = G.t;
    duoi.forEach(function (k, j) {
      var o = { pane: j + 1, lastValueVisible: true };
      if (k.gon) { SR[k.id] = [chart.addSeries(LightweightCharts.LineSeries, { priceLineVisible: false, lastValueVisible: false }, j + 1)]; return; }   // thu gọn: giữ khung trống làm chỗ đặt nút mở lại
      var mucNgang = function (sr, ds) { // vạch mức (70/30, 80/20…) và trục chỉ ghi các mức đó
        ds.forEach(function (v) { sr.createPriceLine({ price: v, title: '', color: k.mau, lineWidth: 2, lineStyle: 2, axisLabelVisible: true, axisLabelColor: toi() ? '#222226' : '#F1F1F1', axisLabelTextColor: toi() ? '#F1F1F1' : '#333333' }); });
      };
      var oMuc = function (lo, hi) { // luôn thấy đủ các vạch mức
        return Object.assign({}, o, { priceFormat: PF_RSI, autoscaleInfoProvider: function (goc) { var a = goc(), g = a && a.priceRange; if (g) { g.minValue = Math.min(g.minValue, lo); g.maxValue = Math.max(g.maxValue, hi); } return a; } });
      };
      var phu = { color: '#FF9800', lastValueVisible: false }, mn = mauNen();
      if (k.loai === 'rsi') mucNgang(taoDuong(G, k, CB ? CB.rsi(G.b, k.ts[0]) : rsi(c, k.ts[0]), oMuc(22, 78)), [70, 50, 30]);
      else if (k.loai === 'stoch') {
        var sk = CB.stochastic(G.b, k.ts[0], k.ts[1], k.ts[2]);
        mucNgang(taoDuong(G, k, sk.k, oMuc(12, 88)), [80, 50, 20]); taoDuong(G, k, sk.d, Object.assign({}, oMuc(12, 88), phu));
      } else if (k.loai === 'mfi') mucNgang(taoDuong(G, k, CB.mfi(G.b, k.ts[0]), oMuc(12, 88)), [80, 50, 20]);
      else if (k.loai === 'adx') {
        var ad = CB.adx(G.b, k.ts[0]), sa = taoDuong(G, k, ad.adx, o);
        sa.createPriceLine({ price: 20, title: '', color: k.mau, lineWidth: 1, lineStyle: 2, axisLabelVisible: false });
        taoDuong(G, k, ad.pdi, Object.assign({}, o, { color: mn.up, lineWidth: 1, lastValueVisible: false }));
        taoDuong(G, k, ad.mdi, Object.assign({}, o, { color: mn.dn, lineWidth: 1, lastValueVisible: false }));
      } else if (k.loai === 'rs') {
        if (!VNI || (KHUNG !== 'D' && !(vniTai['lich-su/vnindex'] || {}).xong)) { // file VN-Index chưa về: giữ khung trống, về thì dựng lại
          SR[k.id] = [chart.addSeries(LightweightCharts.LineSeries, { priceLineVisible: false, lastValueVisible: false }, j + 1)];
          taiVNI().then(function () { if (chart && timCB(k.id)) apDungCB(); }); return;
        }
        var sm = sucManh(), oS = Object.assign({}, o, { priceFormat: PF_1 }), sS = taoDuong(G, k, sm, oS);
        sS.createPriceLine({ price: 100, title: '', color: k.mau, lineWidth: 1, lineStyle: 2, axisLabelVisible: false });
        taoDuong(G, k, tbBo(sm, k.ts[0]), Object.assign({}, oS, phu, { lineWidth: 1 }));
      } else if (k.loai === 'cmf') taoDuong(G, k, cmf(G.b, k.ts[0]), Object.assign({}, o, { priceFormat: PF_2 })).createPriceLine({ price: 0, title: '', color: k.mau, lineWidth: 1, lineStyle: 2, axisLabelVisible: false });
      else if (k.loai === 'atr') taoDuong(G, k, atr(G.b, k.ts[0]).map(function (x, i) { return x === null ? null : x / G.b[i].close * 100; }), Object.assign({}, o, { priceFormat: PF_PT }));
      else if (k.loai === 'obv') {
        var ob = CB.obv(G.b), oKL = Object.assign({}, o, { priceFormat: { type: 'volume' } });
        taoDuong(G, k, ob, oKL); taoDuong(G, k, CB.sma(ob, 20), Object.assign({}, oKL, phu, { lineWidth: 1 }));
      } else {
        var e12 = ema(c, k.ts[0]), e26 = ema(c, k.ts[1]), md = e12.map(function (x, i) { return x === null || e26[i] === null ? null : x - e26[i]; });
        var bd = md.findIndex(function (x) { return x !== null; }), sg = bd < 0 ? md.map(function () { return null; }) : md.slice(0, bd).concat(ema(md.slice(bd), k.ts[2]));
        var hs = chart.addSeries(LightweightCharts.HistogramSeries, { priceFormat: PF0, priceLineVisible: false, lastValueVisible: false }, j + 1);
        hs.setData(md.map(function (x, i) { return x === null || sg[i] === null ? null : { time: t[i], value: x - sg[i], color: x - sg[i] >= 0 ? mn.up : mn.dn }; }).filter(Boolean));
        (SR[k.id] = SR[k.id] || []).push(hs);
        taoDuong(G, k, md, o); taoDuong(G, k, sg, Object.assign({}, o, phu));
      }
    });
    if (duoi.length) { // khối giữ nguyên chiều cao: mỗi khung chỉ báo ~20% (tối thiểu 90px, đủ chỗ cho nhãn 30, 50, 70 và RSI hiện tại) hoặc cỡ người xem đã kéo, khung giá nhường chỗ
      var ps = chart.panes(), Hc = cao() - chart.timeScale().height() - duoi.length, con = Hc;
      duoi.forEach(function (k, j) { k._h = k.gon ? 30 : k.cao ? k.cao * Hc : Math.max(90, Hc * 0.2); con -= k._h; ps[j + 1].setStretchFactor(k._h); });   // 30 px: thấp nhất thư viện cho phép
      ps[0].setStretchFactor(Math.max(150, con));
      duoi.forEach(function (k, j) { if (!k.gon) chart.priceScale('right', j + 1).applyOptions({ scaleMargins: { top: 0.2, bottom: 0.08 } }); });   // chừa chỗ cho tên khung
    }
  }
  function sauCB(khongMat) { lamNoi(); if (!khongMat) veMat(); veNutAn(); var f = $('bd-fx'); if (f) f.querySelector('span').textContent = DS.length || ''; }
  function apDungCB() { // dựng lại mọi chỉ báo (đổi khung thời gian, giá mới, đổi chế độ sáng tối, hoàn tác)
    if (!NHUNG || !chart) return;
    ghiCao(); donSR(true);
    var G = chuoi();
    DS.forEach(function (k) { if (!LOAI[k.loai].duoi) dungGia(k, G); });
    dungDuoi(G); sauCB();
  }
  function capNhatCB(k) { // chỉ dựng lại phần bị đổi. k: chỉ báo vừa thêm hoặc sửa; không có k: vừa xóa một chỉ báo
    if (!NHUNG || !chart) return;
    var canDuoi = k ? LOAI[k.loai].duoi : DUOI.some(function (x) { return DS.indexOf(x) < 0; });
    if (canDuoi) ghiCao();
    donSR(false);                                               // gỡ đường của chỉ báo đã xóa; khung phụ gỡ ở đây, dựng lại ngay dưới
    var G = chuoi();
    if (k && !LOAI[k.loai].duoi) dungGia(k, G);
    if (canDuoi || DUOI.length) dungDuoi(G);
    sauCB(true);                                                // tên khung phụ vẽ ở khung hình kế (doiCB), khỏi ép trình duyệt tính bố cục hai lần
  }
  function ghiCao() { // người xem kéo vạch ngăn: nhớ cỡ khung để dựng lại, thu gọn rồi mở lại vẫn đúng cỡ
    var ps = chart.panes(), tong = 0, doi = false; if (ps.length !== DUOI.length + 1) return;
    ps.forEach(function (p) { tong += p.getStretchFactor(); });
    DUOI.forEach(function (k, j) { var h = ps[j + 1].getStretchFactor(); if (!k.gon && k._h && Math.abs(h - k._h) > 0.5) { k.cao = h / tong; k._h = h; doi = true; } });
    if (doi) luuCB();
  }
  function cbTai(x, y) { // chỉ báo nằm gần điểm bấm (đường, không tính cột MACD)
    var l = chart.timeScale().coordinateToLogical(x); if (l === null) return null;
    var b = bars[Math.max(0, Math.min(bars.length - 1, Math.round(l)))]; if (!b) return null;
    var tot = null, min = matchMedia('(pointer: coarse)').matches ? 14 : 7;
    Object.keys(SR).forEach(function (k) { SR[k].forEach(function (x) {
      if (!x._v || !x.options().visible || !(b.time in x._v)) return; var yy = x.priceToCoordinate(x._v[b.time]); if (yy !== null) yy += dinhPane(x.getPane().paneIndex());
      if (yy !== null && Math.abs(yy - y) < min) { min = Math.abs(yy - y); tot = +k; }
    }); });
    return tot;
  }
  function datDuLieu() {
    var mn = mauNen();
    chart.applyOptions({ layout: { panes: { separatorColor: toi() ? '#2E2E33' : '#E5E5E5', separatorHoverColor: toi() ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.06)' } } });
    nen.applyOptions({ upColor: mn.up, downColor: mn.dn, wickUpColor: mn.up, wickDownColor: mn.dn });
    nen.setData(bars.map(function (b) {
      if (!b.tam) return b; var c = b.close >= b.open ? mn.upT : mn.dnT;
      return { time: b.time, open: b.open, high: b.high, low: b.low, close: b.close, color: c, wickColor: c };
    }));
    kl.setData(bars.map(function (b, i) { var a = b.tam ? mn.aT : mn.a; return { time: b.time, value: b.vol, color: ((i && b.close < bars[i - 1].close) ? mn.klD : mn.klU) + a + ')' }; }));
    DS_MA.forEach(function (x) { duongMA[x[0]].setData(trungBinh(x[0])); });
    apDungCB();
    ssCap();
  }
  // ---------- So sánh: chồng tối đa 3 đường (VN-Index, chỉ số ngành của mã, mã khác) ----------
  var SS_MAU = ['#2962FF', '#9C27B0', '#00ACC1'], SS_MAX = 3, SS_NG = goc.dataset.nganh || '', SS_NGT = goc.dataset.nganhTen || '';
  function ssDoc() {
    var d = null, o = []; try { d = JSON.parse(localStorage.getItem('itcc_bd_so_sanh') || 'null'); } catch (e) {}
    ((d && Array.isArray(d.ds)) ? d.ds : []).forEach(function (k) { if (typeof k === 'string' && /^[A-Z0-9]{3,8}$/.test(k) && o.indexOf(k) < 0 && o.length < SS_MAX) o.push(k); });
    SS.ds = o;
  }
  function ssLuu() { try { localStorage.setItem('itcc_bd_so_sanh', JSON.stringify({ v: 1, ds: SS.ds })); } catch (e) {} }
  function ssTen(k) { return k === 'NGANH' ? 'Ngành ' + SS_NGT : k; }
  function ssDung() { return SS.ds.filter(function (k) { return k !== MA && (k !== 'NGANH' || SS_NG); }); }   // đối tượng vẽ được trên trang này
  function ssJson(u) { return fetch(u).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
  function ssTai(k) { // bảng ngày -> giá đóng cửa của đối tượng k; nến cũ chỉ tải khi biểu đồ đã ghép nến cũ
    var d = SS.dl[k] || (SS.dl[k] = { m: {}, ls: 0, san: 0 }), nap = function (j, c) { (j || []).forEach(function (r) { if (r[c] > 0) d.m[r[0]] = r[c]; }); };
    if (!d.tai) d.tai = (k === 'NGANH' ? ssJson('assets/data/nganh.json').then(function (j) { nap((j.series || {})[SS_NG], 1); })
      : ssJson('assets/data/' + k.toLowerCase() + '.json').then(function (j) { nap(j.bars, 4); }))
      .then(function () { d.san = 1; for (var x in d.m) return; throw 0; })
      .catch(function () { d.san = 0; d.loi = 1; baoChu('Chưa tải được số liệu của ' + ssTen(k) + ' để so sánh'); });
    if (lsGop && k !== 'NGANH' && !d.ls) { d.ls = 1; d.tai = Promise.all([d.tai, ssJson('assets/data/lich-su/' + k.toLowerCase() + '.json').then(function (j) { nap(j.bars, 4); }).catch(function () {})]); }
    return d.tai;
  }
  function ssGia(k) { // giá đóng cửa của k theo từng nến đang xem (nến tuần, tháng: phiên cuối cùng có số trong nến)
    var m = SS.dl[k].m, o = [], j = 0;
    for (var i = 0; i < bars.length; i++) {
      var ke = i + 1 < bars.length ? bars[i + 1].time : '9999', v = null;
      while (j < ngay.length && ngay[j].time < ke) { if (m[ngay[j].time]) v = m[ngay[j].time]; j++; }
      o.push(v);
    }
    return o;
  }
  function ssI0() { var r = chart.timeScale().getVisibleLogicalRange(); return r ? Math.min(bars.length - 1, Math.max(0, Math.ceil(r.from))) : 0; }
  function ssVe() { // dựng lại các đường: quy về thang giá của mã đang xem, cùng xuất phát từ giá đóng cửa nến đầu vùng đang xem
    if (!chart || !bars.length) return;
    var ds = ssDung().filter(function (k) { return SS.dl[k] && SS.dl[k].san; }), i0 = ssI0(), g0 = bars[i0].close;
    Object.keys(SS.sr).forEach(function (k) { if (ds.indexOf(k) < 0) { chart.removeSeries(SS.sr[k]); delete SS.sr[k]; delete SS.gia[k]; } });
    ds.forEach(function (k) {
      var g = SS.gia[k] = ssGia(k), j0 = -1, i, d = [];
      for (i = i0; i < g.length; i++) if (g[i] !== null) { j0 = i; break; }
      g.j0 = j0;
      if (j0 >= 0) for (i = 0; i < g.length; i++) if (g[i] !== null) d.push({ time: bars[i].time, value: g[i] * g0 / g[j0] });
      var sr = SS.sr[k] || (SS.sr[k] = chart.addSeries(LightweightCharts.LineSeries, { lineWidth: 2, priceFormat: PF, priceLineVisible: false, lastValueVisible: true, crosshairMarkerVisible: false }));
      sr.applyOptions({ color: SS_MAU[SS.ds.indexOf(k) % SS_MAU.length] }); sr.setData(d);
    });
    var bat = ds.length > 0, doi = (bat ? g0 : 0) !== SS.goc;
    SS.goc = bat ? g0 : 0; SS.i0 = i0;
    if (bat) { if (SS.vach) SS.vach.applyOptions({ price: g0 }); else SS.vach = nen.createPriceLine({ price: g0, color: '#8A8A8A', lineWidth: 1, lineStyle: 2, axisLabelVisible: false, title: '' }); }
    else if (SS.vach) { nen.removePriceLine(SS.vach); SS.vach = null; }
    if (doi) nen.applyOptions({ priceFormat: Object.assign({}, PF_GIA) });   // chữ trên trục đổi giữa giá và %
    var n = $('bd-ss'); if (n) { n.querySelector('span').textContent = ds.length || ''; n.classList.toggle('bat', bat); }
    ssChu(null);
  }
  function ssCap() { // vẽ ngay phần đã có số, phần thiếu thì tải rồi vẽ lại
    ssVe();
    var can = ssDung().filter(function (k) { var d = SS.dl[k]; return !d || (!d.san && !d.loi) || (lsGop && k !== 'NGANH' && !d.ls); });
    if (can.length) Promise.all(can.map(ssTai)).then(ssVe);
  }
  function ssGan(g, i) { while (i > g.j0 && g[i] == null) i--; return g[i]; }   // nến chưa có số của đối tượng (nến tạm tính hôm nay, phiên thiếu): lấy phiên gần nhất trước đó
  var ssCu = '';
  function ssChu(b) { // dòng chú giải: % thay đổi của mã đang xem và từng đường tính từ mốc, nút × bỏ từng đường
    var e = $('bd-ss-ct'); if (!e) return;
    var ds = Object.keys(SS.sr).sort(function (a, c) { return SS.ds.indexOf(a) - SS.ds.indexOf(c); });
    var ng = $('bd-ss-ngat');                                  // đang so sánh: dòng O/H/L/C luôn xuống dòng riêng để chú giải không nhảy chỗ khi rê chuột
    if (!SS.goc || !ds.length) { if (ssCu) { ssCu = ''; e.innerHTML = ''; e.hidden = true; if (ng) ng.hidden = true; } return; }
    var khoa = ds.join(',') + '|' + bars[SS.i0].time;          // khung chỉ dựng lại khi đổi đối tượng hoặc đổi mốc: rê chuột chỉ thay con số (nút × không bị thay dưới con trỏ)
    if (khoa !== ssCu) {
      ssCu = khoa;
      var o = function (mau, ten, k) {
        return '<span class="bd-ss-c"><i' + (mau ? ' style="background:' + mau + '"' : '') + '></i><b title="' + ten + '">' + ten + '</b><span data-ss-so="' + (k || '-') + '"></span>' +
          (k ? '<button type="button" data-ss-bo="' + k + '" title="Bỏ ' + ten + ' khỏi so sánh" aria-label="Bỏ ' + ten + ' khỏi so sánh">×</button>' : '') + '</span>';
      };
      e.innerHTML = o('', MA, '') + ds.map(function (k) { return o(SS_MAU[SS.ds.indexOf(k) % SS_MAU.length], ssTen(k), k); }).join('') +
        '<span class="bd-ss-moc">% thay đổi từ đóng cửa ' + bars[SS.i0].time.split('-').reverse().join('/') + '</span>';
      e.hidden = false; if (ng) ng.hidden = false;
    }
    b = b || bars[bars.length - 1]; var i = idx[b.time];
    e.querySelectorAll('[data-ss-so]').forEach(function (n) {
      var k = n.dataset.ssSo, g = SS.gia[k], v = k === '-' ? (i >= SS.i0 ? (b.close / SS.goc - 1) * 100 : null) : (g && g.j0 >= 0 && i >= g.j0 ? (ssGan(g, i) / g[g.j0] - 1) * 100 : null);
      var chu = v === null ? '–' : ssPct(v); if (n.textContent === chu) return;
      n.textContent = chu; n.style.color = v === null ? '' : v >= 0 ? 'var(--xanh,#0B7A35)' : 'var(--do,#D71920)';
    });
  }
  function ssDoi() { ssLuu(); if (!$('bd-ss-bang').hidden) veSS(); ssCap(); }
  function ssThem(k) {
    if (SS.ds.indexOf(k) >= 0) return true;
    if (SS.ds.length >= SS_MAX) { baoChu('So sánh tối đa ' + SS_MAX + ' đối tượng, bỏ bớt một đường để thêm'); return false; }
    if (SS.dl[k] && SS.dl[k].loi) delete SS.dl[k];             // lần trước tải lỗi: thử lại
    SS.ds.push(k); ssDoi(); return true;
  }
  function ssBo(k) { var i = SS.ds.indexOf(k); if (i < 0) return; SS.ds.splice(i, 1); ssDoi(); }
  function veSS() { // bảng So sánh
    var b = $('bd-ss-bang'); if (!b) return;
    var day = SS.ds.length >= SS_MAX, P = window.ITCC_PAGES || {};
    var muc = function (k, ten, phu) { var co = SS.ds.indexOf(k) >= 0; return '<button type="button" data-ss="' + k + '" aria-pressed="' + co + '"' + (!co && day ? ' disabled' : '') + '><b>' + ten + (co ? ' <i>đang chọn</i>' : '') + '</b>' + (phu ? '<small>' + phu + '</small>' : '') + '</button>'; };
    b.innerHTML = '<p class="bd-fx-tieu">So sánh với · ' + SS.ds.length + '/' + SS_MAX + '</p><div class="bd-fx-ds">' +
      muc('VNINDEX', 'VN-Index', CHI_SO ? 'Đang xem chính chỉ số này, sang trang mã sẽ hiện' : 'Chỉ số chung của thị trường') +
      (SS_NG ? muc('NGANH', 'Ngành ' + SS_NGT, 'Chỉ số ngành của ' + MA + ', 300 phiên gần nhất') : SS.ds.indexOf('NGANH') >= 0 ? muc('NGANH', 'Chỉ số ngành', 'Trang này không có ngành, sang trang mã sẽ hiện') : '') +
      SS.ds.filter(function (k) { return k !== 'VNINDEX' && k !== 'NGANH'; }).map(function (k) { return muc(k, k, k === MA ? 'Đang xem chính mã này, sang mã khác sẽ hiện' : ''); }).join('') + '</div>' +
      '<form class="bd-ss-f"><input name="ma" list="bd-ss-goi-y" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Thêm mã, ví dụ ' + (MA === 'FPT' ? 'HPG' : 'FPT') + '" aria-label="Mã cần so sánh"' + (day ? ' disabled' : '') + '><button type="submit"' + (day ? ' disabled' : '') + '>Thêm</button></form>' +
      '<datalist id="bd-ss-goi-y">' + Object.keys(P).filter(function (k) { return k !== MA && k !== 'VNINDEX'; }).sort().map(function (k) { return '<option value="' + k + '">'; }).join('') + '</datalist>' +
      '<p class="bd-ss-gc">Khi so sánh, trục giá ghi % thay đổi tính từ nến đầu vùng đang xem.</p>';
  }
  function ganSS() {
    var b = $('bd-ss-bang'), ct = $('bd-ss-ct'); if (!b || !ct) return;
    b.addEventListener('click', function (ev) { var n = ev.target.closest('button[data-ss]'); if (!n) return; var k = n.dataset.ss; if (SS.ds.indexOf(k) >= 0) ssBo(k); else ssThem(k); var m = b.querySelector('[data-ss="' + k + '"]'); if (m) m.focus(); });
    b.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var o = b.querySelector('input'), k = (o.value || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (!k) return;
      if (k === 'VNI') k = 'VNINDEX';
      if (k === MA) { baoChu(k + ' là mã đang xem'); return; }
      if (k !== 'VNINDEX' && !(window.ITCC_PAGES || {})[k]) { baoChu('Mã ' + k + ' chưa có hồ sơ trên web nên chưa so sánh được'); return; }
      if (ssThem(k)) { var o2 = b.querySelector('input'); if (o2 && !o2.disabled) o2.focus(); }
    });
    ct.addEventListener('click', function (ev) { var n = ev.target.closest('[data-ss-bo]'); if (n) ssBo(n.dataset.ssBo); });
    chart.timeScale().subscribeVisibleLogicalRangeChange(function () { // kéo, thu phóng: mốc 0% theo nến đầu vùng mới
      if (!SS.goc || ssI0() === SS.i0) return;
      cancelAnimationFrame(SS.hen); SS.hen = requestAnimationFrame(ssVe);
    });
    ssDoc(); if (SS.ds.length) ssCap();
  }
  function xem5(i0) { // từ nến i0 tới nến cuối, nến cuối cách trục giá 1/5 bề ngang vùng vẽ (Hưng 26/12/2026)
    chart.timeScale().setVisibleLogicalRange({ from: i0, to: bars.length - 1 + (bars.length - i0) * 0.25 });
  }
  function khoang(m) { // m tháng gần nhất
    var dt = new Date(bars[bars.length - 1].time); dt.setMonth(dt.getMonth() - m);
    var tu = dt.toISOString().slice(0, 10), i0 = 0; while (i0 < bars.length - 1 && bars[i0].time < tu) i0++;
    xem5(i0);
  }
  function taoBieuDo() {
    var hep = window.innerWidth < 600;
    chart = LightweightCharts.createChart(khung, {
      autoSize: true,
      layout: { attributionLogo: true, background: { color: '#FFFFFF' }, textColor: '#333333', fontFamily: getComputedStyle(document.body).fontFamily, fontSize: 12 },
      grid: { vertLines: { color: '#F1F1F1' }, horzLines: { color: '#F1F1F1' } },
      rightPriceScale: { borderColor: '#E5E5E5', scaleMargins: { top: 0.1, bottom: 0.22 } },
      timeScale: { borderColor: '#E5E5E5', rightOffset: NHUNG ? 2 : hep ? 6 : 10,
        tickMarkFormatter: function (t, k) { var s = typeof t === 'string' ? t : t.year + '-' + ('0' + t.month).slice(-2) + '-' + ('0' + t.day).slice(-2); return k === 0 ? s.slice(0, 4) : k === 1 ? 'Tháng ' + (+s.slice(5, 7)) : s.slice(8, 10) + '/' + s.slice(5, 7); } },
      crosshair: { mode: 0 },
      localization: { locale: 'vi-VN',
        timeFormatter: function (t) { var s = typeof t === 'string' ? t : t.year + '-' + ('0' + t.month).slice(-2) + '-' + ('0' + t.day).slice(-2); return s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4); } },
      handleScale: { axisPressedMouseMove: true, mouseWheel: true, pinch: true },
      handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: false }
    });
    nen = chart.addSeries(LightweightCharts.CandlestickSeries, { priceFormat: PF_GIA, upColor: '#0B7A35', downColor: '#D71920', borderVisible: false, wickUpColor: '#0B7A35', wickDownColor: '#D71920', priceLineColor: '#555555' });
    kl = chart.addSeries(LightweightCharts.HistogramSeries, { priceScaleId: 'kl', priceFormat: { type: 'volume' }, lastValueVisible: false, priceLineVisible: false });
    chart.priceScale('kl').applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
    DS_MA.forEach(function (x) {
      duongMA[x[0]] = chart.addSeries(LightweightCharts.LineSeries, { color: x[1], lineWidth: NHUNG ? 2 : 1.5, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false, visible: x[2] });
    });
    // chế độ tối (dac-ta/che-do-toi.md): nền, lưới, chữ trục theo chế độ; đường MA50 xám đậm đổi sang xám sáng
    datDuLieu(); datLog();
    if (window.itccBD) itccBD(chart, function () { if (nen) { datDuLieu(); chuKy = ''; } });
    var n = bars.length;
    if (NHUNG) khoang(6); else chart.timeScale().setVisibleLogicalRange({ from: Math.max(0, n - (hep ? 90 : 160)), to: n - 1 + (hep ? 6 : 10) });
    setTimeout(function () { // kéo/thu nhỏ tới mép trái: nạp nến cũ (chỉ lắng nghe sau khi khung nhìn ban đầu đã đặt xong)
      chart.timeScale().subscribeVisibleLogicalRangeChange(function (r) { if (r && r.from < 5) napLichSu(); });
    }, 300);
    chart.subscribeClick(function (p) { if (moVe && S.cc === 'tro' && p && p.point) chonTai(p.point.x, p.point.y + dinhPane(p.paneIndex || 0)); });   // point.y tính từ đỉnh khung (pane) được bấm
    chart.subscribeCrosshairMove(function (p) { var b = p && p.time ? bars[idx[typeof p.time === 'string' ? p.time : '']] : null; chuThich(b); ssChu(b); });
    chuThich(null);
    ganSS();
    requestAnimationFrame(theoDoiKhung);
  }
  // Nến cũ hơn 2 năm (dac-ta/bieu-do-tradingview.md mục 2.5): nạp một lần, ghép vào trước, giữ nguyên vùng đang xem
  // taiLS: tải và đọc file (chưa ghép, để nến ngày vẫn nhẹ); gopLS: ghép vào trước mảng nến ngày; napLichSu: ghép rồi vẽ lại, giữ vùng đang xem
  var lsTai = null, lsCu = null, lsGop = false, lanKhung = 0;
  function taiLS() {
    return lsTai || (lsTai = fetch('assets/data/lich-su/' + MA.toLowerCase() + '.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      var dau = ngay[0].time; lsCu = (d.bars || []).filter(function (r) { return r[0] < dau; }).map(function (r) { return { time: r[0], open: r[1], high: r[2], low: r[3], close: r[4], vol: r[5] }; });
    }).catch(function (e) { lsCu = []; if (e) console.warn('Nến lịch sử:', e); }));
  }
  function gopLS() { if (lsGop || !lsCu) return false; lsGop = true; if (!lsCu.length) return false; ngay = lsCu.concat(ngay); return true; }
  function napLichSu() {
    if (lsGop) return;
    taiLS().then(function () {
      if (lsGop) return;
      var ts = chart.timeScale(), vr = ts.getVisibleLogicalRange(), n0 = bars.length;
      if (!gopLS()) return;
      napBars(); datDuLieu(); chuKy = '';
      var them = bars.length - n0; if (vr) ts.setVisibleLogicalRange({ from: vr.from + them, to: vr.to + them });
    });
  }
  function chuThich(b) {
    ghiTri(b);
    b = b || bars[bars.length - 1];
    var m = mocPct(b), ch = m ? (b.close / m - 1) * 100 : null, c = ch === null ? '#8A8A8A' : ch >= 0 ? 'var(--xanh,#0B7A35)' : 'var(--do,#D71920)';   // theo biến màu của web: đổi chế độ sáng tối là đổi theo ngay (trước đây giữ màu lúc vẽ, ở chế độ tối ra đỏ đậm khó đọc)
    if (NHUNG) {
      var k = function (t, v) { return '<span class="bd-ct">' + t + ' <b style="color:' + c + '">' + nf2.format(v / 1000) + '</b></span> '; };
      $('bd-chu-thich').innerHTML = '<b class="bd-ma">' + MA + '</b>' + k('O', b.open) + k('H', b.high) + k('L', b.low) + k('C', b.close) +
        (ch === null ? '' : '<b style="color:' + c + '">' + phanTram(ch) + '</b> ') + '<span class="bd-ct">V ' + nf.format(b.vol) + '</span>' + (b.tam ? ' · <span style="color:#8A8A8A">tạm tính ' + b.tam + '</span>' : '');
      return;
    }
    $('bd-chu-thich').innerHTML = '<b>' + b.time.split('-').reverse().join('/') + '</b> · Mở ' + nf.format(b.open) + ' · Cao ' + nf.format(b.high) + ' · Thấp ' + nf.format(b.low) +
      ' · Đóng <b style="color:' + c + '">' + nf.format(b.close) + (ch === null ? '' : ' (' + phanTram(ch) + ')') + '</b> · KL ' + nf.format(b.vol) +
      (b.tam ? ' · <span style="color:#6B6B6B">tạm tính lúc ' + b.tam + '</span>' : '');
  }
  function thieuPhien(a) { // file giá có lỗ hổng phiên (phiên cuối cũ hơn phiên giao dịch gần nhất trước hôm nay): ghi một dòng, không im lặng
    if (!a || !a.parentNode) return;
    var cuoi = ngay[ngay.length - 1].time, s = phienTruoc(new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10)), ds = [];
    while (s > cuoi && ds.length < 30) { ds.unshift(s); s = phienTruoc(s); }
    if (!ds.length) return;
    var dm = function (x) { return x.slice(8, 10) + '/' + x.slice(5, 7); };
    var p = document.createElement('p'); p.className = 'src'; p.id = 'lw-thieu';
    p.textContent = 'Giá đóng cửa chưa cập nhật phiên ' + (ds.length > 2 ? dm(ds[0]) + '–' + dm(ds[ds.length - 1]) : ds.map(dm).join(', '));
    vung.appendChild(p);
  }
  function trongPhien() { // giá trong phiên (assets/trong-phien.js, chỉ trang mã nạp): thêm/thay nến hôm nay, MA tính lại theo giá tạm
    if (!window.ITCC_TP) return;
    ITCC_TP.theoDoi(MA, function (d, tv) {
      var t = d.phien, cuoi = ngay[ngay.length - 1];
      if (!t || !d.gia || t < cuoi.time || (t === cuoi.time && !cuoi.tam)) return;   // file ngày đã có số chốt phiên
      var luc = new Date(Date.parse(d.cap_nhat) + 7 * 36e5).toISOString().slice(11, 16);
      var b = { time: t, open: +d.mo || +d.gia, high: +d.cao || +d.gia, low: +d.thap || +d.gia, close: +d.gia, vol: +d.kl || 0, tam: luc, ref: +d.tham_chieu || 0 };
      if (CHI_SO) { // chỉ số chỉ có điểm hiện tại: mở = đóng cửa phiên trước, cao và thấp theo các lần đã đọc (cùng cách với thẻ Chỉ số trang chủ)
        var g = +d.gia * 1000, cu = t === cuoi.time, mo = cu ? cuoi.open : cuoi.close;
        b = { time: t, open: mo, high: Math.max(cu ? cuoi.high : mo, g), low: Math.min(cu ? cuoi.low : mo, g), close: g, vol: 0, tam: luc, ref: +d.tham_chieu * 1000 || 0 };
      }
      if (t === cuoi.time) ngay[ngay.length - 1] = b; else ngay.push(b);
      napBars(); datDuLieu(); chuThich(bars[bars.length - 1]); chuKy = '';
      var o = $('lw-tam'); if (o) o.textContent = ' · Nến ' + t.slice(8) + '/' + t.slice(5, 7) + ' tạm tính lúc ' + luc + (tv ? ' (5 phút/lần)' : ' (mỗi giờ; đăng nhập để xem 5 phút/lần)');
    });
  }

  // ---------- khởi động ----------
  {
    document.querySelectorAll('#bd-khung-tg button').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!bars.length || b.dataset.k === KHUNG) return;
        KHUNG = b.dataset.k;
        document.querySelectorAll('#bd-khung-tg button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        var lan = ++lanKhung, xong = false;
        var xem = function () {
          napBars(); datDuLieu(); chuThich(null); chuKy = '';
          var n = bars.length;
          if (KHUNG === 'D') khoang(6); else xem5(Math.max(0, n - (KHUNG === 'W' ? 104 : 120)));
        };
        // 1W: 2 năm, 1M: 10 năm gần nhất, cần nến cũ. Đã có sẵn thì ghép rồi vẽ một lần; chưa có thì chờ tối đa 400 ms, quá mới vẽ tạm bằng 500 phiên
        if (KHUNG === 'D' || lsGop) { xem(); return; }
        if (lsCu) { gopLS(); xem(); return; }
        taiLS().then(function () { xong = true; if (lan === lanKhung) { gopLS(); xem(); } });
        setTimeout(function () { if (!xong && lan === lanKhung) xem(); }, 400);
      });
      if (b.dataset.k !== 'D') ['pointerenter', 'focus', 'touchstart'].forEach(function (t) { b.addEventListener(t, function () { if (bars.length) taiLS(); }, { passive: true }); });   // rê chuột vào 1W, 1M: tải trước
    });
    var BANG = [['bd-fx', 'bd-fx-bang', veBang], ['bd-dt', 'bd-dt-bang', veDT], ['bd-them', 'bd-them-bang', veThem], ['bd-ss', 'bd-ss-bang', veSS]];
    dongBang = function () { BANG.forEach(function (x) { var n = $(x[0]), b = $(x[1]); if (b) b.hidden = true; if (n) n.setAttribute('aria-expanded', 'false'); }); dongNhom(); };
    moBang = function (id) { // mở một bảng (bấm lại là đóng), đóng các bảng khác
      var x = BANG.filter(function (y) { return y[1] === id; })[0], b = $(id), dang = b && !b.hidden;
      dongBang(); if (!b || dang) return;
      x[2](); b.hidden = false; if ($(x[0])) $(x[0]).setAttribute('aria-expanded', 'true');
      b.style.left = window.innerWidth > 600 && id !== 'bd-them-bang' && $(x[0]) ? $(x[0]).offsetLeft + 'px' : '';   // máy tính: bảng mở ngay dưới nút của nó
    };
    BANG.forEach(function (x) { if ($(x[0])) $(x[0]).addEventListener('click', function () { moBang(x[1]); }); });
    document.addEventListener('pointerdown', function (ev) {
      var t = ev.target; if (!t.closest) return;
      if (!BANG.some(function (x) { var n = $(x[0]), b = $(x[1]); return (b && b.contains(t)) || (n && n.contains(t)); }) && !t.closest('.bd-nh-bang, .bd-nut-nh')) dongBang();
    });
    bamBang = function (ev) { // bảng Chỉ báo (thêm) và bảng Đối tượng (chọn, ẩn/hiện, xóa)
      var b = ev.target.closest('button'), bang = ev.currentTarget; if (!b) return;
      var moi = null, tieu = null, d = b.dataset, doiMau = '';
      if (d.mau) {
        ghiHoanTac(); popCB = null; AN = 0; DS.length = 0; var dem = 0; doiMau = MAU_CB[+d.mau][0];
        mauDung(MAU_CB[+d.mau]).forEach(function (x) {
          if (LOAI[x[0]].duoi && ++dem > khungPhuToiDa()) return;
          var g = LOAI[x[0]].ky ? GOI_Y[x[0]].filter(function (a) { return a[0] === x[1]; })[0] : []; themCB(x[0], { ky: x[1], mau: g[1] });
        });
        moi = 'het'; tieu = '[data-mau="' + d.mau + '"]';
      } else if (d.mauToi) { // mẫu người xem tự lưu trên máy này
        ghiHoanTac(); popCB = null; AN = 0; DS.length = 0; mauToi().forEach(function (x) { themCB(x.loai, x); }); moi = 'het'; tieu = '[data-mau-toi]'; doiMau = 'Mẫu của tôi';
      } else if (d.luuMau) {
        if (!DS.length) { baoChu('Chưa bật chỉ báo nào để lưu'); return; }
        try { localStorage.setItem('itcc_bd_mau_toi', JSON.stringify(DS.map(cbLuu))); baoChu('Đã lưu Mẫu của tôi trên máy này'); } catch (e) { baoChu('Trình duyệt không cho lưu'); }
        veBang(); var nl = bang.querySelector('[data-luu-mau]'); if (nl) nl.focus(); return;
      } else if (d.them) {
        var l = d.them, co = timLoai(l);
        if (LOAI[l].duoi && !co && soKhungPhu() >= khungPhuToiDa()) { baoChu('Tắt bớt một khung phụ để thêm (tối đa ' + khungPhuToiDa() + ' khung)'); return; }
        ghiHoanTac();
        if (!LOAI[l].ky && co) DS.splice(DS.indexOf(co), 1);     // Bollinger, RSI, MACD: mỗi loại một bản, bấm lại là tắt
        else {
          var g = LOAI[l].ky ? GOI_Y[l].filter(function (a) { return !DS.some(function (x) { return x.loai === l && x.ky === a[0]; }); })[0] || GOI_Y[l][0] : [];
          var c = luaCu(l, g[0]); moi = themCB(l, { ky: g[0], mau: c.mau || g[1], w: c.w });
          if (!LOAI[l].duoi && AN) { AN = 0; moi = 'het'; }      // vừa thêm thì phải thấy: hiện lại cả nhóm đang ẩn
        }
        tieu = '[data-them="' + l + '"]';
      } else if (d.bo) { ghiHoanTac(); DS.splice(DS.indexOf(timCB(+d.bo)), 1); tieu = '.bd-fx-ten'; }
      else if (d.mat) { // con mắt từng dòng: đường trên giá thì ẩn/hiện, khung phụ thì thu gọn/mở
        var x = timCB(+d.mat); if (!x) return;
        ghiHoanTac(); if (LOAI[x.loai].duoi) x.gon = x.gon ? 0 : 1; else x.an = x.an ? 0 : 1;
        if (popCB === x.id) popCB = null; moi = x; tieu = '[data-mat="' + x.id + '"]';
      } else if (d.chon) { // bấm tên: chọn chỉ báo đó trên biểu đồ, mở thanh sửa
        var y = timCB(+d.chon); if (!y || !SR[y.id] || y.gon || ((AN || y.an) && !LOAI[y.loai].duoi)) return;
        S.chon = -1; popCB = y.id; popXY = { x: Math.min(rong() - 40, 120), y: dinhPane(SR[y.id][0].getPane().paneIndex()) + 72 };
        dongBang(); datCongCu('tro'); lamNoi(); veLai(); return;
      } else if ('anCb' in d) { doiAN(); veDT(); tieu = '[data-an-cb]'; var n0 = bang.querySelector(tieu); if (n0) n0.focus(); return; }
      else if ('anHinh' in d) { lenh('an-hinh'); tieu = '[data-an-hinh]'; var n1 = bang.querySelector(tieu); if (n1) n1.focus(); return; }
      else if (d.hinh) { // bấm tên hình: chọn hình đó trên biểu đồ
        var i = +d.hinh, h = S.hinh[i]; if (!h || h.an || S.an_hinh) return;
        popCB = null; lamNoi(); dongBang(); datCongCu('tro'); S.chon = i; veLai(); nutTrangThai(); return;
      } else if (d.matHinh) {
        var h2 = S.hinh[+d.matHinh]; if (!h2) return;
        ghiHoanTac(); if (h2.an) delete h2.an; else h2.an = 1; if (S.chon === +d.matHinh) S.chon = -1; doi();
        var n2 = bang.querySelector('[data-mat-hinh="' + d.matHinh + '"]'); if (n2) n2.focus(); return;
      } else if (d.boHinh) {
        if (!S.hinh[+d.boHinh]) return;
        ghiHoanTac(); S.hinh.splice(+d.boHinh, 1); S.chon = -1; doi();
        var n3 = bang.querySelector('.bd-fx-ten'); if (n3) n3.focus(); return;
      } else return;
      if (moi === 'het') { luuCB(); apDungCB(); veBang(); veDT(); veLai(); if (doiMau) baoTam('Đã đổi sang bộ chỉ báo ' + doiMau); } else doiCB(moi);
      var n = tieu && bang.querySelector(tieu); if (n) n.focus();
    };
    ['bd-fx-bang', 'bd-dt-bang'].forEach(function (id) { if ($(id)) $(id).addEventListener('click', bamBang); });
    veBang();
    lenh = function (l) { // nút lệnh ở hàng trên, cột công cụ, bảng ⋯
      if (l === 'hoan-tac') hoanTac(); else if (l === 'lam-lai') lamLai(); else if (l === 'xoa-het') xoaHet();
      else if (l === 'an-hinh') { S.an_hinh = S.an_hinh ? 0 : 1; S.chon = -1; veLai(); nutTrangThai(); }
      else if (l === 'log') { LOG = LOG ? 0 : 1; try { localStorage.setItem('itcc_bd_log', LOG); } catch (e) {} datLog(); }
      else if (l === 'so-sanh') { moBang('bd-ss-bang'); return; }
      else if (l === 'doi-tuong') { moBang('bd-dt-bang'); return; }
      else if (l === 've') { moTam(); return; }
    };
    goc.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-lenh]'); if (!b || b.disabled) return;
      var trongThem = !!b.closest('#bd-them-bang'); if (trongThem) dongBang();
      lenh(b.dataset.lenh);
    });
    doiAN = function () { // ẩn/hiện mọi đường chỉ báo trên giá; không dựng lại khung: cỡ khung RSI, MACD giữ nguyên
      ghiHoanTac(); AN = AN ? 0 : 1; luuCB();
      DS.forEach(function (x) { if (!LOAI[x.loai].duoi && SR[x.id]) SR[x.id].forEach(function (s) { s.applyOptions({ visible: !AN && !x.an }); }); });
      lamNoi(); veNutAn(); veLai();
    };
    window.addEventListener('pointerup', function () { if (chart) ghiCao(); });
    vung.addEventListener('pointermove', function (ev) { reY = ev.clientY - vung.getBoundingClientRect().top; reKhung(); });
    vung.addEventListener('pointerleave', function () { reY = -1; reKhung(); });
    vung.addEventListener('click', function (ev) { // thu gọn / mở lại khung RSI, MACD
      var b = ev.target.closest('.bd-gon'), x = b && timCB(+b.dataset.gon); if (!x) return;
      x.gon = x.gon ? 0 : 1; if (popCB === x.id) popCB = null;
      luuCB(); apDungCB(); veLai(); b = vung.querySelector('[data-gon="' + x.id + '"]'); if (b) b.focus();
    });
  }
  var dongBang, moBang, bamBang, lenh, doiAN;
  function xoaCB() { var x = timCB(popCB); if (!x) return; ghiHoanTac(); DS.splice(DS.indexOf(x), 1); popCB = null; doiCB(null); }
  function doiCB(k) { // hình vẽ, thanh sửa, tên khung phụ vẽ lại ở khung hình kế (theoDoiKhung); bảng Fx chỉ dựng lại khi đang mở
    luuCB(); capNhatCB(k); var b = $('bd-fx-bang'); if (b && !b.hidden) veBang(); veDT(); chuKy = '';
  }
  function suaCB(id, e) { // ô tham số trên thanh sửa: kỳ MA/EMA (ky) hoặc tham số thứ i của RSI, MACD, Bollinger (ts0, ts1, ts2)
    var x = timCB(id), o = e.dataset.o, L = x && LOAI[x.loai]; if (!x) return;
    if (o === 'ky') { var v = kyDung(e.value); if (!v) { e.value = x.ky; return; } if (v === x.ky) return; ghiHoanTac(); x.ky = v; e.value = v; }
    else {
      var i = +o.slice(2), u = tsDung(L, i, e.value), cu = x.ts[i];
      if (u !== null && x.loai === 'macd') { var t = x.ts.slice(); t[i] = u; if (t[0] >= t[1]) u = null; }   // MACD: kỳ nhanh phải nhỏ hơn kỳ chậm
      if (u === null) { e.value = String(cu).replace('.', ','); return; }
      if (u === cu) return; ghiHoanTac(); x.ts[i] = u; e.value = String(u).replace('.', ',');
    }
    doiCB(x);
  }
  function oTS(x) { // các ô tham số của một chỉ báo
    if (x.ky) return '<label>Kỳ <input type="number" inputmode="numeric" min="2" max="' + KY_MAX + '" value="' + x.ky + '" data-o="ky" data-id="' + x.id + '" aria-label="Kỳ ' + LOAI[x.loai].ten + ', 2 đến ' + KY_MAX + '"></label>';
    var L = LOAI[x.loai];
    return (x.ts || []).map(function (v, i) { var g = L.tsGh[i];
      return '<label>' + L.tsTen[i] + ' <input type="text" inputmode="decimal" value="' + String(v).replace('.', ',') + '" data-o="ts' + i + '" data-id="' + x.id + '" aria-label="' + L.ten + ': ' + L.tsTen[i] + ', ' + String(g[0]).replace('.', ',') + ' đến ' + g[1] + '"></label>'; }).join('');
  }
  var MAT = 'M2 10c1.6-3 4.6-5 8-5s6.4 2 8 5c-1.6 3-4.6 5-8 5s-6.4-2-8-5zM10 7.6a2.4 2.4 0 100 4.8 2.4 2.4 0 000-4.8z', MAT_TAT = 'M3 3l14 14M8.3 5.3A8 8 0 0118 10a9 9 0 01-2.3 2.9M5.2 6.6A9 9 0 002 10c1.6 3 4.6 5 8 5a8.5 8.5 0 003-.55';
  // biểu tượng nút (khung 20x20, nét 1,7)
  var BT = { tro: '<path d="M4 3l11 6-5 1.5L8 16z"/>', xu_huong: '<path d="M3 16L17 4"/><circle cx="3.5" cy="15.5" r="1.6" fill="currentColor"/><circle cx="16.5" cy="4.5" r="1.6" fill="currentColor"/>',
    duong_dan: '<path d="M3 16l4-6 4 3 5-8"/><path d="M12.5 5H16v3.5"/>', chu_nhat: '<rect x="3" y="5" width="14" height="10" rx="1"/>', tron: '<circle cx="10" cy="10" r="6.5"/><circle cx="10" cy="10" r="1.2" fill="currentColor"/>',
    fibo: '<path d="M3 4h14M3 8h14M3 11.5h14M3 16h14"/>', 'do': '<path d="M4 3.5h12M4 16.5h12M10 16.5V4M7 7l3-3 3 3"/>', chu: '<path d="M4 5h12M10 5v11"/>',
    mat: '<path d="' + MAT + '"/>', mat_tat: '<path d="' + MAT_TAT + '"/>', xoa_het: '<path d="M4 6h12M8 6V4h4v2M6 6l1 11h6l1-11M9 9v5M11 9v5"/>' };
  function bieuTuong(k, c) { return '<svg width="' + c + '" height="' + c + '" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + BT[k] + '</svg>'; }
  // Cột công cụ máy tính: Con trỏ + 3 nhóm (bấm: dùng công cụ lần trước của nhóm; bấm lần nữa hoặc bấm giữ: mở các công cụ cùng nhóm) + Chữ; bấm đúp: giữ công cụ
  var NHOM = [['duong', 'Đường', ['xu_huong', 'duong_dan']], ['hinh', 'Hình', ['chu_nhat', 'tron']], ['do', 'Đo', ['fibo', 'do']]];
  var TEN_NGAN = { tro: 'Con trỏ', xu_huong: 'Xu hướng', duong_dan: 'Đường dẫn', chu_nhat: 'Chữ nhật', tron: 'Vòng tròn', fibo: 'Fibonacci', 'do': 'Đo giá', chu: 'Chữ' };
  var nhomChon = { duong: 'xu_huong', hinh: 'chu_nhat', 'do': 'fibo' }, henNhom = 0, henGiu = 0, vuaGiu = false;
  try { var nc = JSON.parse(localStorage.getItem('itcc_bd_cc_nhom') || '{}'); NHOM.forEach(function (n) { if (n[2].indexOf(nc[n[0]]) >= 0) nhomChon[n[0]] = nc[n[0]]; }); } catch (e) {}
  function nhomCua(cc) { var n = NHOM.filter(function (x) { return x[2].indexOf(cc) >= 0; })[0]; return n ? n[0] : ''; }
  function chuNut(cc) { return CONG_CU[cc].ten + (cc === 'duong_dan' ? ' (bấm đúp hoặc Enter để kết thúc)' : '') + (cc === 'tro' ? ': chọn hình, kéo biểu đồ' : ''); }
  function chonCC(cc, giu) { // chọn công cụ; giu: vẽ liên tiếp nhiều hình
    var nh = nhomCua(cc);
    if (nh && nhomChon[nh] !== cc) { nhomChon[nh] = cc; try { localStorage.setItem('itcc_bd_cc_nhom', JSON.stringify(nhomChon)); } catch (e) {} capNutNhom(nh); }
    S.giu = !!giu && cc !== 'tro'; datCongCu(cc);
  }
  function capNutNhom(nh) {
    var b = goc.querySelector('[data-nhom-nut="' + nh + '"]'), cc = nhomChon[nh]; if (!b) return;
    var ten = NHOM.filter(function (x) { return x[0] === nh; })[0][1];
    b.dataset.cc = cc; b.title = chuNut(cc) + ' · bấm lần nữa: công cụ khác của nhóm ' + ten + ' · bấm đúp: giữ công cụ'; b.setAttribute('aria-label', CONG_CU[cc].ten + ', nhóm ' + ten);
    b.innerHTML = bieuTuong(cc, 18) + '<i class="bd-tg"></i>';
  }
  function dongNhom() { clearTimeout(henNhom); var f = vung.querySelector('.bd-nh-bang'); if (f) f.hidden = true; }
  function moNhom(nh, nut) {
    var f = vung.querySelector('.bd-nh-bang');
    if (!f) {
      f = document.createElement('div'); f.className = 'bd-nh-bang'; f.setAttribute('role', 'menu'); vung.appendChild(f);
      ['pointerdown', 'mousedown', 'touchstart'].forEach(function (t) { f.addEventListener(t, function (ev) { ev.stopPropagation(); }); });
      f.addEventListener('click', function (ev) { var b = ev.target.closest('[data-cc]'); if (!b) return; dongNhom(); chonCC(b.dataset.cc, false); });
    }
    var n = NHOM.filter(function (x) { return x[0] === nh; })[0];
    f.innerHTML = n[2].map(function (cc) { return '<button type="button" role="menuitemradio" data-cc="' + cc + '" aria-checked="' + (S.cc === cc) + '">' + bieuTuong(cc, 18) + '<span>' + CONG_CU[cc].ten + '</span></button>'; }).join('');
    f.style.top = Math.max(4, nut.getBoundingClientRect().top - vung.getBoundingClientRect().top) + 'px'; f.hidden = false;
  }
  function dungCot() {
    var cot = $('bd-cong-cu'); if (!cot) return;
    var nut = function (cc) { return '<button type="button" class="bd-nut" data-cc="' + cc + '" aria-pressed="false" title="' + chuNut(cc) + (cc === 'tro' ? '' : ' · bấm đúp: giữ công cụ') + '" aria-label="' + CONG_CU[cc].ten + '">' + bieuTuong(cc, 18) + '</button>'; };
    cot.innerHTML = nut('tro') + NHOM.map(function (n) { return '<button type="button" class="bd-nut bd-nut-nh" data-nhom-nut="' + n[0] + '" data-cc="' + nhomChon[n[0]] + '" aria-pressed="false" aria-haspopup="menu"></button>'; }).join('') + nut('chu') +
      '<span class="bd-ngang"></span><button type="button" class="bd-nut" data-lenh="an-hinh" aria-pressed="false"></button>' +
      '<button type="button" class="bd-nut" id="bd-xoa-het" data-lenh="xoa-het" title="Xóa hết hình trên mã này" aria-label="Xóa hết hình">' + bieuTuong('xoa_het', 18) + '</button>';
    NHOM.forEach(function (n) { capNutNhom(n[0]); });
    cot.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-cc]'); if (!b) return;
      clearTimeout(henNhom);
      if (vuaGiu) { vuaGiu = false; return; }                     // vừa bấm giữ để mở nhóm: bỏ cú bấm kèm theo
      var nh = b.dataset.nhomNut;
      if (nh && S.cc === b.dataset.cc) { henNhom = setTimeout(function () { moNhom(nh, b); }, 280); return; }   // bấm lần nữa: mở nhóm (chờ một nhịp, kẻo là bấm đúp)
      dongNhom(); chonCC(b.dataset.cc, false);
    });
    cot.addEventListener('dblclick', function (ev) { var b = ev.target.closest('[data-cc]'); if (!b || b.dataset.cc === 'tro') return; dongNhom(); chonCC(b.dataset.cc, true); });
    cot.addEventListener('pointerdown', function (ev) { var b = ev.target.closest('[data-nhom-nut]'); clearTimeout(henGiu); vuaGiu = false; if (b) henGiu = setTimeout(function () { vuaGiu = true; moNhom(b.dataset.nhomNut, b); }, 500); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (t) { cot.addEventListener(t, function () { clearTimeout(henGiu); }); });
  }
  // Điện thoại: tấm chọn công cụ trượt từ dưới lên (nút Vẽ). Gắn vào <body> để nằm trên thanh dính của trang
  var tam = null;
  function moTam() {
    dongBang();
    if (!tam) {
      tam = document.createElement('div'); tam.className = 'bd-tam'; tam.hidden = true;
      tam.innerHTML = '<div class="bd-tam-nen"></div><div class="bd-tam-hop" role="dialog" aria-modal="true" aria-label="Công cụ vẽ"><p class="bd-tam-tieu">Công cụ vẽ<button type="button" class="bd-tam-dong" aria-label="Đóng">' + SVG_I('M5 5l10 10M15 5L5 15') + '</button></p>' +
        '<div class="bd-tam-luoi">' + Object.keys(TEN_NGAN).map(function (cc) { return '<button type="button" data-cc="' + cc + '" aria-pressed="false">' + bieuTuong(cc, 22) + '<span>' + TEN_NGAN[cc] + '</span></button>'; }).join('') + '</div>' +
        '<label class="bd-tam-giu"><input type="checkbox"> Giữ công cụ để vẽ nhiều hình liền</label></div>';
      document.body.appendChild(tam);
      tam.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-cc]');
        if (b) { tam.hidden = true; chonCC(b.dataset.cc, tam.querySelector('input').checked); if ($('bd-ve-nut')) $('bd-ve-nut').focus(); }
        else if (ev.target.closest('.bd-tam-nen, .bd-tam-dong')) { tam.hidden = true; if ($('bd-ve-nut')) $('bd-ve-nut').focus(); }
      });
    }
    tam.querySelectorAll('[data-cc]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.cc === S.cc ? 'true' : 'false'); });
    tam.querySelector('input').checked = S.giu; tam.hidden = false; tam.querySelector('[aria-pressed="true"]').focus();
  }
  function veBang() { // bảng Chỉ báo: chỉ để thêm (xem, sửa, ẩn, xóa ở bảng Đối tượng và thanh sửa); 3 nhóm như trang Tín hiệu
    var b = $('bd-fx-bang'); if (!b) return;
    b.innerHTML = '<p class="bd-fx-tieu">Bộ mẫu · thay các chỉ báo đang bật</p><div class="bd-fx-mau">' + MAU_CB.map(function (m, i) {
      return '<button type="button" data-mau="' + i + '" aria-pressed="' + mauBat(m) + '"><b>' + m[0] + '</b><small>' + m[1] + '</small></button>';
    }).join('') + (mauToi().length ? '<button type="button" data-mau-toi="1"><b>Mẫu của tôi</b><small>' + mauToi().map(function (x) { return LOAI[x.loai].ten + (x.ky ? ' ' + x.ky : ''); }).join(', ') + '</small></button>' : '') + '</div><button type="button" class="bd-luu-mau" data-luu-mau="1">Lưu các chỉ báo đang bật thành Mẫu của tôi</button>' + NHOM_CB.map(function (n) {
      return '<p class="bd-fx-tieu">' + n[1] + (n[0] === 'phu' ? ' · ' + soKhungPhu() + '/' + khungPhuToiDa() : '') + '</p><div class="bd-fx-ds">' + Object.keys(LOAI).filter(function (k) { return LOAI[k].nhom === n[0] && !(CHI_SO && k === 'rs'); }).map(function (k) {
        var L = LOAI[k], bat = !L.ky && !!timLoai(k);
        return '<button type="button" data-them="' + k + '"' + (L.ky ? '' : ' aria-pressed="' + bat + '"') + '><b>' + (L.ky ? '+ ' : '') + L.ten + (bat ? ' <i>đang bật</i>' : '') + '</b><small>' + L.mo + '</small></button>';
      }).join('') + '</div>';
    }).join('');
  }
  function tenHinh(h) { return CONG_CU[h.k].ten + (h.k === 'chu' && h.s ? ': ' + h.s : ''); }
  function demDT() { // số đối tượng trên nút, và dựng lại bảng nếu đang mở
    var n = DS.length + S.hinh.length, o = $('bd-dt'); if (o) o.querySelector('span').textContent = n || '';
    var b = $('bd-dt-bang'); if (b && !b.hidden) veDT(true);
  }
  function veDT(tuDem) { // bảng Đối tượng: mọi chỉ báo và hình vẽ của mã này; bấm tên để chọn, con mắt để ẩn/hiện, thùng rác để xóa
    var b = $('bd-dt-bang'); if (!b) return; if (!tuDem) { var o = $('bd-dt'); if (o) o.querySelector('span').textContent = (DS.length + S.hinh.length) || ''; }
    var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var dong = function (mau, ten, tat, a) { // a: [thuộc tính chọn, thuộc tính mắt, thuộc tính xóa, chữ ẩn, chữ hiện]
      var m = (tat ? a[4] : a[3]) + ' ' + ten;
      return '<div class="bd-fx-dong' + (tat ? ' tat' : '') + '"><i style="background:var(--bd-m,' + mau + ')"></i><button type="button" class="bd-fx-ten" ' + a[0] + ' title="Chọn ' + esc(ten) + '">' + esc(ten) + '</button>' +
        '<button type="button" class="bd-sx" ' + a[1] + ' aria-pressed="' + !tat + '" title="' + esc(m) + '" aria-label="' + esc(m) + '">' + SVG_I(tat ? MAT_TAT : MAT) + '</button>' +
        '<button type="button" class="bd-sx" data-xoa ' + a[2] + ' title="Xóa ' + esc(ten) + '" aria-label="Xóa ' + esc(ten) + '">' + SVG_I(THUNG_RAC) + '</button></div>';
    };
    var dau = function (ten, n, tt, tat, chu) { return '<p class="bd-fx-tieu bd-dt-dau"><span>' + ten + ' (' + n + ')</span>' + (tt ? '<button type="button" class="bd-sx" ' + tt + ' aria-pressed="' + !tat + '" title="' + chu + '" aria-label="' + chu + '">' + SVG_I(tat ? MAT_TAT : MAT) + '</button>' : '') + '</p>'; };
    var coGia = DS.some(function (x) { return !LOAI[x.loai].duoi; }), h = '';
    if (DS.length) h += dau('Chỉ báo', DS.length, coGia ? 'data-an-cb' : '', AN, AN ? 'Hiện lại các đường chỉ báo trên giá' : 'Ẩn các đường chỉ báo trên giá') + DS.map(function (x) {
      var duoi = LOAI[x.loai].duoi; return dong(x.mau, tenCB(x), duoi ? x.gon : x.an, ['data-chon="' + x.id + '"', 'data-mat="' + x.id + '"', 'data-bo="' + x.id + '"', duoi ? 'Thu gọn' : 'Ẩn', duoi ? 'Mở lại' : 'Hiện']);
    }).join('');
    if (S.hinh.length) h += dau('Hình vẽ', S.hinh.length, 'data-an-hinh', S.an_hinh, S.an_hinh ? 'Hiện lại mọi hình vẽ' : 'Ẩn mọi hình vẽ') + S.hinh.map(function (x, i) {
      return dong(x.m || S.mau, tenHinh(x), x.an || S.an_hinh, ['data-hinh="' + i + '"', 'data-mat-hinh="' + i + '"', 'data-bo-hinh="' + i + '"', 'Ẩn', 'Hiện']);
    }).join('');
    b.innerHTML = h || '<p class="bd-dt-trong">Chưa có chỉ báo hay hình vẽ nào trên mã này.</p>';
  }
  function veThem() { // bảng ⋯ trên điện thoại
    var b = $('bd-them-bang'); if (!b) return;
    var muc = function (l, chu, tat) { return '<button type="button" role="menuitem" data-lenh="' + l + '"' + (tat ? ' disabled' : '') + '>' + chu + '</button>'; };
    var n = DS.length + S.hinh.length;
    var ss = Object.keys(SS.sr).length;
    b.innerHTML = muc('so-sanh', 'So sánh' + (ss ? ' (' + ss + ')' : '')) + muc('doi-tuong', 'Đối tượng' + (n ? ' (' + n + ')' : '')) + muc('hoan-tac', 'Hoàn tác', !S.hoan_tac.length) + muc('lam-lai', 'Làm lại', !S.lam_lai.length) +
      muc('an-hinh', S.an_hinh ? 'Hiện hình vẽ' : 'Ẩn hình vẽ', !S.hinh.length) + muc('log', LOG ? 'Tắt thang log' : 'Thang log (theo %)') + muc('xoa-het', 'Xóa hết hình', !S.hinh.length);
  }
  function veNutAn() { // nút con mắt: ẩn/hiện các đường trên giá (MA, EMA, Bollinger); chưa có đường nào thì không hiện nút
    var b = $('bd-an'); if (!b) return;
    b.hidden = !DS.some(function (x) { return !LOAI[x.loai].duoi; });
    b.title = AN ? 'Hiện lại các đường chỉ báo trên giá' : 'Ẩn các đường chỉ báo trên giá'; b.setAttribute('aria-label', b.title);
    b.innerHTML = SVG_I(AN ? MAT_TAT : MAT);
  }
  var pop = NHUNG ? $('bd-sua') : null;
  var NET = [[0, 'Nét liền', ''], [2, 'Nét đứt', '4 3'], [1, 'Nét chấm', '0.1 3.2']], CO_NET = { xu_huong: 1, chu_nhat: 1, tron: 1, duong_dan: 1, fibo: 1 }, CO_NEN = { chu_nhat: 0.08, tron: 0.15 };
  if (pop) {
    pop.innerHTML = '<div class="bd-hang"><b class="bd-st"></b><span class="bd-sk" hidden></span>' + MAU.map(function (m) { return '<button type="button" class="bd-sm" data-m="' + m + '" style="background:' + m + '" aria-label="Màu ' + m + '" aria-pressed="false"></button>'; }).join('') +
      '<label class="bd-smk" title="Màu khác"><input type="color" aria-label="Màu khác"></label>' +
      '</div><div class="bd-hang">' + [1, 2, 3, 4].map(function (n) { return '<button type="button" class="bd-sd" data-w="' + n + '" title="' + n + ' px" aria-label="Độ dày ' + n + ' px" aria-pressed="false"><i style="height:' + n + 'px"></i></button>'; }).join('') +
      '<span class="bd-sn" data-nhom="net"></span>' + NET.map(function (n) { return '<button type="button" class="bd-sd" data-n="' + n[0] + '" data-nhom="net" title="' + n[1] + '" aria-label="' + n[1] + '" aria-pressed="false"><svg width="18" height="6" viewBox="0 0 18 6" aria-hidden="true"><path d="M1 3h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-dasharray="' + n[2] + '"/></svg></button>'; }).join('') +
      '<select class="bd-so" data-nhom="nen" aria-label="Độ đậm nền hình">' + [[0, 'Không nền'], [0.08, 'Nền 8%'], [0.15, 'Nền 15%'], [0.3, 'Nền 30%']].map(function (o) { return '<option value="' + o[0] + '">' + o[1] + '</option>'; }).join('') + '</select>' +
      '<span class="bd-sn"></span><button type="button" class="bd-sx" data-sua-chu title="Sửa chữ" aria-label="Sửa chữ ghi chú">' + SVG_I('M13.5 3.5l3 3L7 16H4v-3z') + '</button>' +
      '<button type="button" class="bd-sx" data-nhan-doi title="Nhân đôi" aria-label="Nhân đôi hình">' + SVG_I('M8 8h8v8H8zM5 12H4V4h8v1') + '</button>' +
      '<button type="button" class="bd-sx" data-an title="Ẩn" aria-label="Ẩn chỉ báo này">' + SVG_I(MAT_TAT) + '</button>' +
      '<button type="button" class="bd-sx" data-xoa title="Xóa (Delete)" aria-label="Xóa">' + SVG_I(THUNG_RAC) + '</button></div>';
    pop.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.m) suaTT('mau', b.dataset.m);
      else if (b.dataset.w) suaTT('w', +b.dataset.w);
      else if (b.dataset.n) suaTT('net', +b.dataset.n);
      else if ('xoa' in b.dataset) { if (popCB) xoaCB(); else xoaChon(); }
      else if ('suaChu' in b.dataset) suaChu();
      else if ('nhanDoi' in b.dataset) nhanDoi();
      else if ('an' in b.dataset) {
        var x = timCB(popCB);
        if (x) { ghiHoanTac(); if (LOAI[x.loai].duoi) x.gon = 1; else x.an = 1; popCB = null; doiCB(x); }
        else if (S.chon >= 0) { ghiHoanTac(); S.hinh[S.chon].an = 1; S.chon = -1; doi(); }
      }
    });
    pop.addEventListener('change', function (ev) {
      var e = ev.target;
      if (e.type === 'color') suaTT('mau', e.value.toUpperCase());
      else if (e.classList.contains('bd-so')) suaTT('nen', +e.value);
      else if (e.dataset.id) suaCB(+e.dataset.id, e);
    });
    pop.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && ev.target.dataset && ev.target.dataset.id) ev.target.blur(); });
  }
  function suaTT(k, v) { // đổi màu, độ dày, kiểu nét, độ đậm nền của hình hoặc chỉ báo đang chọn
    var c = popCB && timCB(popCB);
    if (c) { if (k === 'nen' || c[k] === v || (k === 'net' && (c.net || 0) === v)) return; ghiHoanTac(); c[k] = v; doiCB(c); return; }
    if (S.chon < 0) return;
    var h = S.hinh[S.chon], kk = { mau: 'm', w: 'w', net: 'n', nen: 'o' }[k];
    if (k === 'mau') S.mau = v; else if (k === 'w') S.w = v;
    if (h[kk] === v || (k === 'net' && (h.n || 0) === v)) return; ghiHoanTac(); h[kk] = v; doi();
  }
  function viTriPop() {
    if (!pop) return;
    var h = !popCB && S.chon >= 0 && !keo && !oChu && S.cc === 'tro' ? S.hinh[S.chon] : null, x, y;   // đang cầm công cụ vẽ hoặc đang gõ chữ thì ẩn thanh, kẻo che mất chỗ bấm
    if (popCB && SR[popCB] && timCB(popCB)) { x = popXY.x; y = popXY.y; }
    else if (h) { var A = h.a.map(raXY).filter(Boolean); if (!A.length) { pop.hidden = true; return; } x = Math.min.apply(null, A.map(function (p) { return p.x; })); y = Math.min.apply(null, A.map(function (p) { return p.y; })); }
    else { pop.hidden = true; return; }
    var c = popCB && timCB(popCB), mau = c ? c.mau : (h.m || S.mau), day = c ? c.w : (h.w || 2), net = c ? c.net || 0 : h.n || 0;
    var sk = pop.querySelector('.bd-sk'), kk = c ? c.id + '|' + (c.ky || (c.ts || []).join(',')) : '';
    pop.querySelector('.bd-st').textContent = c ? LOAI[c.loai].ten : CONG_CU[h.k].ten;
    sk.hidden = !kk || !(c.ky || c.ts);
    if (sk.dataset.k !== kk && !sk.contains(document.activeElement)) { sk.dataset.k = kk; sk.innerHTML = kk ? oTS(c) : ''; }   // tham số chỉ báo: sửa ngay tại thanh
    pop.querySelectorAll('[data-m]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.m.toLowerCase() === String(mau).toLowerCase() ? 'true' : 'false'); });
    var mk = pop.querySelector('.bd-smk input'); if (/^#[0-9a-f]{6}$/i.test(mau) && document.activeElement !== mk) mk.value = mau;
    pop.querySelectorAll('[data-w]').forEach(function (b) { b.setAttribute('aria-pressed', +b.dataset.w === day ? 'true' : 'false'); });
    var coNet = c ? !!LOAI[c.loai].ky : !!CO_NET[h.k], coNen = !c && h.k in CO_NEN;
    pop.querySelectorAll('[data-nhom="net"]').forEach(function (b) { b.hidden = !coNet; if (b.dataset.n) b.setAttribute('aria-pressed', +b.dataset.n === net ? 'true' : 'false'); });
    var so = pop.querySelector('.bd-so'); so.hidden = !coNen; if (coNen) so.value = String(h.o >= 0 ? h.o : CO_NEN[h.k]);
    pop.querySelector('[data-sua-chu]').hidden = !(h && h.k === 'chu');
    pop.querySelector('[data-nhan-doi]').hidden = !h;
    var an = pop.querySelector('[data-an]'); an.title = c && LOAI[c.loai].duoi ? 'Thu gọn' : 'Ẩn (hiện lại ở bảng Đối tượng)'; an.setAttribute('aria-label', an.title);
    pop.hidden = false;
    if (window.innerWidth <= 600) { pop.style.left = pop.style.top = ''; pop.style.bottom = chart.timeScale().height() + 'px'; return; }   // điện thoại: thanh nằm ở đáy khung, không che nến
    pop.style.bottom = '';
    var pw = pop.offsetWidth, ph = pop.offsetHeight;
    pop.style.left = Math.max(4, Math.min(x, rong() - pw - 4)) + 'px';
    pop.style.top = (y - ph - 12 < 4 ? Math.min(y + 16, cao() - ph - 4) : y - ph - 12) + 'px';
  }

  document.querySelectorAll('#bd-mau button').forEach(function (b) { b.style.background = b.dataset.m; b.addEventListener('click', function () { datMau(b.dataset.m); }); });
  if ($('bd-xoa')) $('bd-xoa').addEventListener('click', xoaChon);
  if ($('bd-sua-chu')) $('bd-sua-chu').addEventListener('click', suaChu);
  document.querySelectorAll('#bd-ma-tb input').forEach(function (c) { c.addEventListener('change', function () { if (duongMA[c.value]) duongMA[c.value].applyOptions({ visible: c.checked }); }); });
  document.addEventListener('keydown', function (ev) {
    if (/INPUT|TEXTAREA|SELECT/.test((ev.target || {}).tagName || '') || (ev.target || {}).isContentEditable) return;
    if (ev.key === 'Escape') { dongBang(); if (tam) tam.hidden = true; if (S.tam || S.cc !== 'tro' || S.chon >= 0 || popCB) { S.tam = null; S.chon = -1; popCB = null; lamNoi(); datCongCu('tro'); nutTrangThai(); } }
    else if ((ev.key === 'Delete' || ev.key === 'Backspace') && (popCB || S.chon >= 0)) { ev.preventDefault(); if (popCB) xoaCB(); else xoaChon(); }
    else if (ev.key === 'Enter' && S.tam && CONG_CU[S.tam.k].diem === -1) { ev.preventDefault(); xongDuong(); }
    else if ((ev.ctrlKey || ev.metaKey) && (ev.key.toLowerCase() === 'y' || (ev.shiftKey && ev.key.toLowerCase() === 'z'))) { if (S.lam_lai.length) { ev.preventDefault(); lamLai(); } }
    else if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z' && S.hoan_tac.length) { ev.preventDefault(); hoanTac(); }
  });
  dungCot(); datCongCu('tro'); datMau('#FFD600'); nutTrangThai();
  // ---------- Tải trước khi sắp đổi mã (dac-ta/bieu-do-gia-nang-cap.md 2d): trang đích + file giá, tối đa 8 mã mỗi lần mở trang ----------
  function trang(m) { var P = window.ITCC_PAGES || {}; return P[m] || ''; }
  var daTT = {}, soTT = 0, maTrang = null, henTT = 0;
  function taiTruoc(m) {
    var p = trang(m); if (!p || m === MA || daTT[m] || soTT >= 8) return;
    var cn = navigator.connection; if (cn && cn.saveData) return;
    daTT[m] = 1; soTT++;
    var l = document.createElement('link'); l.rel = 'prefetch'; l.href = p; document.head.appendChild(l);
    fetch('assets/data/' + m.toLowerCase() + '.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.text() : ''; })
      .then(function (t) { if (t) try { sessionStorage.setItem('itcc_gia_' + m, Date.now() + '|' + t); } catch (e) {} }).catch(function () {});
  }
  document.addEventListener('pointerover', function (ev) { // rê chuột hoặc chạm vào liên kết sang trang mã khác (watchlist, cùng ngành…)
    var a = ev.target.closest && ev.target.closest('a[href]'); if (!a) return;
    if (!maTrang) { maTrang = {}; var P = window.ITCC_PAGES || {}; Object.keys(P).forEach(function (k) { maTrang[P[k]] = k; }); }
    var m = maTrang[(a.getAttribute('href') || '').split(/[?#]/)[0]]; if (!m) return;
    clearTimeout(henTT); henTT = setTimeout(function () { taiTruoc(m); }, 80);
  }, { passive: true });
  // ---------- Đổi mã nhanh trên trang mã (dac-ta/ho-so-ma.md, Hưng duyệt 12/12/2026) ----------
  // Chỉ máy tính: bấm vào biểu đồ để chọn, gõ mã (3 ký tự tự mở, dài hơn thì Enter) -> chuyển sang <mã>.html. Gõ 1D, 1W, 1M: đổi khung thời gian.
  if (NHUNG && window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches) (function () {
    var chon = false, go = '', hen = 0, henLoi = 0;
    var o = document.createElement('div'); o.className = 'bd-go-o'; o.hidden = true; o.setAttribute('role', 'status'); o.setAttribute('aria-live', 'polite');
    vung.appendChild(o);
    function datChon(c) { chon = c; if (!c) xoaGo(); }
    function xoaGo() { go = ''; clearTimeout(hen); if (!henLoi) o.hidden = true; }
    function hienGo() {
      clearTimeout(henLoi); henLoi = 0; o.classList.remove('loi');
      o.textContent = go + (go.length < 3 ? '_' : ''); o.hidden = false;
      clearTimeout(hen); hen = setTimeout(xoaGo, 3000);
    }
    function loi(m) {
      go = ''; clearTimeout(hen); o.classList.add('loi'); o.textContent = 'Chưa có trang mã ' + m; o.hidden = false;
      clearTimeout(henLoi); henLoi = setTimeout(function () { henLoi = 0; o.hidden = true; o.classList.remove('loi'); }, 1500);
    }
    function mo(m) {
      if (m === 'VNI' && !trang('VNI')) m = 'VNINDEX';        // web không có trang mã VNI: gõ VNI là sang VN-Index
      if (m === MA) { xoaGo(); return; }
      var p = trang(m); if (!p) { loi(m); return; }
      try { sessionStorage.setItem('itcc_go_ma', '1'); } catch (e) {}
      location.href = p;
    }
    try { if (sessionStorage.getItem('itcc_go_ma')) { sessionStorage.removeItem('itcc_go_ma'); datChon(true); } } catch (e) {}
    document.addEventListener('pointerdown', function (ev) {
      if (vung.contains(ev.target)) datChon(true);
      else if (!goc.contains(ev.target)) datChon(false); // bấm thanh công cụ, nút khung giờ trong khối: giữ chọn
    }, true);
    window.addEventListener('keydown', function (ev) {
      if (ev.ctrlKey || ev.altKey || ev.metaKey || (!chon && go !== '1' && ev.key !== '1')) return;   // 1D/1W/1M gõ được cả khi chưa bấm vào biểu đồ
      var t = ev.target || {};
      if (/INPUT|TEXTAREA|SELECT/.test(t.tagName || '') || t.isContentEditable) return;
      var k = ev.key || '';
      if (go === '1' && k.length === 1) { // không mã nào bắt đầu bằng số: 1 rồi D/W/M là đổi khung thời gian (bộ gõ Telex biến w thành ư)
        var nut = document.querySelector('#bd-khung-tg [data-k="' + ({ d: 'D', w: 'W', 'ư': 'W', m: 'M' }[k.toLowerCase()] || '-') + '"]');
        xoaGo(); if (nut && !nut.hidden) nut.click();
      } else if (/^[a-zA-Z0-9]$/.test(k)) {
        if (go.length >= 8) return;
        go += k.toUpperCase(); hienGo();
        if (go.length === 2) Object.keys(window.ITCC_PAGES || {}).filter(function (x) { return x.indexOf(go) === 0; }).slice(0, 5).forEach(taiTruoc);   // gõ tới ký tự thứ hai: tải trước các mã khớp
        if (go.length === 3) {
          var dai = Object.keys(window.ITCC_PAGES || {}).some(function (x) { return x.length > 3 && x.indexOf(go) === 0; });
          if (trang(go) || !dai || go === 'VNI') mo(go);
        }
      } else if (!go) return;            // chưa gõ gì: Esc, Delete, Backspace để công cụ vẽ xử lý như cũ
      else if (k === 'Backspace') { go = go.slice(0, -1); if (go) hienGo(); else xoaGo(); }
      else if (k === 'Escape') xoaGo();
      else if (k === 'Enter') mo(go);
      else return;
      ev.preventDefault(); ev.stopImmediatePropagation();
    }, true);
  })();

  function layGia() { // file giá trang trước vừa tải hộ (dưới 2 phút) thì dùng luôn, khỏi chờ mạng
    var d = null;
    try {
      var k = 'itcc_gia_' + MA, s = sessionStorage.getItem(k), i = s ? s.indexOf('|') : -1;
      if (i > 0 && Date.now() - +s.slice(0, i) < 120000) d = JSON.parse(s.slice(i + 1));
      Object.keys(sessionStorage).forEach(function (x) { if (x.indexOf('itcc_gia_') === 0) sessionStorage.removeItem(x); });
    } catch (e) {}
    if (d && d.bars && d.bars.length) return Promise.resolve(d);
    if (window.ITCC_GIA_SOM) return window.ITCC_GIA_SOM.then(function (x) { if (!x) throw 0; return x; });   // chartblock.html đã gọi sẵn từ lúc trình duyệt đọc tới khối
    return fetch('assets/data/' + MA.toLowerCase() + '.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); });
  }
  layGia().then(function (d) {
    ngay = (d.bars || []).map(function (r) { return { time: r[0], open: r[1], high: r[2], low: r[3], close: r[4], vol: r[5] }; });
    if (!ngay.length) throw 0;
    napBars();
    if (NHUNG) document.querySelectorAll('#bd-khung-tg button').forEach(function (b) { b.hidden = (b.dataset.k === 'W' && ngay.length < 40) || (b.dataset.k === 'M' && ngay.length < 120); });
    var a = $('lw-asof'); if (a) a.textContent = d.asof || '';
    thieuPhien(a);
    taoBieuDo();
    // Điểm nối cho khối Sự kiện và tin (dac-ta/su-kien-va-tin.md): ngày -> tọa độ x của nến chứa ngày đó (null nếu sau phiên cuối
    // hoặc ngoài khung nhìn), đáy vùng nến (trên trục thời gian), công cụ đang chọn. Dấu đặt ở #bd-vung, không đụng hình vẽ.
    window.ITCC_BD = window.ITCC_BD || {};
    ITCC_BD.vung = vung;
    ITCC_BD.xNgay = function (d) {
      if (!bars.length || d > bars[bars.length - 1].time || d < bars[0].time) return null;
      var x = chart.timeScale().logicalToCoordinate(ngayRaL(d));
      return x === null || x < 0 || x > rong() ? null : x;
    };
    ITCC_BD.day = function () { return chart.panes().length > 1 ? caoNen() : cao() - chart.timeScale().height(); };
    ITCC_BD.congCu = function () { return S.cc; };
    // Điểm nối cho Đọc vùng giá (dac-ta/doc-vung-gia.md): nến khung đang xem, nến ngày, đổi chỉ số nến <-> tọa độ x
    ITCC_BD.doc = { ma: MA, nganh: goc.dataset.nganh || '', nganhTen: goc.dataset.nganhTen || '', vung: vung, bars: function () { return bars; }, ngay: function () { return ngay; },
      xL: function (l) { return chart.timeScale().logicalToCoordinate(l); }, lX: function (x) { return chart.timeScale().coordinateToLogical(x); }, rong: rong, day: ITCC_BD.day };
    (function () { // nút Đọc vùng: file chỉ tải khi bấm lần đầu
      var n = $('bd-doc-vung'), khungBang = $('bd-doc-bang'), tai = null; if (!n || !khungBang || n._gan) return; n._gan = 1;
      n.addEventListener('click', function () {
        (tai || (tai = new Promise(function (ok, loi) { var s = document.createElement('script'); s.src = 'assets/doc-vung.js?v=9ef936da'; s.onload = ok; s.onerror = function () { tai = null; loi(); }; document.head.appendChild(s); })))
          .then(function () { ITCC_DOC_VUNG.bat(ITCC_BD.doc, n, khungBang); }).catch(function () {});
      });
    })();
    try { document.dispatchEvent(new CustomEvent('itcc-bd')); } catch (e) {}
    taiHinh();
    trongPhien();
    var cn = navigator.connection;                              // lúc trình duyệt rảnh: tải sẵn nến cũ để bấm 1W, 1M là có ngay (không tải khi bật tiết kiệm dữ liệu)
    if (!(cn && cn.saveData)) (window.requestIdleCallback || function (f) { setTimeout(f, 2000); })(function () { taiLS(); }, { timeout: 5000 });
  }).catch(function () {
    goc.style.display = 'none'; // không có file giá thì ẩn cả khối
  });
  }
})();
