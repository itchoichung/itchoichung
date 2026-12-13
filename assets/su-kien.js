/* Khối "Sự kiện và tin" trang mã + dấu trên biểu đồ giá (dac-ta/su-kien-va-tin.md, Hưng duyệt 13/12/2026).
   Bản gốc build/su_kien.js, build.py chép thành assets/su-kien.js.
   Dữ liệu: JSON nhúng #sk-du-lieu (build/su_kien.py: cổ tức và lịch, sự kiện doanh nghiệp) + assets/data/tin-ma.json (tin, cập nhật 8:00 mỗi ngày).
   Dấu trên biểu đồ dùng điểm nối window.ITCC_BD do assets/bieu-do-ve.js tạo khi biểu đồ sẵn sàng (sự kiện 'itcc-bd'). */
(function () {
  'use strict';
  var khoi = document.getElementById('su-kien'), nguon = document.getElementById('sk-du-lieu');
  if (!khoi || !nguon) return;
  var G;
  try { G = JSON.parse(nguon.textContent); } catch (e) { return; }
  var MA = G.ma, LOAI = { lich: 'Cổ tức và lịch', dn: 'Sự kiện doanh nghiệp', tin: 'Tin tức' }, LAN = { lich: 0, dn: 1, tin: 2 };
  var homNay = new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);   // ngày theo giờ Việt Nam
  function cong(d, n) { var t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }
  var tu = cong(homNay, -(G.qua || 180)), den = cong(homNay, G.cua_so || 60);
  var MUC = (G.muc || []).filter(function (x) { return x.n >= tu && x.n <= den; });
  var loc = 'tat', moHet = false, MAC_DINH = 8;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ngayVN(d) { return d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4); }
  function nhan(x) { return x.l === 'tin' ? 'Tin' : x.g; }
  function chiTiet(x, ngan) {
    if (x.l === 'tin') return '<span class="sk-phu">' + esc(x.bao) + (x.gio ? ' · ' + esc(x.gio) : '') + '</span>';
    if (x.l === 'lich') return x.p ? '<span class="sk-phu">' + esc(x.p) + '</span>' : '';
    var TEN = ['Là gì', 'Thường tác động', 'Cần xem'];
    return '<ul class="sk-3">' + (x.d || []).map(function (s, i) {
      return '<li><b>' + TEN[i] + ':</b> ' + esc(i === 2 ? s.replace(/^Cần xem:\s*/, '') : s) + '</li>';
    }).join('') + '</ul>';
  }
  function tieuDe(x) {
    return x.l === 'tin' ? '<a class="sk-td" href="' + esc(x.u) + '" target="_blank" rel="noopener nofollow">' + esc(x.t) + '</a>'
      : '<span class="sk-td">' + esc(x.t) + '</span>';
  }

  // ---------- danh sách ----------
  var ds = document.getElementById('sk-ds');
  function dong(x) {
    return '<li class="sk-muc" data-l="' + x.l + '"><span class="sk-ngay"><b>' + x.n.slice(8, 10) + '/' + x.n.slice(5, 7) + '</b><small>' + x.n.slice(0, 4) + '</small></span>' +
      '<span class="sk-than"><span class="sk-nhan sk-' + x.l + '-chu">' + esc(nhan(x)) + '</span>' + tieuDe(x) + chiTiet(x) + '</span></li>';
  }
  function veDs() {
    var chon = MUC.filter(function (x) { return loc === 'tat' || x.l === loc; });
    var toi = chon.filter(function (x) { return x.n >= homNay; }).sort(function (a, b) { return a.n < b.n ? -1 : a.n > b.n ? 1 : 0; });
    var qua = chon.filter(function (x) { return x.n < homNay; }).sort(function (a, b) { return a.n < b.n ? 1 : a.n > b.n ? -1 : (b.luc || '') < (a.luc || '') ? -1 : 1; });
    var con = moHet ? Infinity : MAC_DINH, h = '';
    [['Sắp tới', toi], ['Đã qua', qua]].forEach(function (p) {
      if (!p[1].length || con <= 0) return;
      var a = p[1].slice(0, con); con -= a.length;
      h += '<p class="sk-phan">' + p[0] + '</p><ul class="sk-ul">' + a.map(dong).join('') + '</ul>';
    });
    var du = toi.length + qua.length - (moHet ? toi.length + qua.length : Math.min(MAC_DINH, toi.length + qua.length));
    if (du > 0) h += '<button type="button" class="sk-them">Xem thêm (' + du + ')</button>';
    ds.innerHTML = h;
    var b = ds.querySelector('.sk-them'); if (b) b.addEventListener('click', function () { moHet = true; veDs(); });
  }
  function nutLoc() {
    var co = {}; MUC.forEach(function (x) { co[x.l] = 1; });
    khoi.querySelectorAll('.sk-loc button').forEach(function (b) {
      var l = b.dataset.loc;
      b.hidden = l !== 'tat' && !co[l];
      b.setAttribute('aria-pressed', l === loc ? 'true' : 'false');
    });
    khoi.querySelector('.sk-loc').hidden = Object.keys(co).length < 2;
  }
  khoi.querySelectorAll('.sk-loc button').forEach(function (b) {
    b.addEventListener('click', function () { loc = b.dataset.loc; moHet = false; nutLoc(); veDs(); veDau(); });
  });
  function hien() {
    khoi.hidden = !MUC.length;
    if (!MUC.length) { veDau(); return; }
    nutLoc(); veDs(); veDau();
  }

  // ---------- dấu trên biểu đồ ----------
  var lop = null, goi = null, ghim = null;
  function bd() { return window.ITCC_BD && ITCC_BD.xNgay ? ITCC_BD : null; }
  function taoLop(B) {
    if (lop && lop.parentNode === B.vung) return;
    lop = document.createElement('div'); lop.className = 'sk-lop'; lop.setAttribute('aria-hidden', 'true');
    goi = document.createElement('div'); goi.className = 'sk-goi'; goi.hidden = true; goi.setAttribute('role', 'tooltip');
    B.vung.appendChild(lop); B.vung.appendChild(goi);
    lop.addEventListener('pointerover', function (ev) { var d = ev.target.closest('.sk-dau'); if (d && ev.pointerType !== 'touch' && !ghim) moGoi(d); });
    lop.addEventListener('pointerout', function (ev) { var d = ev.target.closest('.sk-dau'); if (d && ev.pointerType !== 'touch' && !ghim) dongGoi(); });
    lop.addEventListener('pointerdown', function (ev) {
      var d = ev.target.closest('.sk-dau'); if (!d) return;
      ev.preventDefault();                                     // không để trình duyệt cuộn / chọn chữ khi chạm dấu
      if (ghim === d) { ghim = null; dongGoi(); } else { ghim = d; moGoi(d); }
    });
    document.addEventListener('pointerdown', function (ev) {  // chạm chỗ khác thì ẩn
      if (ghim && !ev.target.closest('.sk-dau') && !goi.contains(ev.target)) { ghim = null; dongGoi(); }
    }, true);
  }
  var NHOM = [];
  function veDau() {
    var B = bd(); if (!B) return;
    taoLop(B);
    var dang = B.congCu() !== 'tro';
    lop.classList.toggle('sk-tat', dang);                      // đang chọn công cụ vẽ: dấu không nhận chuột
    if (dang && !ghim) dongGoi();
    var day = B.day(), nhom = {};
    MUC.forEach(function (x) {
      if (loc !== 'tat' && x.l !== loc) return;
      var X = B.xNgay(x.n); if (X === null) return;
      var k = x.l + '|' + Math.round(X);
      (nhom[k] = nhom[k] || { l: x.l, x: X, ds: [] }).ds.push(x);
    });
    NHOM = Object.keys(nhom).map(function (k) { return nhom[k]; });
    var h = '';
    NHOM.forEach(function (g, i) {
      h += '<span class="sk-dau sk-' + g.l + '-nen" data-i="' + i + '" style="left:' + Math.round(g.x - 4) + 'px;top:' + Math.round(day - 12 - LAN[g.l] * 12) + 'px"></span>';
    });
    lop.innerHTML = h;
    if (ghim) { ghim = null; dongGoi(); }
  }
  function moGoi(d) {
    var g = NHOM[+d.dataset.i]; if (!g) return;
    var a = g.ds.slice().sort(function (p, q) { return p.n < q.n ? 1 : -1; }), them = a.length - 3;
    goi.innerHTML = a.slice(0, 3).map(function (x) {
      return '<div class="sk-goi-muc"><span class="sk-nhan sk-' + x.l + '-chu">' + esc(nhan(x)) + ' · ' + ngayVN(x.n) + '</span>' +
        '<b class="sk-goi-td">' + esc(x.t) + '</b>' + (x.l === 'tin' ? '<span class="sk-phu">' + esc(x.bao) + '</span>' : chiTiet(x)) + '</div>';
    }).join('') + (them > 0 ? '<p class="sk-goi-them">và ' + them + ' mục khác (xem khối Sự kiện và tin)</p>' : '');
    goi.hidden = false;
    var V = bd().vung, W = V.clientWidth, w = goi.offsetWidth, hh = goi.offsetHeight;
    var x = Math.max(4, Math.min(W - w - 4, g.x - w / 2)), y = parseFloat(d.style.top) - hh - 8;
    goi.style.left = x + 'px'; goi.style.top = Math.max(4, y) + 'px';
  }
  function dongGoi() { if (goi) goi.hidden = true; }

  function noi() { var B = bd(); if (!B) return; B.ve = veDau; veDau(); }
  if (bd()) noi(); else document.addEventListener('itcc-bd', noi);

  // ---------- tin ----------
  hien();
  fetch('assets/data/tin-ma.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
    var t = ((d.ma || {})[MA] || []).slice(0, 5);
    t.forEach(function (x) {
      if (!x.luc || x.luc.slice(0, 10) < tu) return;
      MUC.push({ n: x.luc.slice(0, 10), luc: x.luc, l: 'tin', t: x.t, u: x.u, bao: x.bao, gio: x.luc.length > 10 ? x.luc.slice(11, 16) + ' ' + ngayVN(x.luc.slice(0, 10)) : ngayVN(x.luc) });
    });
    if (t.length && d.cap_nhat) { var o = document.getElementById('sk-tin-ngay'); if (o) o.textContent = ', tin cập nhật ' + d.cap_nhat.slice(11, 16) + ' ' + ngayVN(d.cap_nhat.slice(0, 10)); }
    hien();
  }).catch(function () {});
})();
