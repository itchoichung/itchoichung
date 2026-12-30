/* itchoichung — trang Cổ phiếu (co-phieu.html): Bảng điện nhóm ngành (đặc tả kho công cụ dac-ta/bang-dien-nhom-nganh.md).
   Dữ liệu:
   - assets/data/loc-ma.json: mã có hồ sơ (tên, sàn, trang)
   - assets/data/diem-nhan.json: nhóm ngành của web (khóa nganh: tên, bối cảnh, lớp, câu, danh sách mã)
   - assets/data/trang-chu.json: giá, %, GT cuối phiên toàn HOSE; VN30. Mã ngoài HOSE lấy từ assets/data/<ma>.json
   - Supabase: trong giờ giao dịch thành viên đọc gia_hien_tai (5 phút/lần), khách đọc gia_khach;
     Sức mạnh giá (rs, 1–99) ở loc_co_phieu (khóa tv), chỉ thành viên.
   Phát window.ITCC_GIA_CP (giá mới nhất mã có hồ sơ) cho khối Sắp chốt cổ tức (co-tuc.js). */
(function () {
  var goc = document.getElementById('bd-o');
  if (!goc) return;
  var cc = document.createElement('div'); cc.className = 'bd-cc';   // ô chọn nhóm + chú giải, cùng hàng tiêu đề
  document.querySelector('.bd-dau').appendChild(cc);
  var SB = 'https://jbsvjwcjbeoeqzdzrlbt.supabase.co', SBK = 'sb_publishable_lWtx4QgQ4d80zVLt2K7XsA_-nDLBUzc';
  var BIEN = { HOSE: 7, HNX: 10, UPCOM: 15 };

  var css = '.bd-cc{display:flex;flex-wrap:wrap;flex:1 1 auto;gap:8px;align-items:center}.bd-cg{margin-left:auto}' +
    '.bd-cc label{display:inline-flex;align-items:center;gap:8px;font-size:var(--co-14,14px);font-weight:600;color:var(--chu-3,#333333)}' +
    '.bd-cc select{min-height:34px;padding:0 10px;border:1px solid var(--xam,#D4D4D4);border-radius:10px;font:inherit;font-size:var(--co-14,14px);background:var(--trang,#FFFFFF);color:var(--chu,#111111);max-width:180px}' +
    '.bd-cg{display:flex;flex-wrap:wrap;gap:6px;font-size:var(--co-12,12px);color:var(--chu-phu,#555555);align-items:center}' +
    '.bd-cg span{display:inline-flex;align-items:center;gap:4px}.bd-cg i{display:inline-block;width:12px;height:12px;border-radius:3px}' +
    '.bd-luoi{columns:200px;column-gap:8px}#bd-o:not(.bd-khach) .bd-luoi{columns:226px}' +   // thành viên có thêm cột SM
    '.bd-cuon{overflow-x:auto;scrollbar-width:thin}#bd-ngay:empty{display:none}' +
    '.bd-the{break-inside:avoid;-webkit-column-break-inside:avoid;display:block;width:100%;box-sizing:border-box;margin:0 0 8px;background:var(--trang,#FFFFFF);border:1px solid var(--vien,#E5E5E5);border-radius:8px;padding:5px 4px 3px}' +
    '.bd-the h2{margin:0;display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:var(--co-12,12px)!important;font-weight:800;padding:0 3px}' +
    '.bd-the h2>span:first-child{min-width:0;line-height:1.25;text-wrap:balance}' +
    '.bd-the h2 b{font-variant-numeric:tabular-nums;white-space:nowrap}' +
    '.bd-so-nh{display:inline-flex;align-items:center;gap:5px;flex:none}' +
    '.bd-vong{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:17px;padding:0 4px;box-sizing:border-box;border-radius:9px;font-weight:700;font-size:var(--co-12,12px);font-variant-numeric:tabular-nums;background:var(--nen,#F4F4F4);color:var(--chu-3,#333333)}' +
    '.bd-vong.cao{background:#BBF7D0;color:#14532D}.bd-vong.thap{background:#FECACA;color:#7F1D1D}' +
    '.bd-bang{width:100%;border-collapse:separate;border-spacing:0 1px;font-size:var(--co-12,12px);line-height:1.35;font-variant-numeric:tabular-nums;margin-top:2px}' +
    '.bd-bang th{font-size:var(--co-12,12px);font-weight:600;color:var(--chu-phu,#555555);text-align:right;padding:1px 3px;border-bottom:1px solid var(--vien,#E5E5E5);white-space:nowrap}' +
    '.bd-bang th:first-child,.bd-bang td:first-child{text-align:left}' +
    '.bd-bang td{padding:1px 3px;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;background:var(--nen-2,#F7F7F7);color:var(--chu,#111111)}' +
    '.bd-bang td:first-child{border-radius:3px 0 0 3px;font-weight:400}.bd-bang td:last-child{border-radius:0 3px 3px 0}' +
    '.bd-bang td a{color:inherit;text-decoration:none}.bd-bang td a:hover{text-decoration:underline}.bd-bang td a:focus-visible{outline:2px solid currentColor;outline-offset:1px}' +
    '.bd-khach .bd-vong{display:none}' +
    // Màu bảng điện: trần, tăng ≥ 2%, tăng, tham chiếu, giảm, giảm ≤ −2%, sàn
    '.bd-bang tr.m-tr td{background:#D8B4FE;color:#3B0764}.bd-bang tr.m-t2 td{background:#4ADE80;color:#052E16}.bd-bang tr.m-t1 td{background:#BBF7D0;color:#14532D}' +
    '.bd-bang tr.m-tc td{background:#FDE68A;color:#713F12}.bd-bang tr.m-g1 td{background:#FECACA;color:#7F1D1D}.bd-bang tr.m-g2 td{background:#F87171;color:#450A0A}.bd-bang tr.m-sa td{background:#67E8F9;color:#083344}' +
    '.bd-cg i.m-tr{background:#D8B4FE}.bd-cg i.m-t2{background:#4ADE80}.bd-cg i.m-t1{background:#BBF7D0}.bd-cg i.m-tc{background:#FDE68A}.bd-cg i.m-g1{background:#FECACA}.bd-cg i.m-g2{background:#F87171}.bd-cg i.m-sa{background:#67E8F9}' +
    // Khối lượng đột biến: mã in semibold, mã thường nét thường (Hưng 23/12/2026: không dùng nền hay ký hiệu)
    '.bd-bang tr.kl td{color:#000000;font-weight:700}.bd-cg b{font-weight:700;color:var(--chu,#111111)}' +
    '.bd-an{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}' +
    '.bd-tang{color:#15803D}.bd-giam{color:#B91C1C}.bd-dung{color:#A16207}' +
    ':root[data-theme="dark"] .bd-bang tr.m-tr td,:root[data-theme="dark"] .bd-cg i.m-tr{background:#6B21A8;color:#F3E8FF}' +
    ':root[data-theme="dark"] .bd-bang tr.m-t2 td,:root[data-theme="dark"] .bd-cg i.m-t2{background:#15803D;color:#F0FDF4}' +
    ':root[data-theme="dark"] .bd-bang tr.m-t1 td,:root[data-theme="dark"] .bd-cg i.m-t1{background:#14532D;color:#DCFCE7}' +
    ':root[data-theme="dark"] .bd-bang tr.m-tc td,:root[data-theme="dark"] .bd-cg i.m-tc{background:#713F12;color:#FEF3C7}' +
    ':root[data-theme="dark"] .bd-bang tr.m-g1 td,:root[data-theme="dark"] .bd-cg i.m-g1{background:#7F1D1D;color:#FEE2E2}' +
    ':root[data-theme="dark"] .bd-bang tr.m-g2 td,:root[data-theme="dark"] .bd-cg i.m-g2{background:#B91C1C;color:#FFFFFF}' +
    ':root[data-theme="dark"] .bd-bang tr.m-sa td,:root[data-theme="dark"] .bd-cg i.m-sa{background:#155E75;color:#CFFAFE}' +
    ':root[data-theme="dark"] .bd-bang tr.kl td{color:#FFFFFF}' +
    ':root[data-theme="dark"] .bd-tang{color:#4ADE80}:root[data-theme="dark"] .bd-giam{color:#F87171}:root[data-theme="dark"] .bd-dung{color:#FCD34D}' +
    ':root[data-theme="dark"] .bd-vong.cao{background:#14532D;color:#DCFCE7}:root[data-theme="dark"] .bd-vong.thap{background:#7F1D1D;color:#FEE2E2}' +
    '.bd-chu{margin:4px 0 0;font-size:var(--co-13,13px);color:var(--chu-phu,#555555);line-height:1.6}' +
    // Màn rất rộng: thang cỡ chữ chung tăng 2 bậc, lùi 1 bậc để thêm được cột (tối đa 9)
    '@media (min-width:1800px){.bd-luoi,#bd-o:not(.bd-khach) .bd-luoi{columns:9 215px}.bd-bang,.bd-the h2,.bd-bang th,.bd-vong{font-size:var(--co-11,11px)!important}}' +
    '@media (max-width:600px){.bd-cc{flex-basis:100%}.bd-cg{margin-left:0}.bd-cc select{min-height:40px;max-width:none;flex:1 1 auto;min-width:0;width:100%}.bd-cc label{flex:1 1 100%;min-width:0;box-sizing:border-box}' +
    // Điện thoại: dòng cao đủ chạm (24px). Xem tất cả thì 2 cột thẻ, chỉ Mã, Giá, +/- cho vừa; chọn một nhóm thì hiện đủ cột
    '.bd-bang td{padding:4px 3px}.bd-tat,#bd-o:not(.bd-khach) .bd-tat{columns:2;column-gap:6px}.bd-tat .bd-bang tr>:last-child,.bd-tat .c-sm{display:none}.bd-tat .bd-bang td:nth-last-child(2){border-radius:0 3px 3px 0}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function fmt(v, d) {
    if (v == null || !isFinite(v)) return '—';
    var s = Math.abs(v).toFixed(d).split('.');
    s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (v < 0 ? '−' : '') + s.join(',');
  }
  function pct(v, d) { return v == null || !isFinite(v) ? '—' : (v > 0 ? '+' : '') + fmt(v, d == null ? 2 : d) + '%'; }
  function lopSo(v) { return v == null ? '' : v > 0 ? 'bd-tang' : v < 0 ? 'bd-giam' : 'bd-dung'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function lay(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
  function dmy(iso) { return iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : ''; }
  function iso(d) { return d ? d.slice(6, 10) + '-' + d.slice(3, 5) + '-' + d.slice(0, 2) : ''; }

  // Thứ tự và gộp nhóm trên bảng điện: DAU đứng trước, còn lại xếp theo % giảm dần. GOP: ngành ít mã vào chung một thẻ,
  // [tên thẻ, các ngành gốc]; % và sức mạnh tính lại trên toàn bộ mã của thẻ.
  var GOP = [['Bất động sản', ['Bất động sản', 'BĐS khu công nghiệp']], ['Hóa chất, cao su', ['Phân bón, hóa chất', 'Cao su']],
    ['Cảng, hàng không', ['Cảng biển, logistics', 'Hàng không']], ['Thực phẩm, nông nghiệp', ['Thực phẩm', 'Nông nghiệp (chăn nuôi, trái cây)']],
    ['Công nghệ, bảo hiểm', ['Công nghệ', 'Bảo hiểm']], ['Dệt may, thủy sản', ['Dệt may, thủy sản (xuất khẩu)']]];
  var DAU = ['Ngân hàng', 'Chứng khoán', 'Bất động sản'];
  function gop(ds) {
    var ra = [], co = {};
    ds.forEach(function (n) {
      var g = GOP.filter(function (x) { return x[1].indexOf(n.ten) >= 0; })[0], ten = g ? g[0] : n.ten;
      if (co[ten]) co[ten].ma = co[ten].ma.concat(n.ma.filter(function (m) { return co[ten].ma.indexOf(m) < 0; }));
      else ra.push(co[ten] = { ten: ten, goc: g ? g[1].join(' + ') : n.ten, ma: n.ma });
    });
    return ra;
  }

  var R = {};          // mã → { ma, ten, san, trang, gia, pct, gt, vh, rs }
  var HS = [];         // mã có hồ sơ (thứ tự loc-ma.json)
  var NHOM = [];       // [{ ten, ma: [] }]
  var VN30 = [];
  var NGAY = '', TP = '', PH = '', TV = false, chon = '';
  try { chon = sessionStorage.getItem('itcc_bd_nhom') || ''; } catch (e) { }
  function TD() { return window.ITCC_THEO_DOI; }

  Promise.all([lay('assets/data/loc-ma.json'), lay('assets/data/trang-chu.json'), lay('assets/data/diem-nhan.json')]).then(function (r) {
    var lm = r[0], tc = r[1], dnj = r[2] || {};
    if (!tc || !tc.ma) { goc.className = ''; goc.innerHTML = '<div class="tt-khung" data-kieu="loi" role="alert" style="min-height:320px"><b>Chưa tải được bảng điện</b><p>Có thể do mạng chập chờn. Vẫn mở được từng mã từ ô tìm ở đầu trang.</p><button type="button" class="btn btn-dark" onclick="location.reload()">Tải lại</button></div>'; ngay(); return; }
    var c = tc.cot || ['ma', 'nganh', 'gia', 'pct', 'gt', 'vh'];
    var iG = c.indexOf('gia'), iP = c.indexOf('pct'), iT = c.indexOf('gt'), iV = c.indexOf('vh'), iK = c.indexOf('kl'), iKt = c.indexOf('kl_truoc');
    tc.ma.forEach(function (x) { R[x[0]] = { ma: x[0], san: 'HOSE', gia: x[iG], pct: x[iP], gt: x[iT], vh: x[iV], trang: '', ten: '' }; dat_kl(R[x[0]], x[iK], x[iKt]); });
    NGAY = tc.asof || '';
    VN30 = tc.vn30 && tc.vn30.ma || [];
    var cho = [];
    if (lm && lm.ma) lm.ma.forEach(function (a) {
      var o = {}; lm.cot.forEach(function (k, i) { o[k] = a[i]; });
      HS.push(o.ma);
      var x = R[o.ma] || (R[o.ma] = { ma: o.ma, gia: null, pct: null, gt: null, vh: o.vh });
      x.ten = o.ten; x.trang = o.trang; x.san = o.san || x.san || 'HOSE';
      if (x.gia == null) cho.push(lay('assets/data/' + o.ma.toLowerCase() + '.json').then(function (d) {   // mã ngoài HOSE
        var b = d && d.bars; if (!b || b.length < 2) return;
        var n = b[b.length - 1], p = b[b.length - 2];
        x.gia = n[4]; x.pct = (n[4] / p[4] - 1) * 100; x.gt = n[5] ? n[5] * n[4] / 1e9 : null; dat_kl(x, n[5], p[5]);
        if (o.gia) x.vh = o.vh * n[4] / o.gia;
      }));
    });
    var co = {}; HS.forEach(function (m) { co[m] = 1; });
    NHOM = gop((dnj.nganh || []).map(function (a) { return { ten: a[0], ma: (a[4] || []).filter(function (m) { return co[m]; }) }; }).filter(function (n) { return n.ma.length; }));
    Promise.all(cho).then(function () { ve(); phat_gia(); trong_phien(); nap_rs(); });
  });

  // ---------------- Sức mạnh giá (chỉ thành viên) ----------------
  function nap_rs() {
    var q = window.ITCC_QUYEN || Promise.resolve({ tv: false });
    var p = window.ITCC_PHIEN ? window.ITCC_PHIEN().catch(function () { return null; }) : Promise.resolve(null);
    Promise.all([q, p]).then(function (x) {
      var tok = x[1] && x[1].access_token;
      if (!x[0] || !x[0].tv || !tok) return null;
      return fetch(SB + '/rest/v1/loc_co_phieu?select=asof,du_lieu&khoa=eq.tv', { headers: { apikey: SBK, Authorization: 'Bearer ' + tok }, cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : []; }).then(function (a) { return a && a[0] ? a[0].du_lieu : null; });
    }).catch(function () { return null; }).then(function (du) {
      if (!du || !du.ma || !du.cot) return;
      var i = du.cot.indexOf('rs'); if (i < 0) return;
      Object.keys(du.ma).forEach(function (m) { if (R[m]) R[m].rs = du.ma[m][i]; });
      // KL trung bình 20 phiên = KL phiên cuối / (KL phiên so TB20), chỉ khi hai nguồn cùng một phiên
      var iK = du.cot.indexOf('kl_tb20');
      if (iK >= 0 && du.asof === iso(NGAY)) Object.keys(du.ma).forEach(function (m) { var x = R[m], t = du.ma[m][iK]; if (x && t > 0 && x.kl0 > 0) { x.tb20 = x.kl0 / t; CO_TB = true; } });
      Object.keys(du.sm_them || {}).forEach(function (m) { if (R[m] && R[m].rs == null) R[m].rs = du.sm_them[m]; });   // mã ngoài tập xếp hạng, chấm trên cùng thang
      TV = true; ve();
    });
  }

  // ---------------- Khối lượng đột biến (dac-ta/bang-dien-khoi-luong.md) ----------------
  // Số cuối ngày: kl = phiên cuối, klt = phiên liền trước. kl0, klt0, gia0 giữ nguyên để so khi có số trong phiên.
  function dat_kl(x, kl, klt) { x.kl = x.kl0 = kl; x.klt = x.klt0 = klt; x.gia0 = x.gia; x.phut = 24 * 60; x.kl_ngay = ''; }
  // Trước 13:00 (giờ của số liệu, không phải giờ máy người xem): quá 50% cả phiên trước; từ 13:00: quá 100%.
  function kl_manh(x) { return x.kl > 0 && x.klt > 0 && x.kl > x.klt * (x.phut < 780 ? 0.5 : 1); }
  function phut_vn(iso_) { var v = new Date(new Date(iso_).getTime() + 7 * 36e5); return v.getUTCHours() * 60 + v.getUTCMinutes(); }
  function chu_kl(x) {
    return 'Khối lượng đột biến: ' + (x.kl >= 1e6 ? fmt(x.kl / 1e6, 1) + ' triệu' : fmt(x.kl / 1e3, 0) + ' nghìn') + ' cp phiên ' + (x.kl_ngay || NGAY).slice(0, 5) +
      ', bằng ' + fmt(x.kl / x.klt * 100, 0) + '% cả phiên trước';
  }

  // ---------------- Khối lượng so TB 20 phiên, dự kiến cuối phiên (dac-ta/bang-dien-khoi-luong.md mục 8; chỉ thành viên) ----------------
  // Trong phiên (số trước 15:00): KL dự kiến cuối phiên = KL lũy kế × hệ số dự kiến của toàn thị trường (gói trong phiên, tính cho VN-Index),
  // chỉ từ 10:00 và khi hệ số cùng thời điểm với giá (lệch ≤ 20 phút). Ngoài giờ: KL thật của phiên. Trả về { r: số lần so TB20, dk: là ước tính }.
  var HS_DK = null, CO_TB = false, COT_KL = false;
  try { COT_KL = localStorage.getItem('itcc_bd_cot') === 'kl'; } catch (e) { }
  function kl_tb(x) {
    if (!(x.tb20 > 0) || !(x.kl > 0)) return null;
    if (x.phut >= 900) return { r: x.kl / x.tb20, dk: false };
    if (x.phut < 600 || !HS_DK || !(HS_DK.he_so >= 1) || Math.abs(HS_DK.phut - x.phut) > 20) return null;
    return { r: x.kl * HS_DK.he_so / x.tb20, dk: true };
  }
  function chu_tb(x, t) {
    return t.dk ? 'KL dự kiến cuối phiên khoảng ' + fmt(t.r, 1) + ' lần trung bình 20 phiên (ước tính theo nhịp khớp toàn thị trường)'
      : 'KL phiên ' + (x.kl_ngay || NGAY).slice(0, 5) + ' bằng ' + fmt(t.r, 1) + ' lần trung bình 20 phiên';
  }

  // ---------------- Vẽ ----------------
  function mau(x) {
    if (x.pct == null || !isFinite(x.pct)) return '';
    var b = BIEN[x.san] || 7, v = x.pct;
    if (v >= b - 0.4) return 'm-tr';
    if (v <= -(b - 0.4)) return 'm-sa';
    if (v >= 2) return 'm-t2';
    if (v > 0) return 'm-t1';
    if (v === 0) return 'm-tc';
    if (v > -2) return 'm-g1';
    return 'm-g2';
  }
  function pct_nhom(ds) {
    var s = 0, w = 0, n = 0, t = 0;
    ds.forEach(function (x) { if (x.pct == null || !isFinite(x.pct)) return; n++; t += x.pct; if (x.vh > 0) { s += x.pct * x.vh; w += x.vh; } });
    return w ? s / w : n ? t / n : null;
  }
  function sm_nhom(ds) {
    var a = ds.filter(function (x) { return x.rs != null; });
    return a.length ? Math.round(a.reduce(function (s, x) { return s + x.rs; }, 0) / a.length) : null;
  }
  function hang(ma) { return R[ma] || { ma: ma, gia: null, pct: null, gt: null }; }
  function sx(ds) { return ds.slice().sort(function (a, b) { var x = a.pct, y = b.pct; if (x == null) return 1; if (y == null) return -1; return y - x; }); }
  function the(ten, mas, id, goc) {
    var ds = sx(mas.map(hang)), p = pct_nhom(ds), sm = sm_nhom(ds);
    return '<article class="bd-the" data-id="' + esc(id) + '"><h2><span title="' + esc(goc || ten) + '">' + esc(ten) + '</span><span class="bd-so-nh"><span class="bd-vong' + (sm == null ? '' : sm >= 70 ? ' cao' : sm <= 30 ? ' thap' : '') + '" title="Sức mạnh nhóm: trung bình SM các mã có xếp hạng">' + (sm == null ? '—' : sm) + '</span><b class="' + lopSo(p) + '">' + pct(p) + '</b></span></h2>' +
      '<div class="bd-cuon"><table class="bd-bang" aria-label="' + esc(ten) + '"><thead><tr><th scope="col">Mã</th>' + (TV ? '<th scope="col" class="c-sm" title="Sức mạnh giá 0–100: xếp hạng lợi suất 3–12 tháng">SM</th>' : '') + '<th scope="col" title="Nghìn đồng">Giá</th><th scope="col">+/-</th>' + (COT_KL && CO_TB ? '<th scope="col" title="Khối lượng so với trung bình 20 phiên (lần). Có dấu ~ là ước tính cuối phiên, hiện từ 10:00">×TB20</th>' : '<th scope="col" title="Giá trị giao dịch, tỷ đồng">GT tỷ</th>') + '</tr></thead><tbody>' +
      ds.map(function (x) {
        var k = kl_manh(x) ? chu_kl(x) : '', tb = CO_TB ? kl_tb(x) : null;
        var ma = x.trang ? '<a href="' + esc(x.trang) + '" aria-haspopup="dialog" title="' + esc((x.ten || x.ma) + (k ? ' · ' + k : '') + (tb ? ' · ' + chu_tb(x, tb) : '')) + '">' + esc(x.ma) + '</a>' : esc(x.ma);
        return '<tr class="' + mau(x) + (k ? ' kl' : '') + '"><td' + (k ? ' class="kl" title="' + esc(k) + '"' : '') + '>' + ma + (k ? '<span class="bd-an"> khối lượng đột biến</span>' : '') + '</td>' + (TV ? '<td class="c-sm">' + (x.rs == null ? '—' : x.rs) + '</td>' : '') + '<td>' + (x.gia ? fmt(x.gia / 1000, 2) : '—') + '</td><td>' + pct(x.pct) + '</td><td' + (COT_KL && CO_TB && tb ? ' title="' + esc(chu_tb(x, tb)) + '"' : '') + '>' + (COT_KL && CO_TB ? (tb ? (tb.dk ? '~' : '') + fmt(tb.r, 1) : '—') : (x.gt == null ? '—' : fmt(x.gt, x.gt < 10 ? 1 : 0))) + '</td></tr>';
      }).join('') + '</tbody></table></div></article>';
  }
  function ds_theo_doi() {
    var td = TD(); if (!td || !td.dang_nhap || !td.so || !td.so()) return [];
    var a = Object.keys(R).filter(function (m) { return td.co(m); });
    return a;
  }
  function ve() {
    var dm = ds_theo_doi();
    var the_all = [];
    if (dm.length) the_all.push({ id: 'dm', ten: '★ Danh mục theo dõi', ma: dm, ghim: 1 });
    if (VN30.length) the_all.push({ id: 'vn30', ten: 'VN30', ma: VN30, ghim: 1 });
    var ng = NHOM.map(function (n) { return { id: n.ten, ten: n.ten, goc: n.goc, ma: n.ma, p: pct_nhom(n.ma.map(hang)) }; })
      .sort(function (a, b) {
        var x = DAU.indexOf(a.ten), y = DAU.indexOf(b.ten);
        if (x >= 0 || y >= 0) return (x < 0 ? DAU.length : x) - (y < 0 ? DAU.length : y);
        if (a.p == null) return 1; if (b.p == null) return -1; return b.p - a.p;
      });
    the_all = the_all.concat(ng);
    if (chon && !the_all.some(function (t) { return t.id === chon; })) chon = '';
    var sel = '<label>Nhóm <select aria-label="Chọn nhóm"><option value="">Tất cả</option>' +
      the_all.map(function (t) { return '<option value="' + esc(t.id) + '"' + (t.id === chon ? ' selected' : '') + '>' + esc(t.ten) + '</option>'; }).join('') + '</select></label>';
    var cg = '<div class="bd-cg" aria-label="Chú giải màu"><span><i class="m-tr"></i>Trần</span><span><i class="m-t2"></i>≥ +2%</span><span><i class="m-t1"></i>Tăng</span><span><i class="m-tc"></i>Tham chiếu</span><span><i class="m-g1"></i>Giảm</span><span><i class="m-g2"></i>≤ −2%</span><span><i class="m-sa"></i>Sàn</span><span><b>Hàng in đậm:</b>KL đột biến</span>' + (COT_KL && CO_TB ? '<span><b>×TB20:</b>KL so trung bình 20 phiên, dấu ~ là ước tính cuối phiên</span>' : '') + '</div>';
    var cot = CO_TB ? '<label>Cột cuối <select data-cot aria-label="Chọn cột cuối của bảng"><option value="gt">GT tỷ</option><option value="kl"' + (COT_KL ? ' selected' : '') + '>KL so TB20</option></select></label>' : '';
    var hien = chon ? the_all.filter(function (t) { return t.id === chon; }) : the_all;
    goc.className = TV ? '' : 'bd-khach';
    cc.innerHTML = sel + cot + cg;
    goc.innerHTML = '<div class="bd-luoi' + (chon ? '' : ' bd-tat') + '">' + hien.map(function (t) { return the(t.ten, t.ma, t.id, t.goc); }).join('') + '</div>';
    var oc = cc.querySelector('select[data-cot]');
    var thC = goc.querySelector('.bd-bang thead th:last-child');   // màn hẹp bảng ẩn cột cuối: ẩn luôn ô chọn cột
    if (oc && thC && getComputedStyle(thC).display === 'none') oc.parentNode.hidden = true;
    if (oc) oc.addEventListener('change', function (e) { COT_KL = e.target.value === 'kl'; try { localStorage.setItem('itcc_bd_cot', COT_KL ? 'kl' : 'gt'); } catch (x) { } ve(); var m = cc.querySelector('select[data-cot]'); if (m) m.focus(); });
    cc.querySelector('select').addEventListener('change', function (e) {
      chon = e.target.value; try { sessionStorage.setItem('itcc_bd_nhom', chon); } catch (x) { } ve();
    });
    ngay();
  }
  function ngay() {
    cc.parentNode.classList.remove('bd-cho');   // hết giữ chỗ (build/cophieu_block.html)
    var e = document.getElementById('bd-ngay'); if (!e) return;
    e.textContent = TP && trong_gio() ? 'Trong phiên, cập nhật ' + TP + (TV ? ' (5 phút/lần)' : '') : '';   // ngoài giờ không ghi (Hưng 30/12/2026)
  }
  document.addEventListener('itcc-theo-doi', function () { if (HS.length || NGAY) ve(); });
  // ---------------- Bấm mã: hộp biểu đồ (dac-ta/bang-dien-popup-bieu-do.md) ----------------
  // Thẻ vẫn là <a href>: Ctrl/Shift/Alt + bấm, bấm giữa, chuột phải sang trang hồ sơ như cũ. Hộp (assets/hop-bieu-do.js) và thư viện biểu đồ
  // chỉ nạp khi bấm lần đầu, qua assets/hop-ma.js (file bắt bấm dùng chung; không có nó thì link chạy như cũ).
  function ma_cua_the(t) { return [].map.call(t.querySelectorAll('.bd-bang a[href]'), function (x) { return x.textContent; }); }
  goc.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.bd-bang a[href]');
    if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !window.HTMLDialogElement || !window.ITCC_HOP_MA) return;
    var t = a.closest('.bd-the'); if (!t) return;
    e.preventDefault();
    var id = t.getAttribute('data-id'), ds = ma_cua_the(t), ten = t.querySelector('h2 span');
    window.ITCC_HOP_MA.nap().then(function (H) {
      H.mo({ ds: ds, i: Math.max(0, ds.indexOf(a.textContent)), nhom: ten ? ten.textContent : '',
        thong: function (m) { var x = R[m] || {}; return { ten: x.ten, trang: x.trang, gia: x.gia, pct: x.pct }; },
        tra: function (m) {   // bảng có thể đã vẽ lại (giá 5 phút/lần): tìm lại mã trong đúng thẻ, không có thì ở thẻ khác
          var the_ = [].filter.call(goc.querySelectorAll('.bd-the'), function (x) { return x.getAttribute('data-id') === id; })[0];
          var tim = function (g) { return g ? [].filter.call(g.querySelectorAll('.bd-bang a[href]'), function (x) { return x.textContent === m; })[0] : null; };
          return tim(the_) || tim(goc);
        } });
    }, function () { location.href = a.href; });
  });
  // Giá cho khối Sắp chốt cổ tức (co-tuc.js); gọi lại sau mỗi lần giá trong phiên đổi
  function phat_gia() {
    var g = {}; HS.forEach(function (m) { var x = R[m]; g[m] = { gia: x.gia, ten: x.ten, trang: x.trang }; });
    window.ITCC_GIA_CP = g;
    try { document.dispatchEvent(new CustomEvent('itcc-gia-cp')); } catch (e) { }
  }

  // ---------------- Giá trong phiên (Supabase) ----------------
  function gio_vn() { var v = new Date(Date.now() + 7 * 36e5); return { thu: v.getUTCDay(), ph: v.getUTCHours() * 60 + v.getUTCMinutes() }; }
  function trong_gio() { var g = gio_vn(); return g.thu > 0 && g.thu < 6 && g.ph >= 540 && g.ph <= 915; }
  // Trong giờ: 5 phút/lần. Ngoài giờ: đọc một lần khi mở trang, nhận giá đóng cửa trên Supabase nếu phiên mới hơn bản cuối ngày.
  var lan_dau = true, hen_id = 0;
  function trong_phien() {
    if (document.hidden || (!lan_dau && !trong_gio())) return hen();
    lan_dau = false;
    var p = window.ITCC_PHIEN ? window.ITCC_PHIEN().catch(function () { return null; }) : Promise.resolve(null);
    p.then(function (ph) {
      var tok = ph && ph.access_token;
      function doc(bang) {
        var h = { apikey: SBK }; if (tok) h.Authorization = 'Bearer ' + tok;
        return fetch(SB + '/rest/v1/' + bang + '?select=ma,phien,tham_chieu,gia,pct,kl,gt,cap_nhat', { headers: h, cache: 'no-store' })
          .then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; });
      }
      // hệ số dự kiến cuối phiên của toàn thị trường nằm trong gói trong phiên của thành viên (chỉ lấy đúng phần đó)
      var hs = !tok ? Promise.resolve(null) : fetch(SB + '/rest/v1/trang_chu_goi?select=cap_nhat,du_kien:du_lieu->du_kien&khoa=eq.song', { headers: { apikey: SBK, Authorization: 'Bearer ' + tok }, cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : []; }).then(function (g) { g = g && g[0]; HS_DK = g && g.du_kien && g.du_kien.he_so > 0 && g.cap_nhat ? { he_so: +g.du_kien.he_so, phut: phut_vn(g.cap_nhat) } : null; }).catch(function () { HS_DK = null; });
      return Promise.all([(tok ? doc('gia_hien_tai') : Promise.resolve([])).then(function (a) { return a && a.length ? a : doc('gia_khach'); }), hs]).then(function (x) { return x[0]; });
    }).then(function (a) {
      if (!a || !a.length) return;
      var moi = '', ph = '', mocEod = iso(NGAY), doi = false;
      // Số cuối ngày trên web có đúng là phiên liền trước không: giá tham chiếu hôm nay phải bằng giá đóng cửa đó ở đa số mã
      var so = a.filter(function (x) { return x.phien > mocEod && x.tham_chieu && R[x.ma] && R[x.ma].gia0; });
      var lien_truoc = so.filter(function (x) { return +x.tham_chieu === R[x.ma].gia0; }).length * 2 > so.length;
      a.forEach(function (x) {
        if (x.phien && mocEod && (x.phien < mocEod || (x.phien === mocEod && !trong_gio()))) return;
        var o = R[x.ma]; if (!o || !x.gia) return;
        if (o.vh && o.gia) o.vh = o.vh * x.gia / o.gia;
        o.gia = +x.gia; o.pct = x.pct == null ? null : +x.pct; o.gt = x.gt == null ? o.gt : +x.gt; doi = true;
        o.kl = +x.kl; o.klt = x.phien > mocEod ? (lien_truoc ? o.kl0 : null) : o.klt0; o.phut = phut_vn(x.cap_nhat); o.kl_ngay = dmy(x.phien);
        if (x.cap_nhat > moi) moi = x.cap_nhat; if (x.phien > ph) ph = x.phien;
      });
      if (!doi || !moi) return;
      var t = new Date(moi); TP = isNaN(t) ? '' : ('0' + t.getHours()).slice(-2) + ':' + ('0' + t.getMinutes()).slice(-2) + ' ' + ('0' + t.getDate()).slice(-2) + '/' + ('0' + (t.getMonth() + 1)).slice(-2);
      if (ph) PH = dmy(ph);
      ve(); phat_gia();
    }).then(hen, hen);
  }
  function hen() { clearTimeout(hen_id); if (trong_gio()) hen_id = setTimeout(trong_phien, 5 * 60 * 1000); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && trong_gio()) trong_phien(); });
})();
