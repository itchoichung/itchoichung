/* Trang mã dạng tab (dac-ta/dong-luc-loi-nhuan.md mục 2; Hưng duyệt bản mẫu 16/12/2026). Bản gốc build/tab_ma.js,
   build/tab_ma.py chép thành assets/tab-ma.js. Khung HTML do build/tab_ma.py dựng.
   - Tab + mục phụ, địa chỉ #tab/muc (dán link khi livestream), phím 1–4 đổi tab, ← → đổi mục phụ, T bật/tắt trình chiếu.
   - Giá đầu trang: giá cuối từ assets/data/<mã>.json. Ngăn Thông tin doanh nghiệp: assets/thong-tin.js (dac-ta/thong-tin-ma.md).
   - Tin mới ở Tổng quan: assets/data/tin-ma.json; chưa có tin thì lấy sự kiện gần nhất từ #sk-du-lieu.
   - Khung "Sự kiện và tin" (#su-kien, thanh bên giữ) được mượn vào mục Doanh nghiệp › Sự kiện & tin khi mở mục đó, trả lại khi rời. */
(function () {
  'use strict';
  var dau = document.getElementById('tm-dau'); if (!dau) return;
  var tabs = dau.querySelectorAll('.tm-tabs [data-tm-t]'), panes = document.querySelectorAll('.tm-pane');
  var T = [];
  tabs.forEach(function (b) {
    var t = b.getAttribute('data-tm-t'), g = dau.querySelector('.tm-sub[data-tm-t="' + t + '"]');
    T.push({ t: t, b: b, g: g, sub: g ? Array.prototype.map.call(g.querySelectorAll('[data-tm-s]'), function (x) { return x.getAttribute('data-tm-s'); }) : [] });
  });
  var cur = { t: T[0].t, s: '' }, skNha = null;

  function tim(t) { for (var i = 0; i < T.length; i++) if (T[i].t === t) return T[i]; return null; }
  function di(t, s, ghi) {
    var x = tim(t) || T[0];
    s = x.sub.length ? (x.sub.indexOf(s) >= 0 ? s : x.sub[0]) : '';
    if (cur.t === 'doanh-nghiep' && cur.s === 'su-kien' && !(x.t === cur.t && s === cur.s)) traSK();
    cur = { t: x.t, s: s };
    T.forEach(function (y) {
      y.b.setAttribute('aria-selected', y === x ? 'true' : 'false');
      if (y.g) {
        y.g.hidden = y !== x;
        y.g.querySelectorAll('[data-tm-s]').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-tm-s') === s ? 'true' : 'false'); });
      }
    });
    if (x.g) {
      var bs = x.g.querySelector('[aria-selected="true"]');
      if (bs) { var gl = x.g.getBoundingClientRect(), bl = bs.getBoundingClientRect();
        if (bl.left < gl.left + 16 || bl.right > gl.right - 16) x.g.scrollLeft += bl.left - gl.left - (gl.width - bl.width) / 2; }
      mep(x.g);
    }
    panes.forEach(function (p) { p.hidden = !(p.getAttribute('data-tm-t') === x.t && p.getAttribute('data-tm-s') === s); });
    if (x.t === 'doanh-nghiep' && s === 'su-kien') muonSK();
    document.querySelectorAll('.tm-pane:not([hidden]) [data-tc]:not([data-tc-mo])').forEach(moTC);
    // Bấm tab / mục phụ / link: pushState để nút Back quay về tab trước; phím tắt: replaceState (không chất lịch sử)
    if (ghi !== false) {
      var h = '#' + x.t + (s ? '/' + s : '');
      try { if (h !== location.hash) history[ghi === 'push' ? 'pushState' : 'replaceState'](null, '', h); } catch (e) {}
    }
    var top = dau.getBoundingClientRect().top + window.pageYOffset;
    if (window.pageYOffset > top) window.scrollTo(0, top);
  }
  // Hàng mục phụ cuộn ngang (điện thoại): mép mờ ở phía còn chữ bị che, mục đang chọn luôn nằm trong khung
  function mep(g) {
    var l = g.scrollLeft > 2, r = g.scrollLeft + g.clientWidth < g.scrollWidth - 2;
    g.classList.toggle('tm-mep-t', l); g.classList.toggle('tm-mep-p', r);
  }
  T.forEach(function (x) { if (x.g) { x.g.addEventListener('scroll', function () { mep(x.g); }, { passive: true }); } });
  window.addEventListener('resize', function () { T.forEach(function (x) { if (x.g && !x.g.hidden) mep(x.g); }); });
  T.forEach(function (x) {
    x.b.addEventListener('click', function () { di(x.t, undefined, 'push'); });
    if (x.g) x.g.addEventListener('click', function (e) { var b = e.target.closest('[data-tm-s]'); if (b) di(x.t, b.getAttribute('data-tm-s'), 'push'); });
  });
  function theoHash(e) {
    var h = location.hash.slice(1).split('/');
    if (tim(h[0])) { if (h[0] !== cur.t || (h[1] || '') !== cur.s) di(h[0], h[1], false); }
    else if (e && !location.hash && cur.t !== T[0].t) di(T[0].t, '', false);   // Back về địa chỉ không có # : tab đầu
  }
  window.addEventListener('hashchange', theoHash);
  window.addEventListener('popstate', theoHash);
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
    var h = a.getAttribute('href').slice(1).split('/'); if (!tim(h[0])) return;
    e.preventDefault(); di(h[0], h[1], 'push');
  });
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
    if (document.querySelector('dialog[open]')) return;
    var k = e.key, x = tim(cur.t), i = x.sub.indexOf(cur.s);
    if (/^[1-9]$/.test(k) && T[+k - 1]) { di(T[+k - 1].t); return; }
    if ((k === 'ArrowRight' || k === 'ArrowLeft') && x.sub.length && !document.activeElement.closest('#bd-goc')) {
      di(x.t, x.sub[(i + (k === 'ArrowRight' ? 1 : x.sub.length - 1)) % x.sub.length]); e.preventDefault(); return;
    }
    if (k === 't' || k === 'T') document.body.classList.toggle('tm-chieu');
  });

  // Biểu đồ BCTC (dac-ta/phan-tich-tai-chinh.md): file vẽ, CSS và số chỉ tải khi mở mục
  var tcSan = null;
  function moTC(o) {
    o.setAttribute('data-tc-mo', '');
    var nap = function (ten, thuoc) { return new Promise(function (ok, hong) { var x = document.createElement(ten); for (var k in thuoc) x[k] = thuoc[k]; x.onload = ok; x.onerror = hong; document.head.appendChild(x); }); };
    tcSan = tcSan || Promise.all([nap('link', { rel: 'stylesheet', href: o.getAttribute('data-css') }), nap('script', { src: o.getAttribute('data-js') })]);
    tcSan.then(function () { window.ITCC_TC.mo(o); }, function () { tcSan = null; o.removeAttribute('data-tc-mo'); o.textContent = 'Không tải được. Mở lại mục này để thử lại.'; });
  }

  // Mượn khung Sự kiện và tin của thanh bên
  function muonSK() {
    var k = document.getElementById('su-kien'), cho = document.getElementById('tm-sk-cho');
    if (!k || !cho || cho.contains(k)) return;
    skNha = { cha: k.parentNode, sau: k.nextSibling, an: k.hidden };
    cho.appendChild(k); k.hidden = false;
  }
  function traSK() {
    var k = document.getElementById('su-kien'); if (!k || !skNha) return;
    skNha.cha.insertBefore(k, skNha.sau && skNha.sau.parentNode === skNha.cha ? skNha.sau : null); k.hidden = skNha.an; skNha = null;
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-ngan="sk"]')) traSK(); }, true);
  document.addEventListener('itcc-mo-ngan', traSK, true);

  var MA = dau.getAttribute('data-ma');
  function f0(v, d) { return v.toLocaleString('vi-VN', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function dau_(v) { return v > 0 ? '+' : v < 0 ? '−' : ''; }
  function dm(n) { return n.slice(8, 10) + '/' + n.slice(5, 7); }
  function dmy(n) { return dm(n) + '/' + n.slice(0, 4); }
  // Thẻ "Định giá của các CTCK" ở Tổng quan (khóa dgn) ghi sẵn giá ngày dựng: tính lại theo giá mới nhất. Khối 5 ở Phân tích do giamoi.js lo.
  // Nội dung khóa có thể tới trước hoặc sau giá. Cùng công thức thang với khoi_dinh_gia_nho (cong-cu-moi/dong-luc/dong_luc_ve.py).
  var giaDG = null, oDG = document.querySelector('[data-khoa="dgn"]');
  if (oDG) { oDG = oDG.parentNode; new MutationObserver(function () { veDG(); }).observe(oDG, { childList: true }); }
  function veDG(g, nhan) {
    if (g) giaDG = { g: g, nhan: nhan };
    var l = oDG && giaDG && oDG.querySelector('a[href="#phan-tich/dinh-gia"]'), k = l && l.closest('.tm-the'), o = k ? k.querySelectorAll('.tm-g3>.tm-o') : [];
    if (o.length < 2) return;
    g = giaDG.g;
    var so = function (t) { return +t.replace(/\D/g, ''); }, tv = so(o[1].querySelector('b').textContent), v = Math.round((tv / g - 1) * 100), up = o[1].querySelector('span>span');
    o[0].querySelector('small').textContent = 'Giá ' + giaDG.nhan;
    o[0].querySelector('b').textContent = f0(g);
    up.textContent = dau_(v) + Math.abs(v) + '%'; up.className = v < 0 ? 'tm-xuong' : 'tm-len';
    var th = k.querySelector('.tm-dg'); if (!th) return;
    var nh = th.querySelector('.tm-tren'), kh = nh.textContent.split('–').map(so), chu = th.querySelector('span:not(.tm-tren)'), dai = th.querySelector('i:not(.tm-moc)');
    var lo = Math.min(kh[0], g) * 0.85, hi = Math.max(kh[1], g) * 1.1, pt = function (x) { return (x - lo) / (hi - lo) * 100; };
    dai.style.left = nh.style.left = pt(kh[0]).toFixed(1) + '%'; dai.style.width = (pt(kh[1]) - pt(kh[0])).toFixed(1) + '%';
    th.querySelector('.tm-moc').style.left = chu.style.left = pt(g).toFixed(1) + '%'; chu.textContent = 'Giá ' + f0(g);
  }
  if (MA) {
    fetch('assets/data/' + MA.toLowerCase() + '.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (x) {
      var b = x.bars, a = b[b.length - 1];
      veDG(a[4], dmy(a[0]));
      // Giá trong phiên (nến tạm tính): cùng nguồn, cùng lần hỏi với biểu đồ
      if (window.ITCC_TP) ITCC_TP.theoDoi(MA, function (x) {
        if (!x || !x.phien || !+x.gia || x.phien <= a[0]) return;
        var luc = new Date(Date.parse(x.cap_nhat) + 7 * 36e5).toISOString().slice(11, 16);
        veDG(+x.gia, dm(x.phien) + ' · ' + luc);
      });
    }).catch(function () {});
  }

  // Biểu đồ giá không có dữ liệu thì tự ẩn (bieu_do_ve.js): đặt khung báo và nút Tải lại vào chỗ đó
  var bd = document.getElementById('bd-goc');
  function khungLoi(tua, chu, cao) {
    return '<div class="card tt-khung" data-kieu="loi" role="alert" style="min-height:' + cao + 'px"><b>' + tua + '</b><p>' + chu + '</p><button type="button" class="btn btn-dark" onclick="location.reload()">Tải lại</button></div>';
  }
  function bdLoi() {
    if (bd.style.display !== 'none' || bd.__loi) return;
    bd.__loi = 1; bd.insertAdjacentHTML('afterend', khungLoi('Chưa tải được biểu đồ giá ' + MA, 'Có thể do mạng chập chờn. Các tab khác vẫn xem được.', 320));
  }
  if (bd && MA) { new MutationObserver(bdLoi).observe(bd, { attributes: true, attributeFilter: ['style'] }); bdLoi(); }

  // Thành viên quay lại: thẻ mời đổi thành câu chờ để không nháy nút Đăng nhập trước khi auth.js mở khóa
  try { if (localStorage.getItem('itcc_tv') === '1') document.querySelectorAll('.tm-moi-nut').forEach(function (o) { o.innerHTML = '<p>Đang mở nội dung…</p>'; }); } catch (e) {}

  // Tin mới ở Tổng quan
  var tin = document.querySelector('#tm-tin .tm-ds');
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function suKienGan() {
    try {
      var G = JSON.parse(document.getElementById('sk-du-lieu').textContent), hom = new Date().toISOString().slice(0, 10);
      return G.muc.filter(function (m) { return m.n <= hom; }).sort(function (a, b) { return a.n < b.n ? 1 : -1; }).slice(0, 5)
        .map(function (m) { return '<li><div>' + esc(m.t) + '<br><span class="tm-mo" style="font-size:12px">' + m.n.slice(8, 10) + '/' + m.n.slice(5, 7) + '/' + m.n.slice(0, 4) + ' · ' + esc(m.g) + '</span></div></li>'; }).join('');
    } catch (e) { return ''; }
  }
  if (tin) {
    fetch('assets/data/tin-ma.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
      var ds = (d.ma && d.ma[MA] || []).slice(0, 5);
      tin.innerHTML = ds.length ? ds.map(function (x) {
        return '<li><div><a href="' + esc(x.u) + '" target="_blank" rel="noopener">' + esc(x.t) + '</a><br><span class="tm-mo" style="font-size:12px">' + esc(x.bao) + ' · ' + x.luc.slice(8, 10) + '/' + x.luc.slice(5, 7) + ' ' + x.luc.slice(11, 16) + '</span></div></li>';
      }).join('') : (suKienGan() || '<li class="tm-mo">Chưa có tin mới.</li>');
    }).catch(function () { tin.innerHTML = suKienGan() || '<li class="tm-mo">Chưa có tin mới.</li>'; });
  }

  // Điện thoại: đầu trang cao, khi cuộn chỉ giữ thanh tab (đẩy phần tiêu đề + chỉ số lên khỏi màn hình)
  function dinh() {
    var nav = dau.querySelector('.tm-tabs');
    dau.style.top = window.innerWidth <= 600 ? -nav.offsetTop + 'px' : '';
  }
  window.addEventListener('resize', dinh); dinh();
  if (window.ResizeObserver) new ResizeObserver(dinh).observe(dau);

  theoHash();
})();
