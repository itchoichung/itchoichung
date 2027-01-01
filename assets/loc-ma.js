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
    '.bd-cc label{white-space:nowrap;display:inline-flex;align-items:center;gap:8px;font-size:var(--co-14,14px);font-weight:600;color:var(--chu-3,#333333)}' +
    '.bd-cc select{min-height:34px;padding:0 10px;border:1px solid var(--xam,#D4D4D4);border-radius:10px;font:inherit;font-size:var(--co-14,14px);background:var(--trang,#FFFFFF);color:var(--chu,#111111);max-width:180px}' +
    '.bd-cg{display:flex;flex-wrap:wrap;gap:6px;font-size:var(--co-12,12px);color:var(--chu-phu,#555555);align-items:center}' +
    '.bd-cg span{display:inline-flex;align-items:center;gap:4px}.bd-cg i{display:inline-block;width:12px;height:12px;border-radius:3px}' +
    // Xem tất cả: thẻ giữ bề rộng chuẩn (xep_bang đo theo bảng rộng nhất), cả bảng điện cuộn ngang chung một thanh; thanh này bám đáy màn hình
    '.bd-truot{overflow-x:auto;scrollbar-width:none;overscroll-behavior-x:contain;padding:0 4px 4px 0;margin-right:-4px}.bd-truot::-webkit-scrollbar{display:none}' +
    '.bd-truot:focus-visible{outline:2px solid var(--chu,#111111);outline-offset:2px}' +
    '.bd-thanh{position:sticky;bottom:var(--tb-day,0px);z-index:3;overflow-x:auto;overflow-y:hidden;scrollbar-width:auto;background:var(--nen,#F4F4F4)}.bd-thanh i{display:block;height:1px}' +
    '.bd-luoi,.bd-cot{display:flex;align-items:flex-start;gap:12px}.bd-cot{flex-direction:column}#bd-ngay:empty{display:none}' +
    '.bd-the,.bd-o1{background:var(--trang,#FFFFFF);border:1px solid var(--vien,#E5E5E5);border-radius:8px;box-shadow:1px 1px 0 var(--ben,#C2CAD7),2px 2px 0 var(--ben,#C2CAD7),3px 3px 0 var(--ben,#C2CAD7)}' +   // khối nổi 2,5D
    '.bd-the{width:var(--bd-rong,218px);box-sizing:border-box;padding:5px 4px 3px}' +
    // Xem một nhóm: lưới biểu đồ vuông
    '.bd-nh{display:flex;align-items:center;flex-wrap:wrap;gap:4px 10px;margin:0 0 8px;font-size:var(--co-12,12px);color:var(--chu-phu,#555555)}.bd-nh h2{margin:0;font-size:var(--co-15,15px);font-weight:700;color:var(--chu,#111111)}.bd-nh b{font-size:var(--co-15,15px);font-variant-numeric:tabular-nums}' +
    '.bd-vuong{display:grid;gap:12px;grid-auto-flow:dense;padding:0 3px 3px 0}' +
    '.bd-o1{display:flex;flex-direction:column;min-width:0;aspect-ratio:1;box-sizing:border-box;overflow:hidden;color:var(--chu,#111111);text-decoration:none;font-variant-numeric:tabular-nums;transition:transform .12s ease-out,box-shadow .12s ease-out}.bd-o1.to{grid-column:span 2;grid-row:span 2}' +
    '.bd-o1:focus-visible{outline:2px solid var(--chu,#111111);outline-offset:2px}' +
    '@media (hover:hover){a.bd-o1:hover{transform:translate(-1px,-1px);box-shadow:1px 1px 0 var(--ben,#C2CAD7),2px 2px 0 var(--ben,#C2CAD7),3px 3px 0 var(--ben,#C2CAD7),4px 4px 0 var(--ben,#C2CAD7)}}a.bd-o1:active{transform:translate(3px,3px);box-shadow:none}' +
    '@media (prefers-reduced-motion:reduce){.bd-o1{transition:none}a.bd-o1:hover:not(:active){transform:none}}' +
    '.bd-o1d{display:flex;align-items:baseline;gap:6px;padding:5px 8px;font-size:var(--co-13,13px);white-space:nowrap;background:var(--bn,var(--nen-2,#F7F7F7));color:var(--bc,inherit)}.bd-o1d strong{font-weight:800;margin-right:auto}' +
    '.bd-o1p{display:flex;justify-content:space-between;gap:6px;padding:3px 8px 0;font-size:var(--co-12,12px);color:var(--chu-phu,#555555);white-space:nowrap}.bd-o1p .kl{font-weight:600;color:var(--chu,#111111)}' +
    '.bd-o1v{position:relative;flex:1 1 0;min-height:0}.bd-o1v canvas{position:absolute;inset:0;width:100%;height:100%}.bd-o1v em{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:var(--co-12,12px);color:var(--chu-phu,#555555)}' +
    '.bd-the h2{margin:0;display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:var(--co-12,12px)!important;font-weight:800;padding:0 3px}' +
    '.bd-the h2>span:first-child{min-width:0;line-height:1.25;text-wrap:balance}' +
    '.bd-the h2 b{font-variant-numeric:tabular-nums;white-space:nowrap}' +
    '.bd-so-nh{display:inline-flex;align-items:center;gap:5px;flex:none}' +
    '.bd-vong{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:17px;padding:0 4px;box-sizing:border-box;border-radius:9px;font-weight:700;font-size:var(--co-12,12px);font-variant-numeric:tabular-nums;background:var(--nen,#F4F4F4);color:var(--chu-3,#333333)}' +
    '.bd-vong.cao{background:#BBF7D0;color:#14532D}.bd-vong.thap{background:#FECACA;color:#7F1D1D}' +
    '.bd-bang{width:100%;border-collapse:separate;border-spacing:0 1px;font-size:var(--co-12,12px);line-height:1.35;font-variant-numeric:tabular-nums;margin-top:2px}' +
    '.bd-bang th{font-size:var(--co-12,12px);font-weight:600;color:var(--chu-phu,#555555);text-align:right;padding:1px 3px;border-bottom:1px solid var(--vien,#E5E5E5);white-space:nowrap}' +
    '.bd-bang th:first-child,.bd-bang td:first-child{text-align:left}' +
    '.bd-bang td{padding:1px 3px;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;background:var(--bn,var(--nen-2,#F7F7F7));color:var(--bc,var(--chu,#111111))}' +
    '.bd-bang td:first-child{border-radius:3px 0 0 3px;font-weight:400}.bd-bang td:last-child{border-radius:0 3px 3px 0}' +
    '.bd-bang td a{color:inherit;text-decoration:none}.bd-bang td a:hover{text-decoration:underline}.bd-bang td a:focus-visible{outline:2px solid currentColor;outline-offset:1px}' +
    '.bd-khach .bd-vong{display:none}' +
    // Màu bảng điện: trần, tăng ≥ 2%, tăng, tham chiếu, giảm, giảm ≤ −2%, sàn
    // --bn nền, --bc chữ: dùng chung cho dòng bảng, chú giải và đầu ô biểu đồ
    '.m-tr{--bn:#D8B4FE;--bc:#3B0764}.m-t2{--bn:#4ADE80;--bc:#052E16}.m-t1{--bn:#BBF7D0;--bc:#14532D}.m-tc{--bn:#FDE68A;--bc:#713F12}.m-g1{--bn:#FECACA;--bc:#7F1D1D}.m-g2{--bn:#F87171;--bc:#450A0A}.m-sa{--bn:#67E8F9;--bc:#083344}' +
    '.bd-cg i{background:var(--bn)}' +
    // Khối lượng đột biến: mã in semibold, mã thường nét thường (Hưng 23/12/2026: không dùng nền hay ký hiệu; 01/01/2027: hạ từ 700 xuống 600)
    '.bd-bang tr.kl td{color:#000000;font-weight:600}.bd-cg b{font-weight:600;color:var(--chu,#111111)}' +
    '.bd-an{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}' +
    '.bd-tang{color:#15803D}.bd-giam{color:#B91C1C}.bd-dung{color:#A16207}' +
    ':root[data-theme="dark"] .m-tr{--bn:#6B21A8;--bc:#F3E8FF}' +
    ':root[data-theme="dark"] .m-t2{--bn:#15803D;--bc:#F0FDF4}' +
    ':root[data-theme="dark"] .m-t1{--bn:#14532D;--bc:#DCFCE7}' +
    ':root[data-theme="dark"] .m-tc{--bn:#713F12;--bc:#FEF3C7}' +
    ':root[data-theme="dark"] .m-g1{--bn:#7F1D1D;--bc:#FEE2E2}' +
    ':root[data-theme="dark"] .m-g2{--bn:#B91C1C;--bc:#FFFFFF}' +
    ':root[data-theme="dark"] .m-sa{--bn:#155E75;--bc:#CFFAFE}' +
    ':root[data-theme="dark"] .bd-bang tr.kl td{color:#FFFFFF}' +
    ':root[data-theme="dark"] .bd-tang{color:#4ADE80}:root[data-theme="dark"] .bd-giam{color:#F87171}:root[data-theme="dark"] .bd-dung{color:#FCD34D}' +
    ':root[data-theme="dark"] .bd-vong.cao{background:#14532D;color:#DCFCE7}:root[data-theme="dark"] .bd-vong.thap{background:#7F1D1D;color:#FEE2E2}' +
    '.bd-chu{margin:4px 0 0;font-size:var(--co-13,13px);color:var(--chu-phu,#555555);line-height:1.6}' +
    // Màn rất rộng: thang cỡ chữ chung tăng 2 bậc, lùi 1 bậc để thấy được nhiều cột
    '@media (min-width:1800px){.bd-bang,.bd-the h2,.bd-bang th,.bd-vong{font-size:var(--co-11,11px)!important}}' +
    '@media (max-width:600px){.bd-cc{flex-basis:100%}.bd-cg{margin-left:0}.bd-cc select{min-height:40px;max-width:none;flex:1 1 auto;min-width:0;width:100%}.bd-cc label{flex:1 1 100%;min-width:0;box-sizing:border-box}' +
    '.bd-bang td{padding:4px 3px}.bd-vuong{gap:10px}.bd-o1d{padding:5px 6px;gap:4px}.bd-o1p{padding:3px 6px 0}}' +
    '@media (max-width:360px){.bd-o1d{font-size:var(--co-12,12px);letter-spacing:-.02em;gap:3px;padding:5px 4px}}' +
    // In: không có cuộn ngang, thẻ tự xuống hàng theo khổ giấy
    '@media print{.bd-truot{overflow:visible}.bd-thanh{display:none}.bd-luoi{width:auto!important;flex-wrap:wrap}.bd-cot{display:contents}.bd-the,.bd-o1{break-inside:avoid;box-shadow:none}.bd-vuong{grid-template-columns:repeat(3,minmax(0,1fr))!important}.bd-o1.to{grid-column:auto;grid-row:auto}}';   // dòng cao đủ chạm (24px)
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
      '<table class="bd-bang" aria-label="' + esc(ten) + '"><thead><tr><th scope="col">Mã</th>' + (TV ? '<th scope="col" class="c-sm" title="Sức mạnh giá 0–100: xếp hạng lợi suất 3–12 tháng">SM</th>' : '') + '<th scope="col" title="Nghìn đồng">Giá</th><th scope="col">+/-</th>' + (COT_KL && CO_TB ? '<th scope="col" title="Khối lượng so với trung bình 20 phiên (lần). Có dấu ~ là ước tính cuối phiên, hiện từ 10:00">×TB20</th>' : '<th scope="col" title="Giá trị giao dịch, tỷ đồng">GT tỷ</th>') + '</tr></thead><tbody>' +
      ds.map(function (x) {
        var k = kl_manh(x) ? chu_kl(x) : '', tb = CO_TB ? kl_tb(x) : null;
        var ma = x.trang ? '<a href="' + esc(x.trang) + '" data-ma="' + esc(x.ma) + '" aria-haspopup="dialog" title="' + esc((x.ten || x.ma) + (k ? ' · ' + k : '') + (tb ? ' · ' + chu_tb(x, tb) : '')) + '">' + esc(x.ma) + '</a>' : esc(x.ma);
        return '<tr class="' + mau(x) + (k ? ' kl' : '') + '"><td' + (k ? ' class="kl" title="' + esc(k) + '"' : '') + '>' + ma + (k ? '<span class="bd-an"> khối lượng đột biến</span>' : '') + '</td>' + (TV ? '<td class="c-sm">' + (x.rs == null ? '—' : x.rs) + '</td>' : '') + '<td>' + (x.gia ? fmt(x.gia / 1000, 2) : '—') + '</td><td>' + pct(x.pct) + '</td><td' + (COT_KL && CO_TB && tb ? ' title="' + esc(chu_tb(x, tb)) + '"' : '') + '>' + (COT_KL && CO_TB ? (tb ? (tb.dk ? '~' : '') + fmt(tb.r, 1) : '—') : (x.gt == null ? '—' : fmt(x.gt, x.gt < 10 ? 1 : 0))) + '</td></tr>';
      }).join('') + '</tbody></table></article>';
  }
  // Xem tất cả: mọi thẻ rộng bằng thẻ cần rộng nhất để hiện hết số. Số cột phủ kín bề ngang; phần dư thì cuộn ngang cả bảng.
  var CUON = 0, THE = [];   // THE: các thẻ theo đúng thứ tự nhóm
  function xep_bang() {
    var tr = goc.querySelector('.bd-truot'); if (!tr) return;
    var l = tr.firstChild, th = tr.nextSibling, w = 0, bg = [].slice.call(l.querySelectorAll('.bd-bang'));
    bg.forEach(function (b) { b.style.width = 'max-content'; });
    bg.forEach(function (b) { w = Math.max(w, b.getBoundingClientRect().width); });
    bg.forEach(function (b) { b.style.width = ''; });
    w = Math.ceil(w) + 12;
    l.style.setProperty('--bd-rong', w + 'px');
    // xếp lần lượt từng thẻ vào cột đang ngắn nhất: giữ thứ tự nhóm từ trái sang, không để trống cột nào
    var n = Math.min(THE.length, Math.max(1, Math.ceil((tr.clientWidth - 4 + 12) / (w + 12) - 0.05)));
    var cao = THE.map(function (a) { return a.offsetHeight; }), cot = [];
    for (var i = 0; i < n; i++) { var d = document.createElement('div'); d.className = 'bd-cot'; cot.push({ d: d, h: 0 }); }
    THE.forEach(function (a, k) { var c = cot.reduce(function (x, y) { return y.h < x.h - 1 ? y : x; }); c.d.appendChild(a); c.h += cao[k] + 12; });
    l.textContent = ''; cot.forEach(function (c) { l.appendChild(c.d); });
    l.style.width = n * w + (n - 1) * 12 + 'px';
    th.firstChild.style.width = tr.scrollWidth + 'px';
    th.hidden = tr.scrollWidth <= tr.clientWidth + 1;
    tr.scrollLeft = CUON; th.scrollLeft = CUON;
  }
  function gan_cuon() {
    var tr = goc.querySelector('.bd-truot'), th = tr.nextSibling;
    tr.addEventListener('scroll', function () { CUON = tr.scrollLeft; if (Math.abs(th.scrollLeft - CUON) > 1) th.scrollLeft = CUON; }, { passive: true });
    th.addEventListener('scroll', function () { if (Math.abs(tr.scrollLeft - th.scrollLeft) > 1) tr.scrollLeft = th.scrollLeft; }, { passive: true });
  }

  // ---------------- Xem một nhóm: lưới biểu đồ vuông ----------------
  var SO_NEN = 60, NEN = {}, mat = null;   // NEN: mã → nến ngày [ngày, mở, cao, thấp, đóng, KL]; null = không có file
  function o_bd(x) {
    var k = kl_manh(x) ? chu_kl(x) : '', tb = CO_TB ? kl_tb(x) : null, kt = COT_KL && CO_TB;
    var cuoi = kt ? 'KL ' + (tb ? (tb.dk ? '~' : '') + fmt(tb.r, 1) + '×TB20' : '—') : 'GT ' + (x.gt == null ? '—' : fmt(x.gt, x.gt < 10 ? 1 : 0) + ' tỷ');
    var trong = '<span class="bd-o1d"><strong>' + esc(x.ma) + '</strong><span>' + (x.gia ? fmt(x.gia / 1000, 2) : '—') + '</span><span>' + pct(x.pct) + '</span></span>' +
      '<span class="bd-o1p">' + (TV ? '<span title="Sức mạnh giá 0–100">SM ' + (x.rs == null ? '—' : x.rs) + '</span>' : '') + '<span' + (k ? ' class="kl"' : '') + '>' + cuoi + (k ? '<span class="bd-an"> khối lượng đột biến</span>' : '') + '</span></span>' +
      '<span class="bd-o1v"><canvas aria-hidden="true"></canvas></span>';
    var tt = esc((x.ten || x.ma) + (k ? ' · ' + k : '') + (tb ? ' · ' + chu_tb(x, tb) : ''));
    return x.trang ? '<a class="bd-o1 ' + mau(x) + '" href="' + esc(x.trang) + '" data-ma="' + esc(x.ma) + '" aria-haspopup="dialog" title="' + tt + '">' + trong + '</a>'
      : '<div class="bd-o1 ' + mau(x) + '" data-ma="' + esc(x.ma) + '" title="' + tt + '">' + trong + '</div>';
  }
  function luoi_vuong(t) {
    var ds = sx(t.ma.map(hang)), p = pct_nhom(ds), sm = sm_nhom(ds);
    return '<section class="bd-nhom" data-id="' + esc(t.id) + '"><div class="bd-nh"><h2>' + esc(t.ten) + '</h2><b class="' + lopSo(p) + '">' + pct(p) + '</b>' +
      (sm == null ? '' : '<span class="bd-vong' + (sm >= 70 ? ' cao' : sm <= 30 ? ' thap' : '') + '" title="Sức mạnh nhóm: trung bình SM các mã có xếp hạng">SM ' + sm + '</span>') +
      '<span>' + ds.length + ' mã · giá nghìn đồng · nến ngày ' + SO_NEN + ' phiên, đường cam MA20</span></div><div class="bd-vuong">' + ds.map(o_bd).join('') + '</div></section>';
  }
  // Chọn số cột sao cho lưới gần kín màn hình và không hở ô ở hàng cuối: chỗ hở chia hết cho 3 thì cho vài ô đầu to gấp đôi (mỗi ô to lấp 3 chỗ).
  function chia_luoi(n, W, H, g) {
    var nho = W < 700 ? 140 : 190, tot = null;
    for (var c = 1; c <= n; c++) {
      var s = (W - g * (c - 1)) / c; if (s < nho && c > 1) break;
      for (var r = Math.ceil(n / c), m = r + 3; r <= m; r++) {
        var k = (c * r - n) / 3; if (k % 1 || k * 2 > c || k > n || (k && r < 2)) continue;
        var h = r * s + (r - 1) * g, d = Math.abs(h - H) / H * (h < H ? 1.5 : 1) + k * 0.05;
        if (!tot || d < tot.d) tot = { c: c, k: k, d: d };
      }
    }
    return tot || { c: Math.max(1, Math.min(n, Math.floor((W + g) / (nho + g)))), k: 0 };
  }
  function xep_vuong() {
    var l = goc.querySelector('.bd-vuong'); if (!l) return;
    l.style.maxWidth = '';
    var g = parseFloat(getComputedStyle(l).columnGap) || 12, H = Math.max(360, window.innerHeight - (l.getBoundingClientRect().top + window.pageYOffset) - 16);
    var x = chia_luoi(l.children.length, l.clientWidth - 3, H, g);
    l.style.gridTemplateColumns = 'repeat(' + x.c + ',minmax(0,1fr))';
    if (l.children.length <= 2) l.style.maxWidth = x.c * Math.max(H, 360) + 'px';   // một, hai mã (Danh mục): không phóng quá chiều cao màn hình
    [].forEach.call(l.children, function (o, i) { o.classList.toggle('to', i < x.k); });
    if (mat) mat.disconnect();
    mat = new IntersectionObserver(function (a) { a.forEach(function (e) { if (e.isIntersecting) { mat.unobserve(e.target); nap_nen(e.target); } }); }, { rootMargin: '300px' });
    [].forEach.call(l.children, function (o) { var m = o.getAttribute('data-ma'); if (NEN[m] && NEN[m].length) ve_nen(o); else mat.observe(o); });
  }
  var cho_nen = {}, PHIEN = '';
  function nap_nen(o) {
    var m = o.getAttribute('data-ma');
    if (!(R[m] && R[m].trang)) return ve_nen(o);   // mã chưa có hồ sơ thì không có file nến
    (cho_nen[m] || (cho_nen[m] = lay('assets/data/' + m.toLowerCase() + '.json').then(function (d) { NEN[m] = d && d.bars && d.bars.length > 1 ? d.bars : null; if (!NEN[m]) delete cho_nen[m]; }))).then(function () { if (o.isConnected) ve_nen(o); });
  }
  function ve_nen(o) {
    var m = o.getAttribute('data-ma'), v = o.querySelector('.bd-o1v'), cv = v.querySelector('canvas'), b = NEN[m], x = R[m] || {}, e = v.querySelector('em');
    if (!b) { if (!e) v.insertAdjacentHTML('beforeend', '<em>' + (x.trang ? 'Chưa tải được biểu đồ' : 'Chưa có biểu đồ') + '</em>'); return; }
    if (e) e.remove();
    var W = v.clientWidth, H = v.clientHeight, d = window.devicePixelRatio || 1; if (W < 40 || H < 40) return;
    b = b.slice(); var s = x.song, tam = false;
    if (s && s[0] > b[b.length - 1][0]) {
      // Ngày giao dịch không hưởng quyền: tham chiếu khác giá đóng cửa liền trước, quy nến cũ về cùng mặt bằng để không có khoảng rơi giả
      var k0 = s[7] && s[6] > 0 ? s[6] / b[b.length - 1][4] : 1;
      if (Math.abs(k0 - 1) > 0.004) b = b.map(function (n) { return [n[0], n[1] * k0, n[2] * k0, n[3] * k0, n[4] * k0, n[5]]; });
      b.push(s); tam = true;
    }   // nến phiên đang chạy, vẽ nhạt
    var toi = document.documentElement.getAttribute('data-theme') === 'dark', cs = getComputedStyle(o), i;
    var U = toi ? '#26D980' : '#0B7A35', D = toi ? '#FF4D5A' : '#D71920', chu = cs.getPropertyValue('--chu-phu').trim() || '#555555', ke = cs.getPropertyValue('--vien').trim() || '#E5E5E5';
    var tu = Math.max(0, b.length - SO_NEN), a = b.slice(tu), ma20 = a.map(function (_, j) { var q = tu + j; if (q < 19) return null; for (var t = 0, k = q - 19; k <= q; k++) t += b[k][4]; return t / 20; });
    var lo = Infinity, hi = -Infinity, vm = 0;
    a.forEach(function (n, j) { lo = Math.min(lo, n[3], ma20[j] || n[3]); hi = Math.max(hi, n[2], ma20[j] || n[2]); vm = Math.max(vm, n[5] || 0); });
    if (hi === lo) { hi += 1; lo -= 1; }
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    var c = cv.getContext('2d'); c.scale(d, d);
    var co = parseFloat(getComputedStyle(o.querySelector('.bd-o1p')).fontSize) || 12; c.font = co + 'px ' + cs.fontFamily; c.textBaseline = 'middle';
    // vạch giá tròn số: bước 1, 2, 2,5, 5 × 10^n
    var b0 = (hi - lo) / Math.max(2, Math.min(5, H / 60)), mu = Math.pow(10, Math.floor(Math.log10(b0))), buoc = [1, 2, 2.5, 5, 10].filter(function (k) { return k * mu >= b0; })[0] * mu;
    var le = buoc % 1000 === 0 ? 0 : buoc % 100 === 0 ? 1 : 2, moc = []; for (i = Math.ceil(lo / buoc) * buoc; i <= hi; i += buoc) moc.push(i);
    var rt = Math.max.apply(null, moc.map(function (g) { return c.measureText(fmt(g / 1000, le)).width; }).concat(18)) + 10;
    var T = 8, B = co + 6, HK = Math.round((H - T - B) * 0.18), x1 = W - rt, x0 = 6, bw = (x1 - x0) / SO_NEN, yd = H - B - HK - 6, X = function (j) { return x0 + (j + 0.5) * bw; }, Y = function (g) { return T + (hi - g) / (hi - lo) * (yd - T); };
    c.strokeStyle = ke; c.fillStyle = chu; c.lineWidth = 1;
    moc.forEach(function (g) { var y = Math.round(Y(g)) + 0.5; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); c.textAlign = 'left'; c.fillText(fmt(g / 1000, le), x1 + 5, Math.max(co / 2 + 1, y)); });
    var het = -99; c.textAlign = 'center';
    a.forEach(function (n, j) {
      if (!j || n[0].slice(0, 7) === a[j - 1][0].slice(0, 7)) return;
      var ten = 'T' + +n[0].slice(5, 7) + (n[0].slice(5, 7) === '01' ? '/' + n[0].slice(0, 4) : ''), rg = c.measureText(ten).width, xx = Math.round(X(j) - bw / 2) + 0.5;
      c.beginPath(); c.moveTo(xx, T); c.lineTo(xx, H - B); c.stroke();
      var xc = Math.min(Math.max(xx, x0 + rg / 2), W - rg / 2 - 2); if (xc - rg / 2 > het + 8) { c.fillText(ten, xc, H - B / 2); het = xc + rg / 2; }
    });
    var nr = Math.max(1, Math.min(bw - 1, bw * 0.72));
    a.forEach(function (n, j) {
      var mo = tam && j === a.length - 1 ? 0.5 : 1, px = X(j), y1 = Y(Math.max(n[1], n[4])), y2 = Y(Math.min(n[1], n[4]));
      c.fillStyle = n[4] >= n[1] ? U : D; c.globalAlpha = mo;
      c.fillRect(px - 0.5, Y(n[2]), 1, Math.max(1, Y(n[3]) - Y(n[2]))); c.fillRect(px - nr / 2, y1, nr, Math.max(1, y2 - y1));
      if (vm && n[5]) { var tr = tam && j === a.length - 1 && s[6] ? s[6] : j ? a[j - 1][4] : tu ? b[tu - 1][4] : n[1], hk = n[5] / vm * HK; c.fillStyle = n[4] < tr ? D : U; c.globalAlpha = 0.35 * mo; c.fillRect(px - nr / 2, H - B - hk, nr, hk); }
    });
    c.globalAlpha = 1; c.strokeStyle = '#FF9800'; c.lineWidth = 1.5; c.lineJoin = 'round'; c.beginPath();
    var dau = true; ma20.forEach(function (g, j) { if (g == null) return; if (dau) c.moveTo(X(j), Y(g)); else c.lineTo(X(j), Y(g)); dau = false; }); c.stroke();
  }
  function xep() { var g = goc.style.minHeight; goc.style.minHeight = goc.offsetHeight + 'px'; xep_bang(); xep_vuong(); goc.style.minHeight = g; }
  var rong = 0, hen_xep = 0;
  function khi_doi_co() { clearTimeout(hen_xep); hen_xep = setTimeout(function () { var w = goc.clientWidth; if (w !== rong) { rong = w; xep(); } }, 120); }
  if (window.ResizeObserver) new ResizeObserver(khi_doi_co).observe(goc); else window.addEventListener('resize', khi_doi_co);   // gồm cả lúc mở, thu thanh bên
  new MutationObserver(function () { [].forEach.call(goc.querySelectorAll('.bd-o1'), function (o) { if (NEN[o.getAttribute('data-ma')]) ve_nen(o); }); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(xep);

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
    var cg = '<div class="bd-cg" aria-label="Chú giải màu"><span><i class="m-tr"></i>Trần</span><span><i class="m-t2"></i>≥ +2%</span><span><i class="m-t1"></i>Tăng</span><span><i class="m-tc"></i>Tham chiếu</span><span><i class="m-g1"></i>Giảm</span><span><i class="m-g2"></i>≤ −2%</span><span><i class="m-sa"></i>Sàn</span><span><b>' + (chon ? 'Số in đậm:' : 'Hàng in đậm:') + '</b>KL đột biến</span>' + (COT_KL && CO_TB ? '<span><b>×TB20:</b>KL so trung bình 20 phiên, dấu ~ là ước tính cuối phiên</span>' : '') + '</div>';
    var cot = CO_TB ? '<label>' + (chon ? 'Hiện' : 'Cột cuối') + ' <select data-cot aria-label="' + (chon ? 'Chọn số hiện trên ô biểu đồ' : 'Chọn cột cuối của bảng') + '"><option value="gt">GT tỷ</option><option value="kl"' + (COT_KL ? ' selected' : '') + '>KL so TB20</option></select></label>' : '';
    var hien = chon ? the_all.filter(function (t) { return t.id === chon; }) : the_all;
    goc.className = TV ? '' : 'bd-khach';
    cc.innerHTML = sel + cot + cg;
    goc.style.minHeight = goc.offsetHeight + 'px';   // bảng thấp đi lúc đang xếp lại sẽ kéo trang về đầu
    goc.innerHTML = chon ? luoi_vuong(hien[0]) :
      '<div class="bd-khung"><div class="bd-truot" tabindex="0" role="region" aria-label="Bảng điện các nhóm, cuộn ngang được"><div class="bd-luoi">' + hien.map(function (t) { return the(t.ten, t.ma, t.id, t.goc); }).join('') + '</div></div><div class="bd-thanh" aria-hidden="true" tabindex="-1"><i></i></div></div>';
    THE = [].slice.call(goc.querySelectorAll('.bd-the'));
    if (!chon) gan_cuon();
    rong = goc.clientWidth; xep(); goc.style.minHeight = '';
    var oc = cc.querySelector('select[data-cot]');
    if (oc) oc.addEventListener('change', function (e) { COT_KL = e.target.value === 'kl'; try { localStorage.setItem('itcc_bd_cot', COT_KL ? 'kl' : 'gt'); } catch (x) { } ve(); var m = cc.querySelector('select[data-cot]'); if (m) m.focus(); });
    cc.querySelector('select').addEventListener('change', function (e) {
      chon = e.target.value; try { sessionStorage.setItem('itcc_bd_nhom', chon); } catch (x) { } CUON = 0; ve(); cc.querySelector('select').focus();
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
  function ma_cua_the(t) { return [].map.call(t.querySelectorAll('a[data-ma]'), function (x) { return x.getAttribute('data-ma'); }); }
  goc.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-ma]');
    if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !window.HTMLDialogElement || !window.ITCC_HOP_MA) return;
    var t = a.closest('[data-id]'); if (!t) return;
    e.preventDefault();
    var id = t.getAttribute('data-id'), ds = ma_cua_the(t), ten = t.querySelector('h2 span') || t.querySelector('h2');
    window.ITCC_HOP_MA.nap().then(function (H) {
      H.mo({ ds: ds, i: Math.max(0, ds.indexOf(a.getAttribute('data-ma'))), nhom: ten ? ten.textContent : '',
        thong: function (m) { var x = R[m] || {}; return { ten: x.ten, trang: x.trang, gia: x.gia, pct: x.pct }; },
        tra: function (m) {   // bảng có thể đã vẽ lại (giá 5 phút/lần): tìm lại mã trong đúng thẻ, không có thì ở thẻ khác
          var the_ = [].filter.call(goc.querySelectorAll('[data-id]'), function (x) { return x.getAttribute('data-id') === id; })[0];
          var tim = function (g) { return g ? [].filter.call(g.querySelectorAll('a[data-ma]'), function (x) { return x.getAttribute('data-ma') === m; })[0] : null; };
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
        return fetch(SB + '/rest/v1/' + bang + '?select=ma,phien,tham_chieu,mo,cao,thap,gia,pct,kl,gt,cap_nhat', { headers: h, cache: 'no-store' })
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
        o.song = [x.phien, +x.mo || o.gia, +x.cao || o.gia, +x.thap || o.gia, o.gia, +x.kl || 0, +x.tham_chieu || 0, lien_truoc];
        if (x.cap_nhat > moi) moi = x.cap_nhat; if (x.phien > ph) ph = x.phien;
      });
      if (!doi || !moi) return;
      if (PHIEN && ph !== PHIEN) { NEN = {}; cho_nen = {}; } PHIEN = ph;   // tab mở qua ngày: nạp lại nến để không thiếu phiên ở giữa
      var t = new Date(moi); TP = isNaN(t) ? '' : ('0' + t.getHours()).slice(-2) + ':' + ('0' + t.getMinutes()).slice(-2) + ' ' + ('0' + t.getDate()).slice(-2) + '/' + ('0' + (t.getMonth() + 1)).slice(-2);
      if (ph) PH = dmy(ph);
      ve(); phat_gia();
    }).then(hen, hen);
  }
  function hen() { clearTimeout(hen_id); if (trong_gio()) hen_id = setTimeout(trong_phien, 5 * 60 * 1000); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && trong_gio()) trong_phien(); });
})();
