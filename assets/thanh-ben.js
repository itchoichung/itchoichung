/* Thanh bên phải: Watchlist + Nhật ký nhận định (đặc tả dac-ta/nhat-ky-nhan-dinh.md trong repo công cụ, Hưng duyệt 13/12/2026).
   build/web_extra.py gắn file này (và thanh-ben.css) vào trang chủ, Cổ phiếu, trang mã, So sánh, Lọc cổ phiếu, VN-Index, trang ngành, Vĩ mô.
   - Máy tính ≥ 1280 px: cột 44 px sát mép phải, ngăn 340 px phủ lên nội dung (không đẩy trang); nhớ mở/đóng + ngăn trong localStorage.itcc_thanh_ben.
   - Dưới 1280 px: nút nổi tròn 44 px ngay trên nút Zalo, ngăn kéo từ dưới lên; tải trang luôn đóng, chỉ nhớ tab.
     Trên trang mã: đang chọn công cụ vẽ (khác Con trỏ) thì nút mờ, không nhận chạm; nút tự dời khi đè khung biểu đồ.
   - Watchlist: bảng theo_doi (chính chủ), giá + % hôm nay; không có tín hiệu (thanh dùng khi chia sẻ màn hình).
   - Nhật ký: bảng nhan_dinh, chỉ admin (RLS la_admin); sửa/xóa trong 24 giờ. % và Đúng/Sai tự tính từ assets/data/<mã>.json
     (giá đã điều chỉnh), chấm sau 20 phiên; không lưu kết quả vào bảng. */
(function () {
  if (window.ITCC_THANH_BEN || !document.body) return;
  window.ITCC_THANH_BEN = 1;
  var SB = 'https://jbsvjwcjbeoeqzdzrlbt.supabase.co', SBK = 'sb_publishable_lWtx4QgQ4d80zVLt2K7XsA_-nDLBUzc';
  var LS = 'itcc_thanh_ben', HAN = 20;
  var goc = document.getElementById('bd-goc');
  var MA = (document.body.getAttribute('data-ma') || (goc && goc.getAttribute('data-ma')) || '').toUpperCase();
  if (!/^[A-Z0-9]{3,5}$/.test(MA)) MA = '';
  var mqMay = window.matchMedia('(min-width:1280px)');
  var S = { tok: null, dn: false, admin: false, ngan: 'wl', mo: false, giaNap: null, tc: null, song: {}, bars: {}, nk: null, chiMa: !!MA, sua: null, form: false, tai: { wl: false, nk: false } };

  // ---------- tiện ích ----------
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function so(x, d) { return Number(x).toLocaleString('vi-VN', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function pct(x) { return (x > 0 ? '+' : x < 0 ? '−' : '') + so(Math.abs(x) * 100, 1) + '%'; }
  function lop(x) { return x > 0 ? 'tb-tang' : x < 0 ? 'tb-giam' : 'tb-dung-yen'; }
  function dmy(iso) { var a = String(iso || '').slice(0, 10).split('-'); return a.length === 3 ? a[2] + '/' + a[1] + '/' + a[0] : ''; }
  function homNay() { return new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10); }
  function trongGio() { var v = new Date(Date.now() + 7 * 36e5), ph = v.getUTCHours() * 60 + v.getUTCMinutes(); return v.getUTCDay() > 0 && v.getUTCDay() < 6 && ph >= 540 && ph <= 915; }
  function trang(ma) { var P = window.ITCC_PAGES || {}; return P[ma] || ''; }
  function doc() { try { var o = JSON.parse(localStorage.getItem(LS) || 'null'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function luu() {
    var o = doc(); o.ngan = S.ngan;
    if (mqMay.matches) o.mo = S.mo;          // điện thoại không nhớ trạng thái mở
    try { localStorage.setItem(LS, JSON.stringify(o)); } catch (e) {}
  }
  function api(path, opt) {
    opt = opt || {};
    var h = Object.assign({ apikey: SBK, 'Content-Type': 'application/json' }, opt.headers || {});
    if (S.tok) h.Authorization = 'Bearer ' + S.tok;
    return fetch(SB + path, Object.assign({}, opt, { headers: h, cache: 'no-store' })).then(function (r) {
      return r.text().then(function (t) { var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {} if (!r.ok) throw (j || { status: r.status }); return j; });
    });
  }
  function json(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }

  // ---------- khung ----------
  var SAO = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.6 5.5 6 .8-4.4 4.1 1.1 5.9L12 16.6 6.7 19.5l1.1-5.9L3.4 9.5l6-.8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  var SO = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4.5A1.5 1.5 0 016.5 3H19v15H6.5A1.5 1.5 0 005 19.5z"/><path d="M5 19.5A1.5 1.5 0 006.5 21H19v-3"/><path d="M9 7.5h6M9 11h4"/></svg>';
  var TEN = { wl: 'Watchlist', nk: 'Nhật ký nhận định' };
  var tb = document.createElement('div');
  tb.className = 'tb';
  tb.innerHTML =
    '<nav class="tb-cot" aria-label="Thanh bên">' +
      '<button type="button" class="tb-ic" data-ngan="wl" aria-pressed="false" aria-controls="tb-ngan" data-tip="Watchlist" aria-label="Watchlist">' + SAO + '</button>' +
      '<button type="button" class="tb-ic" data-ngan="nk" aria-pressed="false" aria-controls="tb-ngan" data-tip="Nhật ký nhận định" aria-label="Nhật ký nhận định" hidden>' + SO + '</button>' +
    '</nav>' +
    '<button type="button" class="tb-noi" aria-controls="tb-ngan" aria-expanded="false" aria-label="Mở Watchlist">' + SAO + '</button>' +
    '<div class="tb-nen" hidden></div>' +
    '<section class="tb-ngan" id="tb-ngan" role="dialog" aria-label="Watchlist" hidden>' +
      '<div class="tb-dau"><span class="tb-keo" aria-hidden="true"></span>' +
        '<div class="tb-tab" role="tablist" aria-label="Ngăn"></div>' +
        '<button type="button" class="tb-dong" aria-label="Thu ngăn">»</button></div>' +
      '<div class="tb-than" data-than="wl" role="tabpanel" aria-label="Watchlist"></div>' +
      '<div class="tb-than" data-than="nk" role="tabpanel" aria-label="Nhật ký nhận định" hidden></div>' +
    '</section>';
  document.body.appendChild(tb);
  var cot = tb.querySelector('.tb-cot'), noi = tb.querySelector('.tb-noi'), nen = tb.querySelector('.tb-nen'), ngan = tb.querySelector('.tb-ngan');
  var tab = tb.querySelector('.tb-tab'), dong = tb.querySelector('.tb-dong');
  var thanWL = tb.querySelector('[data-than="wl"]'), thanNK = tb.querySelector('[data-than="nk"]');
  var truoc = null;   // nút đã mở ngăn (trả tiêu điểm khi đóng)

  function veDau() {
    tab.innerHTML = S.admin
      ? ['wl', 'nk'].map(function (k) { return '<button type="button" role="tab" data-ngan="' + k + '" aria-selected="' + (S.ngan === k) + '">' + (k === 'wl' ? 'Watchlist' : 'Nhật ký') + '</button>'; }).join('')
      : '<span class="tb-tieu">Watchlist</span>';
    dong.textContent = mqMay.matches ? '»' : '✕';
    dong.setAttribute('aria-label', mqMay.matches ? 'Thu ngăn' : 'Đóng');
    ngan.setAttribute('aria-label', TEN[S.ngan]);
    thanWL.hidden = S.ngan !== 'wl'; thanNK.hidden = S.ngan !== 'nk';
    cot.querySelectorAll('.tb-ic').forEach(function (b) { b.setAttribute('aria-pressed', S.mo && b.getAttribute('data-ngan') === S.ngan ? 'true' : 'false'); });
    cot.querySelector('[data-ngan="nk"]').hidden = !S.admin;
    noi.innerHTML = S.admin ? SO : SAO;
    noi.setAttribute('aria-label', S.admin ? 'Mở Watchlist và Nhật ký nhận định' : 'Mở Watchlist');
    noi.setAttribute('aria-expanded', S.mo ? 'true' : 'false');
    tb.classList.toggle('tb-dang-mo', S.mo);
  }
  function khoa() { var h = document.documentElement; h.classList.toggle('tb-khoa', S.mo && !mqMay.matches); h.classList.toggle('tb-dang-mo', S.mo); }
  function mo(k, nhanh) {
    if (k) S.ngan = k;
    if (S.ngan === 'nk' && !S.admin) S.ngan = 'wl';
    var dangDong = !S.mo; S.mo = true;
    if (dangDong) {
      truoc = document.activeElement;
      ngan.hidden = false; nen.hidden = mqMay.matches;
      if (!nhanh) void ngan.offsetWidth;   // để ngăn trượt ra
      ngan.classList.add('tb-mo'); ngan.style.transform = '';
    }
    veDau(); khoa(); luu(); napNgan();
    if (dangDong && !nhanh) setTimeout(function () { var f = ngan.querySelector('.tb-tab [aria-selected="true"]') || dong; try { f.focus({ preventScroll: true }); } catch (e) {} }, 30);
  }
  function dongNgan() {
    if (!S.mo) return;
    S.mo = false; ngan.classList.remove('tb-mo'); ngan.style.transform = ''; nen.hidden = true;
    var xong = function () { if (!S.mo) ngan.hidden = true; };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) xong(); else setTimeout(xong, 240);
    veDau(); khoa(); luu();
    if (truoc && truoc.focus && document.contains(truoc)) { try { truoc.focus({ preventScroll: true }); } catch (e) {} }
    truoc = null;
  }
  cot.addEventListener('click', function (e) {
    var b = e.target.closest('.tb-ic'); if (!b) return;
    var k = b.getAttribute('data-ngan');
    if (S.mo && S.ngan === k) dongNgan(); else mo(k);
  });
  noi.addEventListener('click', function () { mo(); });
  nen.addEventListener('click', dongNgan);
  dong.addEventListener('click', dongNgan);
  tab.addEventListener('click', function (e) { var b = e.target.closest('[data-ngan]'); if (b) mo(b.getAttribute('data-ngan')); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && S.mo && !e.defaultPrevented) dongNgan(); });
  // vuốt xuống ở đầu ngăn để đóng (điện thoại)
  (function () {
    var dau = ngan.querySelector('.tb-dau'), y0 = null, dy = 0;
    dau.addEventListener('pointerdown', function (e) { if (mqMay.matches || e.target.closest('button')) return; y0 = e.clientY; dy = 0; ngan.style.transition = 'none'; try { dau.setPointerCapture(e.pointerId); } catch (x) {} });
    dau.addEventListener('pointermove', function (e) { if (y0 == null) return; dy = Math.max(0, e.clientY - y0); ngan.style.transform = 'translateY(' + dy + 'px)'; });
    function het() { if (y0 == null) return; y0 = null; ngan.style.transition = ''; if (dy > 80) dongNgan(); else ngan.style.transform = ''; }
    dau.addEventListener('pointerup', het); dau.addEventListener('pointercancel', het);
  })();
  (mqMay.addEventListener ? mqMay.addEventListener.bind(mqMay, 'change') : mqMay.addListener.bind(mqMay))(function () { nen.hidden = !S.mo || mqMay.matches; veDau(); khoa(); viTriNoi(); });

  // ---------- nút nổi trên trang mã: mờ khi đang vẽ, tránh khung biểu đồ ----------
  var cotVe = document.getElementById('bd-cong-cu');
  function dangVe() { var b = cotVe && cotVe.querySelector('[data-cc][aria-pressed="true"]'); return !!b && b.getAttribute('data-cc') !== 'tro'; }
  function viTriNoi() {
    noi.classList.toggle('tb-ve', dangVe());
    noi.style.transform = ''; noi.classList.remove('tb-an');
    var than = goc && (goc.querySelector('.bd-than') || goc);
    if (mqMay.matches || !than || goc.style.display === 'none') return;
    var r = than.getBoundingClientRect(), n = noi.getBoundingClientRect(), h = window.innerHeight;
    if (!r.height || r.bottom <= n.top || r.top >= n.bottom || r.right <= n.left || r.left >= n.right) return;
    var z = document.querySelector('.zalo-noi'), day = h - 8;
    if (z) { var zs = getComputedStyle(z), zr = z.getBoundingClientRect(); if (zs.visibility !== 'hidden' && +zs.opacity > 0.1 && zr.height) day = Math.min(day, zr.top - 12); }
    if (r.bottom + 8 + n.height <= day) noi.style.transform = 'translateY(' + Math.round(r.bottom + 8 - n.top) + 'px)';
    else if (r.top - 8 - n.height >= 8) noi.style.transform = 'translateY(' + Math.round(r.top - 8 - n.height - n.top) + 'px)';
    else noi.classList.add('tb-an');   // biểu đồ phủ gần hết màn hình: tạm ẩn, cuộn tiếp sẽ hiện lại
  }
  if (goc) {
    var hen = 0;
    // rAF cho mượt khi cuộn; setTimeout dự phòng khi trình duyệt hoãn rAF (tab nền)
    var lich = function () { if (hen) return; var xong = function () { if (!hen) return; hen = 0; viTriNoi(); }; hen = 1; requestAnimationFrame(xong); setTimeout(xong, 60); };
    window.addEventListener('scroll', lich, { passive: true });
    window.addEventListener('resize', lich);
    document.addEventListener('itcc-bd', lich);
    if (cotVe && window.MutationObserver) new MutationObserver(function () { noi.classList.toggle('tb-ve', dangVe()); lich(); }).observe(cotVe, { subtree: true, attributes: true, attributeFilter: ['aria-pressed'] });
    if (window.ResizeObserver) new ResizeObserver(lich).observe(goc);
    lich();
  }

  // ---------- giá ----------
  function napGia() {
    if (S.giaNap) return S.giaNap;
    S.giaNap = json('assets/data/trang-chu.json').then(function (tc) {
      S.tc = {};
      if (tc && tc.ma) tc.ma.forEach(function (r) { S.tc[r[0]] = { gia: r[2], pct: r[3] / 100 }; });
      S.asof = tc && tc.asof ? tc.asof.split('/').reverse().join('-') : '';
      return giaSong();
    });
    return S.giaNap;
  }
  function giaSong() {
    if (!S.tok) return Promise.resolve();
    function d(b) { return api('/rest/v1/' + b + '?select=ma,phien,gia,pct').catch(function () { return []; }); }
    return d('gia_hien_tai').then(function (a) { return a && a.length ? a : d('gia_khach'); }).then(function (a) {
      (a || []).forEach(function (x) { if (x.gia && (!S.asof || x.phien >= S.asof)) S.song[x.ma] = { gia: +x.gia, pct: x.pct == null ? null : x.pct / 100, phien: x.phien }; });
    });
  }
  function bars(ma) {
    if (!S.bars[ma]) S.bars[ma] = json('assets/data/' + ma.toLowerCase() + '.json').then(function (d) {
      return d && d.bars && d.bars.length ? d.bars.map(function (b) { return { t: b[0], l: +b[3], h: +b[2], c: +b[4] }; }) : null;
    });
    return S.bars[ma];
  }
  // giá hiện tại + % hôm nay: trong phiên (mới hơn file) → trang-chu.json → file giá của mã
  function giaMa(ma, bs) {
    var s = S.song[ma], b = bs && bs[bs.length - 1];
    if (s && (!b || s.phien >= b.t)) return { gia: s.gia, pct: s.pct, ngay: s.phien };
    var t = S.tc && S.tc[ma];
    if (t && (!b || !S.asof || S.asof >= b.t)) return { gia: t.gia, pct: t.pct, ngay: S.asof };
    if (b) return { gia: b.c, pct: bs.length > 1 ? b.c / bs[bs.length - 2].c - 1 : null, ngay: b.t };
    return t ? { gia: t.gia, pct: t.pct, ngay: S.asof } : null;
  }

  // ---------- Watchlist ----------
  function napNgan() { if (S.ngan === 'nk') napNK(); else napWL(); }
  function veWL(ds) {
    var co = MA && ds.indexOf(MA) >= 0;
    var nut = MA ? '<div class="tb-hang"><button type="button" class="tb-nut tb-them-ma" aria-pressed="' + co + '">' + (co ? '★ Đang theo dõi ' : '+ Theo dõi ') + MA + '</button></div>' : '';
    var dong = ds.map(function (ma) {
      var g = S.wlGia[ma], p = trang(ma);
      var o = '<b>' + ma + '</b>' + (g ? '<span class="tb-g">' + so(g.gia) + '</span><span class="tb-p ' + (g.pct == null ? '' : lop(g.pct)) + '">' + (g.pct == null ? '' : pct(g.pct)) + '</span>' : '<span class="tb-mo-chu">Chưa có giá</span>');
      return '<li>' + (p ? '<a href="' + esc(p) + '">' + o + '</a>' : '<span class="tb-wl-o">' + o + '</span>') + '</li>';
    }).join('');
    thanWL.innerHTML = nut + (ds.length ? '<ul class="tb-wl" aria-label="Mã đang theo dõi">' + dong + '</ul>'
      : '<p class="tb-mo-chu">Danh mục đang trống. Bấm ☆ Theo dõi trên trang mã để thêm.</p>') +
      '<a class="tb-link" href="watchlist.html">Mở Danh mục theo dõi →</a>';
  }
  function napWL(lai) {
    if (!S.dn) {
      var ve = location.pathname.split('/').pop() || 'index.html';
      thanWL.innerHTML = '<p>Đăng nhập để xem danh mục mã bạn đang theo dõi và mở nhanh trang mã.</p><a class="tb-nut tb-chinh" href="dang-nhap.html?ve=' + encodeURIComponent(ve) + '">Đăng nhập</a>';
      return;
    }
    if (S.tai.wl && !lai) return;
    S.tai.wl = true;
    if (!thanWL.innerHTML) thanWL.innerHTML = '<p class="tb-mo-chu">Đang tải…</p>';
    Promise.all([api('/rest/v1/theo_doi?select=ma&order=them_luc.desc'), napGia()]).then(function (r) {
      var ds = (r[0] || []).map(function (x) { return x.ma; });
      S.wlDs = ds; S.wlGia = {};
      var thieu = ds.filter(function (m) { var g = giaMa(m, null); if (g) S.wlGia[m] = g; return !g; });
      veWL(ds);
      if (thieu.length) Promise.all(thieu.map(function (m) { return bars(m).then(function (bs) { var g = giaMa(m, bs); if (g) S.wlGia[m] = g; }); })).then(function () { veWL(ds); });
    }).catch(function () { S.tai.wl = false; thanWL.innerHTML = '<p class="tb-mo-chu">Chưa tải được danh mục. Mở lại ngăn để thử lại.</p>'; });
  }
  thanWL.addEventListener('click', function (e) {
    var b = e.target.closest('.tb-them-ma'); if (!b || !window.ITCC_THEO_DOI) return;
    b.disabled = true;
    window.ITCC_THEO_DOI.bat(MA).then(function () { b.disabled = false; }, function () { b.disabled = false; });
  });
  document.addEventListener('itcc-theo-doi', function () { if (S.tai.wl) napWL(true); });

  // ---------- Nhật ký nhận định ----------
  // % tính trên giá đã điều chỉnh: file giá điều chỉnh lùi cả quá khứ khi có cổ tức, chia tách. Giá lúc ghi nằm trong biên độ
  // nến ngày ghi (đã điều chỉnh) thì chưa có điều chỉnh, dùng thẳng giá ghi; nằm ngoài thì đã có điều chỉnh sau ngày ghi,
  // lấy giá đóng cửa ngày ghi trong file (cùng hệ điều chỉnh với giá hiện tại) làm gốc.
  function cham(x, bs) {
    var gia = +x.gia, kq = { goc: gia, dc: false, con: HAN, ket: null, nay: null, pNay: null };
    if (!bs) return kq;
    var i = -1;
    for (var k = bs.length - 1; k >= 0; k--) if (bs[k].t <= x.ngay) { i = k; break; }
    if (i >= 0 && !(gia >= bs[i].l * 0.995 && gia <= bs[i].h * 1.005)) { kq.goc = bs[i].c; kq.dc = true; }
    var sau = bs.length - 1 - i;
    kq.con = Math.max(0, HAN - sau);
    if (sau >= HAN) { var p20 = bs[i + HAN].c / kq.goc - 1; kq.p20 = p20; kq.ket = (x.chieu === 'tang' ? p20 > 0 : p20 < 0) ? 'dung' : 'sai'; }
    var g = giaMa(x.ma, bs);
    if (g) { kq.nay = g.gia; kq.pNay = g.gia / kq.goc - 1; }
    return kq;
  }
  function veNK() {
    if (!S.nk) return;
    var ds = S.nk.filter(function (x) { return !S.chiMa || !MA || x.ma === MA; });
    var d = 0, s = 0, c = 0, ch = {};
    ds.forEach(function (x) { var k = S.kq[x.id]; if (!k) return; ch[x.id] = k; if (k.ket === 'dung') d++; else if (k.ket === 'sai') s++; else c++; });
    var gioNay = Date.now();
    var the = ds.map(function (x) {
      var k = ch[x.id] || { con: HAN }, p = trang(x.ma);
      var nhan = k.ket === 'dung' ? '<span class="tb-nhan dung">Đúng</span>' : k.ket === 'sai' ? '<span class="tb-nhan sai">Sai</span>'
        : '<span class="tb-nhan cho">Đang theo dõi · còn ' + k.con + ' phiên</span>';
      var conGio = (Date.parse(x.tao_luc) + 864e5 - gioNay) / 36e5;
      var dong3 = 'Giá lúc ghi ' + so(x.gia) + (k.nay != null ? ' → nay ' + so(k.nay) + ' (<span class="' + lop(k.pNay) + '">' + pct(k.pNay) + '</span>)' : '') +
        (k.dc ? ' <span title="Đã có cổ tức hoặc chia tách sau ngày ghi; % tính trên giá đã điều chỉnh">· giá điều chỉnh</span>' : '') +
        (k.ket ? ' · phiên 20: ' + pct(k.p20) : '') +
        (x.link_video ? ' · <a href="' + esc(x.link_video) + '" target="_blank" rel="noopener">▶ Video</a>' : '');
      return '<article class="tb-the" data-id="' + x.id + '">' +
        '<div class="tb-the-1"><span>' + dmy(x.ngay) + '</span>' + (p ? '<a href="' + esc(p) + '">' + x.ma + '</a>' : '<b>' + x.ma + '</b>') +
        '<span class="' + (x.chieu === 'tang' ? 'tb-tang' : 'tb-giam') + '">' + (x.chieu === 'tang' ? '▲ Tích cực' : '▼ Tiêu cực') + '</span>' + nhan + '</div>' +
        '<p class="tb-the-2">' + esc(x.noi_dung) + '</p>' +
        '<div class="tb-the-3">' + dong3 + '</div>' +
        (conGio > 0 ? '<div class="tb-the-4"><button type="button" data-tb-sua="' + x.id + '">Sửa</button><button type="button" data-tb-xoa="' + x.id + '">Xóa</button><span>còn ' + (conGio >= 1 ? Math.floor(conGio) + ' giờ' : Math.max(1, Math.round(conGio * 60)) + ' phút') + ' để sửa</span></div>' : '') +
        '</article>';
    }).join('');
    var tong = 'Đã chấm ' + (d + s) + ' nhận định: ' + d + ' đúng · ' + s + ' sai · ' + c + ' đang theo dõi';
    var giu = thanNK.querySelector('.tb-form');
    thanNK.innerHTML = '<p class="tb-tong">' + tong + '</p>' +
      '<div class="tb-hang"><button type="button" class="tb-nut tb-chinh" data-tb-ghi>+ Ghi nhận định</button>' +
      (MA ? '<button type="button" class="tb-nut" data-tb-loc aria-pressed="' + S.chiMa + '">Chỉ ' + MA + '</button>' : '') + '</div>' +
      '<div data-tb-cho-form></div>' +
      (the || '<p class="tb-mo-chu">Chưa có nhận định nào.</p>') +
      '<p class="tb-mien">Nhận định cá nhân tại thời điểm ghi, không phải khuyến nghị đầu tư. Đúng/Sai chấm tự động sau ' + HAN + ' phiên theo chiều nhận định; % tính trên giá đã điều chỉnh cổ tức, chia tách.</p>';
    if (giu) thanNK.querySelector('[data-tb-cho-form]').appendChild(giu);
  }
  function napNK(lai) {
    if (!S.admin) return;
    if (S.tai.nk && !lai) return;
    S.tai.nk = true;
    if (!S.nk) thanNK.innerHTML = '<p class="tb-mo-chu">Đang tải…</p>';
    Promise.all([api('/rest/v1/nhan_dinh?select=*&order=ngay.desc,id.desc&limit=1000'), napGia()]).then(function (r) {
      S.nk = r[0] || []; S.kq = S.kq || {};
      var mas = {}; S.nk.forEach(function (x) { mas[x.ma] = 1; });
      return Promise.all(Object.keys(mas).map(function (m) { return bars(m); })).then(function () {
        return Promise.all(S.nk.map(function (x) { return bars(x.ma).then(function (bs) { S.kq[x.id] = cham(x, bs); }); }));
      });
    }).then(veNK).catch(function () { S.tai.nk = false; thanNK.innerHTML = '<p class="tb-mo-chu">Chưa tải được nhật ký. Mở lại ngăn để thử lại.</p>'; });
  }
  function giaGoiY(ma) {
    return Promise.all([bars(ma), napGia()]).then(function (r) { var g = r[0] ? giaMa(ma, r[0]) : null; return g ? g.gia : null; });
  }
  function moForm(x) {
    var cho = thanNK.querySelector('[data-tb-cho-form]'); if (!cho) return;
    S.sua = x || null;
    var ma = x ? x.ma : MA, hn = homNay();
    cho.innerHTML = '<form class="tb-form" novalidate>' +
      '<div class="tb-2"><label>Mã<input name="ma" value="' + esc(ma) + '" maxlength="5" autocapitalize="characters" spellcheck="false" autocomplete="off" required></label>' +
      '<label>Ngày<input name="ngay" type="date" max="' + hn + '" value="' + esc(x ? x.ngay : hn) + '" required></label></div>' +
      '<fieldset><legend>Chiều</legend><label><input type="radio" name="chieu" value="tang"' + (!x || x.chieu === 'tang' ? ' checked' : '') + '> ▲ Tích cực</label>' +
      '<label><input type="radio" name="chieu" value="giam"' + (x && x.chieu === 'giam' ? ' checked' : '') + '> ▼ Tiêu cực</label></fieldset>' +
      '<label>Nội dung <small data-tb-dem></small><textarea name="noi_dung" maxlength="280" required>' + esc(x ? x.noi_dung : '') + '</textarea></label>' +
      '<div class="tb-2"><label>Giá lúc đó (đồng)<input name="gia" inputmode="decimal" autocomplete="off" value="' + (x ? so(x.gia) : '') + '" required></label>' +
      '<label>Link video <small>(không bắt buộc)</small><input name="link_video" type="url" inputmode="url" placeholder="https://…" value="' + esc(x && x.link_video || '') + '"></label></div>' +
      '<p class="tb-bao" aria-live="polite"></p>' +
      '<div class="tb-hang"><button type="submit" class="tb-nut tb-chinh">' + (x ? 'Lưu sửa' : 'Lưu nhận định') + '</button><button type="button" class="tb-nut" data-tb-huy>Hủy</button></div></form>';
    var f = cho.querySelector('form');
    function dem() { f.querySelector('[data-tb-dem]').textContent = '(' + f.noi_dung.value.length + '/280)'; }
    f.noi_dung.addEventListener('input', dem); dem();
    function dienGia() {
      var m = f.ma.value.trim().toUpperCase(); if (!/^[A-Z0-9]{3,5}$/.test(m) || x) return;
      giaGoiY(m).then(function (g) { if (g && f.ma.value.trim().toUpperCase() === m && !f.gia.dataset.tay) f.gia.value = so(g); });
    }
    f.gia.addEventListener('input', function () { f.gia.dataset.tay = '1'; });
    f.ma.addEventListener('change', dienGia); dienGia();
    f.querySelector('[data-tb-huy]').addEventListener('click', function () { cho.innerHTML = ''; S.sua = null; });
    f.addEventListener('submit', function (e) { e.preventDefault(); guiForm(f); });
    setTimeout(function () { try { (ma ? f.noi_dung : f.ma).focus({ preventScroll: true }); f.scrollIntoView({ block: 'nearest' }); } catch (e) {} }, 20);
  }
  function docGia(s) {
    s = String(s || '').replace(/\s|đ/g, '').replace(/\./g, '').replace(',', '.');
    var v = parseFloat(s); if (!isFinite(v) || v <= 0) return null;
    if (v < 1000) v = v * 1000;   // gõ theo nghìn đồng (25,3 = 25.300 đ)
    return Math.round(v * 100) / 100;
  }
  function guiForm(f) {
    var bao = f.querySelector('.tb-bao'), nut = f.querySelector('[type="submit"]');
    var d = { ma: f.ma.value.trim().toUpperCase(), ngay: f.ngay.value, chieu: (f.querySelector('[name="chieu"]:checked') || {}).value, noi_dung: f.noi_dung.value.trim(), gia: docGia(f.gia.value), link_video: f.link_video.value.trim() || null };
    var loi = !/^[A-Z0-9]{3,5}$/.test(d.ma) ? 'Mã gồm 3–5 chữ hoặc số.' : !/^\d{4}-\d{2}-\d{2}$/.test(d.ngay) ? 'Chọn ngày.' : d.ngay > homNay() ? 'Ngày không được sau hôm nay.'
      : !d.chieu ? 'Chọn chiều.' : !d.noi_dung ? 'Nhập nội dung.' : d.noi_dung.length > 280 ? 'Nội dung tối đa 280 ký tự.' : !d.gia ? 'Giá phải lớn hơn 0.'
      : d.link_video && !/^https:\/\/\S+$/.test(d.link_video) ? 'Link video phải bắt đầu bằng https://' : '';
    if (loi) { bao.textContent = loi; return; }
    nut.disabled = true; bao.textContent = 'Đang lưu…';
    bars(d.ma).then(function (bs) {
      if (!bs) throw { _loi: 'Mã ' + d.ma + ' chưa có file giá trên web nên chưa chấm được, không ghi.' };
      var sua = S.sua;
      return sua ? api('/rest/v1/nhan_dinh?id=eq.' + sua.id, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(d) })
        : api('/rest/v1/nhan_dinh', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(d) });
    }).then(function (r) {
      if (!r || !r.length) throw { _loi: 'Đã quá 24 giờ kể từ lúc ghi, nhận định đã khóa.' };
      S.sua = null; f.parentNode.innerHTML = ''; napNK(true);
    }).catch(function (e) {
      nut.disabled = false;
      bao.textContent = e && e._loi ? e._loi : /KHOA_SAU_24/.test(e && e.message) ? 'Đã quá 24 giờ kể từ lúc ghi, nhận định đã khóa.' : /TUONG_LAI/.test(e && e.message) ? 'Ngày không được sau hôm nay.' : 'Chưa lưu được, thử lại.';
    });
  }
  thanNK.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    if (t.hasAttribute('data-tb-ghi')) { moForm(null); return; }
    if (t.hasAttribute('data-tb-loc')) { S.chiMa = !S.chiMa; veNK(); return; }
    var id = t.getAttribute('data-tb-sua') || t.getAttribute('data-tb-xoa'); if (!id) return;
    var x = (S.nk || []).filter(function (n) { return String(n.id) === id; })[0]; if (!x) return;
    if (t.hasAttribute('data-tb-sua')) { moForm(x); return; }
    if (!window.confirm('Xóa nhận định ' + x.ma + ' ngày ' + dmy(x.ngay) + '? Không hoàn tác được.')) return;
    t.disabled = true;
    api('/rest/v1/nhan_dinh?id=eq.' + x.id, { method: 'DELETE', headers: { Prefer: 'return=representation' } }).then(function (r) {
      if (!r || !r.length) { window.alert('Đã quá 24 giờ kể từ lúc ghi, nhận định đã khóa.'); }
      napNK(true);
    }).catch(function () { t.disabled = false; window.alert('Chưa xóa được, thử lại.'); });
  });

  // giá trong phiên: làm mới 5 phút/lần khi ngăn đang mở
  setInterval(function () {
    if (!S.mo || document.hidden || !trongGio() || !S.tok || thanNK.querySelector('.tb-form')) return;
    giaSong().then(function () {
      if (S.tai.wl && S.wlDs) { S.wlDs.forEach(function (m) { var g = giaMa(m, null); if (g) S.wlGia[m] = g; }); veWL(S.wlDs); }
      if (S.nk) { S.nk.forEach(function (x) { bars(x.ma).then(function (bs) { S.kq[x.id] = cham(x, bs); }); }); setTimeout(veNK, 50); }
    });
  }, 5 * 60 * 1000);

  // ---------- khởi động ----------
  var luuCu = doc();
  S.ngan = luuCu.ngan === 'nk' ? 'nk' : 'wl';
  veDau();
  function batDau(p) {
    S.tok = p && p.access_token; S.dn = !!S.tok;
    var ad = S.tok ? api('/rest/v1/rpc/la_admin', { method: 'POST', body: '{}' }).then(function (v) { return v === true; }).catch(function () { return false; }) : Promise.resolve(false);
    return ad.then(function (a) {
      S.admin = a;
      if (S.ngan === 'nk' && !a) S.ngan = 'wl';
      veDau();
      if (mqMay.matches && luuCu.mo) mo(null, true); else if (S.mo) napNgan();
    });
  }
  function chay() {
    var ph = typeof window.ITCC_PHIEN === 'function' ? window.ITCC_PHIEN().catch(function () { return null; }) : Promise.resolve(null);
    ph.then(batDau);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', chay); else setTimeout(chay, 0);
})();
