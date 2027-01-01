/* Thanh bên phải: Watchlist + Sự kiện và tin + Nhật ký nhận định (đặc tả dac-ta/nhat-ky-nhan-dinh.md trong repo công cụ, Hưng duyệt 13/12/2026).
   build/web_extra.py gắn file này (và thanh-ben.css) vào mọi trang, trừ đăng nhập, 404 và trang chuyển hướng (Hưng 23/12/2026: một thanh dùng chung).
   - Hưng 14/12/2026: bố trí theo kiểu watchlist FireAnt. Cột biểu tượng dính mép phải, hết chiều cao màn hình (40 px; điện thoại 34 px),
     trang luôn chừa lề phải bằng cột (html.tb-co; từ 24/12/2026 chỉ máy tính). Bấm biểu tượng: ngăn 300 px cạnh cột, ĐẨY nội dung sang trái (html.tb-dang-mo);
     điện thoại (≤ 767 px) ngăn chiếm hết phần còn lại. Bấm lại biểu tượng hoặc ✕ để đóng.
     Kéo mép trái ngăn (chuột, cảm ứng, phím ← →) đổi bề rộng, chung cho mọi ngăn; giới hạn nằm ở thanh-ben.css (Hưng 23/12/2026).
     Nhớ mở/đóng + ngăn + danh sách đang chọn + bề rộng (rong) trong localStorage.itcc_thanh_ben. Biểu đồ trang mã (autoSize) tự co theo bề ngang mới.
   - Hưng 24/12/2026 (dac-ta/nang-cap-giao-dien-2027.md 8.1 B, thay quyết định 14/12 cho điện thoại): ≤ 767 px cột thành THANH DƯỚI 5 mục:
     Trang chủ, Bảng điện, Ngành (link), Watchlist, Sự kiện (mở ngăn, ngăn dừng ngay trên thanh). Các ngăn khác (Thông tin, Tín hiệu, Nhật ký)
     chọn ở hàng nút đầu ngăn (.tb-chuyen). Nút riêng của trang [data-tb-duoi] ở lại chỗ của nó trong trang. Máy tính giữ cột phải.
   - Watchlist (Hưng 14/12/2026, theo ảnh watchlist FireAnt lúc đăng nhập): nhiều danh sách (bảng watchlist + theo_doi.ds_id, chính chủ),
     ô chọn danh sách, mỗi mã 2 dòng (mã, tên | giá nghìn đồng, thay đổi / %), nháy nền khi giá trong phiên đổi, menu chuột phải / nhấn giữ,
     thanh đáy "+ Thêm mã CK" và "Sắp xếp". Danh sách mặc định "Theo dõi" dùng chung với nút ☆ trang mã.
   - Hưng 17/12/2026 (dac-ta/watchlist-gop-ngan.md): bỏ trang watchlist.html, chuyển vào đây
     + ghi chú từng mã (menu chuột phải "Ghi chú…", cột theo_doi.ghi_chu; dòng mã chỉ hiện bút chì, không hiện nội dung vì hay chia sẻ màn hình);
     + tín hiệu (chỉ admin, bảng kich_ban): nút "Tín hiệu" cạnh ô chọn danh sách, mặc định TẮT, nhớ trong tab (sessionStorage.itcc_tb_tin_hieu).
       Bật: dòng 3 nhãn theo phương pháp + cách cắt lỗ, chấm đỏ mã có tín hiệu mới phiên gần nhất (xếp lên đầu).
     Link/nút có data-mo-ngan="wl" (vd ô trang chủ) mở ngăn ngay tại trang thay vì sang watchlist.html (trang chuyển hướng). Mã xem gần đây: localStorage.itcc_ma_gan_day (15 mã, ghi khi mở trang mã).
   - Sự kiện và tin (công khai): trang mã có khung #su-kien do build/su_kien.py nhúng ẩn, assets/su-kien.js vẽ; mọi trang khác hiện tin chung
     (tab Thị trường / Cổ phiếu, veTin() vẽ từ tin-tuc.json, tin-ma.json).
   - Tín hiệu (chỉ admin) có ở mọi trang: tab Tín hiệu (veTH() vẽ từ kich_ban), tab Thông báo (veTB(), các tin bot đã gửi, bảng thong_bao); nút [data-tb-duoi] (Bố cục trang chủ) nằm ở đáy cột.
     Bấm dấu trên biểu đồ: su-kien.js phát 'itcc-mo-ngan' {ngan:'sk'}.
   - Hưng 23/12/2026: ngăn Thông tin doanh nghiệp (tt) ở trang mã, khung [data-tb-khung="tt"] do build/tab_ma.py dựng, tab-ma.js điền số.
   - Nhật ký: bảng nhan_dinh, chỉ admin (RLS la_admin); sửa/xóa trong 24 giờ. % và Đúng/Sai tự tính từ assets/data/<mã>.json
     (giá đã điều chỉnh), chấm sau 20 phiên; không lưu kết quả vào bảng. */
(function () {
  if (window.ITCC_THANH_BEN || !document.body) return;
  window.ITCC_THANH_BEN = 1;
  var SB = 'https://jbsvjwcjbeoeqzdzrlbt.supabase.co', SBK = 'sb_publishable_lWtx4QgQ4d80zVLt2K7XsA_-nDLBUzc';
  var LS = 'itcc_thanh_ben', LS_GAN = 'itcc_ma_gan_day', LS_TH = 'itcc_tb_tin_hieu', HAN = 20;
  var goc = document.getElementById('bd-goc');
  var MA = (document.body.getAttribute('data-ma') || (goc && goc.getAttribute('data-ma')) || '').toUpperCase();
  if (!/^[A-Z0-9]{3,5}$/.test(MA)) MA = '';
  var LA_VNI = /(^|\/)vnindex\.html$/.test(location.pathname);   // trang VN-Index: ngăn Thông tin hiện chỉ số thay vì mã xem gần nhất (Hưng 26/12/2026)
  var KHUNG_SK = document.getElementById('su-kien'), THE = document.currentScript;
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
  function boDau(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase(); }
  function doc() { try { var o = JSON.parse(localStorage.getItem(LS) || 'null'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function luu() { try { localStorage.setItem(LS, JSON.stringify({ mo: S.mo, ngan: S.ngan, ds: W.chon, rong: S.rong })); } catch (e) {} }
  function api(path, opt) {
    opt = opt || {};
    var h = Object.assign({ apikey: SBK, 'Content-Type': 'application/json' }, opt.headers || {});
    if (S.tok) h.Authorization = 'Bearer ' + S.tok;
    var sua = opt.method && /^\/rest\/v1\/(watchlist|theo_doi)\b/.test(path);   // sửa danh sách: bản nhớ và lượt đọc đang chờ không còn đúng
    if (sua) boNhoWL();
    var kq = fetch(SB + path, Object.assign({}, opt, { headers: h, cache: 'no-store' })).then(function (r) {
      return r.text().then(function (t) { var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {} if (!r.ok) throw (j || { status: r.status }); return j; });
    });
    if (sua) kq.then(boNhoWL, boNhoWL);
    return kq;
  }
  function json(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }

  // mã xem gần đây (hộp Thêm mã)
  function ganDay() { try { var a = JSON.parse(localStorage.getItem(LS_GAN) || '[]'); return Array.isArray(a) ? a.filter(function (m) { return /^[A-Z0-9]{3,5}$/.test(m); }) : []; } catch (e) { return []; } }
  if (MA) try { localStorage.setItem(LS_GAN, JSON.stringify([MA].concat(ganDay().filter(function (m) { return m !== MA; })).slice(0, 15))); } catch (e) {}

  // ---------- khung ----------
  var SAO = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.6 5.5 6 .8-4.4 4.1 1.1 5.9L12 16.6 6.7 19.5l1.1-5.9L3.4 9.5l6-.8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  var NHA = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20.5V5.5l9-2v17M13 9.5h7v11M2.5 20.5h19M7.5 9h2M7.5 12.5h2M7.5 16h2M16 13h1.5M16 16.5h1.5"/></svg>';
  var LICH = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/><path d="M7.5 13h2M11 13h2M14.5 13h2M7.5 16.5h2M11 16.5h2"/></svg>';
  var SO = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4.5A1.5 1.5 0 016.5 3H19v15H6.5A1.5 1.5 0 005 19.5z"/><path d="M5 19.5A1.5 1.5 0 006.5 21H19v-3"/><path d="M9 7.5h6M9 11h4"/></svg>';
  var NGUOI = '<svg width="72" height="72" viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="36" fill="currentColor" opacity=".35"/><circle cx="36" cy="28" r="12" fill="currentColor"/><path d="M14 60c3-11 12-17 22-17s19 6 22 17" fill="currentColor"/></svg>';
  var CHOP = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l3-7 4 14 3-7h4"/></svg>';
  var TEN = { tt: 'Thông tin doanh nghiệp', wl: 'Watchlist', th: 'Tín hiệu', sk: 'Sự kiện và tin', nk: 'Nhật ký nhận định' };
  var html = document.documentElement;
  // Thanh dưới điện thoại
  function icD(d) { return '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; }
  var TEP = location.pathname.split('/').pop() || 'index.html';
  function lk(u, ten, ic, dang) { return '<a class="tb-lk" href="' + u + '"' + (dang ? (TEP === u ? ' aria-current="page"' : ' aria-current="true"') : '') + '>' + icD(ic) + '<span class="tb-ch">' + ten + '</span></a>'; }
  function ch(s) { return '<span class="tb-ch" aria-hidden="true">' + s + '</span>'; }
  var tb = document.createElement('div');
  tb.className = 'tb';
  tb.innerHTML =
    '<nav class="tb-cot" aria-label="Thanh công cụ">' +
      lk('index.html', 'Trang chủ', '<path d="M4 11l8-7 8 7v8.5a1 1 0 01-1 1h-4.5V15h-5v5.5H5a1 1 0 01-1-1z"/>', TEP === 'index.html') +
      lk('co-phieu.html', 'Bảng điện', '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M3.5 14.5h17M10 4.5v15"/>', TEP === 'co-phieu.html' || !!MA) +
      lk('nganh.html', 'Ngành', '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>', /^nganh/.test(TEP)) +
      '<button type="button" class="tb-ic" data-ngan="wl" aria-pressed="false" aria-controls="tb-ngan" data-tip="Watchlist" aria-label="Watchlist">' + SAO + ch('Watchlist') + '</button>' +
      '<button type="button" class="tb-ic" data-ngan="tt" aria-pressed="false" aria-controls="tb-ngan" data-tip="Thông tin doanh nghiệp" aria-label="Thông tin doanh nghiệp">' + NHA + '</button>' +
      '<button type="button" class="tb-ic" data-ngan="th" aria-pressed="false" aria-controls="tb-ngan" data-tip="Tín hiệu" aria-label="Tín hiệu" hidden>' + CHOP + '</button>' +
      '<button type="button" class="tb-ic" data-ngan="sk" aria-pressed="false" aria-controls="tb-ngan" data-tip="Sự kiện và tin" aria-label="Sự kiện và tin">' + LICH + ch('Sự kiện') + '</button>' +
      '<button type="button" class="tb-ic" data-ngan="nk" aria-pressed="false" aria-controls="tb-ngan" data-tip="Nhật ký nhận định" aria-label="Nhật ký nhận định" hidden>' + SO + '</button>' +
    '</nav>' +
    '<section class="tb-ngan" id="tb-ngan" aria-labelledby="tb-tieu" hidden>' +
      '<div class="tb-tay" role="separator" aria-orientation="vertical" tabindex="0" aria-controls="tb-ngan" aria-label="Bề rộng ngăn" title="Kéo để đổi bề rộng"></div>' +
      '<div class="tb-dau"><h2 class="tb-tieu" id="tb-tieu">Watchlist</h2><button type="button" class="tb-dong" aria-label="Đóng ngăn" title="Đóng">✕</button></div>' +
      '<div class="tb-chuyen" role="group" aria-label="Chọn ngăn">' + [['tt', 'Thông tin'], ['wl', 'Watchlist'], ['sk', 'Sự kiện'], ['th', 'Tín hiệu'], ['nk', 'Nhật ký']].map(function (x) {
        return '<button type="button" data-sang="' + x[0] + '" aria-pressed="false">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<div class="tb-than tb-than-wl" data-than="wl"><p class="tb-mo-chu tb-dem">Đang tải…</p></div>' +
      '<div class="tb-than" data-than="tt" hidden></div>' +
      '<div class="tb-than" data-than="sk" hidden></div>' +
      '<div class="tb-than" data-than="th" hidden></div>' +
      '<div class="tb-than" data-than="nk" hidden><p class="tb-mo-chu">Đang tải…</p></div>' +
    '</section>' +
    '<div class="tb-menu" role="menu" hidden></div>';
  document.body.appendChild(tb);
  html.classList.add('tb-co');
  var cot = tb.querySelector('.tb-cot'), ngan = tb.querySelector('.tb-ngan'), dong = tb.querySelector('.tb-dong'), tieu = tb.querySelector('.tb-tieu');
  var thanWL = tb.querySelector('[data-than="wl"]'), thanSK = tb.querySelector('[data-than="sk"]'), thanNK = tb.querySelector('[data-than="nk"]'), thanTH = tb.querySelector('[data-than="th"]'), thanTT = tb.querySelector('[data-than="tt"]');
  var menu = tb.querySelector('.tb-menu');
  if (KHUNG_SK) { thanSK.appendChild(KHUNG_SK); KHUNG_SK.hidden = false; }
  var duoi = document.querySelectorAll('[data-tb-duoi]');   // nút riêng của trang (vd Bố cục trang chủ): đáy cột
  var DT = matchMedia('(max-width:767px)');
  if (duoi.length) {
    var cd = document.createElement('div'), cho = Array.prototype.map.call(duoi, function (b) { var m = document.createComment('tb-duoi'); b.parentNode.insertBefore(m, b); return m; });
    cd.className = 'tb-cot-duoi'; cot.appendChild(cd);
    var xepDuoi = function () { Array.prototype.forEach.call(duoi, function (b, i) { if (DT.matches) cho[i].parentNode.insertBefore(b, cho[i]); else cd.appendChild(b); }); };
    xepDuoi(); if (DT.addEventListener) DT.addEventListener('change', xepDuoi);
  }

  function hopLe(k) { return k === 'wl' || k === 'sk' || k === 'tt' || ((k === 'nk' || k === 'th') && S.admin); }
  function veDau() {
    tieu.textContent = LA_VNI && S.ngan === 'tt' ? 'Thông tin VN-Index' : TEN[S.ngan];
    thanWL.hidden = S.ngan !== 'wl'; thanSK.hidden = S.ngan !== 'sk'; thanNK.hidden = S.ngan !== 'nk'; thanTH.hidden = S.ngan !== 'th'; thanTT.hidden = S.ngan !== 'tt';
    cot.querySelectorAll('.tb-ic').forEach(function (b) { b.setAttribute('aria-pressed', S.mo && b.getAttribute('data-ngan') === S.ngan ? 'true' : 'false'); });
    cot.querySelector('[data-ngan="nk"]').hidden = !S.admin;
    cot.querySelector('[data-ngan="th"]').hidden = !S.admin;
    ngan.querySelectorAll('[data-sang]').forEach(function (b) { var k = b.getAttribute('data-sang'); b.hidden = !hopLe(k); b.setAttribute('aria-pressed', k === S.ngan ? 'true' : 'false'); });
    ngan.hidden = !S.mo;
    var doi = html.classList.contains('tb-dang-mo') !== S.mo;
    html.classList.toggle('tb-dang-mo', S.mo);
    // bề ngang trang đổi: báo cho các khối chỉ nghe window resize (biểu đồ trang mã tự co nhờ autoSize)
    if (doi) baoCo();
    if (S.mo) requestAnimationFrame(docTay);
  }
  function baoCo() { setTimeout(function () { try { window.dispatchEvent(new Event('resize')); } catch (e) {} }, 0); }

  // ---------- kéo mép trái đổi bề rộng ngăn (CSS giữ trong giới hạn, đọc lại bề rộng thật để lưu) ----------
  var tay = tb.querySelector('.tb-tay'), keoNgan = null;
  function docTay() {
    if (!S.mo) return;   // ngăn đóng thì không đo: đọc kích thước buộc trình duyệt dựng cả trang ngay lúc đang tải
    var c = getComputedStyle(ngan);
    tay.setAttribute('aria-valuemin', Math.round(parseFloat(c.minWidth)) || 0);
    tay.setAttribute('aria-valuemax', Math.round(parseFloat(c.maxWidth)) || 0);
    tay.setAttribute('aria-valuenow', ngan.offsetWidth);
    tay.setAttribute('aria-valuetext', ngan.offsetWidth + ' pixel');
  }
  function datRong(px) { html.style.setProperty('--tb-keo', px + 'px'); }
  function luuRong() {
    if (!ngan.offsetWidth) return;   // ngăn vừa đóng giữa chừng
    S.rong = ngan.offsetWidth; datRong(S.rong); docTay(); luu(); baoCo();
  }
  tay.addEventListener('pointerdown', function (e) {
    if (e.button || keoNgan) return;
    keoNgan = { id: e.pointerId, x: e.clientX, rong: ngan.offsetWidth };
    tay.setPointerCapture(e.pointerId); html.classList.add('tb-dang-keo-ngan');
  });
  tay.addEventListener('mousedown', function (e) { e.preventDefault(); });   // không để trình duyệt kéo link hay bôi đen chữ trôi vào dưới chuột
  tay.addEventListener('pointermove', function (e) { if (keoNgan && e.pointerId === keoNgan.id) datRong(keoNgan.rong + keoNgan.x - e.clientX); });
  tay.addEventListener('lostpointercapture', function () {   // thả tay hoặc bị ngắt
    if (!keoNgan) return;
    keoNgan = null; html.classList.remove('tb-dang-keo-ngan'); luuRong();
  });
  tay.addEventListener('keydown', function (e) {
    var b = e.key === 'ArrowLeft' ? 20 : e.key === 'ArrowRight' ? -20 : 0; if (!b || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault(); datRong(ngan.offsetWidth + b); luuRong();
  });
  window.addEventListener('resize', docTay);
  function mo(k, tuTay) {
    if (k && k !== S.ngan && TH) TH.xem = null;   // rời ngăn Thông báo: lần mở sau lấy lại mốc đã đọc
    if (k) S.ngan = k;
    if (!hopLe(S.ngan)) S.ngan = 'wl';
    S.mo = true;
    veDau(); luu(); napNgan();
    if (tuTay) try { dong.focus({ preventScroll: true }); } catch (e) {}
  }
  function dongNgan() {
    if (!S.mo) return;
    var trongNgan = ngan.contains(document.activeElement);
    S.mo = false; if (TH) TH.xem = null; dongMenu(); veDau(); luu();
    if (trongNgan) { var b = cot.querySelector('[data-ngan="' + S.ngan + '"]'); if (b && !b.offsetWidth) b = cot.querySelector('[data-ngan="wl"]'); try { b.focus({ preventScroll: true }); } catch (e) {} }
  }
  cot.addEventListener('click', function (e) {
    var l = e.target.closest('.tb-lk');
    if (l) { if (S.mo && l.getAttribute('aria-current') === 'page') e.preventDefault(); dongNgan(); return; }   // ngăn đang che trang: đóng rồi mới sang trang, để trang mới không mở ngăn sẵn
    var b = e.target.closest('.tb-ic'); if (!b) return;
    var k = b.getAttribute('data-ngan');
    if (S.mo && S.ngan === k) dongNgan(); else mo(k, true);
  });
  dong.addEventListener('click', dongNgan);
  // Điện thoại: ngăn che kín trang, bấm một mã trong ngăn là muốn xem mã đó, nên đóng ngăn trước khi sang trang
  ngan.addEventListener('click', function (e) { var a = DT.matches && !e.defaultPrevented && e.target.closest('a[href]'); if (a && a.target !== '_blank' && S.mo) dongNgan(); });
  ngan.querySelector('.tb-chuyen').addEventListener('click', function (e) { var b = e.target.closest('[data-sang]'); if (b) mo(b.getAttribute('data-sang')); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    if (!menu.hidden) { dongMenu(true); return; }
    if (S.mo && tb.contains(document.activeElement) && !tb.querySelector('.tb-hop-nen')) dongNgan();
  });
  document.addEventListener('click', function (e) {   // link/nút data-mo-ngan="wl": mở ngăn tại chỗ (trang không có thanh thì link đi tiếp)
    var a = e.target.closest && e.target.closest('[data-mo-ngan]'); if (!a || tb.contains(a)) return;
    var k = a.getAttribute('data-mo-ngan'); if (!hopLe(k)) return;
    e.preventDefault(); mo(k, true);
  });
  document.addEventListener('itcc-mo-ngan', function (e) { var k = e.detail && e.detail.ngan; if (k && hopLe(k) && !(S.mo && S.ngan === k)) mo(k); });

  // ---------- giá ----------
  function napGia() {
    if (S.giaNap) return S.giaNap;
    S.giaNap = json('assets/data/trang-chu.json').then(function (tc) {
      S.tc = {};
      var ng = (tc && tc.nganh) || {};
      if (tc && tc.ma) tc.ma.forEach(function (r) { var n = ng[r[1]]; S.tc[r[0]] = { gia: r[2], pct: r[3] / 100, ng: typeof n === 'string' ? n : (n && n.ten) || '' }; });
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

  // ---------- Watchlist: nhiều danh sách ----------
  var KIEU = ['tang', 'giam', 'az', 'them'], TEN_KIEU = { tang: 'Tăng giá', giam: 'Giảm giá', az: 'Mã A–Z', them: 'Thứ tự thêm' };
  var W = { ds: [], ma: {}, chon: null, ten: {}, gia: {}, metaNap: null, doi: 0, luc: 0 };
  // Nhớ danh sách, tên, giá giữa hai trang (localStorage.itcc_tb_wl, theo đúng tài khoản, auth.js xóa khi đăng xuất): bấm đổi mã thì ngăn hiện
  // ngay, không về "Đang tải…". Dưới 1 phút: dùng luôn, không hỏi lại. 1–30 phút: hiện bản nhớ rồi hỏi lại ở nền, chỉ vẽ khi khác.
  var LS_WL = 'itcc_tb_wl';
  function chuTK() { try { return JSON.parse(atob(S.tok.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub || ''; } catch (e) { return ''; } }
  function boNhoWL() { W.doi++; try { localStorage.removeItem(LS_WL); } catch (e) {} }
  function docNhoWL() {
    try { var o = JSON.parse(localStorage.getItem(LS_WL) || 'null'), t = o ? Date.now() - o.luc : -1; return o && o.id && o.id === chuTK() && t >= 0 && t < 18e5 && o.ds.length && o.ma ? o : null; } catch (e) { return null; }
  }
  function ghiNhoWL() {
    var id = chuTK(); if (!id || !W.luc || W.lucDoi !== W.doi) return;   // vừa sửa mà chưa đọc lại thì không nhớ
    var ten = {}; Object.keys(W.ma).forEach(function (k) { W.ma[k].forEach(function (x) { ten[x.ma] = tenMa(x.ma); }); });
    try { localStorage.setItem(LS_WL, JSON.stringify({ id: id, luc: W.luc, ds: W.ds, ma: W.ma, ten: ten, gia: W.gia })); } catch (e) {}
  }
  function napNgan() { if (S.ngan === 'nk') napNK(); else if (S.ngan === 'wl') napWL(); else if (S.ngan === 'th') napTH(); else if (S.ngan === 'tt') napTT(); else if (S.ngan === 'sk' && !KHUNG_SK) napTin(); }
  function napMeta() {
    if (W.metaNap) return W.metaNap;
    W.metaNap = Promise.all([json('assets/data/loc-ma.json'), napGia()]).then(function (r) {
      var lm = r[0];
      if (lm && lm.ma) { var c = lm.cot || [], i = c.indexOf('ma'), t = c.indexOf('ten'); lm.ma.forEach(function (x) { W.ten[x[i < 0 ? 0 : i]] = x[t < 0 ? 1 : t] || ''; }); }
      W.metaXong = true;
    });
    return W.metaNap;
  }
  function tenMa(ma) { return W.ten[ma] || (S.tc && S.tc[ma] && S.tc[ma].ng) || ''; }
  function dsChon() { return W.ds.filter(function (d) { return d.id === W.chon; })[0] || W.ds[0] || null; }
  function laMacDinh(d) { return d && d.mac_dinh; }
  function napDsWL(lan) {
    var doi = W.doi, luc = Date.now();
    return Promise.all([
      api('/rest/v1/watchlist?select=id,ten,thu_tu,sap_xep,mac_dinh&order=thu_tu,id'),
      api('/rest/v1/theo_doi?select=ds_id,ma,them_luc,ghi_chu&order=them_luc,ma')
    ]).then(function (r) {
      if (doi !== W.doi) return napDsWL(lan);   // người dùng vừa sửa trong lúc chờ: kết quả này đã cũ
      var ds = r[0] || [];
      if (!ds.some(laMacDinh) && !lan) return api('/rest/v1/rpc/watchlist_mac_dinh', { method: 'POST', body: '{}' }).then(function () { return napDsWL(1); });
      ds.sort(function (a, b) { return (b.mac_dinh - a.mac_dinh) || (a.thu_tu - b.thu_tu) || (a.id - b.id); });
      W.ds = ds; W.ma = {};
      ds.forEach(function (d) { W.ma[d.id] = []; });
      (r[1] || []).forEach(function (x) { if (W.ma[x.ds_id]) W.ma[x.ds_id].push(x); });
      if (!W.ma[W.chon]) W.chon = ds.length ? ds[0].id : null;
      W.luc = luc; W.lucDoi = doi;
    });
  }
  function giaWL(ds) {   // giá cho các mã của danh sách đang xem; mã ngoài trang-chu.json đọc file giá riêng
    if (!W.metaXong) {   // đang dùng bản nhớ, chưa tải bảng giá
      if (ds.some(function (x) { return !W.gia[x.ma]; })) napMeta().then(function () { giaWL(ds); veDsMa(); });
      return;
    }
    var thieu = [];
    ds.forEach(function (x) { var g = giaMa(x.ma, null); if (g) W.gia[x.ma] = g; else thieu.push(x.ma); });
    if (thieu.length) Promise.all(thieu.map(function (m) { return bars(m).then(function (bs) { var g = giaMa(m, bs); if (g) W.gia[m] = g; }); })).then(function () { veDsMa(); ghiNhoWL(); });
    else ghiNhoWL();
  }
  function xep(a, kieu) {
    a = a.slice();
    function p(x) { var g = W.gia[x.ma]; return g && g.pct != null ? g.pct : null; }
    if (kieu === 'tang' || kieu === 'giam') a.sort(function (x, y) {
      var u = p(x), v = p(y); if (u === null && v === null) return x.ma < y.ma ? -1 : 1; if (u === null) return 1; if (v === null) return -1;
      return kieu === 'tang' ? v - u : u - v;
    });
    else if (kieu === 'az') a.sort(function (x, y) { return x.ma < y.ma ? -1 : 1; });
    return a;
  }
  function soDoi(g) {   // "+0,45 / +2,74%" (nghìn đồng)
    if (!g || g.pct == null) return '';
    var d = g.gia - g.gia / (1 + g.pct), dau = g.pct > 0 ? '+' : g.pct < 0 ? '−' : '';
    return dau + so(Math.abs(d) / 1000, 2) + ' / ' + dau + so(Math.abs(g.pct) * 100, 2) + '%';
  }
  // ---------- tín hiệu (chỉ admin, bật tay; cách đọc giống trang watchlist.html cũ) ----------
  var TK = ['MA', 'NEN', 'FIBO', 'RSI'];   // kịch bản tham khảo, không có lệnh
  var PP = { BOT: 'BOT', GCMA: 'MA20/50', MR: 'MACD+RSI', SW: 'Sideway', TANG: 'Tăng trưởng', R2: 'RSI(2)', ST: 'Supertrend', GX: 'MA50/200', SEPA: 'SEPA' };
  var NHAN = {
    MUA: ['pos', 'Mua'], MUA_SOM: ['pos', 'Mua sớm'], MUA_GIA_TANG: ['pos', 'Mua thêm'], MUA_LAI: ['pos', 'Mua lại'], DANG_GIU: ['pos', 'Đang giữ'],
    BAN: ['neg', 'Bán'], BAN_MOT_PHAN: ['neg', 'Bán bớt'], BAN_SOM: ['neg', 'Cảnh báo bán'], THUNG_CAT_LO: ['neg', 'Thủng cắt lỗ'], SAP_MUA: ['mid', 'Sắp có']
  };
  var TH = { bat: false, kb: {}, ngay: '', da: {} };
  try { TH.bat = sessionStorage.getItem(LS_TH) === '1'; } catch (e) {}
  function thBat() { return S.admin && TH.bat; }
  function napKB(a) {   // kich_ban cho các mã chưa nạp của danh sách đang xem (RLS: chỉ admin đọc được)
    var can = a.map(function (x) { return x.ma; }).filter(function (m) { return !TH.da[m]; });
    if (!thBat() || !can.length) return Promise.resolve();
    var an = window.ITCC_PP_AN || ['EMA'];
    return api('/rest/v1/kich_ban?select=ma,phuong_phap,trang_thai,ngay,ngay_tin_hieu,gia,cat_loi1,vt:them->vt&ma=in.(' + can.join(',') + ')').then(function (r) {
      can.forEach(function (m) { TH.da[m] = 1; });
      (r || []).forEach(function (k) {
        if (k.ngay > TH.ngay) TH.ngay = k.ngay;
        if (an.indexOf(k.phuong_phap) >= 0 || TK.indexOf(k.phuong_phap) >= 0) return;
        (TH.kb[k.ma] = TH.kb[k.ma] || []).push(k);
      });
    }).catch(function () {});
  }
  function tinHieu(ma) {
    var nhan = [], moi = false, cat = null, g = W.gia[ma];
    (TH.kb[ma] || []).forEach(function (r) {
      var tt = r.vt && !NHAN[r.trang_thai] ? 'DANG_GIU' : r.trang_thai, n = NHAN[tt]; if (!n) return;
      var moiR = /^(MUA|BAN)/.test(tt) && r.ngay_tin_hieu && r.ngay_tin_hieu === TH.ngay;
      if (moiR) moi = true;
      nhan.push({ lop: n[0], chu: n[1] + ' · ' + (PP[r.phuong_phap] || r.phuong_phap), moi: moiR });
      if (r.vt && r.cat_loi1) { var gia = g && g.gia ? g.gia : r.gia, c = gia / r.cat_loi1 - 1; if (cat == null || c < cat) cat = c; }
    });
    var thu = { neg: 0, pos: 1, mid: 2 };
    nhan.sort(function (a, b) { return (b.moi - a.moi) || (thu[a.lop] - thu[b.lop]); });
    return { nhan: nhan, moi: moi, cat: cat };
  }
  function dongTH(th) {
    var c = th.cat;
    return '<div class="tb-th">' + (th.nhan.length ? th.nhan.map(function (n) { return '<span class="tb-th-n ' + n.lop + (n.moi ? ' moi' : '') + '">' + esc(n.chu) + '</span>'; }).join('')
      : '<span class="tb-mo-chu">Không có tín hiệu</span>') +
      (c != null ? '<span class="tb-th-cat' + (c < 0.03 ? ' sat' : '') + '">' + (c < 0 ? 'Đã dưới cắt lỗ ' + so(-c * 100, 1) + '%' : 'Cách cắt lỗ ' + so(c * 100, 1) + '%') + '</span>' : '') + '</div>';
  }
  var BUT = '<svg class="tb-gc" width="12" height="12" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
  // Chuông cảnh báo giá (dac-ta/canh-bao-gia.md, chỉ admin): mã có cảnh báo đang chờ hiện chuông cạnh giá, đã chạm mức hôm nay thì chuông đỏ.
  var CBG = {}, CHUONG = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-1px;margin-right:4px"><path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/></svg>';
  function napCBG() {
    if (!S.admin) return;
    var d = new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10) + 'T00:00:00+07:00';
    api('/rest/v1/canh_bao_gia?select=ma,muc,chieu,trang_thai,bao_luc&or=(trang_thai.eq.cho,bao_luc.gte.' + encodeURIComponent(d) + ')&order=muc').then(function (a) {
      var m = {}; (a || []).forEach(function (c) { var o = m[c.ma] = m[c.ma] || { cho: [], cham: [] }; (c.trang_thai === 'cho' ? o.cho : o.cham).push(so(c.muc, 2) + (c.chieu === 'len' ? ' (vượt lên)' : ' (cắt xuống)')); });
      var doi = JSON.stringify(m) !== JSON.stringify(CBG); CBG = m; if (doi && S.tai.wl && thanWL.querySelector('.tb-wl-ds')) veDsMa();
    }).catch(function () {});   // bảng chưa có hoặc mất mạng: không hiện chuông
  }
  document.addEventListener('itcc-canh-bao', napCBG);
  function chuongMa(ma) {
    var o = CBG[ma]; if (!o) return '';
    var chu = (o.cham.length ? 'Đã chạm mức hôm nay: ' + o.cham.join('; ') + '. ' : '') + (o.cho.length ? 'Cảnh báo đang chờ: ' + o.cho.join('; ') : '');
    return '<i class="tb-cbg" style="font-style:normal;color:var(' + (o.cham.length ? '--do,#D71920' : '--chu-mo,#666666') + ')" title="' + esc(chu) + '">' + CHUONG + '</i><span class="tb-an-chu">' + esc(chu) + '. </span>';
  }
  function dongMa(x) {
    var g = W.gia[x.ma], p = trang(x.ma), ten = tenMa(x.ma), th = thBat() ? tinHieu(x.ma) : null;
    var trai = '<span class="tb-r-t"><b>' + (th && th.moi ? '<i class="tb-cham" title="Có tín hiệu mới phiên ' + dmy(TH.ngay) + '"></i><span class="tb-an-chu">Có tín hiệu mới. </span>' : '') + x.ma +
      (x.ghi_chu ? BUT + '<span class="tb-an-chu"> (có ghi chú)</span>' : '') + '</b><small>' + esc(ten || ' ') + '</small></span>';
    var phai = '<span class="tb-r-p" data-gia="' + (g ? g.gia : '') + '">' + (g ? '<b>' + chuongMa(x.ma) + so(g.gia / 1000, 2) + '</b><small class="' + (g.pct == null ? '' : lop(g.pct)) + '">' + (soDoi(g) || ' ') + '</small>'
      : '<small class="tb-mo-chu">Chưa có giá</small>') + '</span>';
    var o = trai + phai;
    return '<li class="tb-r' + (x.ma === MA ? ' tb-r-dang' : '') + '" data-ma="' + x.ma + '">' +
      (p ? '<a class="tb-r-a" href="' + esc(p) + '"' + (x.ma === MA ? ' aria-current="page"' : '') + ' title="' + x.ma + (ten ? ' · ' + esc(ten) : '') + ' (chuột phải hoặc nhấn giữ: thêm lựa chọn)">' + o + '</a>'
        : '<span class="tb-r-a" tabindex="0" title="' + x.ma + ' chưa có trang hồ sơ">' + o + '</span>') + (th ? dongTH(th) : '') + '</li>';
  }
  // Dòng VN-Index ghim trên đầu mọi danh sách (dac-ta/vnindex-trong-bieu-do.md, đợt 2): không nằm trong bảng watchlist, không tính vào
  // giới hạn số mã, không sắp xếp, không có menu chuột phải. Số: điểm trong phiên (gia_hien_tai / gia_khach) → file assets/data/vnindex.json.
  function veGhim() {
    var el = thanWL.querySelector('.tb-wl-ghim'); if (!el) return;
    function ve1() {
      var g = W.gia._vni, dang = LA_VNI, doi = '';
      if (g && g.pct != null) { var d = g.gia - g.gia / (1 + g.pct), dau = g.pct > 0 ? '+' : g.pct < 0 ? '−' : ''; doi = dau + so(Math.abs(d), 2) + ' / ' + dau + so(Math.abs(g.pct) * 100, 2) + '%'; }
      var h = '<a class="tb-r-a" href="vnindex.html"' + (dang ? ' aria-current="page"' : '') + ' title="Chỉ số VN-Index: mở biểu đồ"><span class="tb-r-t"><b>VNINDEX</b><small>Chỉ số VN-Index</small></span>' +
        '<span class="tb-r-p">' + (g ? '<b>' + chuongMa('VNINDEX') + so(g.gia, 2) + '</b><small class="' + (g.pct == null ? '' : lop(g.pct)) + '">' + (doi || ' ') + '</small>' : '<small class="tb-mo-chu">Chưa có số</small>') + '</span></a>';
      el.className = 'tb-wl-ghim' + (dang ? ' tb-r-dang' : '');
      if (el.itccH !== h) el.innerHTML = el.itccH = h;
    }
    ve1();
    if (!W.metaXong) { if (!W.gia._vni) napMeta().then(veGhim); return; }
    bars('VNINDEX').then(function (bs) {
      var sg = S.song.VNINDEX, n = bs ? bs.length : 0, b = n ? bs[n - 1] : null, g = null;
      if (sg && (!b || sg.phien >= b.t)) { var tr = b ? (sg.phien > b.t ? b.c : n > 1 ? bs[n - 2].c : 0) / 1000 : 0; g = { gia: sg.gia, pct: sg.pct != null ? sg.pct : tr ? sg.gia / tr - 1 : null }; }
      else if (b) g = { gia: b.c / 1000, pct: n > 1 ? b.c / bs[n - 2].c - 1 : null };
      if (g && JSON.stringify(g) !== JSON.stringify(W.gia._vni)) { W.gia._vni = g; ve1(); ghiNhoWL(); }
    });
  }
  thanWL.addEventListener('click', function (e) {   // trang Tín hiệu: đổi biểu đồ tại chỗ thay vì sang vnindex.html
    var a = e.target.closest && e.target.closest('.tb-wl-ghim a'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || !(window.ITCC_KB && ITCC_KB.chonMa)) return;
    e.preventDefault(); ITCC_KB.chonMa('VNINDEX');
  });
  function veDsMa() {
    veGhim();
    var ul = thanWL.querySelector('.tb-wl-ds'), d = dsChon(); if (!ul || !d) return;
    var a = W.ma[d.id] || [];
    var cuon = ul.scrollTop;
    var b = xep(a, d.sap_xep);
    if (thBat()) { var moi = b.filter(function (x) { return tinHieu(x.ma).moi; }); b = moi.concat(b.filter(function (x) { return moi.indexOf(x) < 0; })); }
    var h = a.length ? b.map(dongMa).join('')
      : '<li class="tb-wl-rong">Danh sách đang trống. Bấm <b>+ Thêm mã CK</b> bên dưới' + '' + '.</li>';
    if (ul.itccH !== h) { ul.innerHTML = ul.itccH = h; ul.scrollTop = cuon; }   // không khác thì không vẽ lại
    var x = thanWL.querySelector('[data-tb-xep]'); if (x) x.textContent = 'Sắp xếp: ' + TEN_KIEU[d.sap_xep || 'them'];
    var t = thanWL.querySelector('[data-tb-th]'); if (t) t.setAttribute('aria-pressed', thBat() ? 'true' : 'false');
  }
  function veWL() {
    var d = dsChon();
    if (!d) { thanWL.innerHTML = '<p class="tb-mo-chu tb-dem">Chưa tải được danh sách. Mở lại ngăn để thử lại.</p>'; return; }
    thanWL.innerHTML =
      '<div class="tb-wl-chon"><button type="button" class="tb-chon-ds" aria-haspopup="menu" aria-expanded="false"><span>' + esc(d.ten) + '</span><i aria-hidden="true">▾</i></button>' +
      '<span class="tb-wl-dem">' + (W.ma[d.id] || []).length + ' mã</span>' +
      (S.admin ? '<button type="button" class="tb-th-nut" data-tb-th aria-pressed="false" title="Hiện tín hiệu (chỉ admin). Tự tắt khi đóng tab.">Tín hiệu</button>' : '') + '</div>' +
      '<div class="tb-wl-ghim" style="flex:none;border-bottom:1px solid var(--vien,#E5E5E5)"></div>' +
      '<ul class="tb-wl-ds" aria-label="Mã trong ' + esc(d.ten) + '"></ul>' +
      '<div class="tb-wl-day"><button type="button" data-tb-them>+ Thêm mã CK</button><button type="button" data-tb-xep title="Bấm để đổi cách sắp xếp">Sắp xếp</button></div>';
    giaWL(W.ma[d.id] || []);
    veDsMa();
    if (thBat()) napKB(W.ma[d.id] || []).then(veDsMa);
  }
  function napWL(lai) {
    if (!S.dn) {
      var ve = location.pathname.split('/').pop() || 'index.html';
      thanWL.innerHTML = '<div class="tb-wl-ghim" style="flex:none;border-bottom:1px solid var(--vien,#E5E5E5)"></div><div class="tb-khach">' + NGUOI + '<h3>Đăng nhập</h3><p>Đăng nhập để lưu danh sách mã bạn theo dõi.</p><a class="tb-nut tb-chinh" href="dang-nhap.html?ve=' + encodeURIComponent(ve) + '">Đăng nhập</a></div>';
      veGhim();   // khách cũng bấm được VNINDEX (Hưng 26/12/2026)
      return;
    }
    if (S.tai.wl && !lai) return;
    S.tai.wl = true;
    var nho = lai ? null : docNhoWL(), cu = '';
    function dang() { return JSON.stringify([W.ds, W.ma, W.chon]); }
    if (nho) {
      W.ds = nho.ds; W.ma = nho.ma; W.luc = nho.luc; W.lucDoi = W.doi; W.ten = Object.assign({}, nho.ten, W.ten); W.gia = Object.assign({}, nho.gia, W.gia);
      if (!W.ma[W.chon]) W.chon = W.ds[0].id;
      veWL(); cu = dang();
      if (Date.now() - nho.luc < 6e4) return;
    }
    Promise.all([napDsWL(), napMeta()]).then(function () {
      if (cu && cu === dang()) { giaWL(W.ma[W.chon] || []); veDsMa(); } else veWL();
    }).catch(function () {
      S.tai.wl = false; if (nho) return;   // giữ bản nhớ đang hiện, mở lại ngăn thì thử lại
      thanWL.innerHTML = '<p class="tb-mo-chu tb-dem">Chưa tải được danh sách. Mở lại ngăn để thử lại.</p>';
    });
  }
  function baoMacDinh(d) {   // danh sách "Theo dõi" đổi: nút ☆ trang mã, bảng lọc cập nhật theo
    if (!laMacDinh(d) || !window.ITCC_THEO_DOI || !window.ITCC_THEO_DOI.lai) return;
    S.boQuaBao = true; window.ITCC_THEO_DOI.lai().then(function () { S.boQuaBao = false; }, function () { S.boQuaBao = false; });
  }
  document.addEventListener('itcc-theo-doi', function (e) {
    if (e.detail && e.detail.dau) return;   // auth.js vừa tải xong danh mục lúc mở trang, không phải danh mục đổi (trước đây ngăn bị tải và dựng lại lần hai ở mọi trang)
    if (S.boQuaBao) return;
    boNhoWL(); if (S.tai.wl) napWL(true);
  });

  function themMa(d, mas) {
    var body = mas.map(function (m) { return { ma: m, ds_id: d.id }; });
    return api('/rest/v1/theo_doi', { method: 'POST', headers: { Prefer: 'return=minimal,resolution=ignore-duplicates' }, body: JSON.stringify(body) }).then(function () {
      var co = {}; (W.ma[d.id] || []).forEach(function (x) { co[x.ma] = 1; });
      var t = new Date().toISOString();
      mas.forEach(function (m) { if (!co[m]) W.ma[d.id].push({ ds_id: d.id, ma: m, them_luc: t }); });
      baoMacDinh(d);
    });
  }
  function boMa(d, ma) {
    return api('/rest/v1/theo_doi?ds_id=eq.' + d.id + '&ma=eq.' + encodeURIComponent(ma), { method: 'DELETE', headers: { Prefer: 'return=minimal' } }).then(function () {
      W.ma[d.id] = (W.ma[d.id] || []).filter(function (x) { return x.ma !== ma; });
      baoMacDinh(d);
    });
  }
  function loiGhi(e) {
    var m = String((e && e.message) || '');
    return /TOI_DA_100/.test(m) ? 'Mỗi watchlist tối đa 100 mã.' : /TOI_DA_30/.test(m) ? 'Tối đa 30 watchlist.' : /MAC_DINH_KHONG_XOA/.test(m) ? 'Không xóa được danh sách mặc định.'
      : e && e.code === '23505' ? 'Đã có watchlist trùng tên.' : 'Chưa lưu được, thử lại.';
  }

  // ---------- menu nổi (chọn danh sách, chuột phải) ----------
  var menuNguon = null;
  function moMenu(h, x, y, nguon) {
    menu.innerHTML = h; menu.hidden = false; menuNguon = nguon || null;
    var w = menu.offsetWidth, hh = menu.offsetHeight, vw = window.innerWidth, vh = window.innerHeight;
    menu.style.left = Math.max(6, Math.min(vw - w - 6, x)) + 'px';
    menu.style.top = Math.max(6, Math.min(vh - hh - 6, y)) + 'px';
    var f = menu.querySelector('[role="menuitem"],[role="menuitemradio"]'); if (f) try { f.focus({ preventScroll: true }); } catch (e) {}
  }
  function dongMenu(traFocus) {
    if (menu.hidden) return;
    menu.hidden = true; menu.innerHTML = '';
    var b = thanWL.querySelector('.tb-chon-ds'); if (b) b.setAttribute('aria-expanded', 'false');
    if (traFocus && menuNguon) try { menuNguon.focus({ preventScroll: true }); } catch (e) {}
    menuNguon = null;
  }
  document.addEventListener('pointerdown', function (e) { if (!menu.hidden && !menu.contains(e.target) && !e.target.closest('.tb-chon-ds')) dongMenu(); }, true);
  window.addEventListener('resize', function () { dongMenu(); });
  thanWL.addEventListener('scroll', function () { dongMenu(); }, true);
  menu.addEventListener('keydown', function (e) {
    var a = [].slice.call(menu.querySelectorAll('[role^="menuitem"]')), i = a.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); var j = (i + (e.key === 'ArrowDown' ? 1 : -1) + a.length) % a.length; a[j].focus(); }
    else if (e.key === 'Tab') dongMenu();
  });
  function menuDS(b) {
    var d = dsChon(), r = b.getBoundingClientRect();
    var h = '<p class="tb-menu-tieu">Danh sách watchlist</p><div class="tb-menu-cuon">' + W.ds.map(function (x) {
      return '<button type="button" role="menuitemradio" aria-checked="' + (x.id === d.id) + '" data-ds="' + x.id + '"><i aria-hidden="true">' + (x.id === d.id ? '✓' : '') + '</i><span>' + esc(x.ten) + '</span><small>' + (W.ma[x.id] || []).length + '</small></button>';
    }).join('') + '</div><hr><button type="button" role="menuitem" data-tb-tao>+ Tạo watchlist mới</button><button type="button" role="menuitem" data-tb-quan-ly>Quản lý các watchlist</button>';
    b.setAttribute('aria-expanded', 'true');
    moMenu(h, r.left, r.bottom + 4, b);
    menu.style.width = Math.max(240, r.width) + 'px';
  }
  function menuMa(li, x, y) {
    var ma = li.getAttribute('data-ma'), p = trang(ma);
    var h = '<p class="tb-menu-tieu">' + ma + (tenMa(ma) ? ' · ' + esc(tenMa(ma)) : '') + '</p>' +
      (p ? '<button type="button" role="menuitem" data-tb-xem="' + ma + '">Xem chi tiết</button>' : '') +
      (MA && MA !== ma && p && trang(MA) ? '<button type="button" role="menuitem" data-tb-ss="' + ma + '">So sánh với ' + MA + '</button>' : '') +
      '<button type="button" role="menuitem" data-tb-gc="' + ma + '">Ghi chú…</button><hr>' +
      '<button type="button" role="menuitem" class="tb-menu-do" data-tb-bo="' + ma + '">Xóa khỏi watchlist</button>';
    menu.style.width = '';
    moMenu(h, x, y, li.querySelector('.tb-r-a'));
  }
  menu.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    var d = dsChon();
    if (t.hasAttribute('data-ds')) { W.chon = +t.getAttribute('data-ds'); luu(); dongMenu(); veWL(); var b = thanWL.querySelector('.tb-chon-ds'); if (b) b.focus(); return; }
    if (t.hasAttribute('data-tb-tao')) { dongMenu(); hopTao(); return; }
    if (t.hasAttribute('data-tb-quan-ly')) { dongMenu(); hopQuanLy(); return; }
    if (t.hasAttribute('data-tb-xem')) { location.href = trang(t.getAttribute('data-tb-xem')); return; }
    if (t.hasAttribute('data-tb-gc')) { var m2 = t.getAttribute('data-tb-gc'); dongMenu(); hopGhiChu(d, m2); return; }
    if (t.hasAttribute('data-tb-ss')) { location.href = 'so-sanh.html?ma=' + MA + ',' + t.getAttribute('data-tb-ss'); return; }
    if (t.hasAttribute('data-tb-bo')) {
      var ma = t.getAttribute('data-tb-bo'); dongMenu();
      boMa(d, ma).then(function () { veWL(); }, function (er) { window.alert(loiGhi(er)); });
    }
  });

  // ---------- thao tác trong ngăn Watchlist ----------
  var nhanGiu = null, boClick = 0;
  thanWL.addEventListener('click', function (e) {
    var t = e.target;
    if (Date.now() < boClick && t.closest('.tb-r')) { e.preventDefault(); return; }   // vừa nhấn giữ mở menu
    var b = t.closest('.tb-chon-ds'); if (b) { if (menu.hidden) menuDS(b); else dongMenu(); return; }
    if (t.closest('[data-tb-them]')) { hopThem(); return; }
    if (t.closest('[data-tb-th]')) {
      TH.bat = !TH.bat; try { sessionStorage.setItem(LS_TH, TH.bat ? '1' : '0'); } catch (er) {}
      veDsMa(); if (thBat()) { var d0 = dsChon(); napKB(d0 ? W.ma[d0.id] || [] : []).then(veDsMa); }
      return;
    }
    if (t.closest('[data-tb-xep]')) {
      var d = dsChon(); if (!d) return;
      var k = KIEU[(KIEU.indexOf(d.sap_xep || 'them') + 1) % KIEU.length];
      d.sap_xep = k; veDsMa();
      api('/rest/v1/watchlist?id=eq.' + d.id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ sap_xep: k }) }).catch(function () {});
    }
  });
  thanWL.addEventListener('contextmenu', function (e) {
    var li = e.target.closest('.tb-r'); if (!li) return;
    e.preventDefault();
    if (nhanGiu && nhanGiu.mo) return;   // Android: nhấn giữ đã mở menu
    var r = li.getBoundingClientRect();
    menuMa(li, e.clientX || r.left + 20, e.clientY || r.bottom);
  });
  thanWL.addEventListener('keydown', function (e) {
    var li = e.target.closest && e.target.closest('.tb-r'); if (!li) return;
    if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) { e.preventDefault(); var r = li.getBoundingClientRect(); menuMa(li, r.left + 20, r.bottom); }
    else if (e.key === 'Enter' && !e.target.href) { e.preventDefault(); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      var k = e.key === 'ArrowDown' ? li.nextElementSibling : li.previousElementSibling;
      if (k && k.querySelector('.tb-r-a')) { e.preventDefault(); k.querySelector('.tb-r-a').focus(); }
    }
  });
  // điện thoại: nhấn giữ 0,5 giây mở menu
  thanWL.addEventListener('pointerdown', function (e) {
    var li = e.target.closest('.tb-r'); if (!li || e.pointerType === 'mouse') return;
    nhanGiu = { x: e.clientX, y: e.clientY, mo: false, t: setTimeout(function () {
      nhanGiu.mo = true; boClick = Date.now() + 700;
      menuMa(li, nhanGiu.x - 40, nhanGiu.y + 8);
      try { navigator.vibrate && navigator.vibrate(15); } catch (er) {}
    }, 500) };
  });
  function huyGiu(e) { if (!nhanGiu) return; if (e && e.type === 'pointermove' && Math.abs(e.clientX - nhanGiu.x) + Math.abs(e.clientY - nhanGiu.y) < 10) return; clearTimeout(nhanGiu.t); var g = nhanGiu; setTimeout(function () { if (nhanGiu === g) nhanGiu = null; }, 50); }
  thanWL.addEventListener('pointermove', huyGiu);
  thanWL.addEventListener('pointerup', huyGiu);
  thanWL.addEventListener('pointercancel', huyGiu);

  // ---------- hộp giữa màn hình ----------
  function moHop(h, nhan) {
    dongHop();
    var nen = document.createElement('div'); nen.className = 'tb-hop-nen';
    nen.innerHTML = '<div class="tb-hop" role="dialog" aria-modal="true" aria-label="' + esc(nhan) + '">' + h + '</div>';
    tb.appendChild(nen);
    S.hopTruoc = document.activeElement;
    nen.addEventListener('pointerdown', function (e) { if (e.target === nen) dongHop(); });
    nen.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); dongHop(); return; }
      if (e.key === 'Tab') {   // giữ phím Tab trong hộp
        var a = [].slice.call(nen.querySelectorAll('button,input,textarea,a[href],[tabindex="0"],label.tb-tep')).filter(function (x) { return x.offsetParent !== null && !x.disabled; });
        if (!a.length) return; var i = a.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); a[a.length - 1].focus(); } else if (!e.shiftKey && i === a.length - 1) { e.preventDefault(); a[0].focus(); }
      }
    });
    nen.querySelector('[data-tb-dong-hop]').addEventListener('click', dongHop);
    setTimeout(function () { var f = nen.querySelector('input,textarea,button:not([data-tb-dong-hop])'); if (f) try { f.focus({ preventScroll: true }); } catch (e) {} }, 20);
    return nen;
  }
  function dongHop() {
    var n = tb.querySelector('.tb-hop-nen'); if (!n) return;
    n.parentNode.removeChild(n);
    if (S.hopTruoc && document.contains(S.hopTruoc)) try { S.hopTruoc.focus({ preventScroll: true }); } catch (e) {}
    S.hopTruoc = null;
  }
  function dauHop(t) { return '<div class="tb-hop-dau"><b>' + t + '</b><button type="button" class="tb-dong" data-tb-dong-hop aria-label="Đóng">✕</button></div>'; }

  function hopTao() {
    var nen = moHop(dauHop('Tạo watchlist mới') +
      '<form class="tb-hop-than" novalidate><label class="tb-an-chu" for="tb-ten-moi">Tên watchlist</label>' +
      '<input id="tb-ten-moi" class="tb-o" maxlength="40" placeholder="Nhập tên cho watchlist mới" autocomplete="off">' +
      '<p class="tb-bao" aria-live="polite"></p><button type="submit" class="tb-nut tb-chinh tb-rong">+ Tạo watchlist</button></form>', 'Tạo watchlist mới');
    var f = nen.querySelector('form');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var ten = f.querySelector('input').value.trim().replace(/\s+/g, ' '), bao = f.querySelector('.tb-bao'), nut = f.querySelector('[type="submit"]');
      if (!ten) { bao.textContent = 'Nhập tên watchlist.'; return; }
      if (W.ds.some(function (d) { return d.ten.toLowerCase() === ten.toLowerCase(); })) { bao.textContent = 'Đã có watchlist tên này.'; return; }
      if (W.ds.length >= 30) { bao.textContent = 'Tối đa 30 watchlist.'; return; }
      nut.disabled = true; bao.textContent = 'Đang tạo…';
      var tt = W.ds.reduce(function (m, d) { return Math.max(m, d.thu_tu); }, 0) + 1;
      api('/rest/v1/watchlist', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ ten: ten, thu_tu: tt }) }).then(function (r) {
        var d = r && r[0]; if (!d) throw {};
        W.ds.push(d); W.ma[d.id] = []; W.chon = d.id; luu(); dongHop(); veWL();
      }).catch(function (er) { nut.disabled = false; bao.textContent = loiGhi(er); });
    });
  }

  function hopGhiChu(d, ma) {
    var x = (W.ma[d.id] || []).filter(function (y) { return y.ma === ma; })[0]; if (!x) return;
    var nen = moHop(dauHop('Ghi chú · ' + ma) +
      '<form class="tb-hop-than" novalidate><label class="tb-an-chu" for="tb-gc-o">Ghi chú cho ' + ma + '</label>' +
      '<textarea id="tb-gc-o" class="tb-o tb-gc-o" maxlength="500" rows="5" placeholder="Ghi chú riêng cho mã này (chỉ bạn xem được)"></textarea>' +
      '<p class="tb-gc-dem tb-mo-chu"></p><p class="tb-bao" aria-live="polite"></p>' +
      '<div class="tb-gc-nut"><button type="button" class="tb-nut" data-tb-huy>Hủy</button><button type="submit" class="tb-nut tb-chinh">Lưu</button></div></form>', 'Ghi chú ' + ma);
    var f = nen.querySelector('form'), o = f.querySelector('textarea'), dem = f.querySelector('.tb-gc-dem'), bao = f.querySelector('.tb-bao');
    o.value = x.ghi_chu || '';
    function demLai() { dem.textContent = 'Còn ' + (500 - o.value.length) + ' ký tự. Để trống rồi bấm Lưu để xóa ghi chú.'; }
    demLai(); o.addEventListener('input', demLai);
    f.querySelector('[data-tb-huy]').addEventListener('click', dongHop);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = o.value.trim().slice(0, 500), nut = f.querySelector('[type="submit"]');
      if (v === (x.ghi_chu || '')) { dongHop(); return; }
      nut.disabled = true; bao.textContent = 'Đang lưu…';
      api('/rest/v1/theo_doi?ds_id=eq.' + d.id + '&ma=eq.' + encodeURIComponent(ma), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ ghi_chu: v || null }) })
        .then(function () { x.ghi_chu = v || null; dongHop(); veDsMa(); }, function () { nut.disabled = false; bao.textContent = 'Chưa lưu được, thử lại.'; });
    });
  }

  function hopQuanLy() {
    var nen = moHop(dauHop('Quản lý các watchlist') + '<div class="tb-hop-than"><p class="tb-mo-chu">Kéo ⋮⋮ hoặc dùng ↑ ↓ để đổi thứ tự. "Theo dõi" là danh sách mặc định (nút ☆ trên trang mã), luôn đứng đầu.</p><ul class="tb-ql"></ul><p class="tb-bao" aria-live="polite"></p></div>', 'Quản lý các watchlist');
    var ul = nen.querySelector('.tb-ql'), bao = nen.querySelector('.tb-bao'), keo = null;
    function ve() {
      ul.innerHTML = W.ds.map(function (d, i) {
        var md = laMacDinh(d);
        return '<li data-id="' + d.id + '"' + (md ? '' : ' draggable="true"') + '>' +
          '<span class="tb-keo" aria-hidden="true">' + (md ? '' : '⋮⋮') + '</span>' +
          '<input class="tb-o" value="' + esc(d.ten) + '" maxlength="40" aria-label="Tên watchlist ' + esc(d.ten) + '">' +
          '<small>' + (W.ma[d.id] || []).length + '</small>' +
          (md ? '<span class="tb-ql-md">mặc định</span>' :
            '<button type="button" data-len aria-label="Lên"' + (i <= 1 ? ' disabled' : '') + '>↑</button>' +
            '<button type="button" data-xuong aria-label="Xuống"' + (i === W.ds.length - 1 ? ' disabled' : '') + '>↓</button>' +
            '<button type="button" data-xoa class="tb-menu-do" aria-label="Xóa ' + esc(d.ten) + '">Xóa</button>') + '</li>';
      }).join('');
    }
    function luuThuTu() {
      var doi = [];
      W.ds.forEach(function (d, i) { if (!laMacDinh(d) && d.thu_tu !== i) { d.thu_tu = i; doi.push(d); } });
      ve(); if (S.mo && S.ngan === 'wl') veWL();
      Promise.all(doi.map(function (d) { return api('/rest/v1/watchlist?id=eq.' + d.id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ thu_tu: d.thu_tu }) }); }))
        .then(function () { bao.textContent = doi.length ? 'Đã lưu thứ tự.' : ''; }, function () { bao.textContent = 'Chưa lưu được thứ tự, thử lại.'; });
    }
    function viTri(id) { for (var i = 0; i < W.ds.length; i++) if (W.ds[i].id === id) return i; return -1; }
    function doiCho(i, j) { if (j < 1 || j >= W.ds.length || i < 1) return; var x = W.ds.splice(i, 1)[0]; W.ds.splice(j, 0, x); luuThuTu(); }
    ve();
    ul.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var id = +b.closest('li').getAttribute('data-id'), i = viTri(id), d = W.ds[i];
      if (b.hasAttribute('data-len')) { doiCho(i, i - 1); var q = ul.querySelector('li[data-id="' + id + '"] [data-len]'); if (q && !q.disabled) q.focus(); }
      else if (b.hasAttribute('data-xuong')) { doiCho(i, i + 1); var q2 = ul.querySelector('li[data-id="' + id + '"] [data-xuong]'); if (q2 && !q2.disabled) q2.focus(); }
      else if (b.hasAttribute('data-xoa')) {
        var n = (W.ma[id] || []).length;
        if (!window.confirm('Xóa watchlist "' + d.ten + '"' + (n ? ' cùng ' + n + ' mã trong đó' : '') + '? Không hoàn tác được.')) return;
        b.disabled = true;
        api('/rest/v1/watchlist?id=eq.' + id, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }).then(function () {
          W.ds.splice(i, 1); delete W.ma[id];
          if (W.chon === id) { W.chon = W.ds[0].id; luu(); }
          ve(); veWL(); bao.textContent = 'Đã xóa "' + d.ten + '".';
        }, function (er) { b.disabled = false; bao.textContent = loiGhi(er); });
      }
    });
    ul.addEventListener('change', function (e) {
      if (!e.target.matches('input')) return;
      var o = e.target, id = +o.closest('li').getAttribute('data-id'), d = W.ds[viTri(id)], ten = o.value.trim().replace(/\s+/g, ' ');
      if (!ten || ten === d.ten) { o.value = d.ten; return; }
      if (W.ds.some(function (x) { return x.id !== id && x.ten.toLowerCase() === ten.toLowerCase(); })) { bao.textContent = 'Đã có watchlist tên này.'; o.value = d.ten; return; }
      api('/rest/v1/watchlist?id=eq.' + id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ ten: ten }) }).then(function () {
        d.ten = ten; bao.textContent = 'Đã đổi tên.'; veWL();
      }, function (er) { o.value = d.ten; bao.textContent = loiGhi(er); });
    });
    ul.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); e.target.blur(); } });
    ul.addEventListener('dragstart', function (e) { var li = e.target.closest('li[draggable]'); if (!li) return; keo = +li.getAttribute('data-id'); li.classList.add('tb-dang-keo'); try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(keo)); } catch (er) {} });
    ul.addEventListener('dragover', function (e) { if (keo !== null && e.target.closest('li')) e.preventDefault(); });
    ul.addEventListener('drop', function (e) {
      var li = e.target.closest('li'); if (keo === null || !li) return; e.preventDefault();
      var i = viTri(keo), j = Math.max(1, viTri(+li.getAttribute('data-id'))); keo = null;
      if (i !== j) doiCho(i, j); else ve();
    });
    ul.addEventListener('dragend', function () { keo = null; var x = ul.querySelector('.tb-dang-keo'); if (x) x.classList.remove('tb-dang-keo'); });
  }

  // hộp "+ Thêm mã CK": gõ một hoặc nhiều mã (FPT, VCB, HPG), mã xem gần đây, gợi ý theo chữ gõ, nhập từ tệp .csv/.txt
  function hopThem() {
    var d = dsChon(); if (!d) return;
    var nen = moHop(dauHop('Thêm mã vào “' + esc(d.ten) + '”') +
      '<form class="tb-hop-than tb-them-f" novalidate><div class="tb-tim"><label class="tb-an-chu" for="tb-o-ma">Mã chứng khoán</label>' +
      '<input id="tb-o-ma" class="tb-o" placeholder="Thêm mã CK vào watchlist (nhiều mã: FPT, VCB, HPG)" autocomplete="off" autocapitalize="characters" spellcheck="false">' +
      '<button type="submit" class="tb-nut tb-chinh">Thêm</button></div><p class="tb-bao" aria-live="polite"></p>' +
      '<div class="tb-goi-y" role="listbox" aria-label="Gợi ý mã"></div>' +
      '<div class="tb-hop-chan"><span>Gõ hoặc dán nhiều mã, cách nhau bằng dấu phẩy</span>' +
      '<label class="tb-tep" tabindex="0">Nhập từ tệp .csv, .txt<input type="file" accept=".csv,.txt,text/csv,text/plain" hidden></label></div></form>', 'Thêm mã CK vào watchlist');
    var f = nen.querySelector('form'), o = f.querySelector('#tb-o-ma'), bao = f.querySelector('.tb-bao'), gy = f.querySelector('.tb-goi-y');
    var DS = null;
    if (window.innerWidth < 480) o.placeholder = 'Mã CK (nhiều mã: FPT, VCB, HPG)';
    function co(ma) { return (W.ma[d.id] || []).some(function (x) { return x.ma === ma; }); }
    function vu() {   // mã có giá: trang-chu.json (HOSE) + mã có hồ sơ
      if (DS) return DS;
      var m = {}; Object.keys(S.tc || {}).forEach(function (k) { m[k] = 1; }); Object.keys(W.ten).forEach(function (k) { m[k] = 1; }); Object.keys(window.ITCC_PAGES || {}).forEach(function (k) { m[k] = 1; });
      DS = Object.keys(m).sort().map(function (k) { return { ma: k, kt: ' ' + boDau(W.ten[k] || '').replace(/[^a-z0-9]+/g, ' ') }; });   // tìm theo đầu từ của tên công ty
      return DS;
    }
    function muc(ma) {
      var g = W.gia[ma] || giaMa(ma, null);
      return '<button type="button" role="option" aria-selected="' + co(ma) + '" data-ma="' + ma + '"><i aria-hidden="true">' + (co(ma) ? '✓' : '') + '</i>' +
        '<span class="tb-gy-t"><b>' + ma + '</b><small>' + esc(tenMa(ma) || ' ') + '</small></span>' +
        (g ? '<span class="tb-gy-p"><b>' + so(g.gia / 1000, 2) + '</b><small class="' + (g.pct == null ? '' : lop(g.pct)) + '">' + (g.pct == null ? '' : (g.pct > 0 ? '+' : g.pct < 0 ? '−' : '') + so(Math.abs(g.pct) * 100, 2) + '%') + '</small></span>' : '') + '</button>';
    }
    function veGoiY() {
      var q = o.value.split(/[,;\s]+/).pop().trim();
      if (!q) {
        var gd = ganDay();
        gy.innerHTML = '<p class="tb-gy-tieu">Mã xem gần đây</p>' + (gd.length ? gd.map(muc).join('') : '<p class="tb-mo-chu">Chưa có. Mã bạn mở trang hồ sơ sẽ hiện ở đây.</p>');
        return;
      }
      var k = boDau(q).replace(/[^a-z0-9]+/g, ' ').trim(), up = q.toUpperCase();
      var a = vu().map(function (x) { var h = x.ma.indexOf(up) === 0 ? 0 : k.length >= 2 && x.kt.indexOf(' ' + k) >= 0 ? 1 : -1; return [h, x.ma]; })
        .filter(function (x) { return x[0] >= 0; }).sort(function (x, y) { return x[0] - y[0] || (x[1] < y[1] ? -1 : 1); }).slice(0, 20);
      gy.innerHTML = a.length ? a.map(function (x) { return muc(x[1]); }).join('') : '<p class="tb-mo-chu">Không thấy mã khớp "' + esc(q) + '".</p>';
    }
    function kiem(ma) {   // mã có dữ liệu giá: trong trang-chu.json, giá trong phiên, hoặc có file giá riêng
      if ((S.tc && S.tc[ma]) || S.song[ma]) return Promise.resolve(true);
      return bars(ma).then(function (bs) { return !!bs; });
    }
    function them(mas) {
      mas = mas.map(function (m) { return m.toUpperCase(); }).filter(function (m, i, a) { return /^[A-Z0-9]{3,5}$/.test(m) && a.indexOf(m) === i; });
      if (!mas.length) { bao.textContent = 'Nhập mã cổ phiếu (3–5 chữ hoặc số).'; return Promise.resolve(); }
      bao.textContent = 'Đang kiểm tra…';
      return Promise.all(mas.map(kiem)).then(function (ok) {
        var dung = mas.filter(function (m, i) { return ok[i]; }), sai = mas.filter(function (m, i) { return !ok[i]; });
        var moi = dung.filter(function (m) { return !co(m); }), da = dung.filter(co);
        var p = moi.length ? themMa(d, moi) : Promise.resolve();
        return p.then(function () {
          var t = [];
          if (moi.length) t.push('Đã thêm ' + moi.join(', ') + '.');
          if (da.length) t.push(da.join(', ') + ' đã có trong danh sách.');
          if (sai.length) t.push('Không có dữ liệu giá, không thêm: ' + sai.join(', ') + '.');
          bao.textContent = t.join(' ');
          bao.classList.toggle('tb-bao-ok', !sai.length);
          if (moi.length) { o.value = ''; veWL(); veGoiY(); }
        });
      }).catch(function (er) { bao.textContent = loiGhi(er); });
    }
    o.addEventListener('input', veGoiY);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = o.value.trim();
      if (!v) { bao.textContent = 'Nhập mã cổ phiếu.'; return; }
      var tk = v.split(/[,;\s]+/).filter(Boolean);
      if (tk.length === 1 && !/^[A-Za-z0-9]{3,5}$/.test(tk[0])) { var b1 = gy.querySelector('[data-ma]'); if (b1) tk = [b1.getAttribute('data-ma')]; }
      them(tk);
    });
    gy.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ma]'); if (!b) return;
      var ma = b.getAttribute('data-ma'); b.disabled = true;
      var p = co(ma) ? boMa(d, ma).then(function () { bao.textContent = 'Đã bỏ ' + ma + '.'; veWL(); }, function (er) { bao.textContent = loiGhi(er); }) : them([ma]);
      p.then(function () { veGoiY(); var n = gy.querySelector('[data-ma="' + ma + '"]'); if (n) n.focus(); });
    });
    var tep = f.querySelector('input[type="file"]'), nhanTep = f.querySelector('.tb-tep');
    nhanTep.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tep.click(); } });
    tep.addEventListener('change', function () {
      var t = tep.files && tep.files[0]; if (!t) return;
      if (t.size > 200000) { bao.textContent = 'Tệp quá lớn (tối đa 200 KB).'; return; }
      var r = new FileReader();
      r.onload = function () {
        var mas = (String(r.result || '').toUpperCase().match(/\b[A-Z0-9]{3,5}\b/g) || []).filter(function (m) { return /[A-Z]/.test(m); });
        if (!mas.length) { bao.textContent = 'Không đọc được mã nào trong tệp.'; return; }
        them(mas.slice(0, 100));
      };
      r.readAsText(t); tep.value = '';
    });
    napMeta().then(veGoiY);
    veGoiY();
  }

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

  // giá trong phiên: làm mới mỗi phút khi ngăn đang mở (máy nhà ghi 5 phút/lần); giá đổi thì ô giá nháy nền xanh/đỏ khoảng 1 giây
  setInterval(function () {
    if (!S.mo || document.hidden || !trongGio() || !S.tok || thanNK.querySelector('.tb-form')) return;
    var cu = {}; Object.keys(W.gia).forEach(function (m) { cu[m] = W.gia[m].gia; });
    (S.tc ? giaSong() : napGia()).then(function () {   // đang dùng bản nhớ thì chưa có bảng giá ngày
      if (S.ngan === 'th') { if (S.th && TH.tab === 'th') veTH(S.th); napTB(); }
      if (S.tai.wl && S.ngan === 'wl' && dsChon()) {
        var a = W.ma[dsChon().id] || [], nhay = {};
        a.forEach(function (x) { var g = giaMa(x.ma, null); if (!g) return; if (cu[x.ma] != null && g.gia !== cu[x.ma]) nhay[x.ma] = g.gia > cu[x.ma] ? 'tb-nhay-tang' : 'tb-nhay-giam'; W.gia[x.ma] = g; });
        veDsMa();
        Object.keys(nhay).forEach(function (m) {
          var o = thanWL.querySelector('.tb-r[data-ma="' + m + '"] .tb-r-p'); if (!o) return;
          o.classList.add(nhay[m]); setTimeout(function () { o.classList.remove(nhay[m]); }, 1100);
        });
      }
      if (S.nk && S.ngan === 'nk') { S.nk.forEach(function (x) { bars(x.ma).then(function (bs) { S.kq[x.id] = cham(x, bs); }); }); setTimeout(veNK, 50); }
    });
  }, 60 * 1000);

  // ---------- Tín hiệu (chỉ admin; RLS kich_ban trả rỗng cho người khác) ----------
  function linkMa(m, c) { var u = trang(m); return u ? '<a class="' + c + '" href="' + u + '">' + esc(m) + '</a>' : '<b class="' + c + '">' + esc(m) + '</b>'; }
  function ngayThang(iso) { return dmy(iso).slice(0, 5); }
  // Bảng: mỗi mã một nhóm dòng, mỗi phương pháp một dòng với ngày mua và lãi/lỗ của chính nó (Hưng 24/12/2026).
  var THU = ['GCMA', 'SW', 'R2', 'ST', 'GX', 'SEPA', 'EMA', 'ICHI', 'GS', 'DAY', 'XA'];   // đang chạy thử: nhãn viền
  Object.assign(TH, { tab: 'th', xep: 'moi', tb: null, loc: 'tc', xem: null, daDoc: {}, cu: false });   // gộp vào TH ở trên: khai báo lại sẽ làm hỏng nút Tín hiệu của Watchlist
  var XEP_TH = { moi: 'Mới mua', lai: 'Lãi nhiều', lo: 'Lỗ nhiều' };
  var LS_TB = 'itcc_tb_thong_bao';   // id thông báo mới nhất đã xem trên máy này
  function laThu(x) { return THU.indexOf(x.phuong_phap) >= 0; }
  function ngayMua(iso) { return ngayThang(iso) + (iso.slice(0, 4) === homNay().slice(0, 4) ? '' : '/' + iso.slice(2, 4)); }
  function laiVt(x) {   // theo giá đang khớp nếu có, không thì số lúc đóng cửa
    if (!x.vt) return null;
    var g = giaMa(x.ma, null); return g && x.vt.gia_von ? g.gia / x.vt.gia_von - 1 : x.vt.lai;
  }
  function veTH(r) {
    var nh = { mua: {}, ban: {}, giu: {} };
    r.forEach(function (x) {
      if (TK.indexOf(x.phuong_phap) >= 0) return;
      var k = /^MUA/.test(x.trang_thai) && x.ngay_tin_hieu === x.ngay ? 'mua' : x.vt ? (x.trang_thai === 'BAN' ? 'ban' : 'giu') : null;
      if (k) (nh[k][x.ma] = nh[k][x.ma] || []).push(x);
    });
    function o(v, dam) { return '<td class="' + (v == null ? '' : lop(v)) + '">' + (v == null ? '' : dam ? '<b>' + pct(v) + '</b>' : pct(v)) + '</td>'; }
    function moc(ds) {   // khóa xếp của mã: ngày mua gần nhất, hoặc lãi/lỗ lớn nhất trong các phương pháp
      return ds.reduce(function (m, x) { var v = TH.xep === 'moi' ? (x.vt || {}).ngay_mua || '' : laiVt(x) * (TH.xep === 'lo' ? -1 : 1); return m == null || v > m ? v : m; }, null);
    }
    function nhom(ten, kho, loc) {
      var a = Object.keys(kho).map(function (m) { return kho[m]; }).filter(loc || Boolean); if (!a.length) return '';
      a.forEach(function (ds) { ds.sort(function (x, y) { return laThu(x) - laThu(y) || ((x.vt || {}).ngay_mua < (y.vt || {}).ngay_mua ? 1 : -1); }); });
      a.sort(function (x, y) { var u = moc(x), v = moc(y); return u === v ? (x[0].ma < y[0].ma ? -1 : 1) : u < v ? 1 : -1; });
      return '<tbody><tr><th colspan="4" scope="rowgroup">' + ten + ' <small>' + a.length + '</small></th></tr>' + a.map(function (ds) {
        var g = giaMa(ds[0].ma, null);
        return ds.map(function (x, i) {
          var c = kho === nh.giu && g && x.cat_loi1 ? g.gia / x.cat_loi1 - 1 : null;
          return '<tr' + (i ? '' : ' class="dau"') + '><td>' + (i ? '' : linkMa(x.ma, 'tb-tin-m')) + '</td><td><i' + (laThu(x) ? ' class="thu" title="Đang chạy thử"' : '') + '>' + esc(x.phuong_phap) + '</i> ' +
            (x.vt && x.vt.ngay_mua ? ngayMua(x.vt.ngay_mua) : '') + (c != null && c < 0.03 ? '<small class="tb-giam">' + (c < 0 ? 'dưới cắt lỗ' : 'cắt lỗ còn ' + so(c * 100, 1) + '%') + '</small>' : '') + '</td>' +
            o(laiVt(x), true) + o(i || !g ? null : g.pct) + '</tr>';
        }).join('');
      }).join('') + '</tbody>';
    }
    function chinh(ds) { return ds.some(function (x) { return !laThu(x); }); }
    var h = nhom('Cần bán phiên tới', nh.ban) + nhom('Báo mua', nh.mua) + nhom('Đang giữ', nh.giu, chinh) + nhom('Đang giữ, chạy thử', nh.giu, function (ds) { return !chinh(ds); });
    khungTH('<div class="tb-th-day"><button type="button" class="tb-th-nut" data-th-xep title="Bấm để đổi cách xếp">Xếp: ' + XEP_TH[TH.xep] + '</button><a href="tin-hieu.html">Trang Tín hiệu →</a></div>' +
      (h ? '<table class="tb-bang"><thead><tr><th scope="col">Mã</th><th scope="col">Ngày mua</th><th scope="col">Lãi/lỗ</th><th scope="col">Hôm nay</th></tr></thead>' + h + '</table>' : '<p class="tb-mo-chu">Chưa có mã nào đang có tín hiệu.</p>'));
  }

  // Thông báo: các tin bot đã gửi Telegram (bảng thong_bao, chỉ admin đọc). Dòng đầu là tiêu đề, bấm để xem nội dung.
  // Lỗi dữ liệu đứng riêng (dac-ta/tin-hieu-bo-cuc.md 5.4): đang mở thì một dòng trên cùng, đã hết thì gập ở cuối, không tính vào số chưa đọc.
  var MAU_TB = { '🟢': 'tang', '🟡': 'cho', '🔴': 'giam', '⚠': 'cho' };
  var LOC_TB = { tc: 'Tất cả', mb: 'Mua bán', td: 'Theo dõi', tk: 'Tổng kết' };
  var CANH = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4L2.8 20h18.4zM12 10v4.5M12 17.3v.1"/></svg>';
  function daXem() { try { return +localStorage.getItem(LS_TB) || 0; } catch (e) { return 0; } }
  function boHinh(s) { return s.replace(/[📊🟢🟡🔴⏱💼🧪👀🎯⚠🔔🗓📅🌊🌤💪👤🧾]\uFE0F?\s*/gu, ''); }
  function laMuc(s) { return /[📊🟢🟡🔴⏱💼🧪👀🎯⚠💪]/u.test(s); }   // dòng mở đầu một mục trong nội dung tin
  function gioVN(luc) { return new Date(Date.parse(luc) + 7 * 36e5).toISOString(); }
  // ⚠ "Áp lực bán mạnh" là tin trạng thái thị trường, không phải lỗi. Dòng cũ (chưa có cột loai) nhận lỗi qua tiêu đề.
  function laLoi(x) { return x.loai === 'loi' || (/^\s*⚠/.test(x.noi_dung) && !/^\s*⚠\uFE0F?\s*Áp lực bán/.test(x.noi_dung)) || /^itchoichung: script .*lỗi/.test(x.noi_dung); }
  function loiMo(x) {   // dòng cũ không có het_luc: coi là hết khi đã có tin tổng kết của ngày sau đó
    if (x.loai === 'loi') return !x.het_luc;
    var ng = gioVN(x.luc).slice(0, 10);
    return !(TH.tb || []).some(function (y) { return /^📊/u.test(y.noi_dung) && gioVN(y.luc).slice(0, 10) > ng; });
  }
  function loaiTB(x) {   // theo hình đầu tiêu đề: tin_telegram.py, canh_bao_gia.py, tin_su_kien_watchlist.py
    var t = x.noi_dung;
    return /^\s*[🟢🟡🔴]/u.test(t) ? 'mb' : /^\s*[👀🎯🔔📅🗓]/u.test(t) ? 'td' : /^\s*([📊🌤🌊]|⚠\uFE0F?\s*Áp lực bán)/u.test(t) ? 'tk' : '';
  }
  function chuaXem() { var d = daXem(); return (TH.tb || []).filter(function (x) { return x.id > d && !TH.daDoc[x.id] && !laLoi(x); }).length; }
  function tachTin(x) {   // tin một dòng dài (cảnh báo giá): câu đầu làm tiêu đề, phần còn lại xuống nội dung
    var d = x.noi_dung.split('\n').filter(function (s) { return s.trim(); }), t = d[0] || '', i = t.length > 60 ? t.indexOf('. ') : -1;
    return { goc: t, dau: boHinh(i > 0 ? t.slice(0, i) : t).trim().replace(/ · \d\d:\d\d$/, ''), nd: (i > 0 ? [t.slice(i + 2)] : []).concat(d.slice(1)) };
  }
  function dongTin(nd) {
    return nd.map(function (s) { return '<p' + (/^\s/.test(s) ? ' class="phu"' : laMuc(s) ? ' class="muc"' : '') + '>' + esc(boHinh(s).trim()) + '</p>'; }).join('') || '<p class="phu">Không có nội dung thêm.</p>';
  }
  function veTin1(x, gio, them, moi) {
    var k = tachTin(x), mau = MAU_TB[Object.keys(MAU_TB).filter(function (h) { return k.goc.indexOf(h) === 0; })[0]] || '';
    return '<details class="tb-tbao' + (moi ? ' moi' : '') + '" data-id="' + x.id + '"><summary><span class="' + (laLoi(x) ? '' : mau) + '"></span><b>' + esc(k.dau) + '</b><time>' + gio + '</time></summary><div>' + dongTin(k.nd) + (them || '') + '</div></details>';
  }
  function veLoiMo(ds) {
    if (!ds.length) return '';
    var mot = ds.length === 1;
    return '<details class="tb-loi" data-id="loi-mo"><summary>' + CANH + '<b>' + (mot ? esc(tachTin(ds[0]).dau) : ds.length + ' lỗi chưa xử lý') + '</b>' + (mot ? '<time>' + ngayThang(gioVN(ds[0].luc)) + '</time>' : '') + '</summary><div>' + ds.map(function (x) {
      var k = tachTin(x), t = gioVN(x.luc);
      return (mot ? '' : '<p class="muc">' + esc(k.dau) + '</p>') + dongTin(k.nd) + '<p class="phu">Báo lúc ' + t.slice(11, 16) + ' ' + dmy(t) + '</p>'; }).join('') + '</div></details>';
  }
  function veLoiHet(ds) {
    return !ds.length ? '' : '<details class="tb-loi-het" data-id="loi-het"><summary>Lỗi đã xử lý (' + ds.length + ')</summary>' + ds.map(function (x) {
      var h = x.het_luc && gioVN(x.het_luc); return veTin1(x, ngayThang(gioVN(x.luc)), h ? '<p class="phu">Hết lỗi lúc ' + h.slice(11, 16) + ' ' + dmy(h) + '</p>' : ''); }).join('') + '</details>';
  }
  function veTB() {
    var a = TH.tb, cu = '', d = daXem();
    if (!a || !a.length) { khungTH('<p class="tb-mo-chu">' + (a ? 'Chưa có thông báo nào.' : 'Chưa tải được thông báo. Mở lại ngăn để thử lại.') + '</p>'); return; }
    if (TH.xem == null) TH.xem = d;   // mốc lúc mở tab: đổi bộ lọc hay có tin mới thì tin chưa đọc vẫn đậm
    var loi = a.filter(laLoi), tin = a.filter(function (x) { return !laLoi(x); });
    var hien = tin.filter(function (x) { return TH.loc === 'tc' || loaiTB(x) === TH.loc; }), an = {};
    hien.forEach(function (x) { TH.daDoc[x.id] = 1; });
    // tin mới bị bộ lọc che thì chưa coi là đã xem: mốc dừng ngay trước nó, nút lọc của nó có chấm
    var che = tin.filter(function (x) { return x.id > d && !TH.daDoc[x.id]; });
    che.forEach(function (x) { an[loaiTB(x) || 'tc'] = 1; });
    var moc = che.length ? che[che.length - 1].id - 1 : a[0].id;
    if (moc > d) try { localStorage.setItem(LS_TB, moc); } catch (e) {}
    var mo = [].map.call(thanTH.querySelectorAll('details[open]'), function (e) { return e.getAttribute('data-id'); });
    var o = document.activeElement, giu = o && thanTH.contains(o) && o.tagName === 'SUMMARY' ? o.parentNode.getAttribute('data-id') : null, cuon = thanTH.scrollTop;
    khungTH(veLoiMo(loi.filter(loiMo)) +
      '<div class="tb-loc" role="group" aria-label="Lọc thông báo">' + Object.keys(LOC_TB).map(function (k) {
        return '<button type="button" class="tb-th-nut' + (an[k] ? ' co-moi' : '') + '" data-th-loc="' + k + '" aria-pressed="' + (TH.loc === k) + '">' + LOC_TB[k] + (an[k] ? '<span class="tb-an-chu">, có tin mới</span>' : '') + '</button>'; }).join('') + '</div>' +
      (hien.map(function (x) {
        var t = gioVN(x.luc), ng = t.slice(0, 10), dau = ng !== cu ? '<h3>' + (ng === homNay() ? 'Hôm nay' : dmy(ng)) + '</h3>' : ''; cu = ng;
        return dau + veTin1(x, t.slice(11, 16), '', x.id > TH.xem);
      }).join('') || '<p class="tb-mo-chu">Không có tin loại này trong ' + a.length + ' tin gần nhất.</p>') +
      veLoiHet(loi.filter(function (x) { return !loiMo(x); })));
    mo.forEach(function (id) { var e = thanTH.querySelector('details[data-id="' + id + '"]'); if (e) e.open = true; });
    thanTH.scrollTop = cuon;
    var s = giu && thanTH.querySelector('details[data-id="' + giu + '"]>summary'); if (s) s.focus({ preventScroll: true });
    chamTB();
  }
  function chamTB() { cot.querySelector('[data-ngan="th"]').classList.toggle('tb-co-moi', chuaXem() > 0); }
  function khungTH(than) {
    var n = TH.tab === 'tb' ? 0 : chuaXem();
    thanTH.innerHTML = '<div class="tb-doan" role="group" aria-label="Nội dung">' + [['th', 'Tín hiệu'], ['tb', 'Thông báo' + (n ? ' <span>' + n + '<span class="tb-an-chu"> mới</span></span>' : '')]].map(function (x) {
      return '<button type="button" data-th-tab="' + x[0] + '" aria-pressed="' + (TH.tab === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' + than;
  }
  function veNganTH() {
    if (TH.tab === 'tb') veTB(); else if (S.th) veTH(S.th); else khungTH('<p class="tb-mo-chu">' + (S.tai.th ? 'Đang tải…' : 'Chưa tải được tín hiệu. Mở lại ngăn để thử lại.') + '</p>');
  }
  function hoiTB() {   // 60 tin gần nhất và mọi lỗi đang mở (có thể cũ hơn 60 tin)
    var q = '/rest/v1/thong_bao?select=id,luc,noi_dung', cu = function () { return api(q + '&order=id.desc&limit=60'); };
    if (TH.cu) return cu();
    q += ',loai,het_luc';
    return Promise.all([cu(), api(q + '&loai=eq.loi&het_luc=is.null&order=id.desc&limit=20')]).then(function (r) {
      var a = r[0] || [], co = {}; a.forEach(function (x) { co[x.id] = 1; });
      return a.concat((r[1] || []).filter(function (x) { return !co[x.id]; }));   // id nhỏ hơn: vẫn đúng thứ tự giảm dần
    }).catch(function (e) {
      if (!e || e.code !== '42703') throw e;   // 42703: máy chủ chưa có cột loai, het_luc
      TH.cu = true; q = q.replace(',loai,het_luc', ''); return cu();
    });
  }
  function napTB() {   // gọi lúc biết là admin (chấm báo tin mới ở biểu tượng) và mỗi phút khi ngăn đang mở
    if (!S.admin) return Promise.resolve();
    function dau(a) { return (a || []).map(function (x) { return x.id + (x.het_luc ? 'x' : ''); }).join(); }
    return hoiTB().then(function (a) {
      a = a || []; var doi = !TH.tb || dau(a) !== dau(TH.tb); TH.tb = a; chamTB();
      if (doi && S.mo && S.ngan === 'th') veNganTH();   // không có gì mới thì không vẽ lại
    }).catch(function () { if (S.mo && S.ngan === 'th' && !TH.tb) veNganTH(); });
  }
  function napTH() {
    if (!S.admin) return;
    if (S.tai.th) { if (TH.tab === 'tb' && TH.tb && TH.xem == null) veTB(); return; }   // mở lại ngăn: tin đã đọc ở lần trước hết đậm
    S.tai.th = true; veNganTH();
    Promise.all([api('/rest/v1/kich_ban?select=ma,phuong_phap,trang_thai,ngay,ngay_tin_hieu,cat_loi1,vt:them->vt&or=(trang_thai.like.MUA*,them->vt.not.is.null)'), napGia()])
      .then(function (r) { var an = window.ITCC_PP_AN || []; S.th = (r[0] || []).filter(function (x) { return an.indexOf(x.phuong_phap) < 0; }); veNganTH(); })
      .catch(function () { S.tai.th = false; veNganTH(); });
  }
  thanTH.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    var tab = t.getAttribute('data-th-tab'), loc = t.getAttribute('data-th-loc'), k = Object.keys(XEP_TH);
    if (tab) { TH.tab = tab; TH.xem = null; } else if (loc) TH.loc = loc; else if (t.hasAttribute('data-th-xep')) TH.xep = k[(k.indexOf(TH.xep) + 1) % k.length]; else return;
    veNganTH();
    var n = thanTH.querySelector(tab ? '[data-th-tab="' + tab + '"]' : loc ? '[data-th-loc="' + loc + '"]' : '[data-th-xep]'); if (n) n.focus();
  });

  // ---------- Sự kiện và tin (trang không có khung riêng của mã) ----------
  var TIN = { tab: 'tt', tt: null, cp: null };
  function docTin(k, d) {
    if (!d) return null;
    var ds = [];
    if (k === 'tt') ds = (d.tin || []).map(function (x) { return { t: x.t, u: x.u, bao: x.bao, a: x.a, nhan: x.nhom, ma: x.ma || [], luc: String(x.luc || '').replace('T', ' ').slice(0, 16) }; });
    else {   // tin-ma.json xếp theo mã: gộp tin trùng của nhiều mã
      var u = {};
      Object.keys(d.ma || {}).forEach(function (m) { (d.ma[m] || []).forEach(function (x) {
        var o = u[x.u] = u[x.u] || { t: x.t, u: x.u, bao: x.bao, a: x.a, ma: [], luc: String(x.luc || '').slice(0, 16) }; if (!o.a) o.a = x.a; if (o.ma.indexOf(m) < 0) o.ma.push(m); }); });
      ds = Object.keys(u).map(function (x) { return u[x]; });
    }
    ds.sort(function (a, b) { return a.luc < b.luc ? 1 : -1; });
    return { ds: ds.slice(0, 60), cn: d.cap_nhat };
  }
  function veTin() {
    var o = TIN[TIN.tab], hn = homNay();
    thanSK.innerHTML = '<div class="tb-doan" role="group" aria-label="Loại tin">' + [['tt', 'Thị trường'], ['cp', 'Cổ phiếu']].map(function (x) {
      return '<button type="button" data-tin="' + x[0] + '" aria-pressed="' + (TIN.tab === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      (!o ? '<p class="tb-mo-chu">Chưa tải được tin. Mở lại ngăn để thử lại.</p>' : !o.ds.length ? '<p class="tb-mo-chu">Chưa có tin.</p>' : '<ul class="tb-tin">' + o.ds.map(function (x) {
        var u = /^https?:\/\//.test(x.u || '') ? x.u : null;
        var a = u && /^https:\/\//.test(x.a || '') ? x.a : null;   // ảnh tải thẳng từ máy chủ của báo; tiêu đề đã là link nên link ảnh không vào thứ tự Tab, trình đọc màn hình bỏ qua
        return '<li' + (a ? ' class="co-anh"' : '') + '>' + (u ? '<a class="tb-tin-t" href="' + esc(u) + '" target="_blank" rel="noopener nofollow">' + esc(x.t) + '</a>' : '<span class="tb-tin-t">' + esc(x.t) + '</span>') +
          '<div><span>' + (x.luc.slice(0, 10) === hn ? x.luc.slice(11, 16) : ngayThang(x.luc)) + '</span>' + (x.bao ? '<span>' + esc(x.bao) + '</span>' : '') + (x.nhan ? '<span>' + esc(x.nhan) + '</span>' : '') +
          x.ma.slice(0, 4).map(function (m) { return linkMa(m, 'tb-tin-m'); }).join('') + '</div>' +
          (a ? '<a class="tb-tin-a" href="' + esc(u) + '" target="_blank" rel="noopener nofollow" tabindex="-1" aria-hidden="true"><img src="' + esc(a) + '" alt="" width="128" height="80" loading="lazy" decoding="async" referrerpolicy="no-referrer"></a>' : '') + '</li>'; }).join('') + '</ul>' +
        (o.cn ? '<p class="tb-mien">Cập nhật ' + esc(o.cn) + '. Bấm tiêu đề mở bài gốc. Ảnh của báo đăng tin.</p>' : ''));
  }
  function napTin() {
    if (TIN.tt && TIN.cp) return;
    if (!thanSK.firstChild) thanSK.innerHTML = '<p class="tb-mo-chu">Đang tải…</p>';
    Promise.all([json('assets/data/tin-tuc.json'), json('assets/data/tin-ma.json')]).then(function (r) { TIN.tt = docTin('tt', r[0]); TIN.cp = docTin('cp', r[1]); veTin(); });
  }
  thanSK.addEventListener('error', function (e) {   // báo gỡ ảnh hoặc chặn: bỏ khung ảnh
    var a = e.target.closest && e.target.closest('.tb-tin-a'); if (!a) return;
    a.parentNode.classList.remove('co-anh'); a.remove();
  }, true);
  thanSK.addEventListener('click', function (e) {
    var b = e.target.closest('[data-tin]'); if (!b) return;
    TIN.tab = b.getAttribute('data-tin'); veTin(); thanSK.scrollTop = 0;
    thanSK.querySelector('[data-tin="' + TIN.tab + '"]').focus({ preventScroll: true });
  });

  // ---------- Thông tin doanh nghiệp: assets/thong-tin.js; ngoài trang mã hiện mã xem gần nhất ----------
  function napJS(f, v) { return new Promise(function (ok, hong) { var x = document.createElement('script'); x.src = 'assets/' + f + '.js?v=' + (v || ''); x.onload = ok; x.onerror = hong; document.head.appendChild(x); }); }
  function napTT() {
    var ma = LA_VNI ? 'VNINDEX' : MA || ganDay()[0], d = THE ? THE.dataset : {};
    if (!ma) { thanTT.innerHTML = '<p class="tb-mo-chu">Mở trang của một mã, thông tin của mã đó sẽ nằm ở đây khi bạn sang trang khác.</p>'; return; }
    S.ttNap = S.ttNap || Promise.all([window.ITCC_TT || napJS('thong-tin', d.tt), window.ITCC_TP || napJS('trong-phien', d.tp)]);
    S.ttNap.then(function () { window.ITCC_TT.mo(thanTT, { ma: ma, trang: MA || LA_VNI ? '' : trang(ma), rs: function () { return sucManh(ma); } }); },
      function () { S.ttNap = null; thanTT.innerHTML = '<p class="tb-mo-chu">Không tải được. Đóng ngăn rồi mở lại để thử lại.</p>'; });
  }
  function sucManh(ma) {   // cùng nguồn với trang Lọc mã (assets/loc-ma.js nap_rs); RLS chỉ cho thành viên đọc
    return api('/rest/v1/loc_co_phieu?select=du_lieu&khoa=eq.tv').then(function (a) {
      var d = a && a[0] && a[0].du_lieu, i = d ? d.cot.indexOf('rs') : -1, v = i >= 0 && d.ma[ma] ? d.ma[ma][i] : null;
      return v == null && d && d.sm_them ? d.sm_them[ma] : v;
    });
  }

  // ---------- khởi động ----------
  var luuCu = doc();
  S.ngan = TEN[luuCu.ngan] ? luuCu.ngan : 'wl';
  W.chon = typeof luuCu.ds === 'number' ? luuCu.ds : null;
  if (luuCu.rong > 0 && luuCu.rong < 1e4) { S.rong = +luuCu.rong; datRong(S.rong); }   // hỏng thì về mặc định 300 px
  S.mo = !!luuCu.mo;   // mở ngay (lề trang đã đặt sẵn bằng script đầu trang), nội dung tải sau khi biết phiên
  veDau();
  function batDau(p) {
    S.tok = p && p.access_token; S.dn = !!S.tok;
    // auth.js đã hỏi quyền rồi thì dùng chung, khỏi gọi thêm la_admin mỗi trang (dữ liệu vẫn do RLS chặn)
    var ad = !S.tok ? Promise.resolve(false) : window.ITCC_VAI ? window.ITCC_VAI.then(function (v) { return v === 'admin'; }) : api('/rest/v1/rpc/la_admin', { method: 'POST', body: '{}' }).then(function (v) { return v === true; }).catch(function () { return false; });
    return ad.then(function (a) {
      S.admin = a; napCBG();
      if ((S.ngan === 'nk' || S.ngan === 'th') && !a) S.ngan = 'wl';
      veDau();
      if (S.mo) mo();
      napTB();
    });
  }
  function chay() {
    var ph = typeof window.ITCC_PHIEN === 'function' ? window.ITCC_PHIEN().catch(function () { return null; }) : Promise.resolve(null);
    ph.then(batDau);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', chay); else setTimeout(chay, 0);
})();
