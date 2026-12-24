/* itchoichung — trình chiếu slide đào tạo (slide-giao-tiep.html), chỉ admin. Đặc tả: dac-ta/slide-giao-tiep.md (kho công cụ).
   Ảnh và mục lục ở Supabase Storage bucket "slide" (riêng tư), đọc bằng URL ký tạm. Bản gốc build/slide/slide.js; build.py chép sang assets/slide.js. */
(function () {
  'use strict';
  var goc = document.getElementById('slide'); if (!goc) return;
  var SB = 'https://jbsvjwcjbeoeqzdzrlbt.supabase.co', SBK = 'sb_publishable_lWtx4QgQ4d80zVLt2K7XsA_-nDLBUzc';
  var $ = function (id) { return document.getElementById(id); };
  var BO = goc.getAttribute('data-bo'), ML = null, URLS = [], n = 0, dangKy = null, thuLai = 0;
  var khung = $('sl-khung'), anh = $('sl-anh');

  function bao(chu, dangNhap) {
    var b = $('sl-bao'); b.hidden = !chu; b.textContent = chu || '';
    if (dangNhap) { var a = document.createElement('a'); a.href = 'dang-nhap.html?ve=slide-giao-tiep.html'; a.textContent = 'Đăng nhập'; b.appendChild(document.createTextNode(' ')); b.appendChild(a); }
  }
  // Lấy lại phiên mỗi lần gọi: ITCC_PHIEN tự làm mới token khi hết hạn (mở trang lâu trong buổi đào tạo).
  function api(duong, body) {
    return window.ITCC_PHIEN().then(function (p) {
      if (!p) throw new Error('hết phiên đăng nhập');
      return fetch(SB + duong, { method: body ? 'POST' : 'GET', body: body ? JSON.stringify(body) : undefined,
        headers: { apikey: SBK, Authorization: 'Bearer ' + p.access_token, 'Content-Type': 'application/json' } });
    }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }
  function ten(i) { return BO + '/' + ('0' + i).slice(-2) + '.webp'; }
  function ky() {
    if (dangKy) return dangKy;
    dangKy = api('/storage/v1/object/sign/slide', { expiresIn: 14400, paths: ML.slide.map(function (_, i) { return ten(i + 1); }) }).then(function (ds) {
      URLS = ds.map(function (x) { var u = x.signedURL || x.signedUrl; return u ? SB + '/storage/v1' + u : null; }); dangKy = null;
    }, function (e) { dangKy = null; throw e; });
    return dangKy;
  }
  function phan() { var k = 0; ML.phan.forEach(function (p, i) { if (p[1] <= n) k = i; }); return k; }
  function di(i, giuHash) {
    i = Math.max(1, Math.min(ML.slide.length, i || 1)); if (i === n) return;
    n = i; anh.src = URLS[n - 1] || ''; anh.alt = 'Slide ' + n + ': ' + ML.slide[n - 1];
    $('sl-so').textContent = n + ' / ' + ML.slide.length;
    $('sl-truoc').disabled = n === 1; $('sl-sau').disabled = n === ML.slide.length;
    var k = phan();
    [].forEach.call($('sl-ml').children, function (b, j) { if (j === k) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    if (!giuHash) history.replaceState(null, '', '#' + n);
    [n, n - 2].forEach(function (j) { if (URLS[j]) new Image().src = URLS[j]; });   // tải trước slide sau và trước
  }
  anh.addEventListener('load', function () { thuLai = 0; bao(''); });
  anh.addEventListener('error', function () {
    if (!anh.getAttribute('src')) return;
    if (thuLai++) { bao('Chưa tải được slide này. Hãy tải lại trang.'); return; }
    ky().then(function () { anh.src = URLS[n - 1]; }).catch(function (e) { bao('Chưa tải được slide: ' + e.message + '. Hãy tải lại trang.'); });
  });

  // ---------- Toàn màn hình: trình duyệt không hỗ trợ (iPhone) thì khung phủ kín trang ----------
  function to(bat) {
    khung.classList.toggle('to', bat); document.body.classList.toggle('sl-mo', bat);
    $('sl-toan').textContent = bat ? 'Thu nhỏ' : 'Toàn màn hình'; $('sl-toan').setAttribute('aria-pressed', bat);
  }
  $('sl-toan').addEventListener('click', function () {
    if (khung.classList.contains('to')) { if (document.fullscreenElement) document.exitFullscreen(); to(false); return; }
    to(true);
    if (khung.requestFullscreen) khung.requestFullscreen().then(function () {
      if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () {});
    }).catch(function () {});
  });
  document.addEventListener('fullscreenchange', function () { if (!document.fullscreenElement) to(false); });

  // ---------- Điều khiển ----------
  $('sl-truoc').addEventListener('click', function () { di(n - 1); });
  $('sl-sau').addEventListener('click', function () { di(n + 1); });
  document.addEventListener('keydown', function (e) {
    if (!n || e.ctrlKey || e.altKey || e.metaKey || (e.target.closest && e.target.closest('input,textarea,select,[contenteditable]'))) return;
    var d = { ArrowRight: n + 1, ArrowLeft: n - 1, Home: 1, End: ML.slide.length }[e.key];
    if (d != null) { e.preventDefault(); di(d || 1); }
    else if (e.key === 'Escape' && khung.classList.contains('to') && !document.fullscreenElement) to(false);
  });
  var x0 = null, y0 = 0;
  anh.addEventListener('touchstart', function (e) { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive: true });
  anh.addEventListener('touchend', function (e) {
    if (x0 == null) return;
    var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > 1.5 * Math.abs(dy)) di(n + (dx < 0 ? 1 : -1));
  });
  window.addEventListener('hashchange', function () { if (n) di(+location.hash.slice(1), true); });

  // ---------- Khởi động: chỉ quản trị viên ----------
  function choPhien(k) {
    if (typeof window.ITCC_PHIEN === 'function') return window.ITCC_PHIEN();
    if (k > 50) return Promise.resolve(null);
    return new Promise(function (ok) { setTimeout(ok, 100); }).then(function () { return choPhien(k + 1); });
  }
  choPhien(0).then(function (p) {
    if (!p) { bao('Trang này chỉ dành cho quản trị viên.', true); return; }
    return api('/rest/v1/rpc/la_admin', {}).then(function (ad) {
      if (ad !== true) { bao('Trang này chỉ dành cho quản trị viên.'); return; }
      return api('/storage/v1/object/authenticated/slide/' + BO + '/muc-luc.json').then(function (m) { ML = m; return ky(); }).then(function () {
        ML.phan.forEach(function (x) {
          var b = document.createElement('button'); b.type = 'button'; b.textContent = x[0];
          b.addEventListener('click', function () { di(x[1]); }); $('sl-ml').appendChild(b);
        });
        $('sl-than').hidden = false; di(+location.hash.slice(1) || 1, true);
      });
    });
  }).catch(function (e) { bao('Chưa tải được slide: ' + e.message + '. Hãy tải lại trang.'); });
})();
