/* Trang mã dạng tab (dac-ta/dong-luc-loi-nhuan.md mục 2; Hưng duyệt bản mẫu 16/12/2026). Bản gốc build/tab_ma.js,
   build/tab_ma.py chép thành assets/tab-ma.js. Khung HTML do build/tab_ma.py dựng.
   - Tab + mục phụ, địa chỉ #tab/muc (dán link khi livestream), phím 1–4 đổi tab, ← → đổi mục phụ, T bật/tắt trình chiếu.
   - Giá đầu trang + ngăn Thông tin doanh nghiệp (#tm-chiso, thanh bên giữ; dac-ta/thong-tin-ma.md): giá cuối từ assets/data/<mã>.json;
     vốn hóa, P/E, P/B tính từ số cổ phần, EPS, BVPS do build ghi vào data-*.
   - Khối ngoại, Thanh khoản (tab Kỹ thuật + ngăn): assets/data/giao-dich.json.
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

  // Giá đầu trang. % thay đổi dùng cùng mốc với nến trên biểu đồ (build/bieu_do_ve.js mocPct): phiên đang giao dịch so với giá tham chiếu
  // (giá trong phiên, assets/trong-phien.js); giá đóng cửa so với phiên trước chỉ khi đó đúng là phiên liền kề (file giá thiếu phiên thì không ghi %).
  var NGHI_LE = ('2026-01-01 2026-01-02 2026-02-16 2026-02-17 2026-02-18 2026-02-19 2026-02-20 2026-04-27 2026-04-30 2026-05-01 ' +
    '2026-08-31 2026-09-01 2026-09-02 2027-01-01 2027-02-04 2027-02-05 2027-02-08 2027-02-09 2027-02-10 2027-04-16 2027-04-30 2027-05-03 2027-09-02 2027-09-03').split(' ');
  function phienTruoc(d) {
    var t = new Date(d + 'T00:00:00Z'), s, w;
    do { t.setUTCDate(t.getUTCDate() - 1); s = t.toISOString().slice(0, 10); w = t.getUTCDay(); } while (w === 0 || w === 6 || NGHI_LE.indexOf(s) >= 0);
    return s;
  }
  var cs = document.getElementById('tm-chiso');
  function f0(v, d) { return v.toLocaleString('vi-VN', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function dau_(v) { return v > 0 ? '+' : v < 0 ? '−' : ''; }
  function dat(id, chu) { var o = document.getElementById(id); o.textContent = chu; o.parentNode.hidden = false; }
  function hienGia(g, moc, nhan) {
    document.getElementById('tm-gia').textContent = f0(g);
    document.getElementById('tm-ngay').textContent = nhan;
    var o = document.getElementById('tm-doi');
    if (moc) {
      var ch = g - moc;
      o.textContent = dau_(ch) + f0(Math.abs(ch)) + ' (' + dau_(ch) + f0(Math.abs(ch / moc * 100), 2) + '%)';
      o.style.color = ch > 0 ? 'var(--xanh,#0B7A35)' : ch < 0 ? 'var(--do,#D71920)' : 'var(--vang-dam,#8A5A00)';
    } else o.textContent = '';
    o.style.fontWeight = '600';
    var cp = +cs.getAttribute('data-cp'), eps = cs.getAttribute('data-eps'), bv = +cs.getAttribute('data-bvps');
    if (cp > 0) dat('tm-vh', f0(g * cp / 1e9) + ' tỷ');
    // EPS âm (lỗ 12 tháng): ghi "Lỗ" thay vì để trống; build ghi data-eps="lo" khi chỉ biết là lỗ, không có số EPS
    if (eps === 'lo' || +eps < 0) dat('tm-pe', 'Lỗ');
    else if (+eps > 0) dat('tm-pe', f0(g / +eps, 1));
    if (bv > 0) dat('tm-pb', f0(g / bv, 2));
  }
  function dm(n) { return n.slice(8, 10) + '/' + n.slice(5, 7); }
  function dmy(n) { return dm(n) + '/' + n.slice(0, 4); }
  function luiThang(n, k) { var t = new Date(n + 'T00:00:00Z'); t.setUTCMonth(t.getUTCMonth() - k); return t.toISOString().slice(0, 10); }
  // Biến động theo kỳ + vị trí giá. b: nến ngày (giá điều chỉnh); he: hệ số khi hôm nay là ngày chốt quyền (tham chiếu khác giá đóng cửa trước)
  function hienBienDong(b, ngay, g, moc, thap, cao, he) {
    var o = moc ? '<div class="' + (g > moc ? 'tm-kt' : g < moc ? 'tm-kg' : '') + '"><b>' + phanTram(g / moc - 1, Math.abs(g / moc - 1) < 0.1 ? 2 : 1) + '</b>1 phiên</div>' : '';
    [[1, '1 tháng'], [3, '3 tháng'], [6, '6 tháng'], [12, '1 năm']].forEach(function (k) {
      var h = luiThang(ngay, k[0]), c = 0;
      for (var i = b.length - 1; i >= 0; i--) if (b[i][0] <= h) { c = b[i][4] * he; break; }
      if (c) o += '<div class="' + (g > c ? 'tm-kt' : g < c ? 'tm-kg' : '') + '"><b>' + phanTram(g / c - 1) + '</b>' + k[1] + '</div>';
    });
    var nam = luiThang(ngay, 12), t52 = thap, c52 = cao;
    b.forEach(function (x) { if (x[0] > nam) { t52 = Math.min(t52, x[3] * he); c52 = Math.max(c52, x[2] * he); } });
    var vt = function (ten, t, c) {
      return c > t ? '<div class="tm-vt"><div><span>' + ten + '</span></div><i><i style="left:' + Math.max(0, Math.min(100, (g - t) / (c - t) * 100)).toFixed(1) + '%"></i></i><div><span>Thấp ' + f0(t) + '</span><span>Cao ' + f0(c) + '</span></div></div>' : '';
    };
    var kh = document.getElementById('tm-bd');
    kh.querySelector('.tm-ky').innerHTML = o;
    document.getElementById('tm-vt').innerHTML = vt('Trong ngày ' + dm(ngay), thap, cao) + (b[0][0] <= nam ? vt('52 tuần', t52, c52) : '');
    kh.hidden = false;
  }
  function phanTram(v, d) { return dau_(v) + f0(Math.abs(v * 100), d || 1) + '%'; }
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
  if (cs) {
    var MA = cs.getAttribute('data-ma');
    fetch('assets/data/' + MA.toLowerCase() + '.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
      var b = d.bars, a = b[b.length - 1], p = b[b.length - 2];
      var moc = p && p[0] === phienTruoc(a[0]) ? p[4] : 0;
      hienGia(a[4], moc, dm(a[0])); veDG(a[4], dmy(a[0])); hienBienDong(b, a[0], a[4], moc, a[3], a[2], 1);
      // Giá trong phiên (nến tạm tính): cùng nguồn, cùng lần hỏi với biểu đồ
      if (window.ITCC_TP) ITCC_TP.theoDoi(MA, function (x) {
        if (!x || !x.phien || !+x.gia || x.phien <= a[0]) return;
        var luc = new Date(Date.parse(x.cap_nhat) + 7 * 36e5).toISOString().slice(11, 16);
        var lien = a[0] === phienTruoc(x.phien), tc = +x.tham_chieu || (lien ? a[4] : 0);
        hienGia(+x.gia, tc, dm(x.phien) + ' · ' + luc);
        veDG(+x.gia, dm(x.phien) + ' · ' + luc);
        hienBienDong(b, x.phien, +x.gia, tc, +x.thap || +x.gia, +x.cao || +x.gia, lien && tc ? tc / a[4] : 1);
      });
    }).catch(function () {});
    fetch('assets/data/giao-dich.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) { giaoDich(d, d.ma[MA]); }).catch(function () {});
  }

  // Khối ngoại + thanh khoản. Dòng: [KL khớp, giá trị khớp, NN mua, NN bán], tỷ đồng
  function ty(v) { return f0(Math.abs(v), Math.abs(v) >= 100 ? 1 : 2) + ' tỷ'; }
  function giaoDich(d, m) {
    if (!m) return;
    var ds = d.ngay.map(function (n, i) { return { n: n, x: m.p[i] }; }).filter(function (o) { return o.x; }); if (!ds.length) return;
    if (m.nn) {
      dat('tm-nn', f0(m.nn[1], 2) + '%'); dat('tm-room', f0(m.nn[2] / 1e6, 1) + ' triệu');
      document.getElementById('tm-nn-ngay').textContent = ' (' + dmy(m.nn[0]) + ')';
    }
    var cuoi = ds[ds.length - 1], q = { tv: false, dn: false };
    try { q.tv = q.dn = localStorage.getItem('itcc_tv') === '1'; } catch (e) {}
    function hang(ten, v) { return '<div class="tm-tt-o"><span>' + ten + '</span><b>' + v + '</b></div>'; }
    // Cột từng phiên; v: giá trị vẽ, doc: câu hiện khi trỏ/chạm vào cột
    function cot(ds, v, lop, doc, tb, nhan) {
      var P = Math.max.apply(null, [0, tb || 0].concat(ds.map(v))), N = -Math.min.apply(null, [0].concat(ds.map(v))), T = P + N || 1, b = Math.ceil(ds.length / 5), L = ds.length - 1;
      return '<div class="tm-gdc" role="img" aria-label="' + nhan + '">' + ds.map(function (o) {
        var y = v(o); return '<span data-doc="' + dmy(o.n) + ': ' + doc(o) + '"><i class="' + lop(o) + '" style="' + (y >= 0 ? 'bottom:' + N / T * 100 : 'top:' + P / T * 100) + '%;height:' + Math.abs(y) / T * 100 + '%"></i></span>';
      }).join('') + '<u class="' + (tb ? '' : 'tm-khong') + '" style="bottom:' + ((tb || 0) + N) / T * 100 + '%"></u></div><div class="tm-truc" aria-hidden="true">' +
        ds.map(function (o, i) { return '<span>' + ((L - i) % b ? '' : dm(o.n)) + '</span>'; }).join('') + '</div><p class="tm-gd-doc">Trỏ hoặc chạm vào cột để xem từng phiên.</p>';
    }
    function rong(o) { return o.x[2] - o.x[3]; }
    function dauTy(v) { return dau_(v) + ty(v); }
    function mau(v) { return v > 0 ? 'tm-len' : v < 0 ? 'tm-xuong' : ''; }
    function veNN() {
      document.querySelectorAll('[data-gd="nn"]').forEach(function (k) {
        var ngan = !k.classList.contains('card'), g = ds.slice(ngan ? -12 : -20), r = rong(cuoi), tong = g.reduce(function (s, o) { return s + rong(o); }, 0);
        k.innerHTML = (ngan ? '<h3>Khối ngoại · ' + dmy(cuoi.n) + '</h3>' : '<p class="tm-nhan">Khối ngoại · ' + dmy(cuoi.n) + '</p>') +
          '<div class="tm-gd-dau"><div>' + hang('Mua', ty(cuoi.x[2])) + hang('Bán', ty(cuoi.x[3])) + '</div><div class="tm-gd-to">' + (r < 0 ? 'Bán ròng' : 'Mua ròng') + '<b class="' + mau(r) + '">' + dauTy(r) + '</b></div></div>' +
          (q.tv ? cot(g, rong, function (o) { return rong(o) < 0 ? 'tm-cd' : 'tm-cx'; }, function (o) { return 'mua ' + ty(o.x[2]) + ', bán ' + ty(o.x[3]) + ', ròng ' + dauTy(rong(o)); }, 0, 'Khối ngoại mua bán ròng ' + g.length + ' phiên, tổng ' + dauTy(tong)) +
            '<p class="tm-gd-doc">' + g.length + ' phiên: ' + (tong < 0 ? 'bán ròng ' : 'mua ròng ') + '<b class="' + mau(tong) + '">' + ty(tong) + '</b>. Tỷ đồng, gồm cả thỏa thuận.</p>'
            : '<p class="tm-gd-khoa">Mua bán ròng từng phiên dành cho thành viên. ' + (q.dn ? 'Mở khi tài khoản được duyệt.' : '<a href="dang-nhap.html?ve=' + MA.toLowerCase() + '.html">Đăng nhập</a>') + '</p>');
        k.hidden = false;
      });
    }
    veNN();
    if (window.ITCC_QUYEN) window.ITCC_QUYEN.then(function (x) { if (x.tv !== q.tv || x.dn !== q.dn) { q = x; veNN(); } });
    // Thanh khoản: so với trung bình 20 phiên liền trước (không tính phiên này)
    var t20 = ds.slice(-21, -1), tbv = function (i) { return t20.reduce(function (s, o) { return s + o.x[i]; }, 0) / t20.length; }, k = document.querySelector('.card[data-gd="tk"]');
    var du = t20.length === 20, so20 = function (i) { return phanTram(cuoi.x[i] / tbv(i) - 1); }; du = du && tbv(0) && tbv(1);
    k.innerHTML = '<p class="tm-nhan">Thanh khoản · ' + dmy(cuoi.n) + '</p><div class="tm-gd-dau"><div style="flex-basis:300px">' + hang('Khối lượng', f0(cuoi.x[0]) + ' cp') + (du ? hang('Khối lượng so với TB 20 phiên', so20(0)) + hang('Giá trị TB 20 phiên trước', ty(tbv(1))) : '') +
      '</div><div class="tm-gd-to">Giá trị khớp lệnh<b>' + ty(cuoi.x[1]) + '</b>' + (du ? so20(1) + ' so với TB 20 phiên' : '') + '</div></div>' +
      cot(ds.slice(-20), function (o) { return o.x[1]; }, function (o) { return o === cuoi ? 'tm-cm' : ''; }, function (o) { return ty(o.x[1]) + ', ' + f0(o.x[0]) + ' cp'; }, du ? tbv(1) : 0, 'Giá trị khớp lệnh từng phiên') +
      '<p class="tm-gd-doc">Giá trị khớp lệnh, chưa gồm thỏa thuận.' + (du ? ' Nét đứt: trung bình 20 phiên trước.' : '') + '</p>';
    document.getElementById('tm-gd').hidden = false;
  }
  ['pointerover', 'click'].forEach(function (s) {
    document.addEventListener(s, function (e) {
      var c = e.target.closest && e.target.closest('.tm-gdc [data-doc]'); if (!c) return;
      c.parentNode.querySelectorAll('.tm-chon').forEach(function (x) { x.classList.remove('tm-chon'); });
      c.classList.add('tm-chon'); c.parentNode.nextSibling.nextSibling.textContent = c.getAttribute('data-doc');
    });
  });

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
      var ds = (d.ma && d.ma[cs ? cs.getAttribute('data-ma') : ''] || []).slice(0, 5);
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
