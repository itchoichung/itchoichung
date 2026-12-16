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
    panes.forEach(function (p) { p.hidden = !(p.getAttribute('data-tm-t') === x.t && p.getAttribute('data-tm-s') === s); });
    if (x.t === 'doanh-nghiep' && s === 'su-kien') muonSK();
    if (ghi !== false) { try { history.replaceState(null, '', '#' + x.t + (s ? '/' + s : '')); } catch (e) {} }
    var top = dau.getBoundingClientRect().top + window.pageYOffset;
    if (window.pageYOffset > top) window.scrollTo(0, top);
  }
  T.forEach(function (x) {
    x.b.addEventListener('click', function () { di(x.t); });
    if (x.g) x.g.addEventListener('click', function (e) { var b = e.target.closest('[data-tm-s]'); if (b) di(x.t, b.getAttribute('data-tm-s')); });
  });
  function theoHash() { var h = location.hash.slice(1).split('/'); if (tim(h[0])) di(h[0], h[1], false); }
  window.addEventListener('hashchange', theoHash);
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
    var h = a.getAttribute('href').slice(1).split('/'); if (!tim(h[0])) return;
    e.preventDefault(); di(h[0], h[1]);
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

  // Dải chỉ số
  var cs = document.getElementById('tm-chiso');
  function f0(v, d) { return v.toLocaleString('vi-VN', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  if (cs) {
    fetch('assets/data/' + cs.getAttribute('data-ma').toLowerCase() + '.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
      var b = d.bars, a = b[b.length - 1], p = b[b.length - 2], g = a[4], ch = g - p[4];
      document.getElementById('tm-gia').textContent = f0(g);
      var o = document.getElementById('tm-doi');
      o.textContent = (ch > 0 ? '+' : ch < 0 ? '−' : '') + f0(Math.abs(ch)) + ' (' + (ch > 0 ? '+' : ch < 0 ? '−' : '') + f0(Math.abs(ch / p[4] * 100), 2) + '%)';
      o.style.color = ch > 0 ? 'var(--xanh,#0B7A35)' : ch < 0 ? 'var(--do,#D71920)' : 'var(--vang-dam,#8A5A00)';
      o.style.fontWeight = '600';
      document.getElementById('tm-ngay').textContent = 'Giá ' + a[0].slice(8, 10) + '/' + a[0].slice(5, 7);
      function so(k) { var v = +cs.getAttribute('data-' + k); return v > 0 ? v : 0; }   // trống / âm: để "–"
      if (so('cp')) document.getElementById('tm-vh').textContent = f0(g * so('cp') / 1e9) + ' tỷ';
      if (so('eps')) document.getElementById('tm-pe').textContent = f0(g / so('eps'), 1);
      if (so('bvps')) document.getElementById('tm-pb').textContent = f0(g / so('bvps'), 2);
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
