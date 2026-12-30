/* Trang Tín hiệu (chỉ admin): tách khỏi auth.js 30/12/2026, dac-ta/tin-hieu-bo-cuc.md. auth.js nạp file này khi mở tin-hieu.html rồi gọi ITCC_TIN_HIEU(tt).
   Kiểu dáng: assets/tin-hieu.css. Dùng chung với auth.js qua window.ITCC_AUTH: api, esc, phien, laXN, PP_AN, moi() (khóa tín hiệu mới). */
(function () {
  'use strict';
  var A = window.ITCC_AUTH, api = A.api, esc = A.esc, phien = A.phien, laXN = A.laXN, XN_PP = A.XN_PP, PP_AN = A.PP_AN, thMoi = A.moi;
  // 6) Trang Tín hiệu (admin). Thứ tự khối: Trong phiên → Cần xử lý hôm nay → Vị thế → Tín hiệu & biểu đồ → Hiệu quả (backtest, mô phỏng lại, lệnh thật).
  //    Mỗi khối tải và vẽ riêng, không chờ nhau; thư viện biểu đồ tải song song với dữ liệu.
  function fmt(x) { return x == null ? '—' : Number(x).toLocaleString('vi-VN'); }
  function pct(x) { return x == null ? '—' : (x >= 0 ? '+' : '−') + Math.abs(x * 100).toFixed(1).replace('.', ',') + '%'; }
  // Phương pháp ẩn khỏi chip, bộ chọn, Việc hôm nay, Sắp có (dữ liệu cũ vẫn đọc không lỗi). Ẩn/bỏ một phương pháp: thêm mã vào đây.
  var thDoiTab = function () {};   // gán trong trangTinHieu
  function trangTinHieu(tt) {
    var box = document.getElementById('tin-hieu'); if (!box) return;
    if (!tt || tt.role !== 'admin') { box.innerHTML = '<p>Trang này chỉ dành cho quản trị viên. <a href="dang-nhap.html?ve=tin-hieu.html">Đăng nhập</a></p>'; return; }
    var t = tt.p.access_token, tai = '<p class="sub">Đang tải…</p>';
    box.innerHTML = '<div class="th">' +
      '<div id="th-cu" class="th-cu" role="alert" hidden></div>' +
      '<div class="th-tab" role="tablist" aria-label="Trang tín hiệu"><button type="button" role="tab" id="tab-hn" data-tab="hom-nay" aria-controls="th-p1">Hôm nay <b id="dem-viec">…</b></button><button type="button" role="tab" id="tab-bd" data-tab="bieu-do" aria-controls="th-p2">Biểu đồ &amp; soi mã</button><button type="button" role="tab" id="tab-cbg" data-tab="canh-bao" aria-controls="th-p3">Cảnh báo giá</button></div>' +
      '<div class="th-p" id="th-p1" role="tabpanel" aria-labelledby="tab-hn">' +
      '<section id="th-nbt" aria-label="Nhịp bán tháo" hidden></section>' +
      '<section id="th-viec" aria-labelledby="h-viec"><div id="th-tt"></div><h2 id="h-viec">Việc hôm nay</h2><p class="sub" id="vh-sub" style="margin:0">Đang tải…</p><div class="vh" id="vh"></div></section>' +
      '<section id="th-dk" aria-labelledby="h-dk"><h2 id="h-dk">Danh mục khách <small id="dem-dk"></small></h2><div class="sap"><div id="dk-box">' + tai + '</div></div></section>' +
      '<section id="th-nganh" aria-labelledby="h-nganh"><h2 id="h-nganh">Theo ngành <small id="dem-nganh"></small></h2><div id="nganh-box">' + tai + '</div></section>' +
      '<section id="th-sap" aria-labelledby="h-sap"><h2 id="h-sap">Sắp có tín hiệu mua</h2><div class="sap"><div id="sap-box">' + tai + '</div></div></section>' +
      '<section id="th-thu" aria-labelledby="h-thu"><h2 id="h-thu">Phương pháp chạy thử <small id="dem-thu"></small></h2><div class="vh vh-3" id="vh-thu"><p class="sub">Đang tải…</p></div></section>' +
      '<section id="th-ct" aria-labelledby="h-ct"><h2 id="h-ct">Chi tiết</h2>' +
      '<details id="ct-vt"><summary>Vị thế chi tiết <small id="dem-vt">…</small></summary><div class="th-loc" id="vt-loc" style="margin-top:8px"></div><div id="vt-box">' + tai + '</div></details>' +
      '<details id="ct-tp"><summary>Tín hiệu trong phiên các phiên gần đây <small id="dem-tp">…</small></summary><div id="tp-box">' + tai + '</div></details>' +
      '</section></div>' +
      '<div class="th-p" id="th-p2" role="tabpanel" aria-labelledby="tab-bd" hidden>' +
      '<section id="th-kb" aria-labelledby="h-kb"><h2 id="h-kb">Biểu đồ</h2><div class="th-cg" id="th-cg" role="group" aria-label="Các phương pháp: bấm để đổi biểu đồ, rê chuột để xem luật"></div><div id="kb-box">' + tai + '</div></section>' +
      '<section id="th-soi" aria-labelledby="h-soi"><h2 id="h-soi">Soi mã</h2><div class="soi">' +
      '<form class="soi-nhap" id="soi-form"><label>Mã<input id="soi-ma" autocomplete="off" spellcheck="false" maxlength="5" placeholder="VD: CTD" aria-label="Mã cổ phiếu"></label><label class="gv">Giá vốn của khách (không bắt buộc)<input id="soi-gv" inputmode="decimal" autocomplete="off" placeholder="VD: 72.000" aria-label="Giá vốn của khách"></label><button type="submit">Soi</button></form>' +
      '<div id="soi-box" aria-live="polite"></div></div></section>' +
      '<section id="th-hq" aria-labelledby="h-hq"><h2 id="h-hq">Hiệu quả</h2><div id="ls-box">' + tai + '</div><div id="th-bot"></div>' +
      '<details id="bt-chi-tiet"><summary>Chi tiết backtest từng bước <small>kết quả kiểm tra luật trên dữ liệu quá khứ</small></summary><div id="bt-box" style="display:flex;flex-direction:column;gap:8px;margin-top:8px">' + tai + '</div></details></section>' +
      '</div>' +
      '<div class="th-p" id="th-p3" role="tabpanel" aria-labelledby="tab-cbg" hidden><section id="th-cbg" aria-labelledby="h-cbg"><h2 id="h-cbg">Cảnh báo giá</h2><div id="cbg-box">' + tai + '</div></section></div>' +
      '</div>';
    // Tab thứ ba Cảnh báo giá (dac-ta/canh-bao-gia.md, 25/12/2026): bảng do assets/canh-bao.js dựng.
    // Hai tab (Hưng 10/12/2026): Hôm nay / Biểu đồ & soi mã. Giữ trên địa chỉ trang: #hom-nay hoặc #bieu-do, phần ma=&pp=&k= của biểu đồ đi sau
    var TAB = { 'hom-nay': 'th-p1', 'bieu-do': 'th-p2', 'canh-bao': 'th-p3' }, nutTab = box.querySelectorAll('.th-tab [role=tab]');
    var tabDC = function () { var a = location.hash.replace(/^#/, '').split('&')[0]; return TAB[a] ? a : /(^#|&)ma=/.test(location.hash) ? 'bieu-do' : 'hom-nay'; };
    // Đổi tab do người dùng bấm tạo một mục lịch sử (ghi = 'moi') để Quay lại về đúng tab và chỗ đang đọc; lúc mở trang chỉ ghi đè.
    // Đổi mã trong tab Biểu đồ chỉ ghi đè (kich-ban.js), không chất lịch sử.
    var KB_DANG = '';
    thDoiTab = function (k, ghi) {
      if (ghi === 'moi') {
        if (!document.getElementById(TAB[k]).hidden) return;   // đang ở tab này rồi
        history.replaceState(Object.assign({}, history.state, { y: window.pageYOffset }), '');
      }
      nutTab.forEach(function (b) { var on = b.getAttribute('data-tab') === k; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; document.getElementById(TAB[b.getAttribute('data-tab')]).hidden = !on; });
      if (ghi) { var con = location.hash.replace(/^#/, '').split('&').filter(function (x) { return x.indexOf('=') > 0; }).join('&'); history[ghi === 'moi' ? 'pushState' : 'replaceState'](ghi === 'moi' ? {} : history.state, '', location.pathname + location.search + '#' + k + (con ? '&' + con : '')); }
    };
    thDoiTab(tabDC(), true);
    nutTab.forEach(function (b, i) {
      b.addEventListener('click', function () { thDoiTab(b.getAttribute('data-tab'), 'moi'); var y = box.getBoundingClientRect().top; if (y < 0) window.scrollTo(0, window.pageYOffset + y - 8); });
      b.addEventListener('keydown', function (e) { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault(); var n = nutTab[(i + (e.key === 'ArrowRight' ? 1 : nutTab.length - 1)) % nutTab.length]; n.focus(); n.click(); });
    });
    window.addEventListener('popstate', function (e) {   // Quay lại, Tiến tới, sửa tay phần # trên địa chỉ
      var k = tabDC(), m = {}; thDoiTab(k);
      location.hash.replace(/^#/, '').split('&').forEach(function (kv) { var a = kv.split('='); if (a[1]) m[a[0]] = decodeURIComponent(a[1]); });
      if (k === 'bieu-do' && m.ma && m.ma + m.pp !== KB_DANG && window.ITCC_KB && ITCC_KB.chonMa) ITCC_KB.chonMa(m.ma, m.pp);
      if (e.state && e.state.y != null) window.scrollTo(0, e.state.y);
    });
    var V = { kb: null, cb: null };
    var veV = function () { if (V.kb && V.cb) veViec(V.kb, V.cb, V.sap || [], t); }; window.ITCC_VE_VIEC = veV;
    var loi = function (id) { return function () { var e = document.getElementById(id); if (e) e.innerHTML = '<p class="sub">Không tải được. Thử tải lại trang.</p>'; }; };
    // ===== Nhịp bán tháo (dac-ta/nhip-ban-thao.md): máy nhà ghi bảng nhip_ban_thao mỗi tối; web chỉ vẽ. Lỗi hoặc chưa có dữ liệu thì ẩn khối =====
    api('/rest/v1/nhip_ban_thao?select=ngay,tt,vni,d1,dd20,r5,rong,g5,san,kl,giam_lien,them&order=ngay.desc&limit=250', {}, t).then(function (a) {
      var el = document.getElementById('th-nbt'); if (!el || !a || !a.length) return;
      var c = a[0], th = c.them || {}, ng = th.nguong || {}, ls = a.slice().reverse();
      var TEN = { BINH: 'Bình thường', CB: 'Áp lực bán', BT: 'Bán tháo', HET: 'Vừa hết bán tháo' };
      var p0 = function (x) { return x == null ? '—' : Math.round(Math.abs(x) * 100) + '%'; };
      var p1 = function (x) { return x == null ? '—' : pct(x); };
      var ngan = function (d) { return d.slice(8, 10) + '/' + d.slice(5, 7); };
      var MO = { BINH: 'Chưa có dấu hiệu bán mạnh.',
        CB: 'Chỉ số cách đỉnh 20 phiên từ ' + p0(ng.cb_dd) + ', dưới ' + p0(ng.cb_rong) + ' mã trên MA50.',
        BT: 'Cách đỉnh từ ' + p0(ng.dd) + ', trong 5 phiên có phiên từ ' + p0(ng.g5) + ' mã giảm 5%, dưới ' + p0(ng.rong) + ' mã trên MA50.',
        HET: 'Trong ' + (ng.het || 15) + ' phiên sau phiên bán tháo gần nhất; phương pháp XA còn xét tín hiệu.' };
      var cuoiBT = -1; a.some(function (r, i) { if (r.tt === 'BT') { cuoiBT = i; return true; } });
      var them1 = c.tt === 'BT' ? 'Bán tháo ' + (th.so_phien_bt || 1) + ' phiên liên tiếp.' : c.tt === 'HET' && cuoiBT > 0 ? 'Phiên bán tháo gần nhất ' + ngan(a[cuoiBT].ngay) + ', cách ' + cuoiBT + ' phiên.' : c.tt === 'CB' && cuoiBT > 0 && cuoiBT < (ng.het || 15) ? 'Phiên bán tháo gần nhất ' + ngan(a[cuoiBT].ngay) + ', cách ' + cuoiBT + ' phiên: phương pháp XA vẫn xét tín hiệu.' : '';
      var o = function (nhan, gt, ghi, dat) { return '<div><span>' + nhan + '</span><b' + (dat ? ' class="dat"' : '') + '>' + gt + '</b><small>' + ghi + '</small></div>'; };
      var dem = {}; ls.forEach(function (r) { dem[r.tt] = (dem[r.tt] || 0) + 1; });
      var bt = th.bt, k = bt && bt.kiem, xa = th.xa || [], khoe = th.khoe || [];
      // So nhịp hiện tại với các nhịp bán tháo cũ (them.so, máy nhà tính; dac-ta/nhip-ban-thao.md mục 9). Bình thường hoặc thiếu số thì không vẽ
      var veSo = function (s) {
        if (!s || c.tt === 'BINH' || !s.dai || !s.duong || !s.duong.length) return '';
        var hep = window.innerWidth < 700, W = hep ? 340 : 640, H = hep ? 190 : 220, L = 40, R = 10, T = 10, B = 28, K = s.k || 60, d = s.dai;
        var all = d.p10.concat(d.p90, s.duong).filter(function (x) { return x != null; });
        var lo = Math.floor(Math.min.apply(null, all) * 20) / 20, hi = Math.max(0.05, Math.ceil(Math.max.apply(null, all) * 20) / 20);
        var X = function (k) { return (L + k / K * (W - L - R)).toFixed(1); }, Y = function (v) { return (T + (hi - v) / (hi - lo) * (H - T - B)).toFixed(1); };
        var dg = function (a) { return a.map(function (v, k) { return v == null ? null : X(k) + ',' + Y(v); }).filter(Boolean); };
        var vung = function (tr, du) { return dg(tr).concat(dg(du).reverse()).join(' '); };
        var luoi = ''; for (var g = hi; g >= lo - 1e-9; g -= 0.05) luoi += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(g) + '" y2="' + Y(g) + '" stroke="currentColor" stroke-opacity="' + (Math.abs(g) < 1e-9 ? '.55' : '.12') + '"/><text x="' + (L - 5) + '" y="' + (+Y(g) + 4) + '" text-anchor="end">' + Math.round(g * 100) + '%</text>';
        var truc = ''; for (var k = 0; k <= K; k += hep ? 20 : 10) truc += '<text x="' + X(k) + '" y="' + (H - 12) + '" text-anchor="' + (k === 0 ? 'start' : k === K ? 'end' : 'middle') + '">' + k + '</text>';
        var n = s.duong.length - 1, cx = X(Math.min(n, K)), cy = Y(s.duong[n]);
        var svg = '<svg class="nbt-sn-bd" viewBox="0 0 ' + W + ' ' + H + '" style="max-width:' + W + 'px" role="img" aria-label="VN-Index so với đỉnh theo số phiên: nhịp hiện tại ' + p1(s.dd) + ' sau ' + s.so_phien + ' phiên; số giữa của ' + s.n + ' nhịp cũ ở cùng số phiên ' + p1(d.p50[Math.min(n, K)]) + '">' +
          luoi + truc + '<text x="' + (W - R) + '" y="' + (H - 1) + '" text-anchor="end">số phiên sau đỉnh</text>' +
          '<polygon points="' + vung(d.p90, d.p10) + '" fill="currentColor" fill-opacity=".10"/><polygon points="' + vung(d.p75, d.p25) + '" fill="currentColor" fill-opacity=".16"/>' +
          '<polyline points="' + dg(d.p50).join(' ') + '" fill="none" stroke="currentColor" stroke-opacity=".6" stroke-width="1.5" stroke-dasharray="5 4"/>' +
          '<polyline points="' + dg(s.duong).join(' ') + '" fill="none" stroke="#D71920" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="' + cx + '" cy="' + cy + '" r="4" fill="#D71920"/></svg>';
        var diem = s.dinh.vni == null ? '' : ' (' + Number(s.dinh.vni).toLocaleString('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' điểm)';
        var ds = s.do_sau || {}, td = s.toi_day || {}, tg = s.tuong_duong || {}, gt = tg.giam_them;
        var hang = [5, 10, 20].map(function (k) { var x = (tg.sau || {})[k]; return x ? '<tr><td>' + k + ' phiên</td><td>' + p1(x.giua) + '</td><td>' + x.tang + '/' + x.n + '</td><td>' + p1(x.xau) + '</td><td>' + p1(x.tot) + '</td></tr>' : ''; }).join('');
        return '<div class="nbt-sn"><h3>Nhịp này so với ' + s.n + ' nhịp bán tháo từ ' + s.tu + '</h3>' +
          '<div class="nbt-so nbt-so3">' +
          o('Đã giảm từ đỉnh', p1(s.dd), 'đỉnh ' + ngayVN(s.dinh.ngay) + diem + ', ' + s.so_phien + ' phiên' + (s.sau_nhat < s.dd - 0.0005 ? '; lúc sâu nhất ' + p1(s.sau_nhat) : ''), false) +
          o('Độ sâu ' + s.n + ' nhịp cũ', p1(ds.p50), 'số giữa; nửa số nhịp từ ' + p1(ds.p25) + ' tới ' + p1(ds.p75) + ', sâu nhất ' + p1(ds.sau_nhat) + ' · ' + ds.sau_hon + '/' + s.n + ' nhịp sâu hơn nhịp này', false) +
          o('Từ đỉnh tới đáy', td.p50 + ' phiên', 'số giữa; nửa số nhịp từ ' + td.p25 + ' tới ' + td.p75 + ' phiên, dài nhất ' + td.dai_nhat, false) + '</div>' +
          '<div class="nbt-sn-2"><div>' + svg + '<p class="nbt-sn-cg"><span><i class="ht"></i>Nhịp hiện tại</span><span><i class="g"></i>Số giữa nhịp cũ</span><span><i class="d1"></i>Nửa số nhịp</span><span><i class="d2"></i>8 trên 10 nhịp</span></p></div>' +
          '<div>' + (tg.n ? '<p class="nbt-sn-t"><b>' + tg.n + '/' + s.n + ' nhịp cũ</b> từng giảm tới mức hiện tại (' + p1(s.dd) + ' từ đỉnh). Kể từ phiên đó, VN-Index đi tiếp:</p>' +
            '<table class="nbt-sn-b"><thead><tr><th>Sau</th><th>Số giữa</th><th>Nhịp tăng</th><th>Xấu nhất</th><th>Tốt nhất</th></tr></thead><tbody>' + hang + '</tbody></table>' +
            (gt ? '<p class="nbt-sn-t">Trong 20 phiên kế tiếp, <b>' + gt.tu3 + '/' + tg.n + ' nhịp còn giảm thêm từ 3%</b>, ' + gt.tu5 + '/' + tg.n + ' nhịp từ 5%; số giữa giảm thêm ' + p1(gt.giua) + ', xấu nhất ' + p1(gt.xau) + '.</p>' : '')
            : '<p class="nbt-sn-t">Chưa nhịp nào trong ' + s.n + ' nhịp cũ giảm sâu bằng mức hiện tại (' + p1(s.dd) + ' từ đỉnh), nên không có số so sánh cho các phiên tới.</p>') + '</div></div>' +
          '<p class="nbt-sn-ghi"><b>' + s.n + ' nhịp là ít mẫu.</b> Các nhịp cũ đều đã thành bán tháo nên dải của chúng sâu hơn một đợt giảm thông thường' + (s.co_bt ? '' : '; nhịp hiện tại chưa có phiên bán tháo, tính từ đỉnh 20 phiên gần nhất') + '. Đỉnh của mỗi nhịp là mức đóng cửa cao nhất trong 20 phiên trước phiên bán tháo đầu tiên. Thống kê quá khứ, không phải dự báo, không phải khuyến nghị đầu tư.</p></div>';
      };
      el.innerHTML = '<details class="nbt"' + (c.tt === 'BINH' ? '' : ' open') + '><summary>Nhịp bán tháo <span class="nbt-nhan t-' + c.tt + '">' + TEN[c.tt] + '</span><small>' + ngayVN(c.ngay) + ' · VN-Index cách đỉnh 20 phiên ' + p1(c.dd20) + ' · ' + p0(c.rong) + ' mã trên MA50 · ' + p0(c.g5) + ' mã giảm từ 5%</small></summary>' +
        '<ol class="nbt-thang" aria-label="Thang trạng thái thị trường">' + ['BINH', 'CB', 'BT', 'HET'].map(function (x) { var on = x === c.tt; return '<li class="t-' + x + (on ? ' on" aria-current="step' : '') + '"><b>' + TEN[x] + '</b>' + MO[x] + (on && them1 ? ' ' + them1 : '') + '</li>'; }).join('') + '</ol>' +
        '<div class="nbt-so">' +
        o('VN-Index ' + fmt(c.vni), p1(c.d1), '5 phiên ' + p1(c.r5) + (c.giam_lien > 1 ? ' · giảm ' + c.giam_lien + ' phiên liền' : ''), false) +
        o('Cách đỉnh 20 phiên', p1(c.dd20), 'mức bán tháo: từ −' + p0(ng.dd), c.dd20 != null && c.dd20 <= ng.dd) +
        o('Mã trên MA50', p0(c.rong), 'mức bán tháo: dưới ' + p0(ng.rong), c.rong != null && c.rong < ng.rong) +
        o('Mã giảm từ 5%', p0(c.g5), 'mức bán tháo: từ ' + p0(ng.g5) + ' · sát sàn ' + p0(c.san), c.g5 != null && c.g5 >= ng.g5) +
        o('Giá trị giao dịch', c.kl == null ? '—' : String(c.kl.toFixed(1)).replace('.', ',') + ' lần', 'so với trung bình 20 phiên · ' + (th.n || '—') + ' mã', false) + '</div>' +
        '<div class="nbt-dai" role="img" aria-label="Trạng thái ' + ls.length + ' phiên gần nhất: ' + ['BT', 'HET', 'CB', 'BINH'].map(function (x) { return (dem[x] || 0) + ' phiên ' + TEN[x].toLowerCase(); }).join(', ') + '">' +
        ls.map(function (r) { return '<i class="t-' + r.tt + '" title="' + ngayVN(r.ngay) + ': ' + TEN[r.tt] + ', cách đỉnh ' + p1(r.dd20) + '"></i>'; }).join('') + '</div>' +
        '<div class="nbt-truc"><span>' + ngayVN(ls[0].ngay) + '</span><span class="nbt-cg">' + ['BT', 'HET', 'CB', 'BINH'].map(function (x) { return '<span><i class="t-' + x + '"></i>' + TEN[x] + ' ' + (dem[x] || 0) + '</span>'; }).join('') + '</span><span>' + ngayVN(c.ngay) + '</span></div>' +
        veSo(th.so) +
        '<div class="nbt-2"><div><h3>Tín hiệu Xả đáy khối lượng lớn (XA)</h3><p class="sub">Mã giảm từ 12% trong 5 phiên, đóng cửa sát đáy phiên, khối lượng từ 2 lần trung bình, khi thị trường có phiên bán tháo trong ' + (ng.het || 15) + ' phiên. Đang chạy thử.</p>' +
        (xa.length ? '<div class="nbt-ma">' + xa.map(function (x) { return '<button type="button" data-ma="' + esc(x.ma) + '" data-pp="XA"><b>' + esc(x.ma) + '</b>' + (x.tt === 'MUA' ? 'Mua mới' : 'Đang giữ') + (x.ngay ? ' ' + ngan(x.ngay) : '') + (x.gia ? ' · giá ' + fmt(x.gia) : '') + (x.cat ? ' · cắt lỗ dưới ' + fmt(x.cat) : '') + '</button>'; }).join('') + '</div><p class="sub nbt-ty">Gợi ý 5% vốn mỗi mã, tối đa 4 mã, chỉ dùng tiền đang rảnh.</p>' : '<p class="sub" style="margin:0">Chưa có mã nào có tín hiệu.</p>') + '</div>' +
        '<div><h3>Mã khỏe hơn chỉ số</h3><p class="sub">Lãi 20 phiên cao hơn VN-Index, giá trên MA50. Chỉ để theo dõi: mua theo danh sách này không có lợi thế trong quá khứ.</p>' +
        (khoe.length ? '<div class="nbt-ma">' + khoe.map(function (x) { return '<button type="button" data-ma="' + esc(x.ma) + '" data-pp="BOT"><b>' + esc(x.ma) + '</b><span class="tang">' + p1(x.lai) + '</span></button>'; }).join('') + '</div>' : '<p class="sub" style="margin:0">Không có mã nào đạt.</p>') + '</div></div>' +
        '<p class="nbt-ghi">' + (bt ? 'Backtest XA từ ' + bt.tu + ', đã trừ phí: ' + fmt(bt.so_lenh) + ' lệnh ở ' + bt.so_nhip + ' nhịp, thắng ' + Math.round(bt.thang * 100) + '%, lãi trung bình ' + pct(bt.lai_tb) + '/lệnh, lệnh xấu nhất ' + pct(bt.xau_nhat) + (k ? ' (từ ' + k.tu + ': ' + k.so_lenh + ' lệnh, ' + pct(k.lai_tb) + '/lệnh)' : '') + '. <b>Ít mẫu</b>, luật tìm ra sau khi xem số nên kết quả thật có thể kém hơn. ' : '') + 'Thông tin tham khảo, không phải khuyến nghị đầu tư.</p></details>';
      el.hidden = false;
      el.addEventListener('click', function (e) { var b = e.target.closest('button[data-ma]'); if (b) moBieuDo(b.getAttribute('data-ma'), b.getAttribute('data-pp')); });
    }).catch(function () {});
    // Tín hiệu trong phiên: tin mua đã báo Telegram (bảng canh_bao_phien), buổi tối đánh dấu giữ được tới đóng cửa hay không
    var napTP = function () {
      api('/rest/v1/canh_bao_phien?select=ngay,ma,phuong_phap,gio,gia,noi_dung,xac_nhan&order=ngay.desc,gio.desc,ma.asc&limit=300', {}, t).then(function (a) {
        V.cb = a; veV(); if (typeof veSap === 'function' && SAP.length) veSap();
        var ngays = a.map(function (x) { return x.ngay; }).filter(function (d, i, m) { return m.indexOf(d) === i; }).slice(0, 5);
        // từ 14:00 (Hưng 10/12/2026): đủ điều kiện là mua chính thức ở giá lúc báo; đóng cửa không còn đủ điều kiện thì vẫn đã mua (ghi chú)
        var TTX = function (x) { var xn = laXN(x.phuong_phap, x.gio);
          return xn ? '<span class="tag pos">Mua (xác nhận ' + esc(String(x.gio).slice(0, 5)) + ')</span>' + (x.xac_nhan === false ? ' <span class="tag mid">Đóng cửa không còn đủ điều kiện</span>' : '') :
            x.xac_nhan === true ? '<span class="tag pos">Đã xác nhận</span>' : x.xac_nhan === false ? '<span class="tag neg">Không giữ được tới đóng cửa</span>' : '<span class="tag mid">Tạm tính</span>'; };
        var bang = function (ds) { return '<div class="th-cuon"><table class="rt"><thead><tr><th>Giờ báo</th><th>Mã</th><th>Kết quả</th><th>Phương pháp</th><th class="r">Giá lúc báo</th><th>Ghi chú</th></tr></thead><tbody>' +
          ds.map(function (x) { return '<tr tabindex="0" data-pp="' + esc(x.phuong_phap) + '"><td>' + esc(x.gio || '') + '</td><td><b>' + esc(x.ma) + '</b></td><td>' + TTX(x) + '</td><td>' + esc(tenPP(x.phuong_phap)) + '</td><td class="r">' + fmt(x.gia) + '</td><td class="dai">' + esc(x.noi_dung || '') + '</td></tr>'; }).join('') + '</tbody></table></div>'; };
        var dau = ngays[0], hn = a.filter(function (x) { return x.ngay === dau; });
        var dem = document.getElementById('dem-tp'); if (dem) dem.textContent = dau ? hn.length + ' mã phiên ' + ngayVN(dau) : 'chưa có';
        var cho = hn.filter(function (x) { return x.xac_nhan == null; }).length;
        document.getElementById('tp-box').innerHTML = !a.length ? '<p class="sub">Chưa có tín hiệu nào được báo trong phiên.</p>' :
          '<p class="sub" style="margin:0">Phiên ' + ngayVN(dau) + ': ' + hn.length + ' mã đã báo Telegram' + (cho ? '.' : ', đã đối chiếu giá đóng cửa.') + '</p>' + bang(hn) +
          ngays.slice(1).map(function (d) { var ds = a.filter(function (x) { return x.ngay === d; }), ok = ds.filter(function (x) { return x.xac_nhan === true; }).length;
            return '<details><summary>Phiên ' + ngayVN(d) + ' <small>' + ds.length + ' mã · giữ được ' + ok + '/' + ds.length + '</small></summary>' + bang(ds) + '</details>'; }).join('');
      }).catch(function () { loi('tp-box')(); V.cb = V.cb || []; veV(); });
    };
    napTP();
    setInterval(function () { var g = new Date(); if (g.getDay() > 0 && g.getDay() < 6 && g.getHours() >= 9 && g.getHours() < 16 && !document.hidden) napTP(); }, 300000);   // trong giờ giao dịch: hỏi lại 5 phút/lần như lịch báo
    ViThe.dl = { vt: null, lenh: null, t: t };
    api('/rest/v1/kich_ban?select=ma,phuong_phap,trang_thai,vt:them->vt,lb:them->lenh_ban,tre:them->tre,tyt:them->ty_trong,cat_loi1,gia,ngay,ngay_tin_hieu&or=(trang_thai.not.like.KHONG*,them->vt.not.is.null)', {}, t).then(function (a) {
      V.kb = a; veV();
      // độ mới dữ liệu (Hưng duyệt 11/12/2026): phiên đã đóng cửa gần nhất = ngày mới nhất trong nen_ngay (ghi sau 15:00 mỗi phiên, tự bỏ ngày nghỉ)
      var nk = a.reduce(function (m, r) { return r.ngay > m ? r.ngay : m; }, '');
      api('/rest/v1/nen_ngay?select=ngay&order=ngay.desc&limit=1', {}, t).then(function (x) {
        var L = x && x[0] && x[0].ngay, el = document.getElementById('th-cu'); if (!el || !L) return;
        if (nk < L) { el.innerHTML = '<b>Dữ liệu tín hiệu chưa cập nhật phiên ' + L.slice(8, 10) + '/' + L.slice(5, 7) + ', đừng dùng để tư vấn.</b> Số đang hiện tính đến phiên ' + (nk ? nk.slice(8, 10) + '/' + nk.slice(5, 7) : '—') + '.'; el.hidden = false; }
        else el.hidden = true;
      }).catch(function () {});
      ViThe.dl.vt = a.filter(function (r) { return r.vt; }).map(function (r) { return { ma: r.ma, phuong_phap: r.phuong_phap, trang_thai: r.trang_thai, cat_loi1: r.cat_loi1, gia: r.gia, ngay: r.ngay, them: { vt: r.vt, lenh_ban: r.lb } }; }); ViThe.ve();
    }).catch(function () { loi('vh')(); loi('vh-thu')(); loi('nganh-box')(); loi('vt-box')(); document.getElementById('vh-sub').textContent = ''; });
    api('/rest/v1/lenh_dong?select=ma,phuong_phap,ngay_mua,ngay_ban,gia_von,gia_ban,lai,ly_do,so_phien,ty_trong,theo_doi&order=ngay_ban.desc&limit=5000', {}, t)
      .then(function (a) { ViThe.dl.lenh = a; ViThe.ve(); }).catch(loi('ls-box'));
    // Sổ lệnh thật (chỉ ghi thêm): lệnh có cả mua lẫn bán được ghi đúng phiên. lenh_dong = mô phỏng lại theo luật hôm nay.
    api('/rest/v1/lenh_that?select=ma,phuong_phap,ngay_mua,ngay_ban,gia_von,gia_ban,lai,ly_do,so_phien,theo_doi&ngay_ban=not.is.null&order=ngay_ban.desc&limit=5000', {}, t)
      .then(function (a) { ViThe.dl.that = a; ViThe.ve(); }).catch(function () { ViThe.dl.that = null; ViThe.ve(); });
    api('/rest/v1/tin_hieu?select=*&order=ngay.desc,ma.asc&limit=200', {}, t).then(function (th) {
      var tag = { MUA: '<span class="tag pos">Mua</span>', BAN: '<span class="tag neg">Bán</span>', THEO_DOI: '<span class="tag mid">Theo dõi</span>' };
      var lop = { UP: 'Uptrend', SIDE2: 'Sideway' };
      document.getElementById('th-bot').innerHTML = th.length ? '<details><summary>Tín hiệu Bot 3 lớp gần đây <small>' + th.length + ' tín hiệu, mới nhất ' + ngayVN(th[0].ngay) + '</small></summary><div class="th-cuon"><table class="rt"><thead><tr><th>Ngày</th><th>Mã</th><th>Tín hiệu</th><th>Lớp</th><th class="r">Giá</th><th>Ghi chú</th></tr></thead><tbody>' +
        th.map(function (s) { return '<tr tabindex="0" data-pp="' + (s.lop === 'SIDE2' ? 'SW' : 'BOT') + '"><td>' + ngayVN(s.ngay) + '</td><td><b>' + s.ma + '</b></td><td>' + (tag[s.hanh_dong] || s.hanh_dong) + '</td><td>' + (lop[s.lop] || s.lop) + '</td><td class="r">' + fmt(s.gia) + '</td><td class="dai">' + esc(s.ghi_chu || '') + '</td></tr>'; }).join('') + '</tbody></table></div></details>' : '';
    }).catch(function () {});
    api('/rest/v1/backtest_ma?select=phuong_phap,chuoi_thua,so_lenh&ma=eq.TAT_CA', {}, t).then(function (a) { var o = {}; a.forEach(function (r) { o[r.phuong_phap] = r; }); ViThe.dl.ct = o; ViThe.ve(); }).catch(function () {});
    api('/rest/v1/backtest?select=ten,ket_qua', {}, t).then(function (bt) {
      var bo = function (b) { return /không dùng/i.test(b.ten); }, phu = function (b) { return /tham khảo/i.test(b.ten) ? 1 : 0; };
      ViThe.dl.bt = tomBT(bt.filter(function (b) { return !bo(b); })); ViThe.ve();
      var dung = bt.filter(function (b) { return !bo(b); }).sort(function (a, b) { return phu(a) - phu(b); }), thu = bt.filter(bo);
      var veBT = function (b) {
        var k = b.ket_qua || {}, d = k.dong || [], c = d.filter(function (x) { return /đang chạy/i.test(x.ten); })[0] || d[d.length - 1];
        return '<details><summary>' + esc(b.ten) + (c ? '<small>' + fmt(c.so_lenh) + ' lệnh · thắng ' + Math.round(c.thang * 100) + '% · lãi TB ' + pct(c.lai_tb) + '/lệnh</small>' : '') + '</summary><div class="th-cuon"><table class="rt"><thead><tr><th>Nhóm lệnh</th><th class="r">Số lệnh</th><th class="r">Thắng</th><th class="r">Lãi TB/lệnh</th></tr></thead><tbody>' +
          d.map(function (x) { return '<tr' + (x === c ? ' class="best"' : '') + '><td class="dai">' + esc(x.ten) + '</td><td class="r">' + fmt(x.so_lenh) + '</td><td class="r">' + Math.round(x.thang * 100) + '%</td><td class="r">' + pct(x.lai_tb) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
          (k.ghi_chu ? '<p class="sub" style="margin:8px 0 0;line-height:1.6">' + esc(k.ghi_chu) + '</p>' : '') + '</details>';
      };
      document.getElementById('bt-box').innerHTML = bt.length ? dung.map(veBT).join('') +
        (thu.length ? '<details class="bt-thu"><summary>Đã thử, không dùng <small>' + thu.length + ' cách</small></summary><div style="display:flex;flex-direction:column;gap:8px;margin-top:8px">' + thu.map(function (b) { return veBT({ ten: b.ten.replace(/\s*[—–-]?\s*\(?đã thử, không dùng\)?/i, ''), ket_qua: b.ket_qua }); }).join('') + '</div></details>' : '') : '<p class="sub">Chưa có kết quả backtest.</p>';
    }).catch(loi('bt-box'));
    // ===== Chú giải phương pháp (dac-ta/tin-hieu.md 9.1): luật lấy từ them.luat trong kich_ban (máy nhà ghi), backtest từ bảng backtest =====
    var CG = [   // chip chú giải kiêm bộ chọn phương pháp, Soi mã, nút lọc Sắp có. Bỏ một phương pháp: xóa dòng của nó (ẩn tạm: thêm vào PP_AN)
      ['GCMA', 'Giao cắt MA20/50'],
      ['BOT', 'Xu hướng tăng'],
      ['EMA', 'EMA9 cắt EMA26: vào sớm', 1],
      ['MR', 'MACD + RSI'],
      ['SW', 'Đi ngang: mua đáy 2'],
      ['TANG', 'Tăng trưởng lợi nhuận'],
      ['R2', 'RSI(2) bắt nhịp hồi', 1],
      ['ST', 'Supertrend', 1],
      ['GX', 'MA50 cắt MA200', 1],
      ['SEPA', 'SEPA Minervini', 1],
      ['P3', 'Hồi sau 3 phiên giảm', 1],
      ['IBS', 'IBS thấp trong xu hướng tăng', 1],
      ['GS', 'Giảm sâu 5 phiên', 1],
      ['DAY', 'Dò đáy', 1],
      ['XA', 'Xả đáy khối lượng lớn', 1],
      ['MA', 'Hồi về MA20/50', 2],
      ['NEN', 'Nền giá', 2],
      ['FIBO', 'Fibonacci', 2],
      ['RSI', 'RSI hồi', 2]
    ].filter(function (c) { return PP_AN.indexOf(c[0]) < 0; }).sort(function (a, b) { return (a[2] || 0) - (b[2] || 0); }), luatCG = {};
    var elCG = document.getElementById('th-cg');
    elCG.innerHTML = CG.map(function (c, i) { return (!i || (CG[i - 1][2] || 0) !== (c[2] || 0) ? '<span class="nh">' + ['Chính', 'Chạy thử', 'Tham khảo'][c[2] || 0] + '</span>' : '') + '<details data-pp="' + c[0] + '"><summary' + (c[2] === 1 ? ' class="thu" title="Đang chạy thử"' : c[2] === 2 ? ' class="tk" title="Tham khảo"' : '') + ' aria-label="' + c[0] + ', ' + esc(c[1]) + '"><b>' + c[0] + '</b><span class="ten">' + esc(c[1]) + '</span></summary><div class="luat"><p class="ghi">Đang tải luật…</p></div></details>'; }).join('');
    var veLuat = function (d) {
      var pp = d.getAttribute('data-pp'), c = CG.filter(function (x) { return x[0] === pp; })[0], b = (ViThe.dl && ViThe.dl.bt || {})[pp], o = d.querySelector('.luat');
      var ve = function () { o.innerHTML = '<p><b>' + pp + ' · ' + esc(c[1]) + '</b> · ' + (c[2] === 1 ? 'đang chạy thử (theo dõi)' : c[2] === 2 ? 'tham khảo' : 'phương pháp chính') + '</p>' + (luatCG[pp] ? '<p>' + esc(luatCG[pp]) + '</p>' : '<p class="ghi">Chưa có mô tả luật.</p>') +
        (b ? '<p class="ghi">Backtest: ' + fmt(b.so_lenh) + ' lệnh, thắng ' + Math.round(b.thang * 100) + '%, lãi TB ' + pct(b.lai_tb) + '/lệnh (sau phí).</p>' : '') + chuoiP(pp); };
    var chuoiP = function (pp) { var c = ViThe.dl && ViThe.dl.ct && ViThe.dl.ct[pp]; return c && c.chuoi_thua != null ? '<p class="ghi">Thua liên tiếp dài nhất: ' + fmt(c.chuoi_thua) + ' lệnh (gộp ' + fmt(c.so_lenh) + ' lệnh của các mã trong phạm vi từ 2012, xếp theo ngày bán).</p>' : ''; };
      if (pp in luatCG) return ve();
      api('/rest/v1/kich_ban?select=luat:them->>luat&phuong_phap=eq.' + pp + '&them->>luat=not.is.null&limit=1', {}, t).then(function (a) { luatCG[pp] = (a[0] || {}).luat || ''; ve(); }).catch(function () { o.innerHTML = '<p class="ghi">Không tải được luật.</p>'; });
    };
    var hep = function () { return document.documentElement.clientWidth <= 640; };
    var canLe = function (d) {   // màn hẹp: ô luật cố định ngay dưới hàng chip (hàng chip vuốt ngang); màn rộng: dời trái nếu tràn phải
      var o = d.querySelector('.luat');
      if (hep()) { o.style.left = ''; o.style.top = Math.round(d.querySelector('summary').getBoundingClientRect().bottom + 6) + 'px'; return; }
      o.style.top = ''; o.style.left = '0px'; var r = o.getBoundingClientRect(), w = document.documentElement.clientWidth; if (r.right > w - 12) o.style.left = Math.min(0, w - 12 - r.right) + 'px';
    };
    window.addEventListener('scroll', function () { if (hep()) elCG.querySelectorAll('details[open]').forEach(function (x) { x.open = false; }); }, { passive: true });
    elCG.querySelectorAll('details').forEach(function (d) {
      d.addEventListener('toggle', function () { if (d.open) { elCG.querySelectorAll('details[open]').forEach(function (x) { if (x !== d) x.open = false; }); veLuat(d); canLe(d); } });
      if (window.matchMedia && matchMedia('(hover:hover)').matches) { d.addEventListener('mouseenter', function () { d._hv = Date.now(); d.open = true; }); d.addEventListener('mouseleave', function () { d.open = false; }); }
      d.querySelector('summary').addEventListener('click', function (e) { if (window.ITCC_KB && ITCC_KB.chonPP) ITCC_KB.chonPP(d.getAttribute('data-pp')); if (d.open && Date.now() - (d._hv || 0) < 800) e.preventDefault(); });   // vừa rê chuột mở thì bấm không đóng lại
    });
    document.addEventListener('click', function (e) { if (!e.target.closest || !e.target.closest('#th-cg')) elCG.querySelectorAll('details[open]').forEach(function (x) { x.open = false; }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') elCG.querySelectorAll('details[open]').forEach(function (x) { x.open = false; }); });

    // ===== Sắp có tín hiệu mua (9.2): máy nhà ghi them.sap (câu còn thiếu + độ gần), web chỉ xếp và vẽ =====
    var moBieuDo = function (ma, pp) { thDoiTab('bieu-do', 'moi'); if (window.ITCC_KB && ITCC_KB.chonMa) ITCC_KB.chonMa(ma, pp); else history.replaceState(history.state, '', '#bieu-do&ma=' + ma + '&pp=' + pp); };   // biểu đồ chưa nạp xong: kich-ban.js đọc mã từ địa chỉ
    var SAP = [], sapLoc = '', SAP_TP = {};
    // Nhóm (Hưng 10/12/2026, TPB): mọi mã thẻ ghi "Sắp có tín hiệu mua" đều hiện, không giới hạn số mã. BOT chia nhóm:
    // 0 Có thể cắt hôm nay (giá trong phiên ≥ giá để EMA9 cắt lên EMA26, tạm tính), 1 Vừa cắt, 2 Sắp cắt · đủ điều kiện, 3 Sắp cắt · còn thiếu điều kiện; phương pháp khác: 4
    // Mua trong phiên từ 14:00 (Hưng 10/12/2026): báo trong phiên đã ghi canh_bao_phien BOT hôm nay lúc ≥ 14:00 thì nhóm -1 "Mua (xác nhận HH:MM)"
    var NHOM_SAP = ['Có thể cắt hôm nay (tạm tính)', 'Vừa cắt', 'Sắp cắt · đủ điều kiện', 'Sắp cắt · còn thiếu điều kiện', 'Gần đủ điều kiện mua', 'SEPA · Gần pivot'];
    var tpSap = function (r) { var x = SAP_TP[r.ma]; return x && r.sap.loai === 'sap' && r.sap.gia_cat && x.phien > r.ngay && x.gia >= r.sap.gia_cat ? x : null; };
    var xnSap = function (r) { return XN_PP.indexOf(r.phuong_phap) >= 0 && (V.cb || []).filter(function (x) { return x.ma === r.ma && x.phuong_phap === r.phuong_phap && x.ngay > r.ngay && String(x.gio || '') >= '14:00'; })[0] || null; };
    var nhomSap = function (r) { return xnSap(r) ? -1 : tpSap(r) ? 0 : r.sap.loai === 'vua' ? 1 : r.sap.loai === 'sap' ? (r.sap.du ? 2 : 3) : r.sap.loai === 'pivot' ? 5 : 4; };
    var canCat = function (r) { return r.sap.loai === 'sap' && r.sap.gia_cat && r.gia; };
    var htmlSap = function (s) {
      var c = tachSap(s.cau), dong = [c.chinh].concat(c.khac).join(' · ');
      return '<span' + (c.lyDo ? ' title="' + esc(c.lyDo) + '"' : '') + '>' + esc(dong) + '</span>' + (c.thieu.length ? '<span class="sap-t"><em>Còn thiếu</em>' + c.thieu.map(function (x) { return '<i>' + esc(x) + '</i>'; }).join('') + '</span>' : '');
    };
    var tenNhom = function (r) { return r.nh < 0 ? 'Mua (xác nhận trong phiên từ 14:00)' : NHOM_SAP[r.nh]; };
    var veSap = function () {
      var el = document.getElementById('sap-box'); if (!el) return;
      if (!SAP.length) { el.innerHTML = '<p class="sub">Phiên này chưa có mã nào gần đủ điều kiện mua.</p>'; return; }
      var pps = CG.map(function (c) { return c[0]; }).filter(function (k) { return SAP.some(function (r) { return r.phuong_phap === k; }); });
      var ds = SAP.filter(function (r) { return !sapLoc || r.phuong_phap === sapLoc; }), dem = {};
      ds = ds.map(function (r) { r.nh = nhomSap(r); return r; }).sort(function (a, b) { return a.nh - b.nh || b.sap.gan - a.sap.gan; });
      var nhTruoc = -2, coNhom = ds.some(function (r) { return r.nh < 4; });
      var ngay = SAP.reduce(function (a, r) { return r.ngay > a ? r.ngay : a; }, '');
      el.innerHTML = '<p class="sub">Tính lúc đóng cửa ' + ngayVN(ngay) + '. Thanh đỏ dài = rất gần.</p>' +
        (pps.length > 1 ? '<div class="loc" role="group" aria-label="Lọc theo phương pháp"><button type="button" data-l="" aria-pressed="' + !sapLoc + '">Tất cả</button>' + pps.map(function (k) { return '<button type="button" data-l="' + k + '" aria-pressed="' + (sapLoc === k) + '">' + k + '</button>'; }).join('') + '</div>' : '') +
        '<div class="th-cuon"><table class="rt"><thead><tr><th>Mã</th><th class="an-hep">Phương pháp</th><th>Còn thiếu</th><th class="r an-hep">Giá</th></tr></thead><tbody>' +
        ds.map(function (r) { var tp = tpSap(r), xn = r.nh < 0 && xnSap(r), dau = coNhom && r.nh !== nhTruoc ? '<tr class="sap-nh"><th colspan="4">' + tenNhom(r) + ' <b>' + ds.filter(function (x) { return x.nh === r.nh; }).length + '</b></th></tr>' : ''; nhTruoc = r.nh; return dau + '<tr tabindex="0" data-ma="' + esc(r.ma) + '" data-sp="' + esc(r.phuong_phap) + '"><td><b>' + esc(r.ma) + '</b>' + (r.sap.loai === 'vua' && thMoi()['V:' + r.phuong_phap + ':' + r.ma + ':' + r.sap.ngay_cat] ? '<span class="vh-moi">Mới</span>' : '') + '<small class="chi-hep">' + esc(r.phuong_phap) + '</small></td><td class="an-hep" title="' + esc(tenPP(r.phuong_phap)) + '"><b>' + esc(r.phuong_phap) + '</b><small>' + esc((CG.filter(function (c) { return c[0] === r.phuong_phap; })[0] || [0, ''])[1]) + '</small></td><td class="ghi"><div class="sap-d"><span class="gan-n" aria-hidden="true"><i style="width:' + Math.round(Math.max(0.06, Math.min(1, r.sap.gan)) * 100) + '%"></i></span>' + (xn ? '<span class="tag pos" style="margin-right:6px">Mua (xác nhận ' + esc(String(xn.gio).slice(0, 5)) + ')</span><b>Đã mua giá ' + fmt(xn.gia) + ' lúc ' + esc(String(xn.gio).slice(0, 5)) + ' (đủ điều kiện từ 14:00).</b>' : r.sap.loai ? '<span class="tag ' + (r.sap.loai === 'vua' ? 'pos' : 'mid') + '" style="margin-right:6px">' + (r.sap.loai === 'vua' ? 'Vừa cắt' : r.sap.loai === 'pivot' ? 'Gần pivot' : 'Sắp cắt') + '</span>' + (r.sap.ngoai_pv ? '<span class="tag" style="margin-right:6px;background:#EEEEEE;color:#555555" title="' + esc(r.sap.ngoai_pv) + '">Ngoài phạm vi</span>' : '') : '') + (tp && !xn ? '<b>Giá ' + fmt(tp.gia) + ' lúc ' + tp.luc + ' ≥ ' + fmt(r.sap.gia_cat) + ': EMA9 tạm tính cắt lên EMA26.</b> ' : '') + (xn ? '' : htmlSap(r.sap)) + (canCat(r) && !tp && !xn ? '<small class="chi-hep">Giá ' + fmt(r.gia) + ', cắt lên khi đóng cửa ≥ ' + fmt(r.sap.gia_cat) + '</small>' : '') + '</div></td><td class="r an-hep"><b>' + fmt(r.gia) + '</b>' + (canCat(r) && !tp && !xn ? '<small title="Giá đóng cửa để EMA9 cắt lên EMA26">cắt khi ≥ ' + fmt(r.sap.gia_cat) + ' (' + pct(r.sap.gia_cat / r.gia - 1) + ')</small>' : '') + '</td></tr>'; }).join('') +
        '</tbody></table></div>';
    };
    var elSap = document.getElementById('sap-box');
    elSap.addEventListener('click', function (e) { var b = e.target.closest('button[data-l]'); if (b) { sapLoc = b.getAttribute('data-l'); veSap(); return; } var tr = e.target.closest('tr[data-sp]'); if (tr) moBieuDo(tr.getAttribute('data-ma'), tr.getAttribute('data-sp')); });
    elSap.addEventListener('keydown', function (e) { var tr = e.target.closest('tr[data-sp]'); if (tr && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); moBieuDo(tr.getAttribute('data-ma'), tr.getAttribute('data-sp')); } });
    // Giá trong phiên (gia_hien_tai, 5 phút/lần) cho mã BOT Sắp cắt: giá ≥ gia_cat thì EMA9 tạm tính đã cắt lên EMA26
    var giaSap = function (tk) {
      var mas = SAP.filter(function (r) { return r.sap.gia_cat; }).map(function (r) { return r.ma; }).filter(function (m, i, a) { return a.indexOf(m) === i; });
      if (!mas.length) return;
      api('/rest/v1/gia_hien_tai?select=ma,phien,gia,cap_nhat&ma=in.(' + mas.join(',') + ')', {}, tk).then(function (a) {
        SAP_TP = {}; a.forEach(function (x) { if (x.gia) SAP_TP[x.ma] = { gia: +x.gia, phien: x.phien, luc: new Date(Date.parse(x.cap_nhat) + 7 * 36e5).toISOString().slice(11, 16) }; });
        veSap(); veV();
      }).catch(function () {});
    };
    api('/rest/v1/kich_ban?select=ma,phuong_phap,gia,ngay,sap:them->sap&them->sap=not.is.null', {}, t).then(function (a) {
      SAP = a.filter(function (r) { return r.sap && r.sap.cau && PP_AN.indexOf(r.phuong_phap) < 0; }); veSap(); V.sap = SAP; veV();
      giaSap(t); setInterval(function () { if (!document.hidden) phien().then(function (p) { if (p) giaSap(p.access_token); }); }, 5 * 6e4);
    }).catch(loi('sap-box'));

    // ===== Danh mục khách (mục 16): máy nhà ghi danh_muc_khach mỗi tối, giá trong phiên từ gia_hien_tai =====
    var DK = [], DK_TP = {};
    // trạng thái theo mức giá: [thứ tự gấp, chữ, màu nhãn]
    var ttDK = function (r, g) {
      if (r.rui_ro == null) return [6, 'Chưa đặt mức', ''];
      if (g < r.rui_ro) return [0, 'Dưới ngưỡng rủi ro', 'neg'];
      if (g / r.rui_ro - 1 <= 0.03) return [1, 'Sát ngưỡng rủi ro', 'mid'];
      if (g >= r.muc_tieu) return [2, 'Đạt mục tiêu', 'pos'];
      return g < r.vung_duoi ? [3, 'Dưới vùng tích lũy', 'mid'] : g <= r.vung_tren ? [4, 'Trong vùng tích lũy', 'pos'] : [5, 'Trên vùng tích lũy', ''];
    };
    var thuocDK = function (r, g) {
      if (r.rui_ro == null) return '';
      var a = Math.min(r.rui_ro, g) * 0.985, b = Math.max(r.muc_tieu, g) * 1.015, x = function (v) { return ((v - a) / (b - a) * 100).toFixed(1) + '%'; };
      return '<span class="dk-t" role="img" aria-label="Ngưỡng rủi ro ' + fmt(r.rui_ro) + ', vùng tích lũy ' + fmt(r.vung_duoi) + ' đến ' + fmt(r.vung_tren) + ', mục tiêu ' + fmt(r.muc_tieu) + ', giá ' + fmt(g) + '" title="Rủi ro ' + fmt(r.rui_ro) + ' · tích lũy ' + fmt(r.vung_duoi) + '–' + fmt(r.vung_tren) + ' · mục tiêu ' + fmt(r.muc_tieu) + '">' +
        '<i class="v" style="left:' + x(r.vung_duoi) + ';width:' + ((r.vung_tren - r.vung_duoi) / (b - a) * 100).toFixed(1) + '%"></i><i class="r" style="left:' + x(r.rui_ro) + '"></i><i class="m" style="left:' + x(r.muc_tieu) + '"></i><i class="g" style="left:' + x(g) + '"></i></span>';
    };
    var veDK = function () {
      var el = document.getElementById('dk-box'), ngay = DK.reduce(function (a, r) { return r.ngay > a ? r.ngay : a; }, '');
      if (!DK.length) { el.innerHTML = '<p class="sub">Chưa có danh mục. Tạo Watchlist có tên bắt đầu bằng "Khuyến nghị", khối này hiện sau lần cập nhật buổi tối.</p>'; return; }
      var ds = DK.map(function (r) { var x = DK_TP[r.ma], tp = x && x.phien > r.ngay ? x : null, g = tp ? tp.gia : +r.gia; return { r: r, tp: tp, g: g, pct: tp ? (tp.pct == null ? null : tp.pct / 100) : r.pct, tt: ttDK(r, g) }; })
        .sort(function (a, b) { return a.tt[0] - b.tt[0] || a.r.thu_tu - b.r.thu_tu; });
      var gap = ds.filter(function (o) { return o.tt[0] <= 2; }).length, gio = ds.reduce(function (a, o) { return o.tp && o.tp.luc > a ? o.tp.luc : a; }, '');
      document.getElementById('dem-dk').textContent = ds.length + ' mã' + (gap ? ' · ' + gap + ' cần xem lại' : '');
      el.innerHTML = '<p class="sub">' + (gio ? 'Giá trong phiên lúc ' + gio : 'Giá đóng cửa ' + ngayVN(ngay)) + '. <span class="dk-cg"><i class="r"></i>Ngưỡng rủi ro <i class="v"></i>Vùng tích lũy <i class="m"></i>Mục tiêu <i class="g"></i>Giá</span></p>' +
        '<div class="th-cuon"><table class="rt dk"><thead><tr><th>Mã</th><th class="r an-hep">Giá</th><th>Vị trí giá</th><th class="r an-hep">Tới rủi ro</th><th class="r an-hep">Tới mục tiêu</th><th class="an-hep">Sự kiện gần nhất</th></tr></thead><tbody>' +
        ds.map(function (o) { var r = o.r, co = r.rui_ro != null, rr = co ? pct(r.rui_ro / o.g - 1) : '—', mt = co ? pct(r.muc_tieu / o.g - 1) : '—', p = '<span' + mauV(o.pct) + '>' + pct(o.pct) + '</span>';
          return '<tr tabindex="0" data-ma="' + esc(r.ma) + '"><td><b>' + esc(r.ma) + '</b><small class="chi-hep">' + fmt(o.g) + '<br>' + p + '</small></td><td class="r an-hep"><b>' + fmt(o.g) + '</b><small>' + p + '</small></td>' +
            '<td>' + thuocDK(r, o.g) + '<span class="tag ' + o.tt[2] + '">' + o.tt[1] + '</span>' + (co ? '<small class="chi-hep">Tới rủi ro ' + rr + ' · mục tiêu ' + mt + '</small>' : '') + '</td>' +
            '<td class="r an-hep">' + rr + (co ? '<small>' + fmt(r.rui_ro) + '</small>' : '') + '</td><td class="r an-hep">' + mt + (co ? '<small>' + fmt(r.muc_tieu) + '</small>' : '') + '</td>' +
            '<td class="an-hep ghi">' + (r.sk && r.sk.length ? '<b>' + ngayVN(r.sk_ngay).slice(0, 5) + '</b> ' + esc(r.sk.join(', ').replace(/(🟢|🔴|🎯) /g, '')) : '—') + '</td></tr>'; }).join('') + '</tbody></table></div>';
    };
    var giaDK = function (tk) {
      if (!DK.length) return;
      api('/rest/v1/gia_hien_tai?select=ma,phien,gia,pct,cap_nhat&ma=in.(' + DK.map(function (r) { return r.ma; }).join(',') + ')', {}, tk).then(function (a) {
        DK_TP = {}; a.forEach(function (x) { if (x.gia) DK_TP[x.ma] = { gia: +x.gia, pct: x.pct, phien: x.phien, luc: new Date(Date.parse(x.cap_nhat) + 7 * 36e5).toISOString().slice(11, 16) }; }); veDK();
      }).catch(function () {});
    };
    var elDK = document.getElementById('dk-box'), moDK = function (e) { var tr = e.target.closest('tr[data-ma]'); if (tr) moBieuDo(tr.getAttribute('data-ma'), 'BOT'); return tr; };
    elDK.addEventListener('click', moDK);
    elDK.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && moDK(e)) e.preventDefault(); });
    api('/rest/v1/danh_muc_khach?select=*&order=thu_tu', {}, t).then(function (a) { DK = a; veDK(); giaDK(t); }).catch(loi('dk-box'));
    setInterval(function () { if (!document.hidden) phien().then(function (p) { if (p) giaDK(p.access_token); }); }, 5 * 6e4);

    // ===== Soi mã (9.3): đọc mọi dòng kich_ban của mã + backtest_ma (kết quả tính sẵn ở máy nhà); giá vốn khách không lưu =====
    var TT_SOI = { MUA: ['pos', 'Báo mua'], MUA_SOM: ['pos', 'Báo mua sớm'], MUA_GIA_TANG: ['pos', 'Giữ · mua thêm'], MUA_LAI: ['pos', 'Báo mua lại'], DANG_GIU: ['pos', 'Đang giữ'],
      BAN_SOM: ['mid', 'Giữ · cảnh báo'], BAN_MOT_PHAN: ['neg', 'Bán bớt'], BAN: ['neg', 'Báo bán'], THUNG_CAT_LO: ['neg', 'Thủng cắt lỗ'], SAP_MUA: ['mid', 'Sắp có tín hiệu'], CHO_GIAO_CAT: ['mid', 'Chờ giao cắt'],
      CHO: ['mid', 'Chờ về vùng mua'], CHO_VUOT: ['mid', 'Chờ vượt nền'] };
    var GIU = ['DANG_GIU', 'MUA_GIA_TANG', 'BAN_SOM', 'BAN_MOT_PHAN'], MUA_ = ['MUA', 'MUA_SOM', 'MUA_LAI'];
    var soGV = function (s) { s = String(s || '').trim().replace(/\s/g, ''); if (!s) return null; if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(',', '.'); var x = parseFloat(s); if (!(x > 0)) return NaN; return x < 1000 ? x * 1000 : x; };
    var tb = function (c, n) { if (c.length < n) return null; var s = 0; for (var i = c.length - n; i < c.length; i++) s += c[i]; return s / n; };
    var soMa = function (ma, gv) {
      var el = document.getElementById('soi-box'); if (!ma) { el.innerHTML = ''; return; }
      if (!/^[A-Z0-9]{3,5}$/.test(ma)) { el.innerHTML = '<p class="sub">Mã không hợp lệ.</p>'; return; }
      if (gv !== null && isNaN(gv)) { el.innerHTML = '<p class="sub">Giá vốn không hợp lệ. Nhập dạng 72.000 hoặc 72.</p>'; return; }
      el.innerHTML = '<p class="sub">Đang soi ' + ma + '…</p>';
      var nenJ = fetch('assets/data/' + ma.toLowerCase() + '.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
      Promise.all([
        api('/rest/v1/kich_ban?select=phuong_phap,trang_thai,gia,ngay,cat_loi1,chot_loi,ghi_chu,ngay_tin_hieu,vt:them->vt,lb:them->lenh_ban,nen&ma=eq.' + ma, {}, t),
        api('/rest/v1/backtest_ma?select=phuong_phap,so_lenh,thang,lai_tb,chuoi_thua,tu,den&ma=eq.' + ma, {}, t).catch(function () { return []; }), nenJ
      ]).then(function (kq) {
        var rows = kq[0], bt = kq[1], nj = kq[2], theo = {}; rows.forEach(function (r) { theo[r.phuong_phap] = r; });
        var bot = theo.BOT || {}, c = nj && nj.bars ? nj.bars.map(function (b) { return b[4]; }) : (bot.nen || []).map(function (b) { return b[4]; });
        var gia = rows.length ? +rows[0].gia : c.length ? c[c.length - 1] : null, ngay = rows.length ? rows[0].ngay : nj && nj.bars && nj.bars.length ? nj.bars[nj.bars.length - 1][0] : null;
        if (!rows.length && !c.length) { el.innerHTML = '<p class="sub"><b>' + ma + '</b>: ngoài phạm vi theo dõi (thanh khoản/giá) và chưa có dữ liệu giá trên trang.</p>'; return; }
        var PPS = CG.map(function (x) { return x[0]; }), giu = [], mua = [], ban = [];
        PPS.forEach(function (k) { var r = theo[k]; if (!r) return; if (GIU.indexOf(r.trang_thai) >= 0 || (r.vt && r.trang_thai !== 'BAN')) giu.push(k); else if (MUA_.indexOf(r.trang_thai) >= 0) mua.push(k); else if (r.trang_thai === 'BAN') ban.push(k); });
        var ss = function (n, x) { var m = tb(c, n); return m == null ? '' : (gia >= m ? 'trên' : 'dưới') + ' MA' + n + ' (' + fmt(Math.round(m / 10) * 10) + ')'; };
        var ma3 = [ss(20), ss(50), ss(200)].filter(Boolean);
        var tom = (window.ITCC_SAO ? window.ITCC_SAO(ma) + ' ' : '') + '<b>' + ma + ' ' + fmt(gia) + '</b>' + (ngay ? ' (' + ngayVN(ngay) + ')' : '') + ' · ';
        if (rows.length) tom += '<b>' + giu.length + '/' + PPS.length + '</b> phương pháp đang giữ' + (giu.length ? ' (' + giu.join(', ') + ')' : '') + ', <b>' + mua.length + '</b> báo mua' + (mua.length ? ' (' + mua.join(', ') + ')' : '') + ', <b>' + ban.length + '</b> báo bán' + (ban.length ? ' (' + ban.join(', ') + ')' : '') + '. ';
        else tom += '<span class="ngoai">ngoài phạm vi theo dõi (thanh khoản/giá)</span>: không có trạng thái theo phương pháp. ';
        if (ma3.length) tom += 'Giá ' + ma3.join(', ') + '.';
        if (gv) {
          var cat = PPS.map(function (k) { var r = theo[k]; return r && r.cat_loi1 && !/^KHONG/.test(r.trang_thai) ? [+r.cat_loi1, k] : null; }).filter(function (x) { return x && x[0] < gia; }).sort(function (a, b) { return b[0] - a[0]; })[0];
          tom += '<br>Khách vốn ' + fmt(gv) + ': đang ' + (gia >= gv ? 'lãi ' : 'lỗ ') + pct(gia / gv - 1) + '. ' + (cat ? 'Mức cắt lỗ gần nhất trong các phương pháp: ' + fmt(cat[0]) + ' (' + cat[1] + '), ' + (cat[0] < gv ? 'thấp hơn vốn khách ' + pct(1 - cat[0] / gv).replace('+', '') : 'cao hơn vốn khách ' + pct(cat[0] / gv - 1)) + '.' : 'Chưa phương pháp nào có mức cắt lỗ dưới giá hiện tại.');
        }
        var h = '<div class="soi-tom">' + tom + '</div><div class="soi-2"><div>';
        if (rows.length) h += '<h4>Trạng thái theo từng phương pháp</h4><div class="th-cuon"><table class="rt soi-bang"><thead><tr><th>Phương pháp</th><th>Trạng thái</th><th class="r">Cắt lỗ</th><th class="r">Chốt lời</th><th>Đang thiếu / lý do</th></tr></thead><tbody>' +
          PPS.map(function (k) { var r = theo[k], th = CG.filter(function (x) { return x[0] === k; })[0]; if (!r) return '';
            var tg = r.lb && r.lb.ten ? [r.lb.loai === 'chot_loi' ? 'pos' : 'neg', r.lb.ten + (r.lb.da_khop ? ' · đã bán ' + r.lb.ngay_ban.slice(8, 10) + '/' + r.lb.ngay_ban.slice(5, 7) : ' · bán phiên tới')] : TT_SOI[r.trang_thai] || ['xam', /^KHONG/.test(r.trang_thai) ? 'Không có' : r.trang_thai], co = !/^KHONG/.test(r.trang_thai) && r.trang_thai !== 'SAP_MUA';
            return '<tr tabindex="0" data-ma="' + ma + '" data-sp="' + k + '"' + (co && (r.cat_loi1 || r.chot_loi) ? '' : ' class="trong"') + '><td><b>' + k + '</b>' + (th[2] ? ' <small class="sub">thử</small>' : '') + '</td><td><span class="tag ' + tg[0] + '">' + esc(tg[1]) + '</span></td><td class="r" data-l="Cắt lỗ">' + (co && r.cat_loi1 ? fmt(r.cat_loi1) : '—') + '</td><td class="r" data-l="Chốt lời">' + (co && r.chot_loi ? fmt(r.chot_loi) : '—') + '</td><td class="ghi">' + (esc((r.ghi_chu || '').split('; ')[0]) || '—') + '</td></tr>'; }).join('') + '</tbody></table></div>';
        h += '</div><div>';
        bt = bt.filter(function (b) { return PPS.indexOf(b.phuong_phap) >= 0 && b.so_lenh > 0; });
        if (bt.length) {
          var du = bt.filter(function (b) { return b.so_lenh >= 10; }).sort(function (a, b) { return b.lai_tb - a.lai_tb; }), it = bt.filter(function (b) { return b.so_lenh < 10; }).sort(function (a, b) { return b.so_lenh - a.so_lenh; });
          var tu = bt.reduce(function (a, b) { return !a || b.tu < a ? b.tu : a; }, ''), den = bt.reduce(function (a, b) { return b.den > a ? b.den : a; }, '');
          h += '<h4>Phương pháp nào hợp với ' + ma + ' trong quá khứ?</h4><div class="th-cuon"><table class="rt bt"><thead><tr><th>Phương pháp</th><th class="r">Lệnh</th><th class="r">Thắng</th><th class="r">Lãi TB<span class="ten-dai">/lệnh</span></th></tr></thead><tbody>' +
            du.concat(it).map(function (b, i) { var ok = b.so_lenh >= 10, th = CG.filter(function (x) { return x[0] === b.phuong_phap; })[0];
              if (b.so_lenh < 5) return '<tr class="it it5"><td><b>' + b.phuong_phap + '</b><span class="ten-dai"> · ' + esc(th[1]) + '</span></td><td class="r">' + fmt(b.so_lenh) + '</td><td class="ghi5" colspan="3">Ít dữ liệu (' + b.so_lenh + ' lệnh), không nên dựa vào</td></tr>';
              return '<tr class="' + (ok && i === 0 && b.lai_tb > 0 ? 'tot' : ok ? '' : 'it') + '"><td><b>' + b.phuong_phap + '</b><span class="ten-dai"> · ' + esc(th[1]) + '</span>' + (b.chuoi_thua != null ? '<small class="ct">thua liên tiếp tối đa ' + b.chuoi_thua + ' lệnh</small>' : '') + '</td><td class="r">' + fmt(b.so_lenh) + '</td><td class="r">' + Math.round(b.thang * 100) + '%</td><td class="r"' + (ok ? ' style="color:' + (b.lai_tb >= 0 ? '#08602A' : '#A50F15') + '"' : '') + '>' + (ok ? pct(b.lai_tb) : '<span class="ten-dai">ít lệnh, </span>không xếp') + '</td></tr>'; }).join('') +
            '</tbody></table></div><p class="sub" style="margin:6px 0 0">' + (tu ? tu.slice(0, 4) : '2012') + '–' + (den ? den.slice(0, 4) : '') + ', đã trừ phí. Dưới 10 lệnh không xếp hạng. Cập nhật mỗi tuần.</p>';
        } else if (rows.length) h += '<p class="sub" style="margin:10px 0 0">Chưa có kết quả backtest theo mã cho ' + ma + '.</p>';
        if (!bt.length) h = h.replace('class="soi-2"', 'class="soi-2 mot"');   // chưa có backtest theo mã: một cột, khỏi chừa khoảng trống
        h += '</div></div>';
        el.innerHTML = h;
      }).catch(loi('soi-box'));
    };
    document.getElementById('soi-form').addEventListener('submit', function (e) { e.preventDefault(); soMa(document.getElementById('soi-ma').value.trim().toUpperCase(), soGV(document.getElementById('soi-gv').value)); });
    var elSoi = document.getElementById('soi-box');
    elSoi.addEventListener('click', function (e) { var tr = e.target.closest('tr[data-sp]'); if (tr) moBieuDo(tr.getAttribute('data-ma'), tr.getAttribute('data-sp')); });
    elSoi.addEventListener('keydown', function (e) { var tr = e.target.closest('tr[data-sp]'); if (tr && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); moBieuDo(tr.getAttribute('data-ma'), tr.getAttribute('data-sp')); } });

    napJS(['assets/vendor/lightweight-charts-5.4.0.js', 'assets/chi-bao.js?v=5328faa2', 'assets/canh-bao.js?v=196ff88d', 'assets/ve-lop.js?v=4441959b', 'assets/kich-ban.js?v=8df8eaee']).then(function () {
      var kbb = document.getElementById('kb-box');
      if (window.ITCC_CANH_BAO) ITCC_CANH_BAO.bang(document.getElementById('cbg-box'), function (ma) { var P = window.ITCC_PAGES || {}; if (P[ma]) location.href = P[ma]; else moBieuDo(ma, 'BOT'); });
      ITCC_KB.khiDoi = function (ma, pp) { KB_DANG = ma + pp; elCG.querySelectorAll('details').forEach(function (d) { d.classList.toggle('chon', d.getAttribute('data-pp') === pp); }); };
      ITCC_KB(kbb, api, t);
      var doi = function () { var l = kbb.querySelector('.kb-loc'); if (!l) return false; var d = document.createElement('details');
        var tt0 = kbb.querySelector('.kb-ttt'); if (tt0 && tt0.style.display !== 'none') document.getElementById('th-tt').appendChild(tt0);   // trạng thái thị trường ở đầu tab Hôm nay
        d.id = 'ct-loc'; var sp = kbb.querySelector('.kb-ppc'), ten = sp && sp.selectedIndex >= 0 ? sp.options[sp.selectedIndex].text.replace(/ \(\d+\)$/, '') : '';
        d.innerHTML = '<summary>Xem tất cả mã · <span class="kb-ten-pp">' + esc(ten) + '</span></summary>'; d.appendChild(l); l.style.marginTop = '8px'; kbb.querySelector('.kb').appendChild(d); return true; };   // vẫn nằm trong khung của kich-ban.js để các bộ chọn của nó còn thấy
      if (!doi()) { var mo = new MutationObserver(function () { if (doi()) mo.disconnect(); }); mo.observe(kbb, { childList: true, subtree: true }); }
    }).catch(function () { document.getElementById('kb-box').innerHTML = '<p class="sub">Không tải được thư viện biểu đồ.</p>'; });
    // bấm (hoặc Enter) một dòng ở bảng vị thế, lịch sử: mở biểu đồ mã đó theo đúng phương pháp; rê chuột: tải trước nến
    function moDong(tr) { var b = tr && tr.querySelector('b'); if (b && window.ITCC_KB && ITCC_KB.chonMa) { thDoiTab('bieu-do', 'moi'); ITCC_KB.chonMa(b.textContent.trim(), tr.getAttribute('data-pp')); } }
    box.addEventListener('click', function (e) { if (e.target.closest('#kb-box')) return; var tr = e.target.closest('tr[data-pp]'); if (tr) moDong(tr); });
    box.addEventListener('keydown', function (e) { if (e.target.closest('#kb-box') || (e.key !== 'Enter' && e.key !== ' ')) return; var tr = e.target.closest('tr[data-pp]'); if (tr) { e.preventDefault(); moDong(tr); } });
    box.addEventListener('mouseover', function (e) { if (e.target.closest('#kb-box')) return; var tr = e.target.closest('tr[data-pp]'), b = tr && tr.querySelector('b'); if (b && window.ITCC_KB && ITCC_KB.giaoTruoc) ITCC_KB.giaoTruoc(b.textContent.trim()); });
  }
  // Việc hôm nay (Hưng duyệt bố cục 09/12/2026): Cần bán / Mua mới / Đang giữ, mỗi mã một dòng, phương pháp gộp thành nhãn
  var TEN_V = { BOT: 'Bot 3 lớp', GCMA: 'Giao cắt MA', MR: 'MACD + RSI', SW: 'Sideway', TANG: 'Tăng trưởng', R2: 'RSI(2) · thử', ST: 'Supertrend · thử', GX: 'MA50/200 · thử', SEPA: 'SEPA · thử', EMA: 'EMA9/26 · thử', P3: '3 phiên giảm · thử', IBS: 'IBS · thử', GS: 'Giảm sâu · thử', DAY: 'Dò đáy · thử', XA: 'Xả đáy · thử', MA: 'Hồi về MA', NEN: 'Nền giá', FIBO: 'Fibonacci', RSI: 'RSI hồi' };
  var THU_V = ['BOT', 'GCMA', 'MR', 'SW', 'TANG', 'R2', 'ST', 'GX', 'SEPA', 'EMA', 'P3', 'IBS', 'GS', 'DAY', 'XA', 'MA', 'NEN', 'FIBO', 'RSI'], THAM_KHAO = ['MA', 'NEN', 'FIBO', 'RSI'], DANG_THU_V = ['R2', 'ST', 'GX', 'SEPA', 'EMA', 'P3', 'IBS', 'GS', 'DAY', 'XA'], PHU_V = THAM_KHAO.concat(DANG_THU_V), MUA_TT = ['MUA', 'MUA_SOM', 'MUA_GIA_TANG'];
  function tenV(k) { return TEN_V[k] || k; }
  // Câu "sắp có tín hiệu" của máy nhà, các ý cách nhau "; " → ý chính, điều kiện còn thiếu, ý khác, lý do phiên cắt không mua
  function tachSap(cau) {
    var o = { chinh: '', thieu: [], khac: [], lyDo: '' };
    cau.split('; ').forEach(function (y, i) {
      if (!i) o.chinh = y.replace(/^Vừa cắt lên /, 'Cắt lên ').replace(/^Sắp cắt: /, '');
      else if (y.indexOf('chưa đủ: ') === 0) o.thieu = y.slice(9).split(', ');
      else if (y.indexOf('phiên cắt ') === 0) o.lyDo = y.charAt(0).toUpperCase() + y.slice(1);
      else if (y.indexOf('ngoài phạm vi') !== 0) o.khac.push(y);   // ngoài phạm vi đã có nhãn riêng
    });
    return o;
  }
  // tối đa 2 nhãn phương pháp mỗi dòng (để mọi dòng cao bằng nhau); phần còn lại gộp "+N", tên đầy đủ ở title
  function nhanV(ds, ve) { var con = ds.slice(2); return ds.slice(0, 2).map(ve).join('') + (con.length ? '<span class="vh-n them" title="' + esc(con.map(function (n) { return tenV(n.pp); }).join(', ')) + '">+' + con.length + '</span>' : ''); }
  function thuV(k) { var i = THU_V.indexOf(k); return i < 0 ? 99 : i; }
  function mauV(x) { return x == null ? '' : ' style="color:' + (x >= 0 ? '#08602A' : '#A50F15') + '"'; }
  function moMaV(ma, pp) {
    if (!window.ITCC_KB || !ITCC_KB.chonMa) return;
    thDoiTab('bieu-do', 'moi');
    ITCC_KB.chonMa(ma, pp);
    document.querySelectorAll('.vh-d').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-ma') === ma)); });
    document.getElementById('th-kb').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  var GIU_TP = {};   // giá trong phiên của mã Đang giữ (gia_hien_tai): {mã: {gia, gio, phien}}
  // Hưng 16/12/2026: mã của phương pháp chạy thử nằm ở khối riêng; Việc hôm nay và Theo ngành chỉ tính phương pháp chính (+ tham khảo ở Mua mới)
  function veViec(kb, cb, sapDs, tk) {
    var thu = function (r) { return DANG_THU_V.indexOf(r.phuong_phap) >= 0; }, khong = function (f) { return function (r) { return !f(r); }; };
    veViec1(kb.filter(khong(thu)), cb.filter(khong(thu)), sapDs.filter(khong(thu)), tk, { id: 'vh', sec: 'th-viec' });
    veViec1(kb.filter(thu), cb.filter(thu), [], tk, { id: 'vh-thu', sec: 'th-thu', thu: true });
  }
  function veViec1(kb, cb, sapDs, tk, O) {
    var hien = function (r) { return PP_AN.indexOf(r.phuong_phap) < 0; }; kb = kb.filter(hien); cb = cb.filter(hien);
    var elV = document.getElementById(O.id); if (!elV) return;
    var ngay = kb.reduce(function (m, r) { return r.ngay > m ? r.ngay : m; }, '');
    var theo = {}; kb.forEach(function (r) { (theo[r.ma] = theo[r.ma] || []).push(r); });
    var ban = [], mua = {}, giu = [];
    // Tỷ trọng gợi ý (them.ty_trong, máy nhà tính; đặc tả tin-hieu.md mục 21): theo mã. Khối chính: dòng phương pháp chính; khối thử: chỉ XA
    var tyt = {}; kb.forEach(function (r) { if (r.tyt && r.tyt.pt && (O.thu ? r.phuong_phap === 'XA' : PHU_V.indexOf(r.phuong_phap) < 0) && !tyt[r.ma]) tyt[r.ma] = r.tyt; });
    // Đang giữ / Cần bán: theo mã, gộp các phương pháp đang có vị thế
    Object.keys(theo).forEach(function (ma) {
      var vt = theo[ma].filter(function (r) { return r.vt; }); if (!vt.length) return;
      var nhan = vt.map(function (r) {
        var cat = r.cat_loi1 && r.gia ? r.gia / r.cat_loi1 - 1 : null;
        var md = r.trang_thai === 'BAN' ? 0 : cat != null && cat < 0.03 ? 1 : r.trang_thai === 'BAN_SOM' ? 2 : 3;
        return { pp: r.phuong_phap, md: md, cat: cat, lai: r.vt.lai, gv: +r.vt.gia_von, nm: r.vt.ngay_mua || '', lb: r.lb };
      }).sort(function (a, b) { return a.md - b.md || thuV(a.pp) - thuV(b.pp); });
      // Cần bán: bán phiên tới hoặc sát cắt lỗ. Đang giữ: MỌI phương pháp còn giữ (kể cả sát cắt lỗ, Hưng 10/12/2026: IDC sát cắt lỗ không thấy trong Đang giữ)
      var nb = nhan.filter(function (n) { return n.md <= 1; }), ng = nhan.filter(function (n) { return n.md >= 1; });
      if (nb.length) ban.push({ ma: ma, nhan: nb, gia: vt[0].gia, md: nb[0].md });
      // Đang giữ (Hưng duyệt 11/12/2026): nhiều phương pháp thì lấy phương pháp có giá vốn thấp hơn (bằng nhau: mua sớm hơn), còn lại gom vào "+n"
      if (ng.length) { var gc = ng.slice().sort(function (a, b) { return a.gv - b.gv || (a.nm < b.nm ? -1 : a.nm > b.nm ? 1 : 0); }), ch = gc[0];
        giu.push({ ma: ma, chon: ch, khac: gc.slice(1), cam: ng.filter(function (n) { return n.md <= 2; }), gia: +vt[0].gia, ngay: vt[0].ngay, md: ng[0].md }); }
    });
    // Mua mới: buổi tối (đã xác nhận) + trong phiên gần nhất (tạm tính)
    kb.forEach(function (r) { if (MUA_TT.indexOf(r.trang_thai) >= 0 && r.ngay_tin_hieu === ngay) { var o = mua[r.ma] = mua[r.ma] || { ma: r.ma, gia: r.gia, nhan: [] }; o.nhan.push({ pp: r.phuong_phap, xn: true, tt: r.trang_thai, tre: r.tre }); } });
    var ngayP = cb.length ? cb[0].ngay : null;
    cb.filter(function (x) { return x.ngay === ngayP && ngayP > ngay && x.xac_nhan !== false; }).forEach(function (x) {
      var o = mua[x.ma] = mua[x.ma] || { ma: x.ma, gia: x.gia, nhan: [], gio: x.gio };
      if (!o.nhan.some(function (n) { return n.pp === x.phuong_phap; })) o.nhan.push({ pp: x.phuong_phap, tam: true, gio: x.gio, gia: x.gia });
    });
    var laMoi = function (l, pp, ma, d) { return !!thMoi()[l + ':' + pp + ':' + ma + ':' + d]; }, MOI = '<span class="vh-moi">Mới</span>';
    ban.forEach(function (o) { o.moi = o.nhan.some(function (n) { return n.md === 0 && laMoi('B', n.pp, o.ma, ngay); }) ? 1 : 0; });
    mua = Object.keys(mua).map(function (k) { var o = mua[k]; o.moi = o.nhan.some(function (n) { return laMoi('M', n.pp, o.ma, n.tam ? ngayP : ngay); }) ? 1 : 0; o.nhan.sort(function (a, b) { return (PHU_V.indexOf(a.pp) >= 0) - (PHU_V.indexOf(b.pp) >= 0) || thuV(a.pp) - thuV(b.pp); }); o.chinh = o.nhan.filter(function (n) { return PHU_V.indexOf(n.pp) < 0; }).length; return o; });
    var soPP = function (a, b) { return b.nhan.length - a.nhan.length; };
    ban.sort(function (a, b) { return b.moi - a.moi || a.md - b.md || soPP(a, b) || a.ma.localeCompare(b.ma); });
    mua.sort(function (a, b) { return b.moi - a.moi || (b.chinh > 0) - (a.chinh > 0) || b.chinh - a.chinh || soPP(a, b) || a.ma.localeCompare(b.ma); });
    giu.sort(function (a, b) { return (a.chon.nm < b.chon.nm) - (a.chon.nm > b.chon.nm) || a.ma.localeCompare(b.ma); });   // mua mới nhất lên đầu

    var MD = ['Bán phiên tới', 'Sát cắt lỗ', 'Cảnh báo dưới MA20', ''];
    var dongBan = function (o) {
      return '<button type="button" class="vh-d" data-ma="' + o.ma + '" data-pp="' + o.nhan[0].pp + '"><span class="m">' + o.ma + (o.moi ? MOI : '') + '</span><span class="n">' +
        nhanV(o.nhan, function (n) { return '<span class="vh-n ' + (n.md === 0 ? 'do' : n.md === 1 ? 'cam' : '') + '" title="' + esc(n.md === 0 && n.lb && n.lb.cau ? n.lb.ten + ': ' + n.lb.cau : MD[n.md]) + '">' + esc(tenV(n.pp)) + '</span>'; }) +
        '</span><span class="s" title="Giá ' + fmt(o.gia) + '"><span' + mauV(o.nhan[0].lai) + '>' + pct(o.nhan[0].lai) + '</span><small class="' + (o.md === 0 ? 'do' : 'cam') + '">' +
        (o.md === 0 ? (o.nhan[0].lb && o.nhan[0].lb.ten ? esc(o.nhan[0].lb.ten.toLowerCase()) + (/^bán/i.test(o.nhan[0].lb.ten) ? ' phiên tới' : ', bán phiên tới') : 'bán phiên tới') : 'cách cắt lỗ ' + (o.nhan[0].cat != null ? pct(o.nhan[0].cat).replace('+', '') : '')) + '</small></span></button>';
    };
    var ngDM = function (s) { return s ? s.slice(8, 10) + '/' + s.slice(5, 7) + (s.slice(0, 4) !== ngay.slice(0, 4) ? '/' + s.slice(0, 4) : '') : '—'; };   // khác năm thì ghi năm
    var canhN = function (n) { return n.md === 1 ? 'Sát cắt lỗ: cách ' + pct(n.cat).replace('+', '') : n.md === 2 ? 'Cảnh báo: giá dưới MA20' : ''; };
    var dongGiu = function (o) {
      var x = GIU_TP[o.ma], tp = x && x.gia && x.phien > o.ngay, g = tp ? +x.gia : o.gia, n = o.chon, lai = n.gv ? g / n.gv - 1 : null, cam = n.md <= 2;
      var gH = fmt(g) + '<small>' + (tp ? 'lúc ' + x.gio : 'đóng cửa') + '</small>';
      var pop = o.khac.length ? '<span class="vh-n them vh-pop" data-pop tabindex="0" aria-label="' + o.khac.length + ' phương pháp khác">+' + o.khac.length + '<span class="pop">' +
        o.khac.map(function (k) { return '<b>' + esc(tenV(k.pp)) + '</b>: mua ' + ngDM(k.nm) + ', vốn ' + fmt(k.gv) + (k.md <= 2 ? ' · <i>' + esc(canhN(k)) + '</i>' : ''); }).join('<br>') + '</span></span>' : '';
      return '<button type="button" class="vh-d vh-gd" data-ma="' + o.ma + '" data-pp="' + n.pp + '"><span class="m">' + o.ma + '</span>' +
        '<span class="n"><span class="vh-n' + (cam ? ' cam' : '') + '"' + (cam ? ' title="' + esc(canhN(n)) + '"' : '') + '>' + esc(tenV(n.pp)) + '</span>' + pop + '</span>' +
        '<span class="c ng">' + ngDM(n.nm) + '</span><span class="c">' + fmt(n.gv) + '</span><span class="c gh">' + gH + '</span>' +
        '<span class="l"' + mauV(lai) + '>' + (lai == null ? '—' : pct(lai)) + '</span>' +
        '<span class="ct">Giữ từ ' + ngDM(n.nm) + ' · vốn ' + fmt(n.gv) + ' · giá ' + fmt(g) + (tp ? ' (' + x.gio + ')' : '') + '</span></button>';
    };
    var dongMua = function (o) {
      var ty = (O.thu ? o.nhan.some(function (n) { return n.pp === 'XA'; }) : o.chinh > 0) ? tyt[o.ma] : null;
      var tyH = ty ? '<i class="vh-ty-c"> · </i><b class="vh-ty" title="' + esc('Tỷ trọng gợi ý ' + ty.pt + '% vốn' + (ty.atr != null ? ' (biến động 20 phiên ' + String(ty.atr).replace('.', ',') + '%)' : '') + (ty.toi_da ? ', tối đa ' + ty.toi_da + ' mã, chỉ dùng tiền đang rảnh' : ', tối đa 10 mã cùng lúc') + '. Tham khảo từ backtest, không phải khuyến nghị đầu tư.') + '">' + ty.pt + '% vốn</b>' : '';
      return '<button type="button" class="vh-d" data-ma="' + o.ma + '" data-pp="' + o.nhan[0].pp + '"><span class="m">' + o.ma + (o.moi ? MOI : '') + '</span><span class="n">' +
        nhanV(o.nhan, function (n) { var tk = PHU_V.indexOf(n.pp) >= 0; return '<span class="vh-n ' + (n.tam ? 'tam' : tk ? 'tk' : 'xanh') + '" title="' + (n.tam ? 'Trong phiên lúc ' + esc(n.gio) + (laXN(n.pp, n.gio) ? ', mua chính thức (xác nhận từ 14:00)' : ', tạm tính') : tk ? (DANG_THU_V.indexOf(n.pp) >= 0 ? 'Phương pháp đang chạy thử' : 'Phương pháp tham khảo') : (n.tre && n.tre.cau ? esc(n.tre.cau) + '. ' : '') + 'Đã xác nhận khi đóng cửa') + '">' + esc(tenV(n.pp)) + (n.tre ? ' · mua trễ (cắt lên ' + String(n.tre.ngay_cat).slice(8, 10) + '/' + String(n.tre.ngay_cat).slice(5, 7) + ')' : '') + (n.tam ? ' · ' + esc(n.gio) : '') + '</span>'; }) +
        '</span><span class="s">' + fmt(o.gia) + '<small>' + (o.nhan.some(function (n) { return n.tam; }) && !o.nhan.some(function (n) { return n.xn; }) ? (o.nhan.some(function (n) { return n.tam && laXN(n.pp, n.gio); }) ? 'xác nhận ' + esc(String(o.nhan.filter(function (n) { return n.tam && laXN(n.pp, n.gio); })[0].gio).slice(0, 5)) : 'tạm tính') : 'đóng cửa') + tyH + '</small></span></button>';
    };
    // Mã sắp có tín hiệu mua (them.sap), gộp theo mã, gần nhất trước: lấp chỗ trống khi Mua mới ít mã
    var gonSap = function (sp, tam) { var c = tachSap(sp.cau); return (tam ? 'Có thể cắt hôm nay (tạm tính)' : c.chinh.split(', EMA9')[0].replace(' và đang thu hẹp', '')) + (c.thieu.length ? ' · còn thiếu ' + c.thieu.length + ' điều kiện' : ''); };
    var sapM = {}; sapDs.forEach(function (r) { var sp = r.sap; if (!sp || mua.some(function (o) { return o.ma === r.ma; })) return; var o = sapM[r.ma], tam = r.nh === 0, moi = sp.loai === 'vua' && laMoi('V', r.phuong_phap, r.ma, sp.ngay_cat) ? 1 : 0; if (!o || moi > o.moi || (moi === o.moi && (tam > o.tam || (tam === o.tam && sp.gan > o.gan)))) sapM[r.ma] = { ma: r.ma, pp: r.phuong_phap, gan: sp.gan, cau: (tam ? 'Có thể cắt hôm nay (tạm tính). ' : '') + sp.cau, gon: gonSap(sp, tam), tam: tam, moi: moi }; });
    var sap = Object.keys(sapM).map(function (k) { return sapM[k]; }).sort(function (a, b) { return b.moi - a.moi || b.tam - a.tam || b.gan - a.gan || a.ma.localeCompare(b.ma); });
    var GON = 6;   // mỗi cột tối đa 6 dòng để ba cột dóng ngang được; bấm "Xem tất cả" mở hết một cột
    var cot = function (cls, tieu, ghi, ds, ve, mo) {
      var het = ds.length <= GON, cuoi = '';
      if (!het) cuoi = '<button type="button" class="vh-them" data-het="' + (mo ? '' : cls) + '">' + (mo ? 'Thu gọn' : 'Xem tất cả ' + ds.length) + '</button>';
      else if (cls === 'vh-mua' && sap.length && ds.length < GON - 1) {
        var k = Math.min(sap.length, GON - 1 - ds.length, 4);
        cuoi = '<div class="vh-sap"><h4><span>Sắp có tín hiệu mua</span><a href="#th-sap">Xem ' + sap.length + ' mã</a></h4>' + sap.slice(0, k).map(function (o) {
          return '<button type="button" class="vh-d" data-ma="' + o.ma + '" data-pp="' + o.pp + '" title="' + esc(tenV(o.pp)) + ': ' + esc(o.cau) + '"><span class="m">' + o.ma + (o.moi ? MOI : '') + '</span><span class="vh-g">' + esc(o.gon) + '</span><span class="s">' + Math.round(o.gan * 100) + '<small>/100</small></span></button>';
        }).join('') + '</div>';
      }
      var dau = cls === 'vh-giu' && ds.length ? '<div class="vh-gh" aria-hidden="true"><span>Mã</span><span>Phương pháp</span><span class="c">Giữ từ</span><span class="c">Giá vốn</span><span class="c">Giá hiện tại</span><span class="c">Lãi/lỗ</span></div>' : '';
      return '<div class="vh-cot ' + cls + (ds.length ? '' : ' rong') + '"><h3>' + tieu + ' <b>' + ds.length + '</b></h3><p>' + ghi + '</p>' + dau +
        (ds.length ? (het || mo ? ds : ds.slice(0, GON)).map(ve).join('') : '<div class="vh-trong">' + (cls === 'vh-ban' ? 'Không có mã nào phải bán.' : cls === 'vh-mua' ? 'Chưa có mã nào báo mua.' : 'Chưa giữ mã nào.') + '</div>') + cuoi + '</div>';
    };
    var moHien;
    var ve = function (mo) {
      moHien = mo;
      elV.style.setProperty('--vh-cot', (O.thu ? [ban, mua, giu] : [ban, mua]).map(function (d) { return d.length ? 'minmax(0,1fr)' : 'minmax(0,.55fr)'; }).join(' '));   // cột trống thu hẹp, nhường chỗ cột có mã
      elV.className = 'vh' + (O.thu ? ' vh-3' : '') + (mo ? ' vh-mo' : '');   // mở hết một cột thì các cột khác giữ chiều cao gọn
      elV.innerHTML =
        cot('vh-ban', 'Cần bán', 'Đỏ: bán phiên tới · Cam: sát cắt lỗ', ban, dongBan, mo === 'vh-ban') +
        cot('vh-mua', 'Mua mới', 'Xanh: đóng cửa ' + ngayVN(ngay) + ' · Cam: trong phiên' + (O.thu ? '' : ' · Viền đứt: tham khảo') + (mua.some(function (o) { return tyt[o.ma]; }) ? ' · % vốn: gợi ý từ backtest' : ''), mua, dongMua, mo === 'vh-mua') +
        cot('vh-giu', 'Đang giữ', 'Mua gần nhất lên đầu · Cam: dưới MA20 hoặc sát cắt lỗ', giu, dongGiu, mo === 'vh-giu');
      elV.querySelectorAll('.vh-d').forEach(function (b) { b.onclick = function (e) {
        var p = e.target.closest && e.target.closest('[data-pop]'); if (p) { p.classList.toggle('mo'); return; }   // chạm "+n": mở danh sách phương pháp khác
        moMaV(b.getAttribute('data-ma'), b.getAttribute('data-pp')); }; });
      elV.querySelectorAll('.vh-them').forEach(function (b) { b.onclick = function () { var c = b.getAttribute('data-het'); ve(c); if (!c) document.getElementById(O.sec).scrollIntoView({ block: 'start' }); }; });
    };
    ve();
    // giá trong phiên cho Đang giữ: hỏi một lần mỗi lần vẽ, có số mới hơn phiên đóng cửa thì vẽ lại cột này
    var masG = giu.map(function (o) { return o.ma; });
    if (tk && masG.length) api('/rest/v1/gia_hien_tai?select=ma,phien,gia,cap_nhat&ma=in.(' + masG.join(',') + ')', {}, tk).then(function (a) {
      var doi = false;
      a.forEach(function (x) { var cu = GIU_TP[x.ma], gio = new Date(Date.parse(x.cap_nhat) + 7 * 36e5).toISOString().slice(11, 16);
        if (!cu || cu.gia !== x.gia || cu.gio !== gio) { GIU_TP[x.ma] = { gia: x.gia, gio: gio, phien: x.phien }; doi = true; } });
      if (doi) ve(moHien);
    }).catch(function () {});
    if (O.thu) { var dt = document.getElementById('dem-thu'); if (dt) dt.textContent = mua.length + ' mua · ' + ban.filter(function (o) { return o.md === 0; }).length + ' bán · ' + giu.length + ' giữ'; return; }
    var dv = document.getElementById('dem-viec'); if (dv) { dv.textContent = ban.length + mua.length; dv.className = ban.some(function (o) { return o.md === 0; }) ? 'gap' : ''; }
    document.getElementById('vh-sub').textContent = 'Theo giá đóng cửa ' + ngayVN(ngay) + '.';
    veNganh(mua.filter(function (o) { return o.nhan.some(function (n) { return THAM_KHAO.indexOf(n.pp) < 0; }); }), ban.filter(function (o) { return o.md === 0; }), giu);
  }
  // Theo ngành (Hưng 16/12/2026): số mã Mua mới / Bán phiên tới / Đang giữ theo ngành, chỉ phương pháp chính. Ngành lấy từ loc-co-phieu.json (mọi mã HOSE)
  var NGANH_MA = null, nganhLoc = null;
  function napNganh() {
    if (!NGANH_MA) NGANH_MA = fetch('assets/data/loc-co-phieu.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
      var i = d.cot.indexOf('nganh'), o = {}; d.ma.forEach(function (x) { o[x[0]] = d.nganh[x[i]] || x[i] || 'Khác'; }); return o; });
    return NGANH_MA;
  }
  function veNganh(mua, ban, giu) {
    var el = document.getElementById('nganh-box'); if (!el) return;
    napNganh().then(function (ng) {
      var T = {}, them = function (ma, k) { var n = ng[ma] || 'Khác', o = T[n] = T[n] || { ten: n, mua: [], ban: [], giu: [] }; if (o[k].indexOf(ma) < 0) o[k].push(ma); };
      mua.forEach(function (o) { them(o.ma, 'mua'); }); ban.forEach(function (o) { them(o.ma, 'ban'); }); giu.forEach(function (o) { them(o.ma, 'giu'); });
      var COT = { mua: 'Mua mới', ban: 'Bán', giu: 'Đang giữ' }, k = nganhLoc || 'tong';
      var tong = function (o) { return o.mua.length + o.giu.length - o.ban.length; };
      var ds = Object.keys(T).map(function (n) { return T[n]; }).sort(function (a, b) { var x = k === 'tong' ? tong(b) - tong(a) : b[k].length - a[k].length; return x || b.giu.length - a.giu.length || b.mua.length - a.mua.length || a.ten.localeCompare(b.ten, 'vi'); });
      var dem = document.getElementById('dem-nganh'); if (dem) dem.textContent = ds.length ? ds.length + ' ngành' : '';
      if (!ds.length) { el.innerHTML = '<p class="sub">Chưa có mã nào đang mua, bán hay giữ.</p>'; return; }
      var th = function (c, t) { return '<th class="r"><button type="button" data-sx="' + c + '" aria-pressed="' + (k === c) + '">' + t + (k === c ? ' ↓' : '') + '</button></th>'; };
      var o = function (ds, c) { return ds.length ? '<b class="' + c + '">' + ds.length + '</b>' : '<span class="kh">0</span>'; };
      el.innerHTML = '<div class="th-cuon th-ng"><table class="rt"><thead><tr><th>Ngành</th>' + th('mua', 'Mua mới') + th('giu', 'Đang giữ') + th('ban', 'Bán') + th('tong', 'Ròng') + '<th class="an-hep">Mã</th></tr></thead><tbody>' +
        ds.map(function (x) { var r = tong(x);
          return '<tr><td><b>' + esc(x.ten) + '</b><small class="chi-hep">' + esc(x.mua.concat(x.giu).concat(x.ban).filter(function (m, i, a) { return a.indexOf(m) === i; }).join(' · ')) + '</small></td><td class="r">' + o(x.mua, 'xanh') + '</td><td class="r">' + o(x.giu, '') + '</td><td class="r">' + o(x.ban, 'do') + '</td><td class="r"><b' + mauV(r === 0 ? null : r) + '>' + (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r) + '</b></td>' +
            '<td class="an-hep ma">' + ['mua', 'giu', 'ban'].map(function (c) { return x[c].map(function (m) { return '<button type="button" class="' + c + '" data-ma="' + m + '" title="' + COT[c] + '">' + m + '</button>'; }).join(''); }).join('') + '</td></tr>'; }).join('') +
        '</tbody></table></div><p class="sub" style="margin:8px 0 0">Ròng = Mua mới + Đang giữ − Bán. Không tính phương pháp chạy thử.</p>';
      el.onclick = function (e) { var b = e.target.closest('button[data-sx]'); if (b) { nganhLoc = b.getAttribute('data-sx'); veNganh(mua, ban, giu); return; }
        var m = e.target.closest('button[data-ma]'); if (m) { var o2 = giu.concat(ban).concat(mua).filter(function (x) { return x.ma === m.getAttribute('data-ma'); })[0]; moMaV(o2.ma, o2.chon ? o2.chon.pp : o2.nhan[0].pp); } };
    }).catch(function () { el.innerHTML = '<p class="sub">Không tải được danh sách ngành.</p>'; });
  }

  function napJS(ds) {
    return ds.reduce(function (p, src) {
      return p.then(function () {
        if (document.querySelector('script[src="' + src + '"]')) return;
        return new Promise(function (ok, loi) { var sc = document.createElement('script'); sc.src = src; sc.onload = ok; sc.onerror = loi; document.head.appendChild(sc); });
      });
    }, Promise.resolve());
  }
  // Vị thế đang giữ của mọi phương pháp (kich_ban.them.vt) và lệnh đã đóng (lenh_dong); bộ lọc lưu trên trình duyệt
  var TEN_PP_VT = { BOT: 'BOT 3 lớp', GCMA: 'Giao cắt MA', MR: 'MACD + RSI', SW: 'Sideway', TANG: 'Tăng trưởng', R2: 'RSI(2) · đang thử', ST: 'Supertrend · đang thử', GX: 'MA50/200 · đang thử', SEPA: 'SEPA · đang thử', EMA: 'EMA9/26 · đang thử', P3: '3 phiên giảm · đang thử', IBS: 'IBS · đang thử', GS: 'Giảm sâu · đang thử', DAY: 'Dò đáy · đang thử', XA: 'Xả đáy KL lớn · đang thử', MA: 'Hồi về MA20/50 · tham khảo' };
  var TEN_TT_VT = { DANG_GIU: 'Đang giữ', MUA_GIA_TANG: 'Mua gia tăng', BAN: 'Bán phiên tới', BAN_SOM: 'Cảnh báo: dưới MA20', BAN_MOT_PHAN: 'Bán bớt' };
  var THU_PP = ['BOT', 'GCMA', 'MR', 'SW', 'TANG', 'R2', 'ST', 'GX', 'SEPA', 'EMA', 'P3', 'IBS', 'GS', 'DAY', 'XA', 'MA'];
  function ngayVN(d) { return d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : ''; }
  // Backtest → số đang chạy của từng phương pháp (để đặt cạnh lệnh thực tế ở mục Hiệu quả)
  function tomBT(bt) {
    var o = {}, TEN = [[/^Bot 3 lớp/i, 'BOT'], [/Giao cắt MA/i, 'GCMA'], [/MACD/i, 'MR'], [/^Sideway/i, 'SW'], [/Tăng trưởng/i, 'TANG'], [/RSI\(2\)/i, 'R2'], [/^Supertrend/i, 'ST'], [/^MA50 cắt lên MA200/i, 'GX'], [/^SEPA/i, 'SEPA'], [/^EMA9 cắt EMA26/i, 'EMA'], [/^Hồi sau 3 phiên giảm/i, 'P3'], [/^IBS thấp/i, 'IBS'], [/^Giảm sâu 5 phiên/i, 'GS'], [/^Dò đáy/i, 'DAY'], [/^Xả đáy/i, 'XA']], PHU = [[/^Nền/i, 'NEN'], [/^Fibo/i, 'FIBO'], [/^RSI/i, 'RSI']];
    bt.forEach(function (b) {
      var d = (b.ket_qua || {}).dong || [];
      if (/^Hồi về MA/i.test(b.ten)) { o.MA = d.filter(function (x) { return /đang dùng/i.test(x.ten); })[0] || d[d.length - 1]; return; }   // kịch bản tham khảo MA: không có lệnh thực tế
      if (/tham khảo/i.test(b.ten)) { d.forEach(function (x) { PHU.forEach(function (m) { if (m[0].test(x.ten)) o[m[1]] = x; }); }); return; }
      var k = TEN.filter(function (m) { return m[0].test(b.ten); })[0]; if (!k) return;
      var dg = d.filter(function (x) { return /đang chạy/i.test(x.ten); })[0] || d[d.length - 1];
      o[k[1]] = dg && b.ket_qua.xh ? Object.assign({}, dg, { xh: b.ket_qua.xh }) : dg;   // xh: hạng và đề xuất do máy nhà tính mỗi tối
    });
    return o;
  }
  function tenPP(p) { return TEN_PP_VT[p] || p; }
  var ViThe = {
    loc: (function () { try { return JSON.parse(localStorage.getItem('itcc_vithe')) || {}; } catch (e) { return {}; } })(),
    ve: function () {
      if (!this.dl || !document.getElementById('vt-box')) return;
      var L = this.loc, pp = L.pp || 'ALL', td = L.td !== false, self = this, dl = this.dl;
      var mo = (dl.vt || []).filter(function (r) { return !td || r.them.vt.td; });
      var dong = (dl.lenh || []).filter(function (r) { return !td || r.theo_doi; });
      var dsPP = []; mo.concat(dong).forEach(function (r) { if (dsPP.indexOf(r.phuong_phap) < 0) dsPP.push(r.phuong_phap); });
      dsPP.sort(function (a, b) { return THU_PP.indexOf(a) - THU_PP.indexOf(b); });
      if (pp !== 'ALL' && dsPP.indexOf(pp) < 0 && dl.vt && dl.lenh) pp = 'ALL';
      // Bộ lọc chung cho Cần xử lý, Vị thế, Lịch sử lệnh
      document.getElementById('vt-loc').innerHTML = '<button type="button" data-vtpp="ALL" aria-pressed="' + (pp === 'ALL') + '">Tất cả</button>' +
        dsPP.map(function (k) { return '<button type="button" data-vtpp="' + k + '" aria-pressed="' + (pp === k) + '">' + tenPP(k) + '</button>'; }).join('') +
        '<label><input type="checkbox" id="vt-td"' + (td ? ' checked' : '') + '> Chỉ 99 mã theo dõi</label>';
      document.querySelectorAll('[data-vtpp]').forEach(function (b) { b.onclick = function () { self.dat('pp', b.getAttribute('data-vtpp')); }; });
      document.getElementById('vt-td').onchange = function () { self.dat('td', this.checked); };
      if (dl.vt) this.veViThe(mo, pp, dsPP);
      if (dl.lenh) this.veLichSu(dong, 'ALL', dsPP);
    },
    veViThe: function (mo, pp, dsPP) {
      var self = this, dt = {}; mo.forEach(function (r) { dt[r.ma] = (dt[r.ma] || 0) + 1; });   // đồng thuận: số phương pháp cùng giữ mã
      mo.forEach(function (r) {
        var v = r.them.vt; r._lai = v.lai; r._cat = r.cat_loi1 && r.gia ? r.gia / r.cat_loi1 - 1 : null; r._dt = dt[r.ma];
        // mức độ: 0 = phải làm (tín hiệu bán), 1 = sát cắt lỗ (< 3%), 2 = cảnh báo
        r._md = r.trang_thai === 'BAN' ? 0 : r._cat != null && r._cat < 0.03 ? 1 : r.trang_thai === 'BAN_SOM' ? 2 : null;
        var lb = r.them.lenh_ban;
        r._xl = [r.trang_thai === 'BAN' ? (lb && lb.ten ? lb.ten + ': ' + (lb.ly_do || '') + ', bán ở giá mở cửa phiên tới' : 'Tín hiệu bán: bán ở giá mở cửa phiên tới') : r.trang_thai === 'BAN_SOM' ? 'Giá đóng cửa dưới MA20 (cảnh báo, theo luật vẫn giữ)' : '',
          r._cat != null && r._cat < 0.03 ? 'Cách cắt lỗ ' + pct(r._cat).replace('+', '') : ''].filter(Boolean).join('; ');
      });
      var xem = mo.filter(function (r) { return pp === 'ALL' || r.phuong_phap === pp; });
      var dongVT = function (r, cot) {
        var v = r.them.vt;
        return '<tr tabindex="0" data-pp="' + r.phuong_phap + '" data-vt="' + r.ma + '" data-mua="' + v.gia_von + '" data-ngay="' + r.ngay + '" data-cat="' + (r.cat_loi1 || '') + '">' + cot(r, v) + '</tr>';
      };
      // Cần xử lý hôm nay: việc phải làm trước, rồi sát cắt lỗ, rồi cảnh báo
      var xl = xem.filter(function (r) { return r._md != null; }).sort(function (a, b) { return a._md - b._md || (a._cat == null ? 1 : b._cat == null ? -1 : a._cat - b._cat) || a.ma.localeCompare(b.ma); });
      var MD = [['d0', 'Bán phiên tới'], ['d1', 'Sát cắt lỗ'], ['d2', 'Cảnh báo']];
      var nGap = xl.filter(function (r) { return r._md < 2; }).length;
      var e = document.getElementById('dem-vt'); if (e) e.textContent = xem.length + ' vị thế' + (this.loc.td !== false ? ' trong 99 mã theo dõi' : '');
      if (document.getElementById('xl-box')) document.getElementById('xl-box').innerHTML = xl.length ? '<p class="sub" style="margin:0 0 8px">' + (nGap ? '<b style="color:#A50F15">' + nGap + ' việc cần làm</b> (bán hoặc sát cắt lỗ), ' : 'Không có lệnh phải bán; ') + (xl.length - nGap) + ' cảnh báo. Bấm một dòng để xem biểu đồ.</p>' +
        '<div class="th-cuon"><table class="rt"><thead><tr><th>Mã</th><th>Mức độ</th><th>Phương pháp</th><th>Việc cần làm</th><th class="r">Giá vốn</th><th class="r">Giá hiện tại</th><th class="r">Lãi/lỗ</th><th class="r">Còn tới cắt lỗ</th></tr></thead><tbody>' +
        xl.map(function (r) { return dongVT(r, function (r, v) { return '<td><b>' + r.ma + '</b></td><td><span class="th-muc-do ' + MD[r._md][0] + '">' + MD[r._md][1] + '</span></td><td>' + tenPP(r.phuong_phap) + '</td><td class="dai">' + r._xl + '</td><td class="r">' + fmt(v.gia_von) + '</td><td class="r vt-gia">' + fmt(r.gia) + '</td><td class="r vt-lai">' + pct(v.lai) + '</td><td class="r vt-cat">' + (r._cat == null ? '—' : pct(r._cat)) + '</td>'; }); }).join('') +
        '</tbody></table></div>' : '<p class="sub">Không có vị thế nào cần xử lý.</p>';
      // Tóm tắt theo phương pháp (bấm để lọc) và bảng vị thế
      var h = '<div class="th-the">' + dsPP.filter(function (k) { return mo.some(function (r) { return r.phuong_phap === k; }); }).map(function (k) {
        var a = mo.filter(function (r) { return r.phuong_phap === k; }), lai = a.map(function (r) { return r._lai; });
        var tb = lai.length ? lai.reduce(function (x, y) { return x + y; }, 0) / lai.length : null;
        return '<button type="button" data-vtpp="' + (pp === k ? 'ALL' : k) + '" aria-pressed="' + (pp === k) + '"><b>' + tenPP(k) + '</b><span>' + a.length + ' vị thế · lãi/lỗ TB <span class="vt-tb" style="font-weight:700;color:' + (tb >= 0 ? '#08602A' : '#A50F15') + '">' + pct(tb) + '</span></span><span>đang lãi ' + lai.filter(function (x) { return x > 0; }).length + '/' + a.length + '</span></button>';
      }).join('') + '</div>';
      var sap = xem.slice().sort(function (a, b) { return b._dt - a._dt || a.ma.localeCompare(b.ma) || a.phuong_phap.localeCompare(b.phuong_phap); });
      var GON = 12, het = this.loc.het || sap.length <= GON + 3;
      h += sap.length ? '<div class="th-cuon"><table class="rt"><thead><tr><th>Mã</th><th>Phương pháp</th><th>Trạng thái</th><th class="r" title="Số phương pháp cùng đang giữ mã này">Đồng thuận</th><th>Ngày mua</th><th class="r">Giá vốn</th><th>Tỷ trọng</th><th class="r">Giá hiện tại</th><th class="r">Lãi/lỗ</th><th class="r">Còn tới cắt lỗ</th><th class="r">Số phiên</th></tr></thead><tbody>' +
        (het ? sap : sap.slice(0, GON)).map(function (r) {
          return dongVT(r, function (r, v) { return '<td><b>' + r.ma + '</b></td><td>' + tenPP(r.phuong_phap) + '</td><td>' + (r.trang_thai === 'BAN' && r.them.lenh_ban && r.them.lenh_ban.ten ? esc(r.them.lenh_ban.ten) + ' · bán phiên tới' : TEN_TT_VT[r.trang_thai] || r.trang_thai) + (r._md != null ? ' <a class="th-muc-do ' + ['d0', 'd1', 'd2'][r._md] + '" href="#th-viec" title="Mã này đang ở mục Việc hôm nay">' + ['Cần xử lý', 'Sát cắt lỗ', 'Cảnh báo'][r._md] + '</a>' : '') + '</td><td class="r">' + (r._dt > 1 ? '<b>' + r._dt + '</b>' : r._dt) + '</td><td>' + ngayVN(v.ngay_mua) + '</td><td class="r">' + fmt(v.gia_von) + '</td><td>' + (v.ty_trong || '') + '</td><td class="r vt-gia">' + fmt(r.gia) + '</td><td class="r vt-lai" style="color:' + (v.lai >= 0 ? '#08602A' : '#A50F15') + '">' + pct(v.lai) + '</td><td class="r vt-cat">' + (r._cat == null ? '—' : pct(r._cat)) + '</td><td class="r">' + (v.so_phien != null ? v.so_phien : '') + '</td>'; });
        }).join('') + '</tbody></table></div>' + (het ? '' : '<button type="button" class="th-them" id="vt-het">Xem tất cả ' + sap.length + ' vị thế</button>') + '<p class="sub" id="vt-tam" style="margin:0"></p>' : '<p class="sub">Không có vị thế.</p>';
      document.getElementById('vt-box').innerHTML = h;
      document.querySelectorAll('#vt-box [data-vtpp]').forEach(function (b) { b.onclick = function () { self.dat('pp', b.getAttribute('data-vtpp')); }; });
      var nh = document.getElementById('vt-het'); if (nh) nh.onclick = function () { self.loc.het = true; self.ve(); };
      giaViThe(this.dl.t);
    },
    veLichSu: function (dong, pp, dsPP) {
      // Hiệu quả: mỗi phương pháp một dòng, backtest cạnh lệnh đã đóng thực tế; bấm dòng mở danh sách lệnh
      var self = this, bt = this.dl.bt || {}, ct = this.dl.ct || {}, dx = dong.filter(function (r) { return pp === 'ALL' || r.phuong_phap === pp; });
      var ppT = (pp === 'ALL' ? dsPP : [pp]).slice(); Object.keys(bt).forEach(function (k) { if ((pp === 'ALL' || k === pp) && ppT.indexOf(k) < 0) ppT.push(k); });
      var vt_ = function (k) { var i = THU_PP.indexOf(k); return i < 0 ? 99 : i; }; var xh = function (k) { return (bt[k] || {}).xh; }, hg = function (k) { var x = xh(k); return x && x.hang ? x.hang : 99; };
      ppT.sort(function (a, b) { return hg(a) - hg(b) || vt_(a) - vt_(b); });
      var mau = function (x) { return x == null ? '' : ' style="color:' + (x >= 0 ? '#08602A' : '#A50F15') + '"'; };
      var ba = function (n, th, tb, c) { c = '<td class="r' + (c || '') + '"'; return n ? c + '>' + fmt(n) + '</td>' + c + '>' + Math.round(th * 100) + '%</td>' + c + mau(tb) + '>' + pct(tb) + '</td>' : c + '>—</td>' + c + '>—</td>' + c + '>—</td>'; };
      var thucTe = function (a) { if (!a.length) return [0]; var l = a.map(function (r) { return r.lai; }); return [l.length, l.filter(function (x) { return x > 0; }).length / l.length, l.reduce(function (x, y) { return x + y; }, 0) / l.length]; };
      var td = this.loc.td !== false, that = this.dl.that, tx = (that || []).filter(function (r) { return (!td || r.theo_doi) && (pp === 'ALL' || r.phuong_phap === pp); });
      var IT = 10, SO_TU = '2026-12-23', xam = ' style="color:#666666"', tuMP = dx.reduce(function (m, r) { return r.ngay_mua < m ? r.ngay_mua : m; }, '9');
      // Xếp hạng (dac-ta tin-hieu-xep-hang-pp): web chỉ đọc hạng, nhãn và câu lý do máy nhà đã tính
      var DX = { GIU: ['Giữ', 'd2'], LEN: ['Xét lên hạng', 'd3'], XUONG: ['Xét xuống hạng', 'd1'], DUNG: ['Xét dừng', 'd0'] };
      var nhanDX = function (x) { var d = x && DX[x.de_xuat]; return d ? '<span class="th-muc-do ' + d[1] + '" title="' + esc(x.ly_do || '') + '">' + d[0] + '</span>' : ''; };
      var o6 = function (x) {
        if (!x) return '<td></td>';
        if (x.n6 < IT) return '<td' + xam + '>' + (x.n6 ? 'ít lệnh (' + x.n6 + ')' : 'Không có lệnh') + '</td>';
        return '<td>' + fmt(x.n6) + ' lệnh · thắng ' + Math.round(x.thang6 * 100) + '% · <span' + mau(x.lai6) + '>' + pct(x.lai6) + '/lệnh</span></td>';
      };
      var hn = new Date(), homNay = Date.UTC(hn.getFullYear(), hn.getMonth(), hn.getDate()), conHan = function (x) { return x && x.han ? Math.round((Date.parse(x.han) - homNay) / 864e5) : null; };
      var hanThu = function (x) { var n = conHan(x); return n == null ? '' : '<small style="display:block;font-weight:400;color:' + (n < 0 ? '#A50F15' : '#666666') + '">' + (n < 0 ? 'Quá hạn ' + (-n) + ' ngày' : 'Thử từ ' + ngayVN(x.thu_tu) + ' · còn ' + n + ' ngày') + '</small>'; };
      var dem = function (f) { return ppT.filter(function (k) { return xh(k) && f(xh(k)); }).length; };
      var tt = [[dem(function (x) { return x.de_xuat === 'XUONG'; }), 'xét xuống hạng'], [dem(function (x) { return x.de_xuat === 'LEN'; }), 'xét lên hạng'], [dem(function (x) { return x.de_xuat === 'DUNG'; }), 'xét dừng'], [dem(function (x) { return conHan(x) < 0 && conHan(x) != null; }), 'quá hạn thử']].filter(function (c) { return c[0]; });
      var tomTat = pp === 'ALL' && tt.length ? '<p class="sub" style="margin:0"><b style="color:#111111">' + tt.map(function (c, i) { return c[0] + (i ? ' ' : ' phương pháp ') + c[1]; }).join(' · ') + '</b></p>' : '';
      // ô Thực tế: luôn kèm số lệnh; dưới IT lệnh in nhạt, không tô xanh đỏ, nhãn "ít lệnh"; đếm riêng lệnh đóng vì đổi luật / ra khỏi phạm vi
      var oThat = function (a) {
        if (that === undefined) return '<td' + xam + '>Đang tải…</td>';
        if (that === null) return '<td' + xam + '>Không tải được</td>';
        if (!a.length) return '<td' + xam + '>Chưa có lệnh thật</td>';
        var t = thucTe(a), it = a.length < IT, dl = a.filter(function (r) { return /^Đổi luật/.test(r.ly_do || ''); }).length, pv = a.filter(function (r) { return /^Ra khỏi phạm vi/.test(r.ly_do || ''); }).length;
        var phu = [dl ? dl + ' lệnh đóng vì đổi luật' : '', pv ? pv + ' lệnh ra khỏi phạm vi' : ''].filter(Boolean).join(', ');
        return '<td' + (it ? xam : '') + '>' + fmt(a.length) + ' lệnh · thắng ' + Math.round(t[1] * 100) + '% · <span' + (it ? '' : mau(t[2])) + '>' + pct(t[2]) + '/lệnh</span>' + (it ? ' <span class="tag mid">ít lệnh</span>' : '') +
          (phu ? '<small style="display:block;color:#666666;font-weight:400">trong đó ' + phu + '</small>' : '') + '</td>';
      };
      var bang = function (a, rong) {
        return '<div class="th-cuon" style="border:0;border-radius:0"><table class="rt"><thead><tr><th>Mã</th><th>Ngày mua</th><th>Ngày bán</th><th class="r">Giá vốn</th><th class="r">Giá bán</th><th class="r">Lãi/lỗ</th><th class="r">Số phiên</th><th>Lý do bán</th></tr></thead><tbody>' +
          (a.length ? a.slice(0, 100).map(function (r) { var cb = /^(Đổi luật|Ra khỏi phạm vi)/.exec(r.ly_do || ''); return '<tr tabindex="0" data-pp="' + r.phuong_phap + '"><td><b>' + r.ma + '</b></td><td>' + ngayVN(r.ngay_mua) + '</td><td>' + ngayVN(r.ngay_ban) + '</td><td class="r">' + fmt(r.gia_von) + '</td><td class="r">' + fmt(r.gia_ban) + '</td><td class="r"' + mau(r.lai) + '>' + pct(r.lai) + '</td><td class="r">' + (r.so_phien != null ? r.so_phien : '') + '</td><td class="dai">' + (cb ? '<span class="tag mid">' + esc(r.ly_do) + '</span>' : esc(r.ly_do || '')) + '</td></tr>'; }).join('') : '<tr><td colspan="8" class="sub">' + rong + '</td></tr>') +
          '</tbody></table></div>' + (a.length > 100 ? '<p class="sub" style="margin:6px 12px">100 lệnh gần nhất trong ' + a.length + ' lệnh.</p>' : '');
      };
      var hoi = function (c) { return '<small style="display:block;font-weight:400;text-transform:none;letter-spacing:0">' + c + '</small>'; };
      var mo = this.loc.mo, h = '<p class="sub" style="margin:0">Mô phỏng lại và Thực tế chưa trừ phí, backtest đã trừ phí. <label style="white-space:nowrap"><input type="checkbox" id="hq-td"' + (this.loc.td !== false ? ' checked' : '') + '> Chỉ 99 mã theo dõi</label></p>' +
        tomTat + '<div class="th-cuon"><table class="rt th-hq"><thead><tr><th rowspan="2">Phương pháp</th><th colspan="3" class="nhom hq-bt">Backtest' + hoi('Luật hôm nay chạy trên nhiều năm thì ra sao?') + '</th><th colspan="3" class="nhom">Mô phỏng' + (tuMP < '9' ? ' từ ' + tuMP.slice(5, 7) + '/' + tuMP.slice(0, 4) : ' lại') + hoi('Luật hôm nay áp cho giai đoạn gần đây thì ra sao?') + '</th><th rowspan="2" class="nhom">Thực tế' + hoi('Tín hiệu đã phát thật, làm theo thì lãi lỗ thế nào?') + '</th><th rowspan="2" class="nhom">6 tháng gần nhất' + hoi('Gần đây có còn hiệu quả không?') + '</th></tr><tr><th class="r hq-bt">Số lệnh</th><th class="r hq-bt">Thắng</th><th class="r hq-bt">Lãi TB</th><th class="r">Số lệnh</th><th class="r">Thắng</th><th class="r">Lãi TB</th></tr></thead><tbody>' +
        ppT.map(function (k) {
          var b = bt[k], a = dx.filter(function (r) { return r.phuong_phap === k; }), t = thucTe(a), at = tx.filter(function (r) { return r.phuong_phap === k; }), x = xh(k);
          var dongK = '<tr class="hq-dong" tabindex="0" data-hq="' + k + '" aria-expanded="' + (mo === k) + '"><td><b class="hq-ten">' + (mo === k ? '▾ ' : '▸ ') + (x && x.hang ? x.hang + '. ' : '') + tenPP(k) + '</b>' + (x ? '<span class="hq-nhan">' + nhanDX(x) + '</span>' : '') + hanThu(x) + (ct[k] && ct[k].chuoi_thua != null ? '<small style="display:block;color:#666666;font-weight:400">Thua liên tiếp dài nhất: ' + ct[k].chuoi_thua + ' lệnh</small>' : '') + '</td>' + (b ? ba(b.so_lenh, b.thang, b.lai_tb, ' hq-bt') : ba(0, 0, 0, ' hq-bt')) + ba(t[0], t[1], t[2]) + oThat(at) + o6(x) + '</tr>';
          if (mo !== k) return dongK;
          var td2 = function (c) { return '<p style="margin:10px 12px 4px;font-weight:700">' + c + '</p>'; };
          return dongK + '<tr><td colspan="9" style="padding:0">' + (x ? '<p style="margin:10px 12px 0">' + nhanDX(x) + ' ' + esc(x.ly_do || '') + '</p>' : '') + td2('Lệnh thật <span style="color:#666666;font-weight:400">(' + at.length + ' lệnh, đếm từ ' + ngayVN(SO_TU) + ')</span>') + bang(at, 'Chưa có lệnh thật đã đóng.') +
            td2('Mô phỏng lại <span style="color:#666666;font-weight:400">(' + a.length + ' lệnh, theo luật hôm nay)</span>') + bang(a, 'Chưa có lệnh đã đóng.') + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<p class="sub" style="margin:0">Lệnh thật đếm từ ' + ngayVN(SO_TU) + ' (ngày bắt đầu ghi sổ), không tính lại khi đổi luật. Mô phỏng lại được tính lại mỗi tối theo luật hôm nay. Dưới ' + IT + ' lệnh thật: chưa đủ để kết luận. Hạng, 6 tháng gần nhất và Đề xuất do máy tính mỗi tối trên mọi mã, không theo ô lọc; phương pháp chưa đủ ' + IT + ' lệnh thật thì tính theo lệnh mô phỏng lại. Máy chỉ đề xuất, không tự đổi vai trò.</p>';
      // Theo tháng (gập)
      var thang = {}; dx.forEach(function (r) { var k = r.ngay_ban.slice(0, 7); (thang[k] = thang[k] || {}); (thang[k][r.phuong_phap] = thang[k][r.phuong_phap] || []).push(r.lai); });
      var o = function (a) { if (!a || !a.length) return '<td class="r">—</td>'; var tb = a.reduce(function (x, y) { return x + y; }, 0) / a.length; return '<td class="r">' + a.length + ' lệnh · ' + Math.round(a.filter(function (x) { return x > 0; }).length / a.length * 100) + '% thắng · <span' + mau(tb) + '>' + pct(tb) + '</span></td>'; };
      var cot = (pp === 'ALL' ? dsPP : [pp]);
      if (dx.length) h += '<details><summary>Lệnh đã đóng theo tháng (mô phỏng lại) <small>12 tháng gần nhất</small></summary><div class="th-cuon"><table class="rt"><thead><tr><th>Tháng</th>' + cot.map(function (k) { return '<th class="r">' + tenPP(k) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        Object.keys(thang).sort().reverse().slice(0, 12).map(function (k) { return '<tr><td>' + k.slice(5) + '/' + k.slice(0, 4) + '</td>' + cot.map(function (p) { return o(thang[k][p]); }).join('') + '</tr>'; }).join('') + '</tbody></table></div></details>';
      var box = document.getElementById('ls-box');
      box.innerHTML = '<div style="display:flex;flex-direction:column;gap:10px">' + h + '</div>';
      document.getElementById('hq-td').onchange = function () { self.dat('td', this.checked); };
      box.querySelectorAll('tr[data-hq]').forEach(function (tr) {
        var bat = function () { var k = tr.getAttribute('data-hq'); self.loc.mo = self.loc.mo === k ? null : k; self.veLichSu(dong, pp, dsPP); var n = document.querySelector('tr[data-hq="' + k + '"]'); if (n) n.focus(); };
        tr.onclick = bat; tr.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); bat(); } };
      });
    },
    dat: function (k, v) { this.loc[k] = v; try { localStorage.setItem('itcc_vithe', JSON.stringify({ pp: this.loc.pp, td: this.loc.td })); } catch (e) {} this.ve(); }
  };
  // Giá trong phiên cho bảng vị thế (gia_hien_tai, 5 phút/lần): thay cột Giá hiện tại, Lãi/lỗ, Còn tới cắt lỗ bằng số tạm tính
  var henViThe = null;
  function giaViThe(t) {
    var dong = Array.prototype.slice.call(document.querySelectorAll('tr[data-vt]'));
    if (!dong.length) return;
    var mas = dong.map(function (d) { return d.getAttribute('data-vt'); }).filter(function (m, i, a) { return a.indexOf(m) === i; }).join(',');
    api('/rest/v1/gia_hien_tai?select=ma,phien,gia,cap_nhat&ma=in.(' + mas + ')', {}, t).then(function (a) {
      var theoMa = {}, luc = '';
      a.forEach(function (x) { theoMa[x.ma] = x; });
      dong.forEach(function (d) {
        var x = theoMa[d.getAttribute('data-vt')], mua = +d.getAttribute('data-mua');
        if (!x || !x.gia || (d.getAttribute('data-ngay') && x.phien <= d.getAttribute('data-ngay'))) return;   // bảng đã có số chốt phiên
        luc = new Date(Date.parse(x.cap_nhat) + 7 * 36e5).toISOString().slice(11, 16);
        d.querySelector('.vt-gia').innerHTML = fmt(x.gia) + '<sup style="color:#888888">*</sup>';
        if (mua) d.querySelector('.vt-lai').textContent = pct(x.gia / mua - 1);
        var cat = +d.getAttribute('data-cat'), o = d.querySelector('.vt-cat');
        if (cat && o) o.textContent = pct(x.gia / cat - 1);
      });
      var n = document.getElementById('vt-tam');
      if (n) n.textContent = luc ? '* Giá trong phiên, tạm tính lúc ' + luc + '. Số chốt phiên cập nhật buổi tối.' : '';
    }).catch(function () {});
    if (!henViThe) henViThe = setInterval(function () { if (!document.hidden) phien().then(function (p) { if (p) giaViThe(p.access_token); }); }, 5 * 6e4);
  }
  window.ITCC_TIN_HIEU = trangTinHieu;
})();
