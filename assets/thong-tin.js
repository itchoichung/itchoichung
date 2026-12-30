/* Ngăn Thông tin doanh nghiệp của thanh bên (đặc tả dac-ta/thong-tin-ma.md trong repo công cụ, Hưng 23/12/2026).
   assets/thanh-ben.js tải file này khi mở ngăn lần đầu; dùng được ở mọi trang. Thứ tự: mã + giá, Giao dịch, Nước ngoài, Biến động, Định giá, Sở hữu.
   Số: assets/data/thong-tin-ma.json (build ghi), <mã>.json, giao-dich.json, vnindex-nen.json; giá trong phiên qua ITCC_TP. Không có số thì ẩn dòng.
   VNINDEX (Hưng 26/12/2026): giá trong file là điểm nhân 1.000; Giao dịch, Độ rộng, Nước ngoài của HOSE từ trang-chu.json, P/E, P/B từ vnindex-dinh-gia.json.
   Dùng: ITCC_TT.mo(khung, { ma, trang, rs })  trang: link trang mã (ngoài trang mã); rs(): Promise sức mạnh tương đối, chỉ gọi khi là thành viên. */
(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function so(v, d) { return v.toLocaleString('vi-VN', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  var CS = false;   // đang vẽ chỉ số: gia() in điểm hai số lẻ
  function gia(v) { return CS ? so(v / 1000, 2) : so(v); }
  function dau(v) { return v > 0 ? '+' : v < 0 ? '−' : ''; }
  function pt(v, d) { return dau(v) + so(Math.abs(v) * 100, d == null ? 1 : d) + '%'; }
  function ty(v) { return so(Math.abs(v), Math.abs(v) >= 100 ? 1 : 2) + ' tỷ'; }
  function gon(v) { v = Math.abs(v); return v >= 1e9 ? so(v / 1e9, 2) + ' tỷ' : v >= 1e6 ? so(v / 1e6, 2) + ' tr' : v >= 1e4 ? so(v / 1e3, v < 1e5 ? 1 : 0) + ' k' : so(v); }
  function dm(n) { return n.slice(8, 10) + '/' + n.slice(5, 7); }
  function dmy(n) { return dm(n) + '/' + n.slice(0, 4); }
  function mau(v) { return v > 0 ? 'tb-tang' : v < 0 ? 'tb-giam' : 'tb-dung-yen'; }
  function luiThang(n, k) { var t = new Date(n + 'T00:00:00Z'); t.setUTCMonth(t.getUTCMonth() - k); return t.toISOString().slice(0, 10); }
  function tb(a) { return a.reduce(function (s, x) { return s + x; }, 0) / a.length; }
  function co(v) { return v != null && isFinite(v); }

  // Biên độ và bước giá theo sàn. HNX, UPCoM: bước 100 đ. Trần làm tròn xuống, sàn làm tròn lên.
  function tranSan(tc, san) {
    var b = { HOSE: 0.07, HNX: 0.1, UPCOM: 0.15 }[san]; if (!b || !tc) return null;
    function buoc(g) { return san !== 'HOSE' ? 100 : g < 10000 ? 10 : g < 50000 ? 50 : 100; }
    var t = tc * (1 + b), s = tc * (1 - b);
    return [Math.floor(t / buoc(t) + 1e-6) * buoc(t), Math.ceil(s / buoc(s) - 1e-6) * buoc(s)];
  }
  // Số phút đã giao dịch: 9:00–11:30 và 13:00–14:45, cả phiên 255 phút
  function phut(hm) { var a = hm.split(':'), p = +a[0] * 60 + +a[1]; return Math.max(1, Math.min(150, Math.max(0, p - 540)) + Math.min(105, Math.max(0, p - 780))); }
  // Beta 1 năm: hiệp phương sai lợi suất ngày với VN-Index / phương sai VN-Index; cần đủ 120 phiên chung
  function beta(b, vni) {
    var v = {}, x = [], y = [], i;
    for (i = 1; i < vni.length; i++) v[vni[i][0]] = [vni[i - 1][0], vni[i][4] / vni[i - 1][4] - 1];
    for (i = 1; i < b.length; i++) { var o = v[b[i][0]]; if (o && o[0] === b[i - 1][0]) { x.push(o[1]); y.push(b[i][4] / b[i - 1][4] - 1); } }
    x = x.slice(-250); y = y.slice(-250); if (x.length < 120) return null;
    var mx = tb(x), my = tb(y), c = 0, p = 0;
    x.forEach(function (a, k) { c += (a - mx) * (y[k] - my); p += (a - mx) * (a - mx); });
    return p ? c / p : null;
  }

  var kho = {};
  function json(u) { return kho[u] = kho[u] || fetch(u, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { delete kho[u]; return null; }); }

  function hang(ten, v, them) { return v == null || v === '' ? '' : '<div class="tt-o"><span>' + ten + '</span><b>' + v + (them ? ' <small>' + them + '</small>' : '') + '</b></div>'; }
  function khoi(ten, ghi, than) { return than ? '<section><h3>' + ten + (ghi ? '<small>' + ghi + '</small>' : '') + '</h3>' + than + '</section>' : ''; }

  // Phiên đang hiện: giá trong phiên nếu mới hơn nến cuối, không thì nến cuối
  function phienNay(D) {
    var b = D.b, a = b[b.length - 1], p = b[b.length - 2], x = D.song, ng = D.ngay, t = D.i.san;
    var o = { song: false, ngay: a[0], mo: a[1], cao: a[2], thap: a[3], gia: a[4], kl: a[5], luc: '', he: 1, tc: 0, bien: null };
    var truoc = function (n) { var k = ng.indexOf(n); return k > 0 ? ng[k - 1] : ''; };   // phiên liền trước, theo lịch phiên của giao-dich.json
    if (x && x.phien > a[0] && +x.gia) {
      var lien = ng[ng.length - 1] === a[0];
      o = { song: true, ngay: x.phien, mo: +x.mo, cao: +x.cao || +x.gia, thap: +x.thap || +x.gia, gia: +x.gia, kl: +x.kl, luc: new Date(Date.parse(x.cap_nhat) + 7 * 36e5).toISOString().slice(11, 16), tc: +x.tham_chieu || 0, bien: null };
      o.he = lien && o.tc ? o.tc / a[4] : 1;   // ngày chốt quyền: tham chiếu khác giá đóng cửa trước
    } else if (D.g && D.g[0] === a[0]) { o.tc = D.g[1]; o.bien = [D.g[2], D.g[3]]; }
    else if (p && truoc(a[0]) === p[0] && t !== 'UPCOM') o.tc = p[4];   // UPCoM: tham chiếu là giá bình quân, không suy được từ giá đóng cửa
    if (o.song && CS) { o.gia *= 1000; o.tc *= 1000; o.he = 1; o.mo = o.kl = 0; o.cao = o.thap = o.gia; }   // trong phiên chỉ số chỉ có điểm hiện tại
    o.bien = CS ? null : o.bien || tranSan(o.tc, t);
    var c = D.p.filter(function (z) { return z.n === o.ngay; })[0];
    o.gt = CS ? (D.i.gt && D.i.gt[0] === o.ngay ? D.i.gt[1] : 0) : c ? c.x[1] : o.kl * (o.cao + o.thap + o.gia) / 3e9;
    o.uoc = !CS && !c;
    var t10 = (CS ? b.map(function (z) { return { n: z[0], x: [z[5]] }; }) : D.p).filter(function (z) { return z.n < o.ngay; }).slice(-10);
    o.tb10 = t10.length === 10 ? tb(t10.map(function (z) { return z.x[0]; })) : 0;
    return o;
  }

  function giaoDich(o) {
    var c = function (v) { return '<span class="' + (o.tc ? mau(v - o.tc) : '') + '">' + gia(v) + '</span>'; };
    var ss = o.tb10 && o.kl ? o.kl / o.tb10 - 1 : null, ph = o.song ? phut(o.luc) : 255;
    return khoi('Giao dịch', dm(o.ngay) + (o.luc ? ' · ' + o.luc : ''),
      hang('Tham chiếu', o.tc ? '<span class="tb-dung-yen">' + gia(o.tc) + '</span>' : '') +
      hang('Trần / Sàn', o.bien ? '<span class="tt-tran">' + so(o.bien[0]) + '</span> / <span class="tt-san">' + so(o.bien[1]) + '</span>' : '') +
      hang('Mở cửa', o.mo ? c(o.mo) : '') + hang('Cao / Thấp', o.cao > o.thap || !CS ? c(o.cao) + ' / ' + c(o.thap) : '') +
      hang('Khối lượng', o.kl || !CS ? so(o.kl) : '', ss == null ? '' : '<span class="' + mau(ss) + '">' + pt(ss, 0) + ' so TB10</span>') +
      hang(CS ? 'Giá trị khớp lệnh' : 'Giá trị', o.gt || !CS ? (o.uoc ? '≈ ' : '') + ty(o.gt) : '') + hang('KLTB 10 phiên', o.tb10 ? so(o.tb10) : '') +
      hang('Tốc độ khớp', CS ? '' : so(o.kl / ph), 'CP/phút'));
  }

  // Độ rộng sàn HOSE cuối phiên (trang-chu.json)
  function doRong(D) {
    var r = D.i.rong; if (!r) return '';
    return khoi('Độ rộng HOSE', dm(D.i.gt[0]), hang('Tăng / Đứng / Giảm', '<span class="tb-tang">' + so(r.tang) + '</span> / <span class="tb-dung-yen">' + so(r.dung) + '</span> / <span class="tb-giam">' + so(r.giam) + '</span>') +
      hang('Trần / Sàn', '<span class="tt-tran">' + so(r.tran) + '</span> / <span class="tt-san">' + so(r.san) + '</span>'));
  }

  // Trục số: 3–5 mốc tròn, luôn có 0
  function moc(lo, hi) {
    var t = (hi - lo || 1) / 3, m = Math.pow(10, Math.floor(Math.log(t) / Math.LN10)), b = [1, 2, 5, 10].filter(function (k) { return k * m >= t; })[0] * m, a = [], i;
    for (i = Math.floor(lo / b + 1e-9); i <= Math.ceil(hi / b - 1e-9); i++) a.push(+(i * b).toPrecision(6));
    return a;
  }
  function cotNN(ds) {
    var v = ds.map(function (z) { return z.x[2] - z.x[3]; }), m = moc(Math.min.apply(null, v.concat(0)), Math.max.apply(null, v.concat(0))), lo = m[0], hi = m[m.length - 1], T = hi - lo;
    var y = function (k) { return ((k - lo) / T * 100).toFixed(2) + '%'; };
    return '<p class="tt-phu">GT mua ròng ' + ds.length + ' phiên (tỷ đồng)</p><div class="tt-bd"><div class="tt-cot" role="img" aria-label="Giá trị mua ròng ' + ds.length + ' phiên: ' + ds.map(function (z, i) { return dm(z.n) + ' ' + dau(v[i]) + ty(v[i]); }).join('; ') + '">' +
      m.map(function (k) { return '<u style="bottom:' + y(k) + '"' + (k ? '' : ' class="tt-khong"') + '></u>'; }).join('') +
      ds.map(function (z, i) { return '<span data-n="' + dm(z.n) + '" data-v="' + dau(v[i]) + ty(v[i]) + '"><i class="' + (v[i] < 0 ? 'tt-am' : 'tt-duong') + '" style="bottom:' + y(Math.min(0, v[i])) + ';height:' + (Math.abs(v[i]) / T * 100).toFixed(2) + '%"></i></span>'; }).join('') +
      '</div><div class="tt-truc" aria-hidden="true">' + m.map(function (k) { return '<span style="bottom:' + y(k) + '">' + dau(k) + so(Math.abs(k), k % 1 ? (k * 10 % 1 ? 2 : 1) : 0) + '</span>'; }).join('') + '</div></div>' +
      '<div class="tt-ngay" aria-hidden="true"><span>' + dm(ds[0].n) + '</span><span>' + dm(ds[ds.length - 1].n) + '</span></div>';
  }
  function nuocNgoai(D) {
    var ds = D.p, z = ds[ds.length - 1]; if (!z) return '';
    var g = D.g && D.g[0] === z.n ? D.g : null, r = z.x[2] - z.x[3];
    var o = function (ten, kl, gt, lop, d) { return '<div class="' + lop + '"><span>' + ten + '</span><b>' + (kl == null ? (d ? dau(gt) : '') + ty(gt) : (d ? dau(kl) : '') + gon(kl)) + '</b>' + (kl == null ? '' : '<small>' + (d ? dau(gt) : '') + ty(gt) + '</small>') + '</div>'; };
    var phong = D.nn && D.i.cp ? '<p class="tt-phong">Room NN còn <b>' + so(D.nn[2] / D.i.cp * 100, 1) + '%</b> · ' + gon(D.nn[2]) + ' CP</p>' : '';
    return khoi(CS ? 'Nước ngoài (HOSE)' : 'Nước ngoài', dmy(z.n), '<div class="tt-nn">' + o('NN mua', g && g[4], z.x[2], 'tt-duong-chu') + o('NN bán', g && g[5], z.x[3], 'tt-am-chu') + o('Ròng', g && g[4] - g[5], r, r < 0 ? 'tt-am-chu' : r > 0 ? 'tt-duong-chu' : '', 1) + '</div>' + phong +
      (D.q.tv ? cotNN(ds.slice(-10)) : '<p class="tt-khoa">Mua ròng 10 phiên dành cho thành viên. ' + (D.q.dn ? 'Mở khi tài khoản được duyệt.' : '<a href="dang-nhap.html?ve=' + encodeURIComponent(location.pathname.split('/').pop() || 'index.html') + '">Đăng nhập</a>') + '</p>'));
  }

  function bienDong(D, o) {
    var b = D.b, h = '', nam = luiThang(o.ngay, 12), t = o.thap, c = o.cao;
    var ky = function (ten, v) { h += '<div class="' + (v > 0 ? 'tt-tang' : v < 0 ? 'tt-giam' : '') + '"><span>' + ten + '</span><b>' + pt(v, Math.abs(v) >= 1 ? 0 : 1) + '</b></div>'; };
    [[0, '1W'], [1, '1M'], [3, '3M'], [6, '6M'], [12, '1Y']].forEach(function (k) {
      var m = k[0] ? luiThang(o.ngay, k[0]) : new Date(Date.parse(o.ngay) - 7 * 864e5).toISOString().slice(0, 10);
      for (var i = b.length - 1; i >= 0; i--) if (b[i][0] <= m) { ky(k[1], o.gia / (b[i][4] * o.he) - 1); break; }
    });
    b.forEach(function (x) { if (x[0] > nam) { t = Math.min(t, x[3] * o.he); c = Math.max(c, x[2] * o.he); } });
    var dai = function (ten, l, u) {
      return u > l ? '<div class="tt-dai"><span>' + ten + '</span><small>' + gia(l) + '</small><i role="img" aria-label="Giá ở ' + Math.round((o.gia - l) / (u - l) * 100) + '% của khoảng"><i style="left:' + Math.max(0, Math.min(100, (o.gia - l) / (u - l) * 100)).toFixed(1) + '%"></i></i><small>' + gia(u) + '</small></div>' : '';
    };
    var be = CS ? null : beta(b, D.vni);
    return khoi('Biến động', '', '<div class="tt-ky">' + h + '</div>' + dai('Ngày', o.thap, o.cao) + (b[0][0] <= nam ? dai('52T', t, c) : '') +
      hang('Beta', be == null ? '' : so(be, 2), '1 năm') +
      hang('Sức mạnh tương đối (RS)', CS ? '' : D.q.tv ? (co(D.rs) ? so(D.rs) : '') : '<a href="dang-nhap.html">Thành viên</a>'));
  }

  function dinhGia(D, o) {
    if (CS) return D.i.dg ? khoi('Định giá', dm(D.i.dg.ngay), hang('P/E', so(D.i.dg.pe, 2)) + hang('P/B', so(D.i.dg.pb, 2)) + hang('Chi tiết', '<a href="vnindex-dinh-gia.html">P/E, P/B 10 năm</a>')) : '';
    var i = D.i, g = o.gia, hai = function (a, b, d) { return co(a) && co(b) ? so(a, d) + '% / ' + so(b, d) + '%' : ''; };
    return khoi('Định giá', '', hang('Vốn hóa', i.cp ? so(g * i.cp / 1e9) + ' tỷ' : '') +
      hang('P/E', i.eps === 'lo' || i.eps < 0 ? 'Lỗ' : i.eps > 0 ? so(g / i.eps, 1) : '') + hang('P/B', i.bvps > 0 ? so(g / i.bvps, 2) : '') +
      hang('EPS (TTM)', i.eps && i.eps !== 'lo' ? dau(i.eps < 0 ? -1 : 0) + so(Math.abs(i.eps)) + ' đ' : '') +
      hang('Cổ tức tiền / Tỷ suất', i.ct > 0 ? so(i.ct) + ' đ / ' + so(i.ct / g * 100, 1) + '%' : i.ct === 0 ? 'Không trả' : '') +
      (i.ct > 0 && i.ct_ds && i.ct_ds.length > 1 ? '<p class="tt-phu">' + i.ct_ds.map(function (x) { return dm(x[0]) + ': ' + so(x[1]) + ' đ' + (x[2] ? ' (' + esc(x[2].toLowerCase().replace(/ (20\d\d)$/, '/$1').replace(/^(20)/, 'năm $1')) + ')' : ''); }).join(' · ') + '</p>' : '') +
      (co(i.roe) && co(i.roa) ? hang('ROE / ROA', hai(i.roe, i.roa, 1)) : hang('ROE', co(i.roe) ? so(i.roe, 1) + '%' : '')) +
      hang('Biên LN ròng', co(i.br) ? so(i.br, 1) + '%' : '') + hang('Nợ vay / Vốn chủ', co(i.de) ? so(i.de, 2) + ' lần' : ''));
  }
  function soHuu(D) {
    var i = D.i, p = function (v, d) { return co(v) ? so(v, v ? d : 0) + '%' : ''; };
    return khoi('Sở hữu', '', hang('CP lưu hành', i.cp ? gon(i.cp) : '') + hang('Free float', p(i.ff, 0)) +
      hang('Nước ngoài', D.nn ? p(D.nn[1], 2) : '') + hang('Nhà nước', p(i.nha_nuoc, 2)) + hang('Tổ chức', p(i.to_chuc, 2)));
  }

  function ve(D) {
    CS = !!D.i.cs;
    var o = phienNay(D), ch = o.tc ? o.gia - o.tc : null, i = D.i, ma = esc(D.ma);
    D.el.innerHTML = '<header class="tt-dau"><div><b class="tt-ma">' + (D.trang ? '<a href="' + esc(D.trang) + '">' + ma + '</a>' : ma) + '</b>' + (i.san ? '<span class="tt-ten-san">' + esc(i.san) + '</span>' : '') + '<p>' + esc(i.ten) + '</p></div>' +
      '<div class="tt-gia"><b>' + gia(o.gia) + '</b>' + (ch == null ? '' : '<span class="' + mau(ch) + '">' + dau(ch) + gia(Math.abs(ch)) + ' (' + pt(ch / o.tc, 2) + ')</span>') + '</div></header>' +
      giaoDich(o) + (CS ? doRong(D) : '') + nuocNgoai(D) + bienDong(D, o) + dinhGia(D, o) + (CS ? '' : soHuu(D)) +
      '<p class="tb-mo-chu">' + (i.quy ? 'ROA, biên lợi nhuận, nợ vay: 12 tháng đến ' + esc(i.quy) + '. ' : '') + (CS && i.dg && i.dg.uoc_tinh ? 'P/E, P/B ước tính theo điểm đóng cửa. ' : '') + (i.ct == null ? '' : 'Cổ tức tiền: 12 tháng qua. ') + 'Không phải khuyến nghị đầu tư.</p>';
  }

  // Hộp nổi trên đầu con trỏ của cột mua ròng
  var hop = null;
  function anHop() { if (hop) hop.hidden = true; }
  function hienHop(e) {
    var c = e.target.closest && e.target.closest('.tt-cot>span'); if (!c) { anHop(); return; }
    if (!hop) { hop = document.createElement('div'); hop.className = 'tt-hop'; hop.setAttribute('role', 'tooltip'); document.body.appendChild(hop); }
    hop.innerHTML = 'Ngày: <b>' + c.getAttribute('data-n') + '</b><br>Giá trị mua ròng: <b>' + c.getAttribute('data-v') + '</b>';
    hop.hidden = false;
    var w = hop.offsetWidth, h = hop.offsetHeight;
    hop.style.left = Math.max(8, Math.min(document.documentElement.clientWidth - w - 8, e.clientX - w / 2)) + 'px';
    hop.style.top = Math.max(8, e.clientY - h - 14) + 'px';
  }
  ['pointermove', 'pointerdown'].forEach(function (s) { document.addEventListener(s, hienHop, { passive: true }); });
  document.addEventListener('scroll', anHop, { passive: true, capture: true });

  // Hồ sơ của VN-Index, cùng dạng với một mã; nn: các phiên khối ngoại toàn HOSE [KL, giá trị, mua, bán]
  function chiSo(tc, dg) {
    var k = tc && tc.khoi_ngoai && tc.khoi_ngoai.lich_su || [], r = tc && tc.do_rong;
    return { cs: 1, ten: 'Chỉ số VN-Index', san: 'HOSE', rong: r, gt: r ? [tc.asof.split('/').reverse().join('-'), r.tong_gt] : null, dg: dg && dg.hien_tai, nn: k.map(function (z) { return { n: z[0], x: [0, 0, z[1], z[2]] }; }) };
  }

  var napChia = null;
  function chia() {
    if (window.ITCC_CHIA) return Promise.resolve();
    return napChia || (napChia = new Promise(function (ok) { var s = document.createElement('script'); s.src = 'assets/chia-cp.js'; s.onload = s.onerror = ok; document.head.appendChild(s); }));
  }
  function mo(el, tuy) {
    if (el.getAttribute('data-tt-ma') === tuy.ma) return;
    el.setAttribute('data-tt-ma', tuy.ma);
    var u = 'assets/data/', D = { el: el, ma: tuy.ma, trang: tuy.trang, q: { tv: false, dn: false }, song: null, rs: null };
    el.innerHTML = '<p class="tb-mo-chu">Đang tải…</p>';
    var vni = tuy.ma === 'VNINDEX';
    Promise.all([json(u + (vni ? 'trang-chu.json' : 'thong-tin-ma.json')), json(u + tuy.ma.toLowerCase() + '.json'), json(u + 'giao-dich.json'), json(u + (vni ? 'vnindex-dinh-gia.json' : 'vnindex-nen.json'))]).then(function (r) {
      var i = vni ? chiSo(r[0], r[3]) : r[0] && r[0].ma[tuy.ma], b = r[1] && r[1].bars, d = r[2], m = d && d.ma[tuy.ma];
      if (!i || !b || !b.length) { el.removeAttribute('data-tt-ma'); el.innerHTML = '<p class="tb-mo-chu">Không tải được số của ' + esc(tuy.ma) + '. Đóng ngăn rồi mở lại để thử lại.</p>'; return; }
      D.i = i; D.b = b; D.ngay = d ? d.ngay : []; D.g = m && m.g; D.nn = m && m.nn; D.vni = r[3] && r[3].du_lieu || [];
      D.p = m ? d.ngay.map(function (n, k) { return { n: n, x: m.p[k] }; }).filter(function (z) { return z.x; }) : [];
      if (vni) D.p = i.nn;
      ve(D);
      // Đợt chia cổ phiếu sau ngày dựng trang: số cổ phần, EPS, BVPS đi theo giá đã điều chỉnh
      if (!vni) chia().then(function () { return window.ITCC_CHIA ? ITCC_CHIA.quy(i, tuy.ma, r[0].gia, b[b.length - 1][0]) : i; }).then(function (j) { if (j !== i) { D.i = j; ve(D); } });
      if (window.ITCC_QUYEN) window.ITCC_QUYEN.then(function (q) {
        D.q = q; if (q.tv || q.dn) ve(D);
        if (q.tv && !vni) tuy.rs().then(function (v) { D.rs = v; ve(D); }).catch(function () {});
      });
      if (window.ITCC_TP) window.ITCC_TP.theoDoi(tuy.ma, function (x) { if (x && x.phien) { D.song = x; ve(D); } });
    });
  }
  window.ITCC_TT = { mo: mo, tranSan: tranSan, phut: phut, moc: moc, beta: beta };
})();
