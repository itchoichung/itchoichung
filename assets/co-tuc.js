/* itchoichung — khối "Sắp chốt cổ tức · 60 ngày tới" trang Cổ phiếu (dac-ta/co-tuc-sap-chot.md, Hưng duyệt 13/12/2026).
   Bản gốc: kho công cụ build/co_tuc.js (build.py chép sang assets/co-tuc.js). Sửa ở đó.
   Dữ liệu: assets/data/co-tuc.json (script máy nhà 8:00 mỗi sáng): ds = [mã, loại tien|cp|thuong, mức (đ/cp hoặc %), gdkhq, dkcc].
   Giá hôm nay, tên, link: window.ITCC_GIA_CP do loc-ma.js phát (cùng giá cột Giá bảng Tất cả mã, tự đổi trong phiên).
   Dòng qua ngày GDKHQ tự ẩn (theo ngày giờ Việt Nam); không còn dòng thì ẩn cả khối. */
(function () {
  var sec = document.getElementById('co-tuc'), o = document.getElementById('ct-o');
  if (!sec || !o) return;
  var HIEN = 5, CUA_SO = 60, het = false, DL = null;

  var css = '#co-tuc .ct-bao{background:var(--trang,#FFFFFF);border:1px solid var(--vien,#E5E5E5);border-radius:12px;overflow:hidden}' +
    '.ct-bang{width:100%;border-collapse:collapse;font-size:var(--co-14,14px)}' +
    '.ct-bang th{background:var(--nen-2,#F7F7F7);text-align:right;padding:10px 12px;font-weight:600;color:var(--chu-phu,#555555);white-space:nowrap;border-bottom:1px solid var(--vien,#E5E5E5)}' +
    '.ct-bang td{padding:10px 12px;border-bottom:1px solid var(--vien-nhat,#EEEEEE);text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap;vertical-align:top}' +
    '.ct-bang th:nth-child(-n+3),.ct-bang td:nth-child(-n+3){text-align:left}.ct-bang tr:last-child td{border-bottom:0}' +
    '.ct-bang td:first-child a{font-weight:800;font-size:var(--co-15,15px)}' +
    '.ct-bang small,.ct-ds small{display:block;font-size:var(--co-12,12px);color:var(--chu-phu,#555555);font-weight:400}' +
    '.ct-bang td:first-child small{max-width:220px;overflow:hidden;text-overflow:ellipsis}' +
    '.ct-ds{list-style:none;margin:0;padding:0 14px;display:none}' +
    '.ct-ds li{padding:12px 0;border-top:1px solid var(--vien-nhat,#EEEEEE);line-height:1.5}.ct-ds li:first-child{border-top:0}' +
    '.ct-ds .ct-d1{font-weight:700;font-size:var(--co-15,15px)}.ct-ds .ct-d1 a{font-weight:800}' +
    '.ct-ds .ct-d2{font-size:var(--co-14,14px);color:var(--chu-3,#333333)}.ct-ds b{font-variant-numeric:tabular-nums}' +
    '.ct-chan{display:flex;flex-direction:column;gap:10px;padding:12px 14px;border-top:1px solid var(--vien,#E5E5E5)}' +
    '.ct-them{align-self:flex-start;min-height:44px;padding:0 18px;border-radius:10px;border:1px solid var(--do,#D71920);color:var(--do,#D71920);background:var(--trang,#FFFFFF);font:inherit;font-weight:700;cursor:pointer}' +
    '.ct-them:focus-visible{outline:3px solid var(--do,#D71920);outline-offset:2px}' +
    '.ct-chu{margin:0;font-size:var(--co-13,13px);color:var(--chu-phu,#555555);line-height:1.6}' +
    '@media (max-width:600px){.ct-bang{display:none}.ct-ds{display:block}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var LOAI = { tien: 'Tiền mặt', cp: 'Cổ phiếu', thuong: 'Cổ phiếu thưởng' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function so(v, d) { return v == null || !isFinite(v) ? '—' : Number(v).toLocaleString('vi-VN', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function dmy(iso) { return iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : ''; }
  // Ngày hôm nay theo giờ Việt Nam (UTC+7), dạng YYYY-MM-DD
  function hom_nay() { return new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10); }
  function cach(a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000); }
  function muc(r) { return r[1] === 'tien' ? so(r[2]) + '\u00a0đ/cp' : 'tỷ lệ ' + so(r[2], r[2] % 1 ? 1 : 0) + '%'; }
  function con(n) { return n === 0 ? 'hôm nay' : 'còn ' + n + ' ngày'; }

  function ve() {
    if (!DL || !DL.ds) return;
    var G = window.ITCC_GIA_CP || {}, nay = hom_nay();
    var ds = DL.ds.filter(function (r) { var n = cach(nay, r[3]); return n >= 0 && n <= CUA_SO && (!window.ITCC_GIA_CP || G[r[0]]); })
      .sort(function (a, b) { return a[3] < b[3] ? -1 : a[3] > b[3] ? 1 : a[0] < b[0] ? -1 : 1; });
    if (!ds.length) { sec.hidden = true; sec.style.display = ''; return; }
    sec.hidden = false; sec.style.display = 'flex';
    var so_ma = {}; ds.forEach(function (r) { so_ma[r[0]] = 1; });
    document.getElementById('ct-ngay').textContent = Object.keys(so_ma).length + ' mã có hồ sơ · lịch lấy ngày ' + dmy(DL.lay_ngay);
    var hien = het ? ds : ds.slice(0, HIEN);
    var bang = '', dong = '';
    hien.forEach(function (r) {
      var g = G[r[0]] || {}, n = cach(nay, r[3]);
      var ts = r[1] === 'tien' && g.gia ? so(r[2] / g.gia * 100, 1) + '%' : '—';
      var ma = g.trang ? '<a href="' + esc(g.trang) + '">' + esc(r[0]) + '</a>' : '<b>' + esc(r[0]) + '</b>';
      bang += '<tr><td>' + ma + (g.ten ? '<small>' + esc(g.ten) + '</small>' : '') + '</td><td>' + LOAI[r[1]] + '</td><td>' + muc(r) + '</td>' +
        '<td>' + dmy(r[3]) + '<small>' + con(n) + '</small></td><td>' + ts + '</td></tr>';
      dong += '<li><div class="ct-d1">' + ma + ' · ' + LOAI[r[1]] + ' ' + muc(r) + '</div>' +
        '<div class="ct-d2">GDKHQ <b>' + dmy(r[3]) + '</b> (' + con(n) + ')' + (ts !== '—' ? ' · <span style="white-space:nowrap">tỷ suất <b>' + ts + '</b></span>' : '') + '</div></li>';
    });
    o.innerHTML = '<div class="ct-bao">' +
      '<table class="ct-bang"><thead><tr><th scope="col">Mã</th><th scope="col">Loại</th><th scope="col">Mức</th><th scope="col">Ngày GDKHQ</th><th scope="col">Tỷ suất theo giá hôm nay</th></tr></thead><tbody>' + bang + '</tbody></table>' +
      '<ul class="ct-ds">' + dong + '</ul>' +
      '<div class="ct-chan">' + (!het && ds.length > HIEN ? '<button type="button" class="ct-them">Xem tất cả (' + ds.length + ')</button>' : '') +
      '<p class="ct-chu">Mua trước ngày GDKHQ mới được nhận cổ tức; ngày GDKHQ giá tham chiếu giảm tương ứng. Tỷ suất tính theo giá hôm nay, không phải khuyến nghị đầu tư. Tỷ lệ cổ phiếu 10% = 100 cp nhận 10 cp.</p></div></div>';
    var b = o.querySelector('.ct-them');
    if (b) b.addEventListener('click', function () { het = true; ve(); });
  }

  fetch('assets/data/co-tuc.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
    .then(function (d) { DL = d; if (window.ITCC_GIA_CP) ve(); });
  document.addEventListener('itcc-gia-cp', ve);
  // trang mở qua nửa đêm / qua ngày GDKHQ: vẽ lại mỗi 10 phút để dòng đã qua tự ẩn
  setInterval(ve, 10 * 60 * 1000);
})();
