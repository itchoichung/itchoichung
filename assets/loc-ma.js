/* itchoichung — trang Cổ phiếu (co-phieu.html): khối "Điểm nhấn" + bảng tất cả mã.
   Dữ liệu:
   - assets/data/loc-ma.json: số công khai ở đầu mỗi trang mã (giá, vốn hóa, P/E, P/B tại ngày gốc)
   - assets/data/diem-nhan.json: thẻ + 1 câu tóm tắt của từng mã, nhóm ngành (bối cảnh, danh sách mã, mã chỉ số)
   - assets/data/trang-chu.json: giá cuối phiên toàn HOSE; mã ngoài HOSE lấy từ assets/data/<ma>.json
   - assets/data/nganh.json: chỉ số ngành (tính % 1 tháng)
   - Supabase (trong giờ giao dịch): thành viên đọc gia_hien_tai (5 phút/lần), khách đọc gia_khach.
   P/E, P/B, vốn hóa quy đổi theo giá mới / giá ngày gốc, giống giamoi.js. */
(function () {
  var goc = document.getElementById('loc-ma-bang'), dn = document.getElementById('dn-o');
  if (!goc) return;
  var SB = 'https://jbsvjwcjbeoeqzdzrlbt.supabase.co', SBK = 'sb_publishable_lWtx4QgQ4d80zVLt2K7XsA_-nDLBUzc';
  var HIEN = 15; // số dòng hiện sẵn khi chưa lọc

  var css = '.dn-luoi{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px}' +
    '.dn-the{background:var(--trang,#FFFFFF);border:1px solid var(--vien,#E5E5E5);border-radius:12px;padding:16px 18px;display:flex;flex-direction:column;gap:10px;min-width:0}' +
    '.dn-the h3{margin:0;font-size:var(--co-16,16px)}.dn-the .dn-mo{margin:-6px 0 0;font-size:var(--co-13,13px);color:var(--chu-phu,#555555);line-height:1.5}' +
    '.dn-ds{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}' +
    '.dn-ds li{display:grid;grid-template-columns:auto 1fr auto;gap:4px 10px;align-items:baseline;padding:8px 0;border-top:1px solid var(--vien-nhat,#EEEEEE)}' +
    '.dn-ds li:first-child{border-top:0}.dn-ds .dn-ma{font-weight:800;font-size:var(--co-15,15px);min-width:44px}' +
    '.dn-ds .dn-ly{font-size:var(--co-13,13px);color:var(--chu-3,#333333);line-height:1.45;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}' +
    '.dn-ds .dn-so{font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap;font-size:var(--co-14,14px)}' +
    '.dn-ds button.dn-ng{all:unset;cursor:pointer;font-weight:700;font-size:var(--co-14,14px);color:var(--do,#D71920)}' +
    '.dn-ds button.dn-ng:hover{text-decoration:underline}.dn-ds button.dn-ng:focus-visible{outline:3px solid var(--do,#D71920)}' +
    '.dn-nhom{font-size:var(--co-12,12px);font-weight:700;letter-spacing:.5px;color:var(--chu-phu,#555555);padding-top:4px}' +
    '.lm-dk{display:flex;flex-wrap:wrap;gap:8px;align-items:center}' +
    '.lm-dk input{min-height:44px;padding:0 12px;border:1px solid var(--xam,#D4D4D4);border-radius:10px;font:inherit;font-size:var(--co-15,15px);background:var(--trang,#FFFFFF);flex:1 1 220px;max-width:360px}' +
    '.lm-chip{min-height:36px;padding:0 12px;border-radius:999px;border:1px solid var(--vien,#E5E5E5);background:var(--trang,#FFFFFF);font:inherit;font-size:var(--co-14,14px);font-weight:600;cursor:pointer;color:var(--chu-3,#333333);display:inline-flex;align-items:center;gap:6px}' +
    '.lm-chip[aria-pressed="true"]{background:var(--chu,#111111);border-color:var(--chu,#111111);color:var(--trang,#FFFFFF)}' +
    '.lm-chip i{width:8px;height:8px;border-radius:50%;display:inline-block;background:var(--xam,#D4D4D4)}.lm-chip i.pos{background:var(--xanh,#0B7A35)}.lm-chip i.neg{background:var(--do,#D71920)}' +
    '.lm-chip small{font-weight:500;opacity:.7}' +
    '.lm-ng{display:flex;flex-wrap:wrap;gap:6px}.lm-bc{margin:0;padding:10px 14px;border-radius:10px;background:var(--trang,#FFFFFF);border:1px solid var(--vien,#E5E5E5);font-size:var(--co-14,14px);line-height:1.55}' +
    '.lm-bao{overflow-x:auto;border:1px solid var(--vien,#E5E5E5);border-radius:12px;background:var(--trang,#FFFFFF)}' +
    '.lm-bang{width:100%;border-collapse:collapse;font-size:var(--co-14,14px);min-width:760px}' +
    '.lm-bang th{background:var(--nen-2,#F7F7F7);text-align:right;padding:0;font-weight:600;color:var(--chu-phu,#555555);white-space:nowrap;border-bottom:1px solid var(--vien,#E5E5E5)}' +
    '.lm-bang th button{all:unset;display:block;box-sizing:border-box;width:100%;padding:10px 12px;cursor:pointer}' +
    '.lm-bang th button:focus-visible{outline:3px solid var(--do,#D71920);outline-offset:-3px}' +
    '.lm-bang th:first-child,.lm-bang td:first-child{text-align:left;position:sticky;left:0;z-index:1;box-shadow:1px 0 0 var(--vien,#E5E5E5)}' +
    '.lm-bang th:last-child,.lm-bang td:last-child{text-align:left}' +
    '.lm-bang td{padding:10px 12px;border-bottom:1px solid var(--vien-nhat,#EEEEEE);text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap;background:var(--trang,#FFFFFF);vertical-align:top}' +
    '.lm-bang tr:last-child td{border-bottom:0}.lm-bang tbody tr:hover td{background:var(--nen-2,#F7F7F7)}' +
    '.lm-bang td:first-child a{font-weight:800;font-size:var(--co-15,15px)}.lm-bang td:first-child small{display:block;font-size:var(--co-12,12px);color:var(--chu-phu,#555555);font-weight:400;max-width:170px;overflow:hidden;text-overflow:ellipsis}' +
    '.lm-bang td.lm-dn{white-space:normal;min-width:280px;max-width:420px}.lm-dn .tag{margin:0 4px 4px 0}.lm-dn span.lm-y{display:block;font-size:var(--co-13,13px);color:var(--chu-3,#333333);line-height:1.45}' +
    '@media (max-width:600px){.lm-ng{flex-wrap:nowrap;overflow-x:auto;padding-bottom:6px;-webkit-overflow-scrolling:touch}.lm-ng .lm-chip{flex:0 0 auto}.lm-dn span.lm-y{display:none}.lm-bang td.lm-dn{min-width:200px}.lm-bang td:first-child small{max-width:96px}.lm-bang td,.lm-bang th button{padding-left:10px;padding-right:10px}}' +
    // Màn < 900 px (dac-ta/ra-soat-ui-dot-3.md L1): ẩn cột Điểm nhấn, đưa thẻ + câu xuống dòng thứ hai dưới mỗi mã; bảng chỉ còn cột số, không cuộn ngang.
    '.lm-phu,.lm-phu .lm-nh2{display:none}' +
    '@media (max-width:899px){.lm-bang{min-width:0}.lm-bang th:last-child,.lm-bang td.lm-dn{display:none}.lm-bang tr.lm-phu{display:table-row}.lm-bang tr.lm-phu.lm-rong{display:none}' +
    '.lm-bang th:first-child,.lm-bang td:first-child{position:static;box-shadow:none}.lm-bang tr.lm-chinh:not(.lm-mot) td{border-bottom:0;padding-bottom:6px}' +
    '.lm-bang tr.lm-phu td{text-align:left;white-space:normal;padding-top:0}.lm-phu .tag{margin:0 4px 4px 0}.lm-phu span.lm-y{display:block;font-size:var(--co-13,13px);color:var(--chu-3,#333333);line-height:1.45}' +
    '.lm-bang tbody tr.lm-chinh:hover td,.lm-bang tbody tr.lm-chinh:hover+tr.lm-phu td{background:var(--nen-2,#F7F7F7)}}' +
    '@media (max-width:600px){.lm-bang{font-size:var(--co-13,13px)}.lm-bang th{white-space:normal;vertical-align:bottom}.lm-bang td,.lm-bang th button{padding-left:5px;padding-right:5px}.lm-bang td:first-child small{display:none}.lm-bang tr.lm-chinh td{border-bottom:0;padding-bottom:4px}.lm-bang tr.lm-phu.lm-rong{display:table-row}' +
    '.lm-phu .lm-nh2{display:inline-block;margin:0 8px 4px 0;font-size:var(--co-12,12px);color:var(--chu-phu,#555555)}}' +
    '.lm-sao{color:var(--vang-dam-2,#9A6700);font-size:var(--co-14,14px)}.lm-tang{color:var(--xanh-dam,#08602A)}.lm-giam{color:var(--do-dam,#A50F15)}.lm-dung{color:var(--vang-dam-2,#9A6700)}.dn-ds .dn-ma.kho{color:var(--chu,#111111);text-decoration:none}' +
    '.lm-them{align-self:center;min-height:44px;padding:0 20px;border-radius:10px;border:1px solid var(--chu,#111111);background:var(--trang,#FFFFFF);font:inherit;font-weight:700;cursor:pointer}' +
    '.lm-chu{margin:0;font-size:var(--co-13,13px);color:var(--chu-phu,#555555);line-height:1.6}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function fmt(v, d) {
    if (v == null || !isFinite(v)) return '—';
    var s = Math.abs(v).toFixed(d).split('.');
    s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (v < 0 ? '−' : '') + s.join(',');
  }
  function pct(v) { return v == null || !isFinite(v) ? '—' : (v > 0 ? '+' : '') + fmt(v, 1) + '%'; }
  function lopPct(v) { return v == null ? '' : v > 0 ? 'lm-tang' : v < 0 ? 'lm-giam' : 'lm-dung'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function bo_dau(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase(); }
  function lay(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
  function trung_vi(a) { a = a.slice().sort(function (x, y) { return x - y; }); var n = a.length; return n ? (n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2) : null; }
  function dmy(iso) { return iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : ''; }

  var LOC = [
    { k: 'pe10', t: 'P/E dưới 10', f: function (r) { return r.pe != null && r.pe > 0 && r.pe < 10; } },
    { k: 'pb1', t: 'P/B dưới 1', f: function (r) { return r.pb != null && r.pb > 0 && r.pb < 1; } },
    { k: 're', t: 'Rẻ hơn ngành', f: function (r) { return r.so_nganh != null && r.so_nganh < 1; } },
    { k: 'tang', t: 'Tăng phiên này', f: function (r) { return r.pct != null && r.pct > 0; } }
  ];
  function TD() { return window.ITCC_THEO_DOI; }
  var COT = [
    { k: 'ma', t: 'Mã' }, { k: 'gia', t: 'Giá (đ)' }, { k: 'pct', t: '% phiên' },
    { k: 'pe', t: 'P/E' }, { k: 'pb', t: 'P/B' }, { k: 'vh', t: 'Vốn hóa (tỷ)' }, { k: 'dn', t: 'Điểm nhấn' }
  ];
  var tt = { q: '', nhom: '', loc: {}, sx: 'vh', tang: false, het: false };
  var DS = [], NHOM = [], DNM = {}, NG = null, NGAY = '', SAN = [], TEN_NG = {}, GT_MIN = 5, DUOI = {};
  // Luật penny chung cả web (Hưng 16/12/2026): danh sách thị trường bỏ mã giá dưới 9.000 đ, trừ vốn hóa trên 5.000 tỷ
  var LPY = { gia_duoi: 9000, tru_von_hoa_tren_ty: 5000 };
  function la_penny(x) { return x.gia > 0 && x.gia < LPY.gia_duoi && !(x.vh > LPY.tru_von_hoa_tren_ty); }

  Promise.all([lay('assets/data/loc-ma.json'), lay('assets/data/trang-chu.json'), lay('assets/data/diem-nhan.json'), lay('assets/data/nganh.json')]).then(function (r) {
    var lm = r[0], tc = r[1], dnj = r[2] || {};
    NG = r[3];
    if (!lm || !lm.ma) { goc.innerHTML = '<p class="lm-chu">Chưa tải được bảng mã. Thử tải lại trang.</p>'; if (dn) dn.innerHTML = ''; return; }
    DNM = dnj.ma || {}; DUOI = lm.duoi_nguong || {};
    NHOM = (dnj.nganh || []).map(function (a) { return { ten: a[0], bc: a[1], lop: a[2], cau: a[3], ma: a[4], ma_cs: a[5] }; });
    var cua = {}; NHOM.forEach(function (n) { n.ma.forEach(function (m) { cua[m] = n.ten; }); });
    var gia = {};
    if (tc && tc.ma) tc.ma.forEach(function (x) { gia[x[0]] = { gia: x[2], pct: x[3], vh: x[5] }; SAN.push({ ma: x[0], ng: x[1], gia: x[2], pct: x[3], gt: x[4], vh: x[5] }); });
    if (tc && tc.luat_penny) LPY = tc.luat_penny;
    TEN_NG = tc && tc.nganh || {}; if (tc && tc.nguong && tc.nguong.gt_tb20_toi_thieu_ty) GT_MIN = tc.nguong.gt_tb20_toi_thieu_ty;
    NGAY = tc && tc.asof || ''; nhan_phien();
    var cho = [];
    DS = lm.ma.map(function (a) {
      var o = {}; lm.cot.forEach(function (k, i) { o[k] = a[i]; });
      o.gia0 = o.gia; o.vh0 = o.vh; o.pe0 = o.pe; o.pb0 = o.pb; o.pct = null;
      o.nhom = cua[o.ma] || o.nganh; o.dn = DNM[o.ma] || null;
      // Mã HOSE: vốn hóa theo số cổ phiếu toàn sàn (cùng nguồn trang chủ, Lọc cổ phiếu, So sánh); giá trong phiên quy đổi từ đó
      if (gia[o.ma]) { o.vhTc = gia[o.ma].vh; o.giaTc = gia[o.ma].gia; ap(o, gia[o.ma].gia, gia[o.ma].pct, gia[o.ma].vh); }
      else cho.push(lay('assets/data/' + o.ma.toLowerCase() + '.json').then(function (d) {
        var b = d && d.bars; if (!b || b.length < 2) return;
        var c = b[b.length - 1], p = b[b.length - 2];
        ap(o, c[4], (c[4] / p[4] - 1) * 100, null);
      }));
      return o;
    });
    // nhóm không có trong danh sách ngành (vd Du lịch) vẫn có chip riêng
    DS.forEach(function (o) { if (!NHOM.some(function (n) { return n.ten === o.nhom; })) NHOM.push({ ten: o.nhom, bc: '', lop: 'mid', cau: '', ma: [o.ma], ma_cs: '' }); });
    ve_khung();
    Promise.all(cho).then(function () { tinh(); ve_tat(); trong_phien(); });
  });

  function ap(o, g, p, vh) {
    if (!g || !o.gia0) return;
    var r = g / o.gia0;
    o.gia = g; o.pct = p;
    o.vh = vh != null ? vh : o.vhTc != null && o.giaTc ? o.vhTc * g / o.giaTc : (o.vh0 != null ? o.vh0 * r : null);
    o.pe = o.pe0 != null ? o.pe0 * r : null;
    o.pb = o.pb0 != null ? o.pb0 * r : null;
  }
  // P/E so với trung vị P/E của nhóm ngành (chỉ khi nhóm có từ 3 mã có lãi)
  function tinh() {
    var pe = {};
    DS.forEach(function (o) { if (o.pe != null && o.pe > 0) (pe[o.nhom] = pe[o.nhom] || []).push(o.pe); });
    DS.forEach(function (o) {
      var a = pe[o.nhom]; o.pe_ng = a && a.length >= 3 ? trung_vi(a) : null;
      o.so_nganh = o.pe_ng && o.pe != null && o.pe > 0 ? o.pe / o.pe_ng : null;
    });
  }
  function ve_tat() { ve_diem_nhan(); ve_bang(); phat_gia(); }
  // Giá cột Giá cho khối khác trên trang (co-tuc.js: tỷ suất cổ tức theo giá hôm nay); gọi lại sau mỗi lần giá trong phiên đổi
  function phat_gia() {
    var g = {}; DS.forEach(function (o) { g[o.ma] = { gia: o.gia, ten: o.ten, trang: o.trang }; });
    window.ITCC_GIA_CP = g;
    try { document.dispatchEvent(new CustomEvent('itcc-gia-cp')); } catch (e) { }
  }

  // ---------------- Điểm nhấn ----------------
  function the1(o) { return o.dn && o.dn.t && o.dn.t[0] ? o.dn.t[0][1] : (o.dn ? o.dn.y : ''); }
  function ly(o) { return o.dn ? (o.dn.y || the1(o)) : o.ten_ng ? o.ten_ng + (o.duoi ? ' · dưới ngưỡng theo dõi' : ' · chưa có hồ sơ') : ''; }
  function dong_ma(o, so, lop) {
    return '<li>' + (o.trang ? '<a class="dn-ma" href="' + esc(o.trang) + '">' + esc(o.ma) + '</a>' : '<span class="dn-ma kho">' + esc(o.ma) + '</span>') + '<span class="dn-ly" title="' + esc(ly(o)) + '">' + esc(ly(o)) + '</span><span class="dn-so ' + (lop || '') + '">' + so + '</span></li>';
  }
  function ve_diem_nhan() {
    if (!dn) return;
    var html = '';
    // 1. Ngành mạnh nhất 1 tháng (21 phiên)
    if (NG && NG.series) {
      var thang = function (code) { var s = NG.series[code]; if (!s || s.length < 22) return null; return (s[s.length - 1][1] / s[s.length - 22][1] - 1) * 100; };
      var ds = NHOM.filter(function (n) { return n.ma_cs; }).map(function (n) { return { n: n, v: thang(n.ma_cs) }; })
        .filter(function (x) { return x.v != null; }).sort(function (a, b) { return b.v - a.v; });
      var vni = thang('VNINDEX');
      if (ds.length) html += '<div class="dn-the"><h3>Ngành mạnh nhất 1 tháng</h3><p class="dn-mo">So với VN-Index ' + pct(vni) + '. Bấm tên ngành để lọc bảng.</p><ul class="dn-ds">' +
        ds.slice(0, 4).map(function (x) {
          return '<li><button type="button" class="dn-ng" data-nhom="' + esc(x.n.ten) + '">' + esc(x.n.ten) + '</button><span class="dn-ly" title="' + esc(x.n.cau) + '">' + esc(x.n.cau) + '</span><span class="dn-so ' + lopPct(x.v) + '">' + pct(x.v) + '</span></li>';
        }).join('') + '</ul></div>';
    }
    // 2. Rẻ hơn ngành
    var re = DS.filter(function (o) { return o.so_nganh != null && o.so_nganh < 1; }).sort(function (a, b) { return a.so_nganh - b.so_nganh; }).slice(0, 5);
    if (re.length) html += '<div class="dn-the"><h3>Rẻ hơn ngành</h3><p class="dn-mo">P/E thấp nhất so với trung vị P/E cùng ngành. Rẻ có thể vì lý do, hãy đọc rủi ro trong hồ sơ.</p><ul class="dn-ds">' +
      re.map(function (o) { return dong_ma(o, 'P/E ' + fmt(o.pe, 1) + ' <small style="font-weight:500;color:var(--chu-phu,#555555)">/ ' + fmt(o.pe_ng, 1) + '</small>'); }).join('') + '</ul></div>';
    // 3. Biến động mạnh phiên gần nhất
    // Xét toàn bộ mã HOSE (bỏ mã thanh khoản dưới ngưỡng), không chỉ mã đã có hồ sơ
    var hs = {}; DS.forEach(function (o) { hs[o.ma] = o; });
    var co = SAN.filter(function (x) { return x.pct != null && (hs[x.ma] || x.gt >= GT_MIN) && !DUOI[x.ma] && !la_penny(x); }).map(function (x) {
      return hs[x.ma] || { ma: x.ma, pct: x.pct, trang: DUOI[x.ma] || '', duoi: !!DUOI[x.ma], dn: null, ten_ng: TEN_NG[x.ng] || '' };
    });
    if (!co.length) co = DS.filter(function (o) { return o.pct != null && !la_penny(o); });
    var tang = co.filter(function (o) { return o.pct > 0; }).sort(function (a, b) { return b.pct - a.pct; }).slice(0, 3);
    var giam = co.filter(function (o) { return o.pct < 0; }).sort(function (a, b) { return a.pct - b.pct; }).slice(0, 3);
    if (tang.length || giam.length) html += '<div class="dn-the"><h3>Biến động mạnh ' + (TP && trong_gio() ? 'trong phiên ' + esc(TP.slice(-5)) : PH || NGAY ? 'phiên ' + esc((PH || NGAY).slice(0, 5)) : NGAY ? 'phiên ' + esc(NGAY.slice(0, 5)) : 'phiên gần nhất') + '</h3><p class="dn-mo">Kèm điểm nhấn trong hồ sơ để biết mã đang có câu chuyện gì.</p><ul class="dn-ds">' +
      (tang.length ? '<li class="dn-nhom" style="display:block">TĂNG MẠNH</li>' + tang.map(function (o) { return dong_ma(o, pct(o.pct), 'lm-tang'); }).join('') : '') +
      (giam.length ? '<li class="dn-nhom" style="display:block">GIẢM MẠNH</li>' + giam.map(function (o) { return dong_ma(o, pct(o.pct), 'lm-giam'); }).join('') : '') + '</ul></div>';
    dn.innerHTML = html || '<p class="sub">Chưa đủ dữ liệu để tính điểm nhấn.</p>';
    dn.querySelectorAll('[data-nhom]').forEach(function (b) {
      b.addEventListener('click', function () { chon_nhom(b.getAttribute('data-nhom')); document.getElementById('ma').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    });
    var ng = document.getElementById('dn-ngay'); if (ng && (TP || NGAY)) ng.textContent = TP && trong_gio() ? 'Tính theo giá trong phiên, cập nhật ' + TP + ' (5 phút/lần với thành viên)' : TP && PH ? 'Tính theo giá đóng cửa phiên ' + PH + ', tự cập nhật sau mỗi phiên' : 'Tính theo giá phiên ' + NGAY + ', tự cập nhật sau mỗi phiên';
  }

  // ---------------- Bảng ----------------
  function chon_nhom(n) {
    tt.nhom = tt.nhom === n ? '' : n; tt.het = false;
    var chon = null;
    goc.querySelectorAll('[data-nh]').forEach(function (b) { var on = b.getAttribute('data-nh') === tt.nhom; b.setAttribute('aria-pressed', on ? 'true' : 'false'); if (on) chon = b; });
    ve_bang();
    // nút ngành đang chọn có thể nằm khuất bên phải hàng vuốt ngang (điện thoại): cuộn ngang cho nó hiện ra
    var hang = goc.querySelector('.lm-ng');
    if (chon && hang && hang.scrollWidth > hang.clientWidth) hang.scrollTo({ left: Math.max(0, chon.offsetLeft - hang.offsetLeft - (hang.clientWidth - chon.offsetWidth) / 2), behavior: 'smooth' });
  }
  function nut_td() { // chỉ hiện khi đã đăng nhập (auth.js tạo ITCC_THEO_DOI)
    var nhom = goc.querySelector('.lm-loc'); if (!nhom || !TD() || !TD().dang_nhap) return;
    var b = nhom.querySelector('[data-loc="td"]');
    if (!b) {
      b = document.createElement('button'); b.type = 'button'; b.className = 'lm-chip'; b.setAttribute('data-loc', 'td'); b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () { tt.loc.td = !tt.loc.td; b.setAttribute('aria-pressed', tt.loc.td ? 'true' : 'false'); ve_bang(); });
      nhom.appendChild(b);
    }
    b.textContent = '★ Đang theo dõi (' + TD().so() + ')';
  }
  document.addEventListener('itcc-theo-doi', function () { nut_td(); ve_bang(); });

  function ve_khung() {
    var dem = {}; DS.forEach(function (o) { dem[o.nhom] = (dem[o.nhom] || 0) + 1; });
    var nh = NHOM.filter(function (n) { return dem[n.ten]; });
    goc.innerHTML =
      '<div class="lm-ng" role="group" aria-label="Lọc theo ngành"><button type="button" class="lm-chip" data-nh="" aria-pressed="true">Tất cả <small>' + DS.length + '</small></button>' +
      nh.map(function (n) {
        return '<button type="button" class="lm-chip" data-nh="' + esc(n.ten) + '" aria-pressed="false" title="' + esc(n.bc ? 'Bối cảnh: ' + n.bc : '') + '"><i class="' + esc(n.lop) + '" aria-hidden="true"></i>' + esc(n.ten) + ' <small>' + dem[n.ten] + '</small></button>';
      }).join('') + '</div>' +
      '<p class="lm-bc" hidden></p>' +
      '<div class="lm-dk"><input type="search" placeholder="Tìm mã hoặc tên công ty" aria-label="Tìm mã hoặc tên công ty">' +
      '<span class="lm-dk lm-loc" role="group" aria-label="Lọc nhanh">' + LOC.map(function (l) { return '<button type="button" class="lm-chip" aria-pressed="false" data-loc="' + l.k + '">' + l.t + '</button>'; }).join('') + '</span></div>' +
      '<div class="lm-bao"><table class="lm-bang"><thead><tr>' +
      COT.map(function (c) { return c.k === 'dn' ? '<th scope="col"><span style="display:block;padding:10px 12px">' + c.t + '</span></th>' : '<th scope="col" aria-sort="none"><button type="button" data-sx="' + c.k + '">' + c.t + '</button></th>'; }).join('') +
      '</tr></thead><tbody></tbody></table></div><button type="button" class="lm-them" hidden></button><p class="lm-chu" aria-live="polite"></p>';
    goc.querySelector('input').addEventListener('input', function (e) { tt.q = bo_dau(e.target.value.trim()); ve_bang(); });
    goc.querySelectorAll('[data-nh]').forEach(function (b) { b.addEventListener('click', function () { chon_nhom(b.getAttribute('data-nh')); }); });
    goc.querySelectorAll('[data-loc]').forEach(function (b) {
      b.addEventListener('click', function () { var k = b.getAttribute('data-loc'); tt.loc[k] = !tt.loc[k]; b.setAttribute('aria-pressed', tt.loc[k] ? 'true' : 'false'); ve_bang(); });
    });
    goc.querySelectorAll('[data-sx]').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-sx');
        if (tt.sx === k) tt.tang = !tt.tang; else { tt.sx = k; tt.tang = (k === 'ma' || k === 'pe' || k === 'pb'); }
        ve_bang();
      });
    });
    goc.querySelector('.lm-them').addEventListener('click', function () { tt.het = true; ve_bang(); });
    nut_td();
  }

  function ve_bang() {
    var tb = goc.querySelector('tbody'); if (!tb) return;
    var bc = goc.querySelector('.lm-bc'), n = NHOM.filter(function (x) { return x.ten === tt.nhom; })[0];
    if (n && (n.bc || n.cau)) { bc.hidden = false; bc.innerHTML = (n.bc ? '<span class="tag ' + esc(n.lop) + '" style="margin-right:8px">' + esc(n.bc) + '</span>' : '') + esc(n.cau); } else bc.hidden = true;
    var ds = DS.filter(function (r) {
      if (tt.nhom && r.nhom !== tt.nhom) return false;
      if (tt.q && bo_dau(r.ma + ' ' + r.ten + ' ' + r.nhom + ' ' + (r.dn ? r.dn.ten : '')).indexOf(tt.q) < 0) return false;
      if (tt.loc.td && !(TD() && TD().co(r.ma))) return false;
      return LOC.every(function (l) { return !tt.loc[l.k] || l.f(r); });
    });
    var k = tt.sx, d = tt.tang ? 1 : -1;
    ds.sort(function (a, b) {
      var x = a[k], y = b[k];
      if (k === 'ma') return d * x.localeCompare(y);
      var xa = (x == null || ((k === 'pe' || k === 'pb') && x <= 0)), ya = (y == null || ((k === 'pe' || k === 'pb') && y <= 0));
      if (xa || ya) return xa === ya ? 0 : (xa ? 1 : -1); // không có số hoặc P/E âm: luôn xuống cuối
      return d * (x - y);
    });
    goc.querySelectorAll('th[aria-sort]').forEach(function (th) {
      var b = th.querySelector('button'), on = b.getAttribute('data-sx') === k;
      th.setAttribute('aria-sort', on ? (tt.tang ? 'ascending' : 'descending') : 'none');
      b.textContent = COT.filter(function (c) { return c.k === b.getAttribute('data-sx'); })[0].t + (on ? (tt.tang ? ' ▲' : ' ▼') : '');
    });
    var loc = tt.nhom || tt.q || Object.keys(tt.loc).some(function (x) { return tt.loc[x]; });
    var hien = (loc || tt.het) ? ds : ds.slice(0, HIEN);
    tb.innerHTML = hien.length ? hien.map(function (r) {
      var sao = TD() && TD().co(r.ma) ? ' <span class="lm-sao" title="Đang theo dõi" aria-label="đang theo dõi">★</span>' : '';
      var the = r.dn ? (r.dn.t || []).slice(0, 2).map(function (t) { return '<span class="tag ' + esc(t[0]) + '">' + esc(t[1]) + '</span>'; }).join('') + (r.dn.y ? '<span class="lm-y">' + esc(r.dn.y) + '</span>' : '') : '';
      var pe = r.pe != null && r.pe <= 0 ? 'Lỗ' : fmt(r.pe, 1);
      if (r.so_nganh != null) pe = '<span title="Trung vị P/E ngành ' + fmt(r.pe_ng, 1) + '" class="' + (r.so_nganh < 1 ? 'lm-tang' : '') + '">' + pe + '</span>';
      return '<tr class="lm-chinh' + (the ? '' : ' lm-mot') + '"><td><a href="' + esc(r.trang) + '">' + esc(r.ma) + '</a>' + sao + '<small title="' + esc(r.ten) + '">' + esc(r.nhom) + '</small></td>' +
        '<td>' + fmt(r.gia, 0) + '</td>' +
        '<td>' + (r.pct == null || !isFinite(r.pct) ? '—' : '<span class="cg ' + (r.pct > 0 ? 'cg-u' : r.pct < 0 ? 'cg-d' : 'cg-v') + '">' + pct(r.pct) + '</span>') + '</td>' +
        '<td>' + pe + '</td><td>' + fmt(r.pb, 2) + '</td><td>' + fmt(r.vh, 0) + '</td><td class="lm-dn">' + the + '</td></tr>' +
        '<tr class="lm-phu' + (the ? '' : ' lm-rong') + '"><td colspan="6"><span class="lm-nh2">' + esc(r.nhom) + '</span>' + the + '</td></tr>';   // màn < 900 px: Điểm nhấn thành dòng thứ hai
    }).join('') : '<tr><td colspan="7" style="text-align:center;padding:24px">Không có mã nào khớp bộ lọc.</td></tr>';
    var them = goc.querySelector('.lm-them');
    them.hidden = hien.length >= ds.length; them.textContent = 'Xem tất cả ' + ds.length + ' mã';
    goc.querySelector('.lm-chu').textContent = 'Đang hiện ' + hien.length + '/' + DS.length + ' mã. ' +
      (NGAY ? 'Giá ' + (TP && trong_gio() ? 'trong phiên, cập nhật ' + TP : 'cuối phiên ' + (TP && PH ? PH : NGAY)) + '. ' : '') +
      'P/E, P/B, vốn hóa quy đổi theo giá mới nhất; P/E màu xanh: thấp hơn trung vị P/E cùng ngành. Không phải khuyến nghị đầu tư.';
  }

  // ---------------- Giá trong phiên (Supabase) ----------------
  var TP = '', PH = '';   // PH: ngày phiên của giá Supabase (dd/mm/yyyy)
  // Nhãn cột % theo đúng ngày phiên của giá đang hiện (không ghi "Hôm nay" khi số là của phiên trước)
  function nhan_phien() { var d = PH || NGAY; COT[2].t = d ? '% phiên ' + d.slice(0, 5) : '% phiên'; }
  function gio_vn() { var v = new Date(Date.now() + 7 * 36e5); return { thu: v.getUTCDay(), ph: v.getUTCHours() * 60 + v.getUTCMinutes() }; }
  function trong_gio() { var g = gio_vn(); return g.thu > 0 && g.thu < 6 && g.ph >= 540 && g.ph <= 915; }
  // Trong giờ: 5 phút/lần. Ngoài giờ (kể cả sau 15:15): đọc một lần khi mở trang, nhận giá đóng cửa trên Supabase
  // nếu phiên của nó mới hơn bản cuối ngày (bản cuối ngày chưa đẩy lên); nhãn cột ghi đúng ngày phiên.
  function iso(d) { return d ? d.slice(6, 10) + '-' + d.slice(3, 5) + '-' + d.slice(0, 2) : ''; }
  var lan_dau = true;
  function trong_phien() {
    if (document.hidden || (!lan_dau && !trong_gio())) return hen();
    lan_dau = false;
    var p = window.ITCC_PHIEN ? window.ITCC_PHIEN().catch(function () { return null; }) : Promise.resolve(null);
    p.then(function (ph) {
      var tok = ph && ph.access_token;
      function doc(bang) {
        var h = { apikey: SBK }; if (tok) h.Authorization = 'Bearer ' + tok;
        return fetch(SB + '/rest/v1/' + bang + '?select=ma,phien,gia,pct,cap_nhat', { headers: h, cache: 'no-store' })
          .then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; });
      }
      return (tok ? doc('gia_hien_tai') : Promise.resolve([])).then(function (a) { return a && a.length ? a : doc('gia_khach'); });
    }).then(function (a) {
      if (!a || !a.length) return;
      var m = {}, moi = '', ph = '', mocEod = iso(NGAY);
      a.forEach(function (x) { if (x.phien && mocEod && (x.phien < mocEod || (x.phien === mocEod && !trong_gio()))) return; m[x.ma] = x; if (x.cap_nhat > moi) moi = x.cap_nhat; if (x.phien > ph) ph = x.phien; });
      if (!moi) return;
      var doi = false;
      DS.forEach(function (o) { var x = m[o.ma]; if (x && x.gia) { ap(o, x.gia, x.pct, null); doi = true; } });
      SAN.forEach(function (o) { var x = m[o.ma]; if (x && x.gia) { if (o.vh && o.gia) o.vh = o.vh * x.gia / o.gia; o.gia = x.gia; o.pct = x.pct; } });
      if (!doi) return;
      var t = new Date(moi); TP = isNaN(t) ? '' : ('0' + t.getHours()).slice(-2) + ':' + ('0' + t.getMinutes()).slice(-2) + ' ' + ('0' + t.getDate()).slice(-2) + '/' + ('0' + (t.getMonth() + 1)).slice(-2);
      if (ph) PH = dmy(ph); NGAY = NGAY || PH;
      nhan_phien();
      tinh(); ve_tat();
    }).then(hen, hen);
  }
  var hen_id = 0;
  function hen() { clearTimeout(hen_id); if (trong_gio()) hen_id = setTimeout(trong_phien, 5 * 60 * 1000); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && trong_gio()) trong_phien(); });
})();
