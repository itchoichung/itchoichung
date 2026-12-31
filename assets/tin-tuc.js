// Trang Tin tức (dac-ta/tin-tuc.md): vẽ danh sách tin từ assets/data/tin-tuc.json (máy nhà cập nhật 8:00 mỗi sáng).
(function () {
  var ds = document.getElementById('tt-ds'); if (!ds) return;
  var cn = document.getElementById('tt-cn'), loc = document.getElementById('tt-loc');
  var TIN = [], NHOM = '';
  var DT = matchMedia('(max-width:600px)'), MOT_LAN = 20, HIEN = MOT_LAN;   // điện thoại: 20 tin một lần, bấm "Xem thêm" mở tiếp
  function e(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function bo_dau(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase(); }
  function hai(n) { return (n < 10 ? '0' : '') + n; }
  function khoa_ngay(iso) { return iso.slice(0, 10); }   // giờ trong JSON là giờ Việt Nam (+07:00)
  function ten_ngay(k) {
    var nay = new Date(Date.now() + (new Date().getTimezoneOffset() + 420) * 60000);   // giờ Việt Nam
    var hq = new Date(nay.getTime() - 864e5);
    var f = function (d) { return d.getFullYear() + '-' + hai(d.getMonth() + 1) + '-' + hai(d.getDate()); };
    var p = k.split('-'), chu = p[2] + '/' + p[1] + '/' + p[0];
    if (k === f(nay)) return 'Hôm nay, ' + chu;
    if (k === f(hq)) return 'Hôm qua, ' + chu;
    return chu;
  }
  function ve(tiep) {
    if (!tiep) HIEN = MOT_LAN;
    var q = bo_dau((loc && loc.value || '').trim());
    var a = TIN.filter(function (x) {
      if (NHOM === 'ma') { if (!x.ma) return false; }
      else if (NHOM && x.nhom !== NHOM) return false;
      return !q || bo_dau(x.t + ' ' + (x.ma || []).join(' ') + ' ' + x.bao).indexOf(q) >= 0;
    });
    if (!a.length) { ds.innerHTML = '<p class="tt-rong">' + (TIN.length ? 'Không có tin khớp bộ lọc.' : 'Chưa có tin. Thử tải lại trang sau.') + '</p>'; return; }
    var h = '', cu = '', con = DT.matches ? Math.max(0, a.length - HIEN) : 0;
    (con ? a.slice(0, HIEN) : a).forEach(function (x) {
      var k = khoa_ngay(x.luc);
      if (k !== cu) { h += (cu ? '</ul>' : '') + '<h2 class="tt-ngay">' + e(ten_ngay(k)) + '</h2><ul class="tt-ds">'; cu = k; }
      var ma = (x.ma || []).map(function (m) { return '<a class="tt-ma" href="' + m.toLowerCase() + '.html" title="Hồ sơ ' + e(m) + '">' + e(m) + '</a>'; }).join('');
      h += '<li><span class="tt-gio">' + e(x.luc.slice(11, 16)) + '</span><div class="tt-than">' +
        '<a class="tt-t" href="' + e(x.u) + '" target="_blank" rel="noopener nofollow">' + e(x.t) + '</a>' +
        '<div class="tt-phu"><span>' + e(x.bao) + '</span><span class="tt-nhan">' + e(x.nhom) + '</span>' + ma + '</div></div>' +
        (x.a ? '<a class="tt-anh" href="' + e(x.u) + '" target="_blank" rel="noopener nofollow" tabindex="-1" aria-hidden="true"><img src="' + e(x.a) + '" alt="" width="144" height="90" loading="lazy" decoding="async" referrerpolicy="no-referrer"></a>' : '') + '</li>';
    });
    ds.innerHTML = h + '</ul>' + (con ? '<button type="button" class="tt-them">Xem thêm ' + Math.min(MOT_LAN, con) + ' tin</button>' : '');
  }
  ds.addEventListener('click', function (ev) {
    if (!ev.target.closest('.tt-them')) return;
    var tu = HIEN; HIEN += MOT_LAN; ve(true);
    var moi = ds.querySelectorAll('.tt-t')[tu]; if (moi) moi.focus({ preventScroll: true });
  });
  ds.addEventListener('error', function (ev) {   // báo gỡ hoặc chặn ảnh: bỏ ô ảnh, dòng tin trở lại như không có ảnh
    var a = ev.target.closest && ev.target.closest('.tt-anh'); if (!a) return;
    a.remove();
  }, true);
  if (DT.addEventListener) DT.addEventListener('change', function () { if (TIN.length) ve(true); });
  document.querySelectorAll('.tt-chip').forEach(function (b) {
    b.addEventListener('click', function () {
      NHOM = b.getAttribute('data-nhom');
      document.querySelectorAll('.tt-chip').forEach(function (c) { c.setAttribute('aria-pressed', c === b ? 'true' : 'false'); });
      ve();
    });
  });
  if (loc) loc.addEventListener('input', function () { ve(); });
  fetch('assets/data/tin-tuc.json?t=' + Math.floor(Date.now() / 6e5)).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
    TIN = (d && d.tin) || [];
    var p = String(d.cap_nhat || '').match(/^(\d\d)\/(\d\d)\/(\d{4}) (\d\d):(\d\d)/);
    if (p) {
      var luc = new Date(Date.UTC(+p[3], +p[2] - 1, +p[1], +p[4] - 7, +p[5]));
      var cu = Date.now() - luc.getTime() > 30 * 36e5;
      cn.textContent = 'Cập nhật ' + p[4] + ':' + p[5] + ' ' + p[1] + '/' + p[2] + '/' + p[3] + (cu ? ' · tin có thể chưa mới' : '');
      if (cu) cn.classList.add('cu');
    } else cn.textContent = '';
    ve();
  }).catch(function () { cn.textContent = ''; ds.innerHTML = '<p class="tt-rong">Chưa tải được tin. Thử tải lại trang sau.</p>'; });
})();
