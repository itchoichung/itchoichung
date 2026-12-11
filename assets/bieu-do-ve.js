/* itchoichung — Vẽ trên biểu đồ, đặc tả dac-ta/bieu-do-ve.md (Hưng duyệt 11/12/2026).
   Hai chỗ dùng chung file này:
   - Trang riêng bieu-do.html?ma=XXX (biểu đồ lớn, thanh công cụ luôn mở).
   - Khối Biểu đồ giá của trang hồ sơ mã (build/chartblock.html, #bd-goc[data-nhung]): biểu đồ như cũ (1T/3T/6T/1N, MA20/MA50,
     nến trong phiên), nút "Vẽ" mở thanh công cụ ngay tại chỗ; hình đã lưu luôn hiện (Hưng 11/12/2026).
   Nến ngày từ assets/data/<mã>.json. Hình vẽ neo theo (ngày, giá) nên đổi khung nhìn vẫn đúng chỗ.
   Lưu theo tài khoản ở bảng Supabase hinh_ve (RLS: chỉ chính chủ). Phiên đăng nhập lấy qua window.ITCC_PHIEN của auth.js. */
(function () {
  'use strict';
  if (!window.LightweightCharts) { // trang mã nạp thư viện biểu đồ bất đồng bộ (không chặn dựng phần còn lại của trang)
    var s0 = document.createElement('script'); s0.src = 'assets/vendor/lightweight-charts-4.1.3.js';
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
    chu: { ten: 'Chữ ghi chú', diem: 1 }
  };
  var nf = new Intl.NumberFormat('vi-VN');
  var $ = function (id) { return document.getElementById(id); };

  var vung = $('bd-vung'), khung = $('bd-khung'), svg = $('bd-ve'), trangThai = $('bd-trang-thai');
  if (!vung || !window.LightweightCharts) return;
  var goc = $('bd-goc'), NHUNG = !!(goc && goc.dataset.nhung); // NHUNG: khối biểu đồ trên trang hồ sơ mã
  var moVe = !NHUNG;                                          // thanh công cụ đang mở (trang riêng: luôn mở)

  var Q = new URLSearchParams(location.search), nho = '';
  try { nho = localStorage.getItem('itcc-bd-ma') || ''; } catch (e) {}
  // auth.js chỉ giữ chữ, số, '.', '-' ở ?ve= nên sau khi đăng nhập trang riêng mở lại không có ?ma=: lấy mã vừa xem
  var MA = ((NHUNG ? goc.dataset.ma : Q.get('ma')) || nho || 'HPG').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'HPG';
  if (!NHUNG) try { localStorage.setItem('itcc-bd-ma', MA); } catch (e) {}
  var VE_LAI = NHUNG ? MA.toLowerCase() + '.html' : 'bieu-do.html'; // trang quay về sau khi đăng nhập

  var S = { cc: 'tro', mau: MAU[0], hinh: [], chon: -1, tam: null, hoan_tac: [], dn: null, luu_hen: 0, da_tai: false };
  var bars = [], idx = {}, chart, nen, kl, duongMA = {};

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
    if (d > cuoi) return bars.length - 1 + soNgayLam(cuoi, d);
    var lo = 0, hi = bars.length - 1;                       // ngày nghỉ: lấy phiên liền trước
    while (lo < hi) { var m = (lo + hi + 1) >> 1; if (bars[m].time <= d) lo = m; else hi = m - 1; }
    return lo;
  }
  function lRaNgay(l) {
    l = Math.round(l);
    if (l < 0) l = 0;
    if (l <= bars.length - 1) return bars[l].time;
    return ngayCong(bars[bars.length - 1].time, l - (bars.length - 1));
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
  function veHinh(h, chon, tam) {
    var g = el('g', { 'data-i': '1' });
    var w = chon ? 3 : 2, mau = h.m || S.mau, A = h.a.map(raXY);
    if (A.some(function (a) { return !a; })) { g.remove(); return; }
    var net = { stroke: mau, 'stroke-width': w, fill: 'none', 'stroke-linecap': 'round' };
    if (tam) net['stroke-dasharray'] = '5 4';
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
        stroke: mau, 'stroke-width': w, fill: mau, 'fill-opacity': 0.08, 'stroke-dasharray': tam ? '5 4' : '' }, g);
    } else if (h.k === 'fibo') {
      var x1 = Math.min(a.x, b.x), x2 = Math.max(Math.max(a.x, b.x), rong() - 70);
      FIB.forEach(function (f) {
        var p = h.a[1].p + (h.a[0].p - h.a[1].p) * f, y = nen.priceToCoordinate(p);
        if (y === null) return;
        el('line', { x1: x1, y1: y, x2: x2, y2: y, stroke: mau, 'stroke-width': f === 0 || f === 1 ? w : 1, 'stroke-opacity': f === 0.5 || f === 0.618 ? 1 : 0.75, 'stroke-dasharray': tam ? '5 4' : '' }, g);
        nhan(g, Math.max(4, Math.min(x1 + 4, rong() - 112)), y - 4, (f * 100).toFixed(1).replace('.', ',').replace(',0', '') + '% · ' + nf.format(Math.round(p)), mau, 'start');
      });
      el('line', Object.assign({ x1: a.x, y1: a.y, x2: b.x, y2: b.y }, net, { 'stroke-dasharray': '3 4', 'stroke-width': 1 }), g);
    } else if (h.k === 'chu') {
      var t = nhan(g, a.x, a.y, h.s || '', mau, 'start', 14, true);
      if (chon && t) { var bb = t.getBBox(); el('rect', { x: bb.x - 4, y: bb.y - 3, width: bb.width + 8, height: bb.height + 6, fill: 'none', stroke: mau, 'stroke-dasharray': '3 3' }, g); }
    }
    if (chon) A.forEach(function (p) { el('circle', { cx: p.x, cy: p.y, r: 5, fill: '#FFFFFF', stroke: mau, 'stroke-width': 2 }, g); });
  }
  function nhan(g, x, y, s, mau, neo, co, dam) {
    var t = el('text', { x: x, y: y, fill: mau, 'font-size': co || 11, 'font-weight': dam ? 700 : 500, 'text-anchor': neo, 'paint-order': 'stroke', stroke: '#FFFFFF', 'stroke-width': 3, 'stroke-linejoin': 'round' }, g);
    t.textContent = s; return t;
  }
  var chuKy = '';
  function veLai() {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    svg.setAttribute('width', rong()); svg.setAttribute('height', cao()); svg.style.width = rong() + 'px'; svg.style.height = cao() + 'px';
    S.hinh.forEach(function (h, i) { veHinh(h, i === S.chon, false); });
    if (S.tam) veHinh(S.tam, false, true);
  }
  function theoDoiKhung() { // vẽ lại khi khung nhìn hoặc thang giá đổi (kéo trục giá không có sự kiện riêng)
    if (bars.length) {
      var ts = chart.timeScale(), k = [ts.logicalToCoordinate(0), ts.logicalToCoordinate(bars.length - 1), nen.priceToCoordinate(bars[bars.length - 1].close), nen.priceToCoordinate(bars[bars.length - 1].close * 1.1), rong(), cao()].join('|');
      if (k !== chuKy) { chuKy = k; veLai(); }
    }
    requestAnimationFrame(theoDoiKhung);
  }

  // ---------- chọn hình (chạm gần hình) ----------
  function kc(px, py, a, b) {
    var dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / l2)) : 0;
    return Math.hypot(px - a.x - t * dx, py - a.y - t * dy);
  }
  function trungHinh(x, y) {
    var tot = -1, min = 10;
    S.hinh.forEach(function (h, i) {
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
      } else if (h.k === 'chu') d = (x >= a.x - 6 && x <= a.x + 9 * (h.s || '').length + 6 && y >= a.y - 18 && y <= a.y + 6) ? 0 : 1e9;
      if (d < min) { min = d; tot = i; }
    });
    return tot;
  }

  // ---------- thao tác ----------
  function ghiHoanTac() { S.hoan_tac.push(JSON.stringify(S.hinh)); if (S.hoan_tac.length > 50) S.hoan_tac.shift(); }
  function doi() { veLai(); nutTrangThai(); henLuu(); }
  function datCongCu(cc) {
    S.cc = cc; S.tam = null;
    document.querySelectorAll('#bd-cong-cu [data-cc]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.cc === cc ? 'true' : 'false'); });
    svg.style.pointerEvents = cc === 'tro' ? 'none' : 'auto';
    svg.style.cursor = cc === 'tro' ? '' : 'crosshair';
    $('bd-goi-y').textContent = cc === 'tro' ? 'Chạm vào một hình để chọn, đổi màu hoặc xóa. Kéo để di chuyển biểu đồ.'
      : CONG_CU[cc].diem === 2 ? CONG_CU[cc].ten + ': chạm điểm đầu, rồi chạm điểm cuối.' : CONG_CU[cc].ten + ': chạm vào vị trí cần đặt.';
    veLai();
  }
  function viTri(ev) { var r = svg.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }
  svg.addEventListener('pointerdown', function (ev) {
    if (S.cc === 'tro') return;
    ev.preventDefault();
    var v = viTri(ev), pt = tuXY(v.x, v.y); if (!pt) return;
    var cc = CONG_CU[S.cc];
    if (cc.diem === 1) {
      var h = { k: S.cc, m: S.mau, a: [pt] };
      if (S.cc === 'chu') { var s = window.prompt('Nội dung ghi chú (tối đa 80 ký tự):', ''); if (!s || !s.trim()) return; h.s = s.trim().slice(0, 80); }
      ghiHoanTac(); S.hinh.push(h); S.chon = S.hinh.length - 1; datCongCu('tro'); doi(); return;
    }
    if (!S.tam) { S.tam = { k: S.cc, m: S.mau, a: [pt, pt] }; veLai(); return; }
    S.tam.a[1] = pt;
    if (S.tam.a[0].t === pt.t && S.tam.a[0].p === pt.p) return;          // chạm lại đúng điểm đầu: chờ điểm khác
    ghiHoanTac(); S.hinh.push(S.tam); S.chon = S.hinh.length - 1; S.tam = null; datCongCu('tro'); doi();
  });
  svg.addEventListener('pointermove', function (ev) {
    if (!S.tam) return;
    var v = viTri(ev), pt = tuXY(v.x, v.y); if (pt) { S.tam.a[1] = pt; veLai(); }
  });
  function chonTai(x, y) { S.chon = trungHinh(x, y); veLai(); nutTrangThai(); }

  function xoaChon() { if (S.chon < 0) return; ghiHoanTac(); S.hinh.splice(S.chon, 1); S.chon = -1; doi(); }
  function xoaHet() {
    if (!S.hinh.length) return;
    if (!window.confirm('Xóa hết ' + S.hinh.length + ' hình trên biểu đồ ' + MA + '?')) return;
    ghiHoanTac(); S.hinh = []; S.chon = -1; doi();
  }
  function hoanTac() { if (!S.hoan_tac.length) return; S.hinh = JSON.parse(S.hoan_tac.pop()); S.chon = -1; doi(); }
  function nutTrangThai() {
    $('bd-xoa').disabled = S.chon < 0; $('bd-xoa-het').disabled = !S.hinh.length; $('bd-hoan-tac').disabled = !S.hoan_tac.length;
    $('bd-dem').textContent = S.hinh.length ? S.hinh.length + ' hình' : 'Chưa có hình';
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
  function phien() { return typeof window.ITCC_PHIEN === 'function' ? window.ITCC_PHIEN() : Promise.resolve(null); }
  function bao(s, loai) { trangThai.innerHTML = s; trangThai.className = 'bd-trang-thai' + (loai ? ' ' + loai : ''); }
  function moiDangNhap() {
    bao('Bạn đang vẽ khi chưa đăng nhập: hình sẽ mất khi tải lại trang. <a href="dang-nhap.html?ve=' + encodeURIComponent(VE_LAI) + '">Đăng nhập</a> để lưu hình theo tài khoản.', 'canh');
  }
  function henLuu() {
    if (!S.da_tai) return;
    if (!S.dn) { moiDangNhap(); return; }
    clearTimeout(S.luu_hen); bao('Đang lưu…');
    S.luu_hen = setTimeout(luu, 700);
  }
  function luu() {
    phien().then(function (p) {
      if (!p) { S.dn = null; moiDangNhap(); return; }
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
  function taiHinh() {
    return phien().then(function (p) {
      S.dn = p;
      if (!p) { S.da_tai = true; bao('Chưa đăng nhập: vẫn vẽ được nhưng hình không được lưu. <a href="dang-nhap.html?ve=' + encodeURIComponent(VE_LAI) + '">Đăng nhập</a> để lưu.', 'canh'); return; }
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
  var UP_T = '#7CC49A', DN_T = '#EE8A8E'; // nến hôm nay trong phiên (tam) vẽ nhạt hơn cho tới khi có số chốt phiên
  var DS_MA = NHUNG ? [[20, '#E5585E', true], [50, '#4D4D4D', false]] : [[20, '#E08A00', true], [50, '#1565C0', true], [200, '#7B1FA2', false]];
  function datDuLieu() {
    nen.setData(bars.map(function (b) {
      if (!b.tam) return b; var c = b.close >= b.open ? UP_T : DN_T;
      return { time: b.time, open: b.open, high: b.high, low: b.low, close: b.close, color: c, wickColor: c };
    }));
    kl.setData(bars.map(function (b, i) { var a = b.tam ? '.18' : '.35'; return { time: b.time, value: b.vol, color: (i && b.close < bars[i - 1].close) ? 'rgba(215,25,32,' + a + ')' : 'rgba(11,122,53,' + a + ')' }; }));
    DS_MA.forEach(function (x) { duongMA[x[0]].setData(trungBinh(x[0])); });
  }
  function khoang(m) { // trang mã: 1T/3T/6T/1N; chừa ~22 px bên phải để cột giá không che nhãn ngày cuối trục
    var dt = new Date(bars[bars.length - 1].time); dt.setMonth(dt.getMonth() - m);
    var tu = dt.toISOString().slice(0, 10), i0 = 0; while (i0 < bars.length - 1 && bars[i0].time < tu) i0++;
    chart.timeScale().setVisibleLogicalRange({ from: i0, to: bars.length - 1 + Math.max(2, Math.ceil((bars.length - i0) * 22 / Math.max(khung.clientWidth - 60, 100))) });
  }
  function taoBieuDo() {
    var hep = window.innerWidth < 600;
    chart = LightweightCharts.createChart(khung, {
      autoSize: true,
      layout: { background: { color: '#FFFFFF' }, textColor: '#333333', fontFamily: "'Be Vietnam Pro', system-ui, sans-serif", fontSize: 12 },
      grid: { vertLines: { color: '#F1F1F1' }, horzLines: { color: '#F1F1F1' } },
      rightPriceScale: { borderColor: '#E5E5E5', scaleMargins: { top: 0.08, bottom: 0.22 } },
      timeScale: { borderColor: '#E5E5E5', rightOffset: NHUNG ? 2 : hep ? 6 : 10,
        tickMarkFormatter: function (t, k) { var s = typeof t === 'string' ? t : t.year + '-' + ('0' + t.month).slice(-2) + '-' + ('0' + t.day).slice(-2); return k === 0 ? s.slice(0, 4) : k === 1 ? 'Tháng ' + (+s.slice(5, 7)) : s.slice(8, 10) + '/' + s.slice(5, 7); } },
      crosshair: { mode: 0 },
      localization: { locale: 'vi-VN', priceFormatter: function (p) { return nf.format(Math.round(p)); },
        timeFormatter: function (t) { var s = typeof t === 'string' ? t : t.year + '-' + ('0' + t.month).slice(-2) + '-' + ('0' + t.day).slice(-2); return s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4); } },
      handleScale: { axisPressedMouseMove: true, mouseWheel: true, pinch: true },
      handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: false }
    });
    nen = chart.addCandlestickSeries({ upColor: '#0B7A35', downColor: '#D71920', borderVisible: false, wickUpColor: '#0B7A35', wickDownColor: '#D71920', priceLineColor: '#555555' });
    kl = chart.addHistogramSeries({ priceScaleId: 'kl', priceFormat: { type: 'volume' }, lastValueVisible: false, priceLineVisible: false });
    chart.priceScale('kl').applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
    DS_MA.forEach(function (x) {
      duongMA[x[0]] = chart.addLineSeries({ color: x[1], lineWidth: NHUNG ? 2 : 1.5, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false, visible: x[2] });
    });
    datDuLieu();
    var n = bars.length;
    if (NHUNG) khoang(6); else chart.timeScale().setVisibleLogicalRange({ from: Math.max(0, n - (hep ? 90 : 160)), to: n - 1 + (hep ? 6 : 10) });
    chart.subscribeClick(function (p) { if (moVe && S.cc === 'tro' && p && p.point) chonTai(p.point.x, p.point.y); });
    chart.subscribeCrosshairMove(function (p) { chuThich(p && p.time ? bars[idx[typeof p.time === 'string' ? p.time : '']] : null); });
    chuThich(null);
    requestAnimationFrame(theoDoiKhung);
  }
  function chuThich(b) {
    b = b || bars[bars.length - 1];
    var i = idx[b.time], tr = i ? bars[i - 1] : null, ch = tr ? (b.close / tr.close - 1) * 100 : 0, c = ch >= 0 ? '#0B7A35' : '#D71920';
    $('bd-chu-thich').innerHTML = '<b>' + b.time.split('-').reverse().join('/') + '</b> · Mở ' + nf.format(b.open) + ' · Cao ' + nf.format(b.high) + ' · Thấp ' + nf.format(b.low) +
      ' · Đóng <b style="color:' + c + '">' + nf.format(b.close) + ' (' + (ch >= 0 ? '+' : '') + ch.toFixed(2).replace('.', ',') + '%)</b> · KL ' + nf.format(b.vol) +
      (b.tam ? ' · <span style="color:#6B6B6B">tạm tính lúc ' + b.tam + '</span>' : '');
  }
  function trongPhien() { // giá trong phiên (assets/trong-phien.js, chỉ trang mã nạp): thêm/thay nến hôm nay, MA tính lại theo giá tạm
    if (!window.ITCC_TP) return;
    ITCC_TP.theoDoi(MA, function (d, tv) {
      var t = d.phien, cuoi = bars[bars.length - 1];
      if (!t || !d.gia || t < cuoi.time || (t === cuoi.time && !cuoi.tam)) return;   // file ngày đã có số chốt phiên
      var luc = new Date(Date.parse(d.cap_nhat) + 7 * 36e5).toISOString().slice(11, 16);
      var b = { time: t, open: +d.mo || +d.gia, high: +d.cao || +d.gia, low: +d.thap || +d.gia, close: +d.gia, vol: +d.kl || 0, tam: luc };
      if (t === cuoi.time) bars[bars.length - 1] = b; else bars.push(b);
      idx[t] = bars.length - 1; datDuLieu(); chuThich(b); chuKy = ''; 
      var o = $('lw-tam'); if (o) o.textContent = ' · Nến ' + t.slice(8) + '/' + t.slice(5, 7) + ' tạm tính lúc ' + luc + (tv ? ' (5 phút/lần)' : ' (mỗi giờ; đăng nhập để xem 5 phút/lần)');
    });
  }

  // ---------- khởi động ----------
  if (!NHUNG) {
    document.title = 'Vẽ trên biểu đồ ' + MA + ' | itchoichung';
    $('bd-ma').textContent = MA;
    var oMa = $('bd-o-ma'); oMa.value = MA;
    $('bd-mo').addEventListener('submit', function (ev) {
      ev.preventDefault(); var m = oMa.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (m && m !== MA) location.href = 'bieu-do.html?ma=' + m;
    });
    // nút về hồ sơ mã: chỉ hiện khi mã có trang
    fetch(MA.toLowerCase() + '.html', { method: 'HEAD' }).then(function (r) { if (r.ok) { var a = $('bd-ho-so'); a.href = MA.toLowerCase() + '.html'; a.hidden = false; } }).catch(function () {});
  } else {
    var bat = $('bd-bat');
    bat.addEventListener('click', function () { // mở/đóng thanh công cụ vẽ ngay trên trang mã
      moVe = !moVe; goc.classList.toggle('bd-mo-ve', moVe); bat.setAttribute('aria-expanded', moVe ? 'true' : 'false');
      $('bd-thanh').hidden = !moVe;
      if (!moVe) { S.chon = -1; datCongCu('tro'); } else nutTrangThai();
    });
    document.querySelectorAll('#lw-range button[data-m]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!bars.length) return;
        document.querySelectorAll('#lw-range button[data-m]').forEach(function (x) { x.classList.toggle('on', x === b); });
        khoang(+b.dataset.m);
      });
    });
    document.querySelectorAll('#lw-range button[data-ma]').forEach(function (b) {
      b.addEventListener('click', function () { var on = b.classList.toggle('on'); b.setAttribute('aria-pressed', on ? 'true' : 'false'); if (duongMA[b.dataset.ma]) duongMA[b.dataset.ma].applyOptions({ visible: on }); });
    });
  }

  document.querySelectorAll('#bd-cong-cu [data-cc]').forEach(function (b) { b.addEventListener('click', function () { datCongCu(b.dataset.cc === S.cc && b.dataset.cc !== 'tro' ? 'tro' : b.dataset.cc); }); });
  document.querySelectorAll('#bd-mau button').forEach(function (b) { b.style.background = b.dataset.m; b.addEventListener('click', function () { datMau(b.dataset.m); }); });
  $('bd-xoa').addEventListener('click', xoaChon);
  $('bd-xoa-het').addEventListener('click', xoaHet);
  $('bd-hoan-tac').addEventListener('click', hoanTac);
  document.querySelectorAll('#bd-ma-tb input').forEach(function (c) { c.addEventListener('change', function () { if (duongMA[c.value]) duongMA[c.value].applyOptions({ visible: c.checked }); }); });
  document.addEventListener('keydown', function (ev) {
    if (!moVe || /INPUT|TEXTAREA|SELECT/.test((ev.target || {}).tagName || '')) return; // trang mã: phím tắt chỉ khi đang mở công cụ vẽ
    if (ev.key === 'Escape') { S.tam = null; datCongCu('tro'); }
    else if ((ev.key === 'Delete' || ev.key === 'Backspace') && S.chon >= 0) { ev.preventDefault(); xoaChon(); }
    else if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z') { ev.preventDefault(); hoanTac(); }
  });
  datCongCu('tro'); datMau(MAU[0]); nutTrangThai();

  fetch('assets/data/' + MA.toLowerCase() + '.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
    bars = (d.bars || []).map(function (r) { return { time: r[0], open: r[1], high: r[2], low: r[3], close: r[4], vol: r[5] }; });
    if (!bars.length) throw 0;
    bars.forEach(function (b, i) { idx[b.time] = i; });
    if (NHUNG) { var a = $('lw-asof'); if (a) a.textContent = d.asof || ''; }
    else $('bd-ngay').textContent = 'Giá đóng cửa đến ' + (d.asof || bars[bars.length - 1].time.split('-').reverse().join('/')) + ', đã điều chỉnh theo sự kiện quyền.';
    taoBieuDo();
    taiHinh();
    trongPhien();
  }).catch(function () {
    if (NHUNG) { goc.style.display = 'none'; return; } // trang mã: không có file giá thì ẩn cả khối như trước
    vung.classList.add('bd-loi');
    $('bd-chu-thich').textContent = 'Chưa có dữ liệu giá cho mã ' + MA + '. Thử mã khác, ví dụ HPG, FPT, VCB.';
    bao('', '');
  });
  }
})();
