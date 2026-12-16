/* Trang mã dạng tab (dac-ta/dong-luc-loi-nhuan.md mục 2; Hưng duyệt bản mẫu 16/12/2026). Bản gốc build/tab_ma.js,
   build/tab_ma.py chép thành assets/tab-ma.js. Khung HTML do build/tab_ma.py dựng.
   - Tab + mục phụ, địa chỉ #tab/muc (dán link khi livestream), phím 1–4 đổi tab, ← → đổi mục phụ, T bật/tắt trình chiếu.
   - Dải chỉ số đầu trang: giá cuối từ assets/data/<mã>.json; vốn hóa, P/E, P/B tính từ số cổ phần, EPS, BVPS do build ghi vào data-*.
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

  // Dải chỉ số. % thay đổi dùng cùng mốc với nến trên biểu đồ (build/bieu_do_ve.js mocPct): phiên đang giao dịch so với giá tham chiếu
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
    if (cp > 0) document.getElementById('tm-vh').textContent = f0(g * cp / 1e9) + ' tỷ';
    // EPS âm (lỗ 12 tháng): ghi "Lỗ" thay vì để trống; build ghi data-eps="lo" khi chỉ biết là lỗ, không có số EPS
    if (eps === 'lo' || +eps < 0) document.getElementById('tm-pe').textContent = 'Lỗ';
    else if (+eps > 0) document.getElementById('tm-pe').textContent = f0(g / +eps, 1);
    if (bv > 0) document.getElementById('tm-pb').textContent = f0(g / bv, 2);
  }
  if (cs) {
    var MA = cs.getAttribute('data-ma');
    fetch('assets/data/' + MA.toLowerCase() + '.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
      var b = d.bars, a = b[b.length - 1], p = b[b.length - 2];
      hienGia(a[4], p && p[0] === phienTruoc(a[0]) ? p[4] : 0, 'Giá ' + a[0].slice(8, 10) + '/' + a[0].slice(5, 7));
      // Giá trong phiên (nến tạm tính): cùng nguồn, cùng lần hỏi với biểu đồ
      if (window.ITCC_TP) ITCC_TP.theoDoi(MA, function (x) {
        if (!x || !x.phien || !+x.gia || x.phien <= a[0]) return;
        var luc = new Date(Date.parse(x.cap_nhat) + 7 * 36e5).toISOString().slice(11, 16);
        hienGia(+x.gia, +x.tham_chieu || (a[0] === phienTruoc(x.phien) ? a[4] : 0), 'Giá ' + x.phien.slice(8, 10) + '/' + x.phien.slice(5, 7) + ' · ' + luc);
      });
    }).catch(function () {});
  }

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
