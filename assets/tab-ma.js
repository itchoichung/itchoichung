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

  // Trợ năng: mỗi hàng tab chỉ một nút nhận Tab, mũi tên / Home / End đi trong hàng, nút gắn với khung nội dung của nó
  function chonNut(b, co) { b.setAttribute('aria-selected', co ? 'true' : 'false'); b.tabIndex = co ? 0 : -1; }
  panes.forEach(function (p) {
    var t = p.getAttribute('data-tm-t'), s = p.getAttribute('data-tm-s'), b = dau.querySelector(s ? '.tm-sub[data-tm-t="' + t + '"] [data-tm-s="' + s + '"]' : '.tm-tabs [data-tm-t="' + t + '"]'); if (!b) return;
    p.id = 'tm-p-' + t + (s ? '-' + s : ''); b.id = 'tm-n-' + t + (s ? '-' + s : ''); b.setAttribute('aria-controls', p.id); p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id);
  });
  dau.addEventListener('keydown', function (e) {
    var b = e.target.closest('[role="tab"]'); if (!b || e.ctrlKey || e.metaKey || e.altKey) return;
    var ds = Array.prototype.slice.call(b.parentNode.querySelectorAll('[role="tab"]')), i = ds.indexOf(b), n = ds.length;
    i = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i + n - 1) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1; if (i < 0) return;
    e.preventDefault(); e.stopPropagation(); ds[i].click(); ds[i].focus({ preventScroll: true });
  });
  function tim(t) { for (var i = 0; i < T.length; i++) if (T[i].t === t) return T[i]; return null; }
  function di(t, s, ghi) {
    var x = tim(t) || T[0];
    s = x.sub.length ? (x.sub.indexOf(s) >= 0 ? s : x.sub[0]) : '';
    if (cur.t === 'doanh-nghiep' && cur.s === 'su-kien' && !(x.t === cur.t && s === cur.s)) traSK();
    cur = { t: x.t, s: s };
    T.forEach(function (y) {
      chonNut(y.b, y === x);
      if (y.g) {
        y.g.hidden = y !== x;
        y.g.querySelectorAll('[data-tm-s]').forEach(function (b) { chonNut(b, b.getAttribute('data-tm-s') === s); });
      }
    });
    panes.forEach(function (p) { p.hidden = !(p.getAttribute('data-tm-t') === x.t && p.getAttribute('data-tm-s') === s); });
    if (x.g) {
      var bs = x.g.querySelector('[aria-selected="true"]');
      if (bs) { var gl = x.g.getBoundingClientRect(), bl = bs.getBoundingClientRect();
        if (bl.left < gl.left + 16 || bl.right > gl.right - 16) x.g.scrollLeft += bl.left - gl.left - (gl.width - bl.width) / 2; }
      mep(x.g);
    }
    if (x.t === 'doanh-nghiep' && s === 'su-kien') muonSK();
    document.querySelectorAll('.tm-pane:not([hidden]) [data-tc]:not([data-tc-mo])').forEach(moTC);
    if (x.t === 'tong-quan') document.querySelectorAll('[data-nn]').forEach(moNN);
    document.querySelectorAll('.tm-pane:not([hidden]) [data-dgls]').forEach(moDGLS);
    if (typeof bangRong === 'function') bangRong();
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

  // Thẻ Nhìn nhanh ở Tổng quan: tải khi mở tab lần đầu
  function moNN(o) {
    o.removeAttribute('data-nn');
    var x = document.createElement('script'); x.src = o.getAttribute('data-js'); x.onload = function () { window.ITCC_NN.mo(o); };
    x.onerror = function () { o.setAttribute('data-nn', ''); o.innerHTML = '<p class="nn-loi">Không tải được. Mở lại tab này để thử lại.</p>'; };
    document.head.appendChild(x);
  }

  // P/E, P/B các năm (dac-ta/dinh-gia-lich-su.md): chỉ thành viên, số ở bảng tai_chinh_ma, khóa dg
  function moDGLS(o) {
    o.removeAttribute('data-dgls');
    if (!window.ITCC_QUYEN) return;
    var nap = function (u) { return new Promise(function (ok, hong) { var x = document.createElement('script'); x.src = u; x.onload = ok; x.onerror = hong; document.head.appendChild(x); }); };
    window.ITCC_QUYEN.then(function (q) {
      if (!q.tv) return;   // khách: thẻ mời của mục Định giá đã kể tên khối này
      o.innerHTML = '<section class="card"><p class="tc-bao">Đang tải P/E, P/B các năm…</p></section>';
      return Promise.all([window.ITCC_DG || nap(o.getAttribute('data-js')), window.ITCC_TC || nap(o.getAttribute('data-tc-js'))]).then(function () { return ITCC_TC.lay(); }).then(function (S) {
        if (!S || !S.dg) { o.textContent = ''; return; }
        var b = barsGia && barsGia[barsGia.length - 1]; o.textContent = '';
        window.ITCC_DG.ve(o, S.dg, { ma: MA, gia: b && b[4], ngay: b && b[0], loai: S.loai });
      });
    }).catch(function () {
      o.innerHTML = '<section class="card"><p class="tc-bao">Không tải được P/E, P/B các năm. <button type="button" class="nn-lai">Thử lại</button></p></section>';
      o.querySelector('button').onclick = function () { moDGLS(o); };
    });
  }

  // Nội dung khóa tới sau (auth.js thay ô giữ chỗ): bỏ số thứ tự và chữ hoa ở tiêu đề khối, thẻ So trong ngành theo đúng bảng bên dưới
  var TEN_KHOI = { 1: 'Hồ sơ doanh nghiệp', 2: 'Kết quả kinh doanh', 3: 'Luận điểm đầu tư', 4: 'Rủi ro cần theo dõi', 5: 'Định giá của các CTCK', 6: 'So sánh với ngành' };
  function gonTieuDe() {
    document.querySelectorAll('.tm-pane p.sub[style*="letter-spacing"]').forEach(function (p) {
      var n = p.firstChild, m = n && n.nodeType === 3 && /^\s*([1-6]) · (.*)$/.exec(n.nodeValue); if (!m) return;
      var ng = m[1] === '6' && /^SO SÁNH VỚI NGÀNH (.+)$/.exec(m[2].trim());
      n.nodeValue = TEN_KHOI[m[1]] + (ng ? ' ' + ng[1].toLocaleLowerCase('vi') : '');
      p.setAttribute('role', 'heading'); p.setAttribute('aria-level', '2');
    });
    document.querySelectorAll('.tm-the>.tm-nhan:first-child:not([role])').forEach(function (p) { p.setAttribute('role', 'heading'); p.setAttribute('aria-level', '2'); });
  }
  // Thẻ "So … trục" chép từ bảng so sánh lúc dựng; bảng được giamoi.js quy đổi theo giá mới nên phải chép lại P/E, P/B, rồi xếp lại màu (không tính dòng trung vị)
  function dongBoTruc() {
    var t4 = document.querySelector('.tm-4t'), bang = t4 && Array.prototype.filter.call(document.querySelectorAll('.tm-pane[data-tm-s="so-sanh"] table.tbl'), function (x) { return x !== t4; })[0]; if (!bang) return;
    var so = function (s) { var v = parseFloat(String(s).replace(/−/g, '-').replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.')); return isNaN(v) ? null : v; };
    var th = Array.prototype.map.call(bang.querySelectorAll('thead th'), function (x) { return x.textContent.trim(); }), hang = {};
    bang.querySelectorAll('tbody tr').forEach(function (r) { hang[r.children[0].textContent.trim()] = r; });
    var ds = Array.prototype.slice.call(t4.querySelectorAll('tbody tr')), la = function (r) { return /^[A-Z][A-Z0-9]{2}\*?$/.test(r.children[0].textContent.trim()); };
    var it = /Chưa đủ 3 mã/.test(bang.closest('.card').textContent), gc = t4.closest('.tm-the').querySelector('.src'); if (gc) gc.hidden = it;   // ít mã so được: không tô màu, bỏ câu giải thích màu
    t4.querySelectorAll('thead th').forEach(function (h, c) {
      var sm = h.querySelector('small'); if (!sm) return;
      var k = sm.textContent.split(' · '), thap = /^(P\/E|Vay)/.test(k[0]), v = [];
      if (k[1] && th.indexOf(k[1]) < 0) { sm.textContent = k[0]; ds.forEach(function (r) { var n = r.children[c].querySelector('small'); if (n) n.remove(); }); }   // bảng dưới không có cột phụ này
      ds.forEach(function (r) {
        var g = hang[r.children[0].textContent.trim()], o = r.children[c], chip = o.querySelector('.tm-chip'), nho = o.querySelector('small'); if (!chip) return;
        [[k[0], chip], [k[1], nho]].forEach(function (x) { var i = th.indexOf(x[0]); if (g && i >= 0 && x[1] && x[1].textContent !== g.children[i].textContent.trim()) x[1].textContent = g.children[i].textContent.trim(); });
        if (la(r)) { var s = so(chip.textContent); if (s !== null && !(k[0] === 'P/E' && s <= 0)) v.push(s); }
      });
      if (it || v.length < 3) { ds.forEach(function (r) { var c0 = r.children[c].querySelector('.tm-chip'); if (c0) c0.className = 'tm-chip'; }); return; }   // dưới 3 mã so được thì không tô màu, như bảng bên dưới
      var tot = (thap ? Math.min : Math.max).apply(null, v), kem = (thap ? Math.max : Math.min).apply(null, v);
      ds.forEach(function (r) { var chip = r.children[c].querySelector('.tm-chip'); if (!chip) return; var s = so(chip.textContent);
        chip.className = 'tm-chip' + (!la(r) || s === null ? '' : k[0] === 'P/E' && s <= 0 ? ' b' : s === tot ? ' g' : s === kem && v.length > 2 ? ' b' : ''); });
    });
    var ten = t4.closest('.tm-the').querySelector('.tm-nhan').firstChild; if (ten && ten.nodeType === 3) ten.nodeValue = 'So nhanh trong ngành ';
    if (!bang.__theo) { bang.__theo = 1; new MutationObserver(function () { clearTimeout(bang.__hen); bang.__hen = setTimeout(dongBoTruc, 30); }).observe(bang, { childList: true, characterData: true, subtree: true }); }
  }
  // Bảng giá mục tiêu: thêm cột giá đóng cửa đúng ngày ra báo cáo, để thấy báo cáo viết lúc giá ở đâu
  var barsGia = null;
  function giaLucRa() {
    var k = document.querySelector('[data-block="dinh-gia-ctck"]'); if (!k || !barsGia) return;
    k.querySelectorAll('table').forEach(function (tb) {
      if (tb.__ra) return; var th = Array.prototype.slice.call(tb.querySelectorAll('thead th')), iN = -1, iT = -1;
      th.forEach(function (h, i) { if (h.textContent.trim() === 'Ngày') iN = i; if (/^Giá mục tiêu/.test(h.textContent)) iT = i; }); if (iN < 0 || iT < 0) return;
      tb.__ra = 1; var h = document.createElement('th'); h.textContent = 'Giá lúc ra báo cáo'; th[iT].after(h);
      var cuoi = barsGia[barsGia.length - 1][0];
      tb.querySelectorAll('tbody tr').forEach(function (r) {
        var o = document.createElement('td'), m = /^(\d\d)\/(\d\d)(?:\/(\d{4}))?/.exec(r.children[iN].textContent.trim()), g = null; o.textContent = '–';
        if (m) { var n = (m[3] || cuoi.slice(0, 4)) + '-' + m[2] + '-' + m[1]; if (!m[3] && n > cuoi) n = (+cuoi.slice(0, 4) - 1) + n.slice(4);
          for (var i = barsGia.length - 1; i >= 0; i--) if (barsGia[i][0] <= n) { g = barsGia[i][4]; break; } }
        if (g) o.textContent = f0(g); r.children[iT].after(o);
      });
      var p = k.querySelector('.src'); if (p) p.insertAdjacentText('beforeend', ' Giá lúc ra báo cáo là giá đóng cửa đã điều chỉnh cổ tức, chia tách.');
    });
  }
  // Bảng rộng hơn khung (điện thoại): cột đầu đứng yên, mép phải mờ khi còn cột bị che, cuộn được bằng bàn phím
  function bangRong() {
    document.querySelectorAll('.tm-pane:not([hidden]) table.tbl').forEach(function (b) {
      var k = b.parentNode; if (!/auto|scroll/.test(getComputedStyle(k).overflowX)) return;
      k.classList.add('tm-bang');
      var ve = function () { k.classList.toggle('tm-con', k.scrollLeft + k.clientWidth < k.scrollWidth - 2); k.classList.toggle('tm-qua', k.scrollLeft > 2); };
      if (!k.__bang) { k.__bang = 1; k.addEventListener('scroll', ve, { passive: true }); window.addEventListener('resize', ve); }
      ve();
      if (k.scrollWidth > k.clientWidth + 2) { k.tabIndex = 0; k.setAttribute('role', 'region'); k.setAttribute('aria-label', 'Bảng cuộn ngang'); } else k.removeAttribute('tabindex');
    });
  }
  function sauMo() {
    document.querySelectorAll('.tm-pane:not([hidden]) [data-dgls]').forEach(moDGLS);
    bangRong(); gonTieuDe(); dongBoTruc(); giaLucRa();
    if (!document.querySelector('.tm-pane .khoa[data-khoa]')) dau.classList.add('tm-da-mo');   // đã mở khóa: bỏ biểu tượng ổ khóa ở tab Phân tích
  }
  sauMo(); (function () { var hen = 0; new MutationObserver(function (ds) {
    if (ds.some(function (d) { return d.addedNodes.length && Array.prototype.some.call(d.addedNodes, function (n) { return n.nodeType === 1 && /^(SECTION|DIV)$/.test(n.tagName); }); })) { clearTimeout(hen); hen = setTimeout(sauMo, 20); }
  }).observe(dau.parentNode, { childList: true, subtree: true }); })();

  // Sang mã khác (ô tìm, bảng so sánh, Watchlist) thì giữ đúng tab đang xem
  var TRANG_MA = {}; for (var kM in window.ITCC_PAGES || {}) if (kM !== 'VNINDEX') TRANG_MA[window.ITCC_PAGES[kM]] = 1;
  window.ITCC_GIU_TAB = function (u) { return TRANG_MA[u] && location.hash && tim(location.hash.slice(1).split('/')[0]) ? u + location.hash : u; };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'), u = a && a.getAttribute('href'); if (u && TRANG_MA[u]) a.setAttribute('href', window.ITCC_GIU_TAB(u));
  }, true);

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
  document.addEventListener('itcc-dgck', function () { veDG(); });
  function veDG(g, nhan) {
    if (g) giaDG = { g: g, nhan: nhan };
    var l = oDG && giaDG && oDG.querySelector('a[href="#phan-tich/dinh-gia"]'), k = l && l.closest('.tm-the'), o = k ? k.querySelectorAll('.tm-g3>.tm-o') : [];
    if (o.length < 2) return;
    g = giaDG.g;
    var so = function (t) { return +t.replace(/\D/g, ''); }, tv = window.ITCC_DGCK && ITCC_DGCK.tv || so(o[1].querySelector('b').textContent), v = Math.round((tv / g - 1) * 100), up = o[1].querySelector('span>span');
    o[0].querySelector('small').textContent = 'Giá ' + giaDG.nhan;
    o[0].querySelector('b').textContent = f0(g);
    if (o[1].querySelector('b').textContent !== f0(tv)) o[1].querySelector('b').textContent = f0(tv);
    up.textContent = dau_(v) + Math.abs(v) + '%'; up.className = v < 0 ? 'tm-xuong' : 'tm-len';
    var th = k.querySelector('.tm-dg'); if (!th) return;
    var L = window.ITCC_DGCK;
    k.style.display = L && !L.tv ? 'none' : '';   // mọi báo cáo đã quá 90 ngày: không hiện trung vị cũ
    var nh = th.querySelector('.tm-tren'), kh = L && L.tv ? [L.lo, L.hi] : nh.textContent.split('–').map(so), chu = th.querySelector('span:not(.tm-tren)'), dai = th.querySelector('i:not(.tm-moc)');
    var lo = Math.min(kh[0], g) * 0.85, hi = Math.max(kh[1], g) * 1.1, pt = function (x) { return (x - lo) / (hi - lo) * 100; };
    if (L && L.tv) nh.textContent = f0(L.lo) + ' – ' + f0(L.hi);
    dai.style.left = pt(kh[0]).toFixed(1) + '%'; if (pt(kh[0]) > 50) { nh.style.left = 'auto'; nh.style.right = '0'; } else { nh.style.right = 'auto'; nh.style.left = pt(kh[0]).toFixed(1) + '%'; }   // khoảng giá ở nửa phải: neo mép phải, không tràn trên điện thoại
    dai.style.width = (pt(kh[1]) - pt(kh[0])).toFixed(1) + '%';
    th.querySelector('.tm-moc').style.left = chu.style.left = pt(g).toFixed(1) + '%'; chu.textContent = 'Giá ' + f0(g);
  }
  if (MA) {
    fetch('assets/data/' + MA.toLowerCase() + '.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (x) {
      var b = x.bars, a = b[b.length - 1];
      veDG(a[4], dmy(a[0])); barsGia = b; giaLucRa();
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
  // Biểu đồ chưa vẽ sau 0,3 giây: ghi đang tải; quá 12 giây vẫn chưa có: báo lỗi kèm nút Tải lại
  if (bd) setTimeout(function () {
    var xong = function () { return bd.querySelector('canvas') || bd.style.display === 'none'; }; if (xong()) return;
    var p = document.createElement('p'); p.className = 'tm-dang-tai'; p.setAttribute('role', 'status'); p.textContent = 'Đang tải biểu đồ giá…'; bd.insertAdjacentElement('beforebegin', p);
    var t0 = Date.now(), h = setInterval(function () {
      if (xong()) { clearInterval(h); p.remove(); }
      else if (Date.now() - t0 > 12000) { clearInterval(h); p.remove(); bd.style.display = 'none'; bdLoi(); }
    }, 200);
  }, 300);
  if (bd && MA) { new MutationObserver(bdLoi).observe(bd, { attributes: true, attributeFilter: ['style'] }); bdLoi(); }

  // Thành viên quay lại: thẻ mời đổi thành câu chờ để không nháy nút Đăng nhập trước khi auth.js mở khóa
  try { if (localStorage.getItem('itcc_tv') === '1') dau.classList.add('tm-da-mo'), document.querySelectorAll('.tm-moi-nut').forEach(function (o) { o.innerHTML = '<p>Đang mở nội dung…</p>'; }); } catch (e) {}

  // Tin mới ở Tổng quan
  var tin = document.querySelector('#tm-tin .tm-ds');
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function suKienGan() {
    try {
      var G = JSON.parse(document.getElementById('sk-du-lieu').textContent), hom = new Date().toISOString().slice(0, 10);
      return G.muc.filter(function (m) { return m.n <= hom; }).sort(function (a, b) { return a.n < b.n ? 1 : -1; }).slice(0, 5)
        .map(function (m) { return '<li><div>' + esc(m.t) + '<br><span class="tm-mo" style="font-size:var(--co-12,12px)">' + m.n.slice(8, 10) + '/' + m.n.slice(5, 7) + '/' + m.n.slice(0, 4) + ' · ' + esc(m.g) + '</span></div></li>'; }).join('');
    } catch (e) { return ''; }
  }
  if (tin) {
    tin.addEventListener('error', function (ev) {   // báo gỡ hoặc chặn ảnh: bỏ ô ảnh, dòng tin trở lại như không có ảnh
      var a = ev.target.closest && ev.target.closest('.tm-tin-a'); if (a) a.remove();
    }, true);
    fetch('assets/data/tin-ma.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
      var ds = (d.ma && d.ma[MA] || []).slice(0, 4);
      tin.innerHTML = ds.length ? ds.map(function (x) {
        return '<li><div><a href="' + esc(x.u) + '" target="_blank" rel="noopener">' + esc(x.t) + '</a><br><span class="tm-mo" style="font-size:var(--co-12,12px)">' + esc(x.bao) + ' · ' + x.luc.slice(8, 10) + '/' + x.luc.slice(5, 7) + ' ' + x.luc.slice(11, 16) + '</span></div>' +
          (x.a ? '<a class="tm-tin-a" href="' + esc(x.u) + '" target="_blank" rel="noopener nofollow" tabindex="-1" aria-hidden="true"><img src="' + esc(x.a) + '" alt="" width="120" height="75" loading="lazy" decoding="async" referrerpolicy="no-referrer"></a>' : '') + '</li>';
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
