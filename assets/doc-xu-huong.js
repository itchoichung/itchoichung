/* itchoichung — trang Đọc xu hướng (doc-xu-huong.html), chỉ admin. Đặc tả: dac-ta/doc-xu-huong-web.md (kho công cụ).
   Danh sách và nhãn đọc từ Supabase bảng doc_xu_huong (RLS chỉ admin), nến đọc từ assets/data/<mã>.json. File này chỉ hiển thị.
   Bản gốc build/doc_xu_huong/trang.js; build.py chép sang assets/doc-xu-huong.js. */
(function () {
  'use strict';
  var goc = document.getElementById('dxh'); if (!goc) return;
  var SB = 'https://jbsvjwcjbeoeqzdzrlbt.supabase.co', SBK = 'sb_publishable_lWtx4QgQ4d80zVLt2K7XsA_-nDLBUzc';   // khóa công khai, dữ liệu bảo vệ bằng RLS
  var THU_VIEN = 'assets/vendor/lightweight-charts-5.4.0.js', KHOA = 'itcc_dxh_xem', NGAY_NHO = 14;
  var $ = function (id) { return document.getElementById(id); };
  var nf = {}, so = function (x, n) { if (x == null || !isFinite(x)) return '–'; n = n == null ? 2 : n; return (nf[n] || (nf[n] = new Intl.NumberFormat('vi-VN', { minimumFractionDigits: n, maximumFractionDigits: n }))).format(x); };
  var pt = function (x) { return x == null || !isFinite(x) ? '–' : (x > 0 ? '+' : x < 0 ? '−' : '') + so(Math.abs(x)) + '%'; };
  var lop = function (x) { return x > 0 ? 'tang' : x < 0 ? 'giam' : ''; };
  var dmy = function (s) { return s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '–'; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var TT = { tang: 'tăng', giam: 'giảm', di_ngang: 'đi ngang', chua_ro: 'chưa rõ' };
  var WY = { day: 'Trong vùng, sau đợt giảm', dinh: 'Trong vùng, sau đợt tăng', sos: 'Đã vượt đỉnh vùng, chưa chốt', len: 'Đã thoát vùng đi lên', xuong: 'Đã thoát vùng đi xuống', khong: 'Vùng hết hạn, chưa thoát', chua: 'Chưa có vùng' };
  var T = null, D = {}, TEN = {}, CB = {}, DIEN = {}, tab = 1, DS = [], MA = null, lan = 0, choXem = null, dangLui = false, tuChon = false, KE = null, dien = matchMedia('(max-width:900px)');
  var xem = doc(), luc = JSON.parse(JSON.stringify(xem)), henXem = 0, goi = {}, gia = {};

  function doc() { try { return JSON.parse(localStorage.getItem(KHOA)) || {}; } catch (e) { return {}; } }
  function luu() { try { localStorage.setItem(KHOA, JSON.stringify(xem)); } catch (e) {} }
  function daXem(d, kho) { var x = kho[d.ma]; return !!x && x.k === d.khoa && Date.parse(T.phien) - Date.parse(x.n) < NGAY_NHO * 864e5; }
  function theoDoi(ma) { var t = window.ITCC_THEO_DOI; return !!(t && t.san_sang && t.co(ma)); }

  function bao(chu, kieu) {
    var b = $('dx-bao'); b.hidden = !chu; b.textContent = chu || ''; $('dx-than').hidden = !!chu;
    if (kieu === 'dn') { var a = document.createElement('a'); a.href = 'dang-nhap.html?ve=doc-xu-huong.html'; a.textContent = 'Đăng nhập'; b.appendChild(document.createTextNode(' ')); b.appendChild(a); }
    if (kieu === 'lai') { var n = document.createElement('button'); n.type = 'button'; n.textContent = 'Thử lại'; n.onclick = khoiDong; b.appendChild(n); }
  }
  function api(duong, body) {   // hỏi lại phiên mỗi lần gọi: mở trang lâu thì token tự làm mới
    return window.ITCC_PHIEN().then(function (p) {
      if (!p) throw new Error('hết phiên đăng nhập');
      return fetch(SB + duong, { method: body ? 'POST' : 'GET', body: body ? JSON.stringify(body) : undefined, cache: 'no-store',
        headers: { apikey: SBK, Authorization: 'Bearer ' + p.access_token, 'Content-Type': 'application/json' } });
    }).then(function (r) { if (!r.ok) throw new Error('lỗi ' + r.status); return r.json(); });
  }
  function json(f) { return fetch(f, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('lỗi ' + r.status); return r.json(); }); }

  // ---------- danh sách ----------
  function trangThai(d) {
    return 'Chính ' + TT[d.chinh[0]] + ', trung hạn ' + TT[d.trung[0]] + '. ' + WY[d.wy[0]];
  }
  function dong(d, ly) {
    var t = TEN[d.ma] || {}, m = d.moc || {}, cb = CB[d.ma], ngang = m.vt != null;
    var nhan = (d.nhom && d.cach === 0 && tab === 1 ? '<span class="dx-nhan">mới</span>' : '') + (cb ? '<span class="dx-nhan cb">' + esc(cb.map(function (k) { return DIEN[k] || k; }).join(', ')) + '</span>' : '');
    var x = tab === 1 && d.khoa && daXem(d, xem);
    return '<li><button type="button" class="dx-dong' + (x ? ' xem' : '') + '" data-ma="' + d.ma + '"' + (d.ma === MA ? ' aria-current="true"' : '') + '>' +
      '<span class="dx-h1"><span class="dx-ma">' + d.ma + (theoDoi(d.ma) ? ' <span aria-label="đang theo dõi">★</span>' : '') + '</span>' + nhan + '<span class="dx-ng">' + esc(t.nganh || '') + '</span>' +
      '<span class="dx-gia">' + so(d.gia) + ' <span class="' + lop(d.doi) + '">' + pt(d.doi) + '</span></span></span>' +
      '<span class="dx-ly">' + esc(ly || d.ly || trangThai(d)) + (x ? ' · đã xem' : '') + '</span>' +
      (ngang ? '<span class="dx-vt' + (m.vt > 100 ? ' tren' : m.vt < 0 ? ' duoi' : '') + '"><span title="Đáy ' + m.ten + '">' + so(m.day) + '</span><em style="--v:' + Math.max(0, Math.min(100, m.vt)) + '%"></em><span title="Đỉnh ' + m.ten + '">' + so(m.dinh) + '</span></span>' : '') + '</button></li>';
  }
  function xepThu(a, b) { return (b.cach === 0) - (a.cach === 0) || b.gtgd - a.gtgd; }
  function khoi(ten, ds, mo, ghi) {
    if (!ds.length) return '';
    var dau = esc(ten) + ' <i>' + ds.length + ' mã' + (ghi ? ' · ' + ghi : '') + '</i>', ul = '<ul>' + ds.map(function (d) { return dong(d); }).join('') + '</ul>';
    return mo == null ? '<section class="dx-nhom"><h2>' + dau + '</h2>' + ul + '</section>' : '<details class="dx-nhom" data-kh="' + mo + '"' + (MO[mo] ? ' open' : '') + '><summary>' + dau + '</summary>' + ul + '</details>';
  }
  var MO = {};
  function ve() {
    if (!T) return;
    var chi = $('dx-td').checked, h = '', L = $('dx-list');
    if (tab === 1) {
      var ds = T.ma.filter(function (d) { return d.nhom && (d.gtgd >= T.nguong || theoDoi(d.ma)) && (!chi || theoDoi(d.ma)); }).sort(xepThu);
      var chua = ds.filter(function (d) { return !daXem(d, luc); }), roi = ds.filter(function (d) { return daXem(d, luc); });
      var yeuTD = chua.filter(function (d) { return d.nhom === 'yeu' && theoDoi(d.ma); }), yeu = chua.filter(function (d) { return d.nhom === 'yeu' && !theoDoi(d.ma); });
      h += khoi('Mã đang theo dõi vừa yếu đi', yeuTD);
      Object.keys(T.nhom).forEach(function (k) { if (k !== 'yeu') h += khoi(T.nhom[k], chua.filter(function (d) { return d.nhom === k; })); });
      var chinh = chua.length - yeu.length, con = chua.filter(function (d) { return (d.nhom !== 'yeu' || theoDoi(d.ma)) && !daXem(d, xem); }).length;
      if (!chinh) h += '<p class="dx-trong">' + (chi ? 'Không có thay đổi mới ở mã đang theo dõi.' : roi.length ? 'Đã xem hết danh sách phiên ' + dmy(T.phien) + '.' : 'Phiên này không có mã nào thuộc các nhóm trên.') + '</p>';
      h += khoi(T.nhom.yeu, yeu, 'yeu');
      if (chi) h += khoi('Không có thay đổi', T.ma.filter(function (d) { return theoDoi(d.ma) && !d.nhom; }).sort(xepThu), 'im');
      if (chi) { var th = T.thieu.concat(T.cu).filter(theoDoi); if (th.length) h += '<p class="dx-trong">Chưa có nhãn phiên này: ' + th.join(', ') + '.</p>'; }
      h += khoi('Đã xem', roi, 'roi');
      if (roi.length) h += '<p class="dx-trong"><button type="button" id="dx-lai">Đưa mã đã xem trở lại danh sách</button></p>';
      $('dx-con').textContent = chinh ? (con ? 'Còn ' + con + '/' + chinh + ' mã' : 'Đã xem hết') : '';
    } else {
      var q = $('dx-q').value.trim().toLowerCase(), ng = $('dx-ng').value, dw = $('dx-dow').value, wy = $('dx-wy').value;
      var a = T.ma.filter(function (d) {
        var t = TEN[d.ma] || {};
        return (!q || d.ma.toLowerCase().indexOf(q) === 0 || (t.ten || '').toLowerCase().indexOf(q) >= 0) && (!ng || t.nganh === ng) && (!dw || d.chinh[0] === dw) && (!wy || d.wy[0] === wy) && (!chi || theoDoi(d.ma));
      }).sort(function (x, y) { return y.gtgd - x.gtgd; });
      h = a.length ? '<ul>' + a.map(function (d) { return dong(d, trangThai(d)); }).join('') + '</ul>' : '<p class="dx-trong">Không có mã nào khớp bộ lọc.' + (q && T.thieu.indexOf(q.toUpperCase()) >= 0 ? ' ' + q.toUpperCase() + ' chưa đủ 260 phiên nên chưa có nhãn.' : '') + '</p>';
      $('dx-con').textContent = a.length + ' mã';
    }
    var f = document.activeElement, giu = f && L.contains(f) ? (f.dataset.ma ? '[data-ma="' + f.dataset.ma + '"]' : f.parentNode.dataset.kh ? '[data-kh="' + f.parentNode.dataset.kh + '"]>summary' : '') : '';
    L.innerHTML = h;
    if (giu && (f = L.querySelector(giu))) f.focus({ preventScroll: true });   // vẽ lại danh sách không làm mất chỗ đang đứng của bàn phím
  }
  function danhSachHien() {   // thứ tự đang thấy, bỏ mã trong nhóm thu gọn
    return [].filter.call($('dx-list').querySelectorAll('.dx-dong'), function (b) { var k = b.closest('details'); return !k || k.open; }).map(function (b) { return b.dataset.ma; });
  }
  function thuTu() {   // số thứ tự và hai nút Mã trước, Mã sau; mã đang mở không có trong danh sách thì Mã sau đi từ đầu
    var i = DS.indexOf(MA);
    $('dx-so').textContent = i < 0 ? '' : (i + 1) + '/' + DS.length; $('dx-lui').disabled = i <= 0; $('dx-toi').disabled = !DS.length; $('dx-toi').textContent = i >= 0 && i === DS.length - 1 ? 'Xong' : 'Mã sau';
  }
  function capDS() {   // DS luôn là danh sách đang thấy; mã đang mở vừa rời danh sách thì Mã sau đi tiếp từ chỗ cũ
    var cu = DS, i = cu.indexOf(MA); DS = danhSachHien();
    if (DS.indexOf(MA) >= 0) KE = null; else if (i >= 0) KE = cu.slice(i + 1).filter(function (m) { return DS.indexOf(m) >= 0; })[0] || null;
  }
  function doiDS() {   // danh sách vừa đổi (lọc, tab, tải xong mã theo dõi)
    ve(); if (!T) return; capDS(); KE = null;   // đổi lọc, đổi tab: Mã sau đi từ đầu
    if (!tuChon && !dien.matches && DS[0] && DS[0] !== MA) hien(DS[0]); else thuTu();
  }
  function hen() { clearTimeout(henXem); if (choXem && !document.hidden) henXem = setTimeout(function () { if (choXem && choXem === MA) danhDau(MA); }, 3000); }
  function danhDau(ma) {
    clearTimeout(henXem); choXem = null;
    var d = D[ma]; if (tab !== 1 || !d || !d.khoa || daXem(d, xem)) return;
    xem = Object.assign({}, xem, doc()); xem[ma] = { k: d.khoa, n: T.phien }; luu();
    var c = $('dx-list').scrollTop; ve(); $('dx-list').scrollTop = c;
  }

  // ---------- biểu đồ ----------
  var chart = null, nen, kl, bars = [], idx = {}, BD = null, vach = [], soPhien = 125, capNhatLop = function () {}, mau = {};
  var fiboBat = false; try { fiboBat = localStorage.getItem('itcc_dxh_fibo') === '1'; } catch (e) {}   // mức Fibonacci: công cụ nhìn, mặc định tắt
  function css(t) { return mau[t] || (mau[t] = getComputedStyle(document.documentElement).getPropertyValue(t).trim()); }
  function taiTV() {
    return window.LightweightCharts ? Promise.resolve() : new Promise(function (ok, hong) {
      var s = document.createElement('script'); s.src = THU_VIEN; s.onload = ok; s.onerror = function () { s.remove(); hong(new Error('không tải được thư viện biểu đồ')); }; document.head.appendChild(s);
    });
  }
  function tao() {
    if (chart) return;
    var L = window.LightweightCharts, ns = function (t) { return typeof t === 'string' ? t : t.year + '-' + ('0' + t.month).slice(-2) + '-' + ('0' + t.day).slice(-2); };
    chart = L.createChart($('dx-ve'), { autoSize: true, layout: { attributionLogo: false, fontFamily: getComputedStyle(document.body).fontFamily, fontSize: 12 }, crosshair: { mode: 0 },
      rightPriceScale: { scaleMargins: { top: .07, bottom: .27 } }, handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: false },
      timeScale: { rightOffset: 3, tickMarkFormatter: function (t, k) { var s = ns(t); return k === 0 ? s.slice(0, 4) : k === 1 ? 'Tháng ' + (+s.slice(5, 7)) : s.slice(8, 10) + '/' + s.slice(5, 7); } },
      localization: { locale: 'vi-VN', timeFormatter: function (t) { return dmy(ns(t)); } } });
    nen = chart.addSeries(L.CandlestickSeries, { borderVisible: false, priceFormat: { type: 'custom', minMove: .01, formatter: function (p) { return p < 0 ? '' : so(p); } } });
    kl = chart.addSeries(L.HistogramSeries, { priceScaleId: 'kl', priceFormat: { type: 'volume' }, lastValueVisible: false, priceLineVisible: false });
    chart.priceScale('kl').applyOptions({ scaleMargins: { top: .78, bottom: .1 } });
    var lop_ = { zOrder: function () { return 'top'; }, renderer: function () { return { draw: function (g) { g.useMediaCoordinateSpace(function (s) { veLop(s.context, s.mediaSize.width, s.mediaSize.height); }); } }; } };
    nen.attachPrimitive({ attached: function (p) { capNhatLop = p.requestUpdate; }, updateAllViews: function () {}, paneViews: function () { return [lop_]; } });
    if (window.itccBD) window.itccBD(chart, function () { mau = {}; if (bars.length) toMau(); });
  }
  function toMau() {
    var u = css('--xanh'), d = css('--do');
    nen.applyOptions({ upColor: u, downColor: d, wickUpColor: u, wickDownColor: d });
    kl.setData(bars.map(function (b, i) { return { time: b.time, value: b.vol, color: (i && b.close < bars[i - 1].close ? d : u) + '55' }; }));
    vach.forEach(function (v) { nen.removePriceLine(v); }); vach = [];
    var m = BD && BD.khop && BD.moc;
    if (m) [['dinh', 'Đỉnh '], ['day', 'Đáy ']].forEach(function (k) { if (m[k[0]] != null) vach.push(nen.createPriceLine({ price: m[k[0]], color: css('--chu-phu'), lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: k[1] + m.ten })); });
    var f = BD && BD.khop && fiboBat && BD.fibo;
    if (f) f.muc.forEach(function (k) { vach.push(nen.createPriceLine({ price: k[1], color: css('--chu-phu'), lineWidth: 1, lineStyle: 1, axisLabelVisible: true, title: 'Fibo ' + so(k[0], 1) + '%' })); });
    capNhatLop();
  }
  function viTri(ngay) {   // chỉ số nến đầu tiên từ ngày này trở đi
    if (idx[ngay] != null) return idx[ngay];
    var a = 0, b = bars.length; while (a < b) { var g = (a + b) >> 1; if (bars[g].time < ngay) a = g + 1; else b = g; } return a;
  }
  function veLop(c, rong, cao) {
    if (!BD || !BD.khop || !bars.length) return;
    var ts = chart.timeScale(), kc = ts.options().barSpacing, n = bars.length, X = function (i) { return ts.logicalToCoordinate(i); }, Y = function (p) { return nen.priceToCoordinate(p); };
    var phong = getComputedStyle(document.body).fontFamily, da = [], day = cao - 30;
    var de = function (o) { return da.some(function (q) { return o.x < q.x + q.w && o.x + o.w > q.x && o.y < q.y + q.h && o.y + o.h > q.y; }); };
    BD.vung.forEach(function (v) {
      var a = viTri(v.tu), b = v.den ? Math.min(n - 1, viTri(v.den)) : n - 1, x0 = X(a) - kc / 2, x1 = X(b) + kc / 2, y0 = Y(v.dinh), y1 = Y(v.day);
      if (x1 < 0 || x0 > rong) return;
      c.save(); c.fillStyle = c.strokeStyle = css('--duong'); c.globalAlpha = .08; c.fillRect(x0, y0, x1 - x0, y1 - y0);
      c.globalAlpha = .6; c.lineWidth = 1; if (!v.den) c.setLineDash([5, 4]); c.strokeRect(x0 + .5, y0 + .5, x1 - x0 - 1, y1 - y0 - 1); c.restore();
      c.font = '600 12px ' + phong; c.textBaseline = 'bottom'; c.textAlign = 'left'; c.fillStyle = css('--duong');
      var t = v.loai, w = c.measureText(t).width, tx = Math.max(x0 + 3, 4);
      if (tx + w < Math.min(x1, rong)) { c.fillText(t, tx, y0 - 2); da.push({ x: tx, y: y0 - 16, w: w, h: 14 }); }
    });
    // hai dải xu hướng Dow ở đáy biểu đồ
    [['chinh', 'Chính', day + 2], ['trung', 'Trung hạn', day + 16]].forEach(function (k) {
      var S = BD[k[0]];
      S.forEach(function (s, i) {
        var a = viTri(s[0]), b = i + 1 < S.length ? viTri(S[i + 1][0]) - 1 : n - 1; if (b < a) return;
        var xa = X(a) - kc / 2, xb = X(b) + kc / 2; if (xb < 0 || xa > rong) return;
        c.save(); c.globalAlpha = s[1] === 'tang' || s[1] === 'giam' ? .75 : .35; c.fillStyle = css(s[1] === 'tang' ? '--xanh' : s[1] === 'giam' ? '--do' : '--chu-mo'); c.fillRect(xa, k[2], xb - xa, 11); c.restore();
      });
      c.font = '600 11px ' + phong; c.textAlign = 'left'; c.textBaseline = 'middle'; var w = c.measureText(k[1]).width;
      c.fillStyle = css('--trang'); c.fillRect(0, k[2], w + 8, 11); c.fillStyle = css('--chu'); c.fillText(k[1], 4, k[2] + 6);
    });
    // nhãn sự kiện: gần nhất được ưu tiên chỗ, hết chỗ thì chỉ còn chấm
    c.font = '600 12px ' + phong; c.textAlign = 'center'; c.textBaseline = 'middle';
    BD.sk.slice().reverse().forEach(function (e) {
      var i = idx[e.i]; if (i == null) return; var x = X(i); if (x < 0 || x > rong) return;
      var b = bars[i], w = c.measureText(e.t).width + 8, h = 16, y = e.d ? Y(b.low) + 6 : Y(b.high) - 6, o = null;
      for (var k = 0; k < 4 && !o; k++) { var t = { x: Math.max(1, Math.min(rong - w - 1, x - w / 2)), y: e.d ? y + k * 17 : y - h - k * 17, w: w, h: h }; if (!de(t) && t.y >= 0 && t.y + h < day) o = t; }
      c.fillStyle = css('--chu'); c.beginPath(); c.arc(x, Y(e.g), 2.2, 0, 7); c.fill(); if (!o) return;
      da.push(o); c.save(); c.globalAlpha = .9; c.fillStyle = css('--trang'); c.fillRect(o.x, o.y, w, h); c.globalAlpha = .4; c.strokeStyle = css('--chu'); c.lineWidth = 1; c.strokeRect(o.x + .5, o.y + .5, w - 1, h - 1); c.restore();
      c.fillStyle = css('--chu'); c.fillText(e.t, o.x + w / 2, o.y + h / 2 + .5);
    });
  }
  function khoang() { var n = bars.length, s = dien.matches && soPhien === 125 ? 80 : soPhien; chart.timeScale().setVisibleLogicalRange({ from: Math.max(0, n - s) - .5, to: n + 2 }); }

  function layGoi(ma) { return goi[ma] || (goi[ma] = api('/rest/v1/doc_xu_huong?select=phien,du_lieu&khoa=eq.' + encodeURIComponent(ma)).then(function (r) { if (!r[0]) throw new Error('chưa có nhãn'); return r[0]; }).catch(function (e) { delete goi[ma]; throw e; })); }
  function layGia(ma) { return gia[ma] || (gia[ma] = json('assets/data/' + ma.toLowerCase() + '.json').then(function (g) { if (!g.bars || g.bars.length < 2) throw new Error('không có nến'); return g; }).catch(function (e) { delete gia[ma]; throw e; })); }
  function chuDuoi(d) {
    var m = d.moc, x = d.gia, o = '';
    var kc = function (ten, v) { var p = 100 * (v / x - 1); return ten + ' ' + m.ten + ' ' + so(v) + (p >= 0 ? ' (còn cách ' + so(p, 1) + '%)' : ' (giá cao hơn ' + so(100 * (x / v - 1), 1) + '%)'); };
    var kcd = function (v) { var p = 100 * (x / v - 1); return 'đáy ' + m.ten + ' ' + so(v) + (p >= 0 ? ' (giá cao hơn ' + so(p, 1) + '%)' : ' (giá thấp hơn ' + so(-p, 1) + '%)'); };
    if (d.ly) o += '<dt>Vì sao có mặt</dt><dd>' + esc(d.ly) + (d.phu ? '. ' + esc(d.phu) : '') + '</dd>';
    o += '<dt>Xu hướng</dt><dd>Chính ' + TT[d.chinh[0]] + ' từ ' + dmy(d.chinh[1]) + '; trung hạn ' + TT[d.trung[0]] + ' từ ' + dmy(d.trung[1]) + '</dd>';
    if (BD && BD.song) o += '<dt>Đếm sóng</dt><dd>' + [['chinh', 'Chính'], ['trung', 'Trung hạn']].map(function (k) { var e = BD.song[k[0]]; return '<details><summary>' + k[1] + ': ' + esc(e.ten) + '</summary><p>' + esc(e.mo) + '</p></details>'; }).join('') +
      'Máy đếm theo một lượt 5 sóng Elliott, chỉ để mô tả. Phép đo 2012–2026: 88% lượt đếm bị hủy giữa chừng, không mốc nào cho kết quả khác ngẫu nhiên.</dd>';
    if (BD && BD.khop && fiboBat && BD.song) { var f = BD.fibo;
      o += '<dt>Fibonacci</dt><dd>' + (f ? 'Nhịp ' + (f.den[1] > f.tu[1] ? 'tăng' : 'giảm') + ' cấp trung hạn từ ' + so(f.tu[1]) + ' (' + dmy(f.tu[0]) + ') tới ' + so(f.den[1]) + ' (' + dmy(f.den[0]) + ')' + (f.tam ? ', điểm cuối tạm tính và sẽ đổi khi giá đi tiếp' : '') + '. Mức ' + (f.den[1] > f.tu[1] ? 'lùi' : 'hồi') + ': ' +
        f.muc.map(function (k) { return so(k[0], 1) + '% tại ' + so(k[1]); }).join('; ') + '. Phép đo 2012–2026: giá dừng gần các mức này chỉ nhỉnh hơn ngẫu nhiên, và các mức bất kỳ gần đó cũng vậy.' : 'Giá đã vượt qua điểm xoay gần nhất, chưa có nhịp nào để đo.') + '</dd>'; }
    if (m && BD && BD.khop) o += '<dt>Vùng giá</dt><dd>' + [m.dinh != null ? kc('Đỉnh', m.dinh) : '', m.day != null ? kcd(m.day) : ''].filter(Boolean).join('; ') + '. ' + WY[d.wy[0]] + '</dd>';
    o += '<dt>Giao dịch</dt><dd>' + (d.ma === 'VNINDEX' ? '' : so(d.gtgd, 0) + ' tỷ đồng mỗi phiên (trung bình 20 phiên); ') + 'khối lượng phiên cuối bằng ' + so(d.kl, 1) + ' lần trung bình</dd>';
    if (BD && BD.gan.length) o += '<dt>Sự kiện gần nhất</dt><dd>' + BD.gan.slice(0, 3).map(function (e) { return '<details><summary>' + dmy(e.ngay) + ' · ' + esc(e.ten) + '</summary><p>' + esc(e.ly) + '</p></details>'; }).join('') + '</dd>';
    $('dx-chu').innerHTML = '<dl>' + o + '</dl>';
  }
  function sao() { var c = $('dx-sao'), s = window.ITCC_SAO; c.innerHTML = MA && MA !== 'VNINDEX' && s ? s(MA) : ''; }
  function hien(ma, tuTay) {
    var d = D[ma]; if (!d) return;
    clearTimeout(henXem); choXem = null; MA = ma; var l = ++lan, t = TEN[ma] || {}, i = DS.indexOf(ma);
    [].forEach.call($('dx-list').querySelectorAll('.dx-dong'), function (b) { if (b.dataset.ma === ma) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    $('dx-ma').textContent = ma === 'VNINDEX' ? 'VN-Index' : ma; $('dx-ten').textContent = t.ten || ''; $('dx-g').innerHTML = so(d.gia) + ' <span class="' + lop(d.doi) + '">' + pt(d.doi) + '</span>';
    $('dx-hs').href = ma === 'VNINDEX' ? 'vnindex.html' : t.trang || ma.toLowerCase() + '.html'; $('dx-hs').textContent = ma === 'VNINDEX' ? 'Trang VN-Index' : 'Hồ sơ mã'; sao();
    thuTu(); BD = null; chuDuoi(d); $('dx-cho').hidden = false; $('dx-cho').textContent = 'Đang tải biểu đồ…';
    Promise.all([taiTV(), layGia(ma), layGoi(ma)]).then(function (r) {
      if (l !== lan) return;
      bars = r[1].bars.map(function (b) { return { time: b[0], open: b[1] / 1000, high: b[2] / 1000, low: b[3] / 1000, close: b[4] / 1000, vol: b[5] }; }); idx = {}; bars.forEach(function (b, k) { idx[b.time] = k; });
      BD = r[2].du_lieu.bd; BD.moc = d.moc;
      var moi = r[2].phien !== T.phien, cu = bars[bars.length - 1].time < T.phien;
      BD.khop = !moi && BD.kiem.every(function (k) { var q = idx[k[0]]; return q == null || Math.abs(bars[q].close / k[1] - 1) < .005; });
      $('dx-cho').hidden = true; tao(); nen.setData(bars); toMau(); khoang(); chuDuoi(d);
      var canh = moi ? 'Danh sách đã có phiên ' + dmy(r[2].phien) + '. Tải lại trang để xem.' : !BD.khop ? 'Giá vừa được điều chỉnh nên mốc và nhãn của mã này chưa khớp. Chờ lần cập nhật tối.' : cu ? 'Biểu đồ mới có giá tới phiên ' + dmy(bars[bars.length - 1].time) + '.' : '';
      if (canh) $('dx-chu').insertAdjacentHTML('afterbegin', '<p class="dx-canh" style="margin:0 0 10px!important">' + canh + '</p>');
      if (tuTay) { choXem = ma; hen(); }
      var s = DS[i + 1]; if (i >= 0 && s) { layGoi(s).catch(function () {}); layGia(s).catch(function () {}); }
    }).catch(function (e) {
      if (l !== lan) return; var c = $('dx-cho'); c.textContent = 'Chưa tải được biểu đồ (' + e.message + '). ';
      var n = document.createElement('button'); n.type = 'button'; n.className = 'dx-nut'; n.textContent = 'Thử lại'; n.onclick = function () { hien(ma, tuTay); }; c.appendChild(n);
    });
  }
  // Điện thoại: mở mã thêm một mục lịch sử để phím Back về danh sách; đổi mã chỉ thay mục đó.
  function mo(ma, tuLS) {
    var p = $('dx-bd'), dangMo = p.classList.contains('mo'), h = '#ma=' + ma;
    if (!tuLS) { if (dien.matches && !dangMo) history.pushState({ dxh: 1 }, '', h); else history.replaceState(history.state, '', h); }
    tuChon = true; p.classList.add('mo'); document.body.classList.toggle('dx-mo', dien.matches);
    hien(ma, true); if (dien.matches) { p.scrollTop = 0; $('dx-ma').focus({ preventScroll: true }); }
  }
  function dong_() {
    var p = $('dx-bd'); if (!p.classList.contains('mo')) return;
    clearTimeout(henXem); choXem = null; if (dien.matches) lan++;   // đóng trước khi tải xong: không tính đã xem
    p.classList.remove('mo'); document.body.classList.remove('dx-mo');
    var b = MA && $('dx-list').querySelector('[data-ma="' + MA + '"]'); if (dien.matches && b) b.focus();
  }
  function ve_() {
    if (dangLui) return;   // chạm đúp: chỉ lùi một lần
    if (history.state && history.state.dxh) { dangLui = true; setTimeout(function () { dangLui = false; }, 800); history.back(); } else { history.replaceState(null, '', location.pathname); dong_(); }
  }
  function sang(k) {
    var i = DS.indexOf(MA); if (i < 0 && k < 0) return;
    if (k > 0 && BD && $('dx-cho').hidden) danhDau(MA);   // chỉ tính đã xem khi biểu đồ đã hiện
    if (k > 0 && i >= 0 && i === DS.length - 1) { if (dien.matches) ve_(); return; }
    var toi = i < 0 ? KE || DS[0] : DS[i + k]; KE = null;
    if (toi) { mo(toi); var b = $('dx-list').querySelector('[data-ma="' + MA + '"]'); if (b && !dien.matches) b.scrollIntoView({ block: 'nearest' }); }
  }

  // ---------- sự kiện ----------
  $('dx-list').addEventListener('click', function (e) {
    if (e.target.id === 'dx-lai') { xem = {}; luc = {}; luu(); doiDS(); var d0 = $('dx-list').querySelector('.dx-dong'); if (d0) d0.focus(); return; }
    var b = e.target.closest('.dx-dong'); if (!b) return; DS = danhSachHien(); mo(b.dataset.ma);
  });
  $('dx-list').addEventListener('toggle', function (e) { var k = e.target.dataset && e.target.dataset.kh; if (k && MO[k] !== e.target.open) { MO[k] = e.target.open; if (T) { capDS(); thuTu(); } } }, true);
  function doiTab(k) {
    tab = k; [1, 2].forEach(function (i) { var b = $('dx-t' + i); b.setAttribute('aria-selected', i === k); b.tabIndex = i === k ? 0 : -1; });
    $('dx-list').setAttribute('aria-labelledby', 'dx-t' + k); $('dx-tim').hidden = k === 1; doiDS();
  }
  [1, 2].forEach(function (k) {
    $('dx-t' + k).addEventListener('click', function () { doiTab(k); });
    $('dx-t' + k).addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); doiTab(3 - k); $('dx-t' + (3 - k)).focus(); } });
  });
  ['dx-q', 'dx-ng', 'dx-dow', 'dx-wy', 'dx-td'].forEach(function (i) { $(i).addEventListener('input', doiDS); });
  $('dx-ql').addEventListener('click', ve_); $('dx-lui').addEventListener('click', function () { sang(-1); }); $('dx-toi').addEventListener('click', function () { sang(1); });
  [].forEach.call(goc.querySelectorAll('.dx-khung button'), function (b) {
    b.addEventListener('click', function () { soPhien = +b.dataset.n; [].forEach.call(b.parentNode.children, function (x) { x.setAttribute('aria-pressed', x === b); }); if (chart && bars.length) khoang(); });
  });
  $('dx-fibo').setAttribute('aria-pressed', fiboBat);
  $('dx-fibo').addEventListener('click', function () {
    fiboBat = !fiboBat; this.setAttribute('aria-pressed', fiboBat); try { localStorage.setItem('itcc_dxh_fibo', fiboBat ? '1' : '0'); } catch (e) {}
    if (chart && bars.length) toMau(); if (MA && D[MA]) chuDuoi(D[MA]);
  });
  document.addEventListener('keydown', function (e) {
    var t = e.target; if (!MA || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || (t.closest && t.closest('input,select,textarea,[contenteditable],[role=tablist],[role=separator],nav,aside,dialog'))) return;
    if (dien.matches && !$('dx-bd').classList.contains('mo')) return;
    if (e.repeat && /^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); return; }
    if (e.key === 'ArrowLeft') { e.preventDefault(); sang(-1); } else if (e.key === 'ArrowRight') { e.preventDefault(); sang(1); } else if (e.key === 'Escape' && dien.matches) ve_();
  });
  window.addEventListener('popstate', function () { dangLui = false; var m = tuHash(); if (m) mo(m, true); else dong_(); });
  dien.addEventListener('change', function () { document.body.classList.toggle('dx-mo', dien.matches && $('dx-bd').classList.contains('mo'));
    if (T && !dien.matches && !BD) { DS = danhSachHien(); hien(MA || DS[0] || 'VNINDEX', $('dx-bd').classList.contains('mo')); }
  });
  document.addEventListener('visibilitychange', hen);   // tab ẩn thì không đếm 3 giây
  document.addEventListener('itcc-theo-doi', function () { var b = $('dx-td'), dau = b.disabled; b.disabled = !(window.ITCC_THEO_DOI && window.ITCC_THEO_DOI.san_sang);
    var co = $('dx-sao').contains(document.activeElement); sao(); if (co) { var n = $('dx-sao').querySelector('button'); if (n) n.focus({ preventScroll: true }); }
    if (dau && !b.disabled) doiDS(); else if (T) { ve(); capDS(); thuTu(); } });
  function tuHash() { var m = /^#ma=([A-Za-z0-9]+)$/.exec(location.hash); m = m && m[1].toUpperCase(); return m && D[m] ? m : null; }

  // ---------- khởi động ----------
  function dauTrang() {
    var v = T.vni;
    $('dx-tt').innerHTML = '<span>Phiên <b>' + dmy(T.phien) + '</b></span><span><button type="button" id="dx-vni">VN-Index</button> <b>' + so(v.gia) + '</b> <span class="' + lop(v.doi) + '">' + pt(v.doi) + '</span>: xu hướng chính <b>' + TT[v.chinh[0]] + '</b>, trung hạn <b>' + TT[v.trung[0]] + '</b></span>' +
      '<span><b>' + T.tang[0] + '%</b> số mã đang tăng ở cấp chính (20 phiên trước: ' + T.tang[1] + '%)</span>';
    $('dx-vni').onclick = function () { DS = danhSachHien(); mo('VNINDEX'); };
    $('dx-min').textContent = so(T.nguong, 0);
    $('dx-thieu').textContent = (T.thieu.length ? 'Chưa đủ 260 phiên nên chưa có nhãn: ' + T.thieu.join(', ') + '. ' : '') + (T.cu.length ? 'Không có giá phiên ' + dmy(T.phien) + ': ' + T.cu.join(', ') + '. ' : '') + 'Giá đã điều chỉnh, đơn vị nghìn đồng. Không phải khuyến nghị đầu tư.';
  }
  function choPhien(k) {
    if (typeof window.ITCC_PHIEN === 'function') return window.ITCC_PHIEN();
    if (k > 50) return Promise.resolve(null);
    return new Promise(function (ok) { setTimeout(ok, 100); }).then(function () { return choPhien(k + 1); });
  }
  function khoiDong() {
    bao('Đang tải…');
    choPhien(0).then(function (p) {
      if (!p) { bao('Trang này chỉ dành cho quản trị viên.', 'dn'); return; }
      return api('/rest/v1/rpc/la_admin', {}).then(function (ad) {
        if (ad !== true) { bao('Trang này chỉ dành cho quản trị viên.'); return; }
        return Promise.all([api('/rest/v1/doc_xu_huong?select=phien,du_lieu&khoa=eq._TONG'), json('assets/data/loc-ma.json').catch(function () { return null; }), json('assets/data/dien-canh-bao.json').catch(function () { return null; })]).then(function (r) {
          if (!r[0][0]) { bao('Chưa có dữ liệu. Danh sách được tính mỗi tối sau khi có giá đóng cửa.', 'lai'); return; }
          T = r[0][0].du_lieu; D = { VNINDEX: T.vni }; T.ma.forEach(function (d) { D[d.ma] = d; });
          if (r[1]) { var c = r[1].cot, k = function (x) { return c.indexOf(x); }; r[1].ma.forEach(function (x) { TEN[x[k('ma')]] = { ten: x[k('ten')], nganh: x[k('nganh')], trang: x[k('trang')] }; }); }
          if (r[2]) { CB = r[2].ma || {}; DIEN = r[2].dien || {}; }
          var ng = {}; T.ma.forEach(function (d) { var n = (TEN[d.ma] || {}).nganh; if (n) ng[n] = 1; });
          $('dx-ng').length = 1; Object.keys(ng).sort(function (a, b) { return a.localeCompare(b, 'vi'); }).forEach(function (n) { $('dx-ng').add(new Option(n, n)); });
          $('dx-wy').length = 1; Object.keys(WY).forEach(function (w) { if (T.ma.some(function (d) { return d.wy[0] === w; })) $('dx-wy').add(new Option('Wyckoff: ' + WY[w].charAt(0).toLowerCase() + WY[w].slice(1), w)); });
          $('dx-td').disabled = !(window.ITCC_THEO_DOI && window.ITCC_THEO_DOI.san_sang);
          bao(''); dauTrang(); ve(); DS = danhSachHien();
          layGia('VNINDEX').then(function (g) { var c = g.bars[g.bars.length - 1][0]; if (c > T.phien) { $('dx-canh').hidden = false; $('dx-canh').textContent = 'Giá đã có phiên ' + dmy(c) + ', danh sách vẫn là phiên ' + dmy(T.phien) + '.'; } }).catch(function () {});
          var m = tuHash();
          if (m) { if (dien.matches) history.replaceState(null, '', location.pathname); mo(m); }
          else if (!dien.matches) hien(DS[0] || 'VNINDEX');
        });
      });
    }).catch(function (e) { bao('Chưa tải được danh sách (' + e.message + ').', 'lai'); });
  }
  khoiDong();
})();
