/* P/E, P/B của một mã so với chính nó theo thời gian (tab Phân tích > Định giá). SVG tự vẽ, không thư viện.
   ITCC_DG.ve(ô trống, dg, {ma, gia, ngay, loai}): dg = build/data/dinh_gia_ma/<ma>.json, gia = giá đóng cửa mới nhất (đồng).
   Thống kê tính trên 1 điểm mỗi tuần, để 60 phiên cuối (có đủ từng ngày) không lấn át phần cũ. */
(function () {
  'use strict';
  var CSS = '.dg-dau{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px 16px}.dg-dau h3{margin:0;font-size:var(--co-17);font-weight:700;color:var(--chu)}' +
    '.dg-nhom{display:flex;flex-wrap:wrap;gap:8px}.dg-chon{display:inline-flex;padding:3px;border-radius:var(--bo-tron);background:var(--nen)}' +
    '.dg-chon button{min-height:34px;padding:0 14px;border:0;border-radius:var(--bo-tron);background:none;font:600 var(--co-13) var(--phong);color:var(--chu-phu);cursor:pointer;white-space:nowrap}' +
    '.dg-chon button:hover{color:var(--chu)}.dg-chon button[aria-pressed="true"]{background:var(--trang);color:var(--do);box-shadow:0 0 0 1px var(--vien)}' +
    '.dg-cau{margin:10px 0 0;font-size:var(--co-15);line-height:1.5;color:var(--chu-3)}.dg-cau b{color:var(--chu)}' +
    '.dg-so{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:14px 0 0}.dg-so div{min-width:0;padding:10px 12px;border-radius:var(--bo-o);background:var(--nen)}' +
    '.dg-so dt{font-size:var(--co-12);color:var(--chu-phu)}.dg-so dd{margin:2px 0 0;font-size:var(--co-17);font-weight:700;color:var(--chu);font-variant-numeric:tabular-nums}.dg-so .dg-nay dd{color:var(--do)}' +
    '.dg-ve{position:relative;height:290px;margin-top:14px}.dg-ve svg{display:block;touch-action:pan-y;outline-offset:2px}.dg-ve svg:focus:not(:focus-visible){outline:0}' +
    '.dg-ve text{font:400 var(--co-12) var(--phong);fill:var(--chu-phu);font-variant-numeric:tabular-nums}.dg-ve .dg-nhan{font-weight:600;fill:var(--chu);stroke:var(--mat,var(--trang));stroke-width:4px;paint-order:stroke;stroke-linejoin:round}' +
    '.dg-luoi{stroke:var(--vien-nhat)}.dg-giua{fill:var(--duong);opacity:.13}.dg-tv{stroke:var(--chu);stroke-dasharray:5 4;stroke-width:1.25}.dg-lo{fill:var(--chu);opacity:.06}.dg-ph{stroke:var(--chu-phu);stroke-dasharray:2 3}' +
    '.dg-net{fill:none;stroke:var(--do);stroke-width:2;stroke-linejoin:round;stroke-linecap:round}.dg-cham{fill:var(--do);stroke:var(--mat,var(--trang));stroke-width:2}.dg-soi{stroke:var(--chu-phu)}' +
    '.dg-hop{position:absolute;top:4px;z-index:5;padding:8px 11px;border:1px solid var(--vien);border-radius:var(--bo-o);background:var(--trang);color:var(--chu-3);box-shadow:var(--bong-noi);font-size:var(--co-12);line-height:1.5;pointer-events:none;white-space:nowrap;font-variant-numeric:tabular-nums}.dg-hop b{display:block;font-size:var(--co-13);color:var(--chu)}' +
    '.dg-cg{display:flex;flex-wrap:wrap;gap:4px 16px;margin:6px 0 0;padding:0;list-style:none;font-size:var(--co-12);color:var(--chu-3)}.dg-cg li{display:inline-flex;align-items:center;gap:6px}.dg-cg i{flex:none;width:16px;height:0;border-top:2px solid var(--do)}.dg-cg .dg-i2{border-top:2px dashed var(--chu)}.dg-cg .dg-i3{height:10px;border:0;background:var(--duong);opacity:.25}' +
    '.dg-ghi{margin:8px 0 0;font-size:var(--co-13);line-height:1.5;color:var(--chu-phu)}' +
    '@media (max-width:860px){.dg-chon button{min-height:42px}}@media (max-width:600px){.dg-so{grid-template-columns:repeat(2,minmax(0,1fr))}.dg-chon button{padding:0 13px}.dg-ve{height:260px}}';
  var NGAY = 864e5, dem = 0;

  function f(v, d) { return (v < 0 ? '−' : '') + Math.abs(v).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function t(n) { return Date.parse(n + 'T00:00:00Z'); }
  function ngay(n) { return n.slice(8, 10) + '/' + n.slice(5, 7) + '/' + n.slice(0, 4); }
  function thang(n) { return n.slice(5, 7) + '/' + n.slice(0, 4); }
  function the(ten, lop, html) { var x = document.createElement(ten); if (lop) x.className = lop; if (html) x.innerHTML = html; return x; }
  function sach(s) { return String(s).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }

  // Phân vị nội suy tuyến tính trên mảng đã xếp
  function pv(a, p) { var i = (a.length - 1) * p, k = Math.floor(i); return a[k] + (a[Math.min(k + 1, a.length - 1)] - a[k]) * (i - k); }
  // Thang chia tròn số: [đầu, bước]
  function buoc(lo, hi, n) { var b = (hi - lo) / n, p = Math.pow(10, Math.floor(Math.log(b) / Math.LN10 + 1e-9)); return [1, 2, 2.5, 5, 10].filter(function (x) { return x * p >= b - 1e-9; })[0] * p; }

  // Dãy điểm [{n, x, pe, pb, thieu}], nối thêm điểm theo giá mới nhất
  function dayDiem(dg, tuy) {
    var th = {}, o; (dg.thieu || []).forEach(function (i) { th[i] = 1; });
    o = dg.n.map(function (n, i) { return { n: n, x: t(n), pe: dg.pe[i], pb: dg.pb[i], thieu: !!th[i] }; });
    var c = o[o.length - 1], v = tuy.gia * dg.cp * (dg.he || 1);   // he: phiên sau dữ liệu là ngày chia cổ phiếu
    if (c && v > 0 && tuy.ngay && tuy.ngay > c.n) {
      var pb = dg.von > 0 ? v / dg.von : null, doi = pb && c.pb ? pb / c.pb : 1;
      // Vốn hóa nhảy quá mức: vừa chia cổ phiếu mà số cổ phiếu chưa cập nhật, không nối để khỏi sai
      if (doi > .7 && doi < 1.5) o.push({ n: tuy.ngay, x: t(tuy.ngay), pe: dg.ln4 > 0 ? v / dg.ln4 : null, pb: pb, thieu: dg.ln4 === null || dg.ln4 === undefined });
    }
    return o;
  }

  // Thống kê một chỉ số trên các điểm đang chọn
  function thongKe(D, k) {
    var tuan = [], cu = null, a, tv;
    D.forEach(function (d) { var w = Math.floor((d.x / NGAY + 3) / 7); if (w === cu) tuan.pop(); tuan.push(d); cu = w; });   // tuần bắt đầu thứ Hai
    a = tuan.filter(function (d) { return d[k] !== null; }).map(function (d) { return d[k]; }).sort(function (x, y) { return x - y; });
    if (a.length < 4) return null;
    var het = D.filter(function (d) { return d[k] !== null; }).map(function (d) { return d[k]; }), lon = Math.max.apply(null, het), cuoi = D[D.length - 1][k];
    tv = pv(a, .5);
    // Trần trục: P/E 3 lần trung vị (lợi nhuận gần 0 làm P/E vọt lên hàng trăm), P/B 1,3 lần phân vị 95; vượt trần một chút thì vẽ hết
    var tran = k === 'pe' ? 3 * tv : Math.max(pv(a, .95) * 1.3, cuoi || 0); if (k === 'pb' && lon < tran * 1.25) tran = lon;
    return { tuan: tuan.length, co: a.length, tv: tv, p25: pv(a, .25), p75: pv(a, .75), thap: Math.min.apply(null, het), cao: lon,
      tran: Math.min(lon, tran),
      hang: cuoi === null ? null : a.filter(function (v) { return v < cuoi; }).length / (a.length - 1) * 100 };
  }

  function macDinh(D, loai) {
    var s = thongKe(D, 'pe'), b = thongKe(D, 'pb');
    if (!s) return 'pb'; if (!b) return 'pe';
    if (/^(ngan_hang|chung_khoan|bao_hiem)$/.test(loai || '') || D[D.length - 1].pe === null) return 'pb';
    var hong = D.filter(function (d) { return d.pe === null ? !d.thieu : d.pe > s.tran; }).length / D.length;
    return hong > .15 ? 'pb' : 'pe';
  }

  function ve(el, dg, tuy) {
    tuy = tuy || {};
    if (!el || !dg || !dg.n || !dg.n.length) return;
    if (!document.getElementById('dg-css')) { var st = the('style'); st.id = 'dg-css'; st.textContent = CSS; document.head.appendChild(st); }
    var ma = sach(tuy.ma || dg.ma), D0 = dayDiem(dg, tuy), cuoi = D0[D0.length - 1], dai = (cuoi.x - D0[0].x) / NGAY, id = 'dg-' + (++dem);
    if (!thongKe(D0, 'pe') && !thongKe(D0, 'pb')) { el.innerHTML = ''; return; }
    var K = macDinh(D0, tuy.loai), nam = 0;
    var o = the('section', 'card dg-the'), ten = { pe: 'P/E', pb: 'P/B' };
    o.setAttribute('aria-labelledby', id);
    o.innerHTML = '<div class="dg-dau"><h3 id="' + id + '">P/E, P/B so với chính ' + ma + '</h3><div class="dg-nhom"></div></div><p class="dg-cau"></p><dl class="dg-so"></dl><div class="dg-ve"></div><ul class="dg-cg"></ul><p class="dg-ghi"></p>';
    var q = function (c) { return o.querySelector(c); }, khung = q('.dg-ve'), nhom = q('.dg-nhom');

    function chon(nhan, ds, lay, dat) {
      var g = the('div', 'dg-chon'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', nhan);
      ds.forEach(function (d) {
        var b = the('button', '', d[1]); b.type = 'button'; b.setAttribute('aria-pressed', lay() === d[0]);
        b.onclick = function () { dat(d[0]); [].forEach.call(g.children, function (x) { x.setAttribute('aria-pressed', x === b); }); lam(); };
        g.appendChild(b);
      });
      if (ds.length > 1) nhom.appendChild(g);
    }
    chon('Chỉ số', ['pe', 'pb'].filter(function (k) { return thongKe(D0, k); }).map(function (k) { return [k, ten[k]]; }), function () { return K; }, function (k) { K = k; });
    chon('Khoảng thời gian', [[1, '1 năm'], [3, '3 năm']].filter(function (x) { return dai > x[0] * 365 + 45; }).concat([[0, 'Tất cả']]), function () { return nam; }, function (n) { nam = n; });

    function so(v) { return f(v, K === 'pe' ? 1 : 2); }

    function lam() {
      var tu = nam ? cuoi.x - nam * 365.25 * NGAY : -Infinity, D = D0.filter(function (d) { return d.x >= tu; });
      while (D.length > 1 && D[0][K] === null && (D[0].thieu || K === 'pb')) D.shift();   // đầu chuỗi chưa đủ quý: bắt đầu từ điểm có số
      var s = thongKe(D, K), c = q('.dg-cau'), G = [], v = cuoi[K], tenK = ten[K];
      if (!s) {
        q('.dg-so').innerHTML = q('.dg-cg').innerHTML = khung.innerHTML = q('.dg-ghi').innerHTML = ''; khung.style.display = 'none';
        c.textContent = 'Không đủ số ' + tenK + ' trong khoảng này' + (K === 'pe' && !cuoi.thieu ? ' vì công ty lỗ 12 tháng.' : '.'); return;
      }
      khung.style.display = '';
      var tuKhi = thang(D[0].n), le = s.co < s.tuan && K === 'pe' ? ', không tính các tuần lỗ 12 tháng' : '';
      if (v === null) c.innerHTML = K === 'pe' && !cuoi.thieu ? 'Lỗ 12 tháng gần nhất nên hiện không có P/E.' : 'Chưa đủ số báo cáo để tính ' + tenK + ' hiện tại.';
      else c.innerHTML = '<b>' + tenK + ' ' + so(v) + ' lần</b> (' + ngay(cuoi.n) + '), ' + (s.hang < .5 ? 'thấp hơn hầu hết các tuần từ ' : s.hang > 99.5 ? 'cao hơn hầu hết các tuần từ ' : 'cao hơn <b>' + f(s.hang, 0) + '%</b> số tuần từ ') + tuKhi + le + '.';
      q('.dg-so').innerHTML = [['Hiện tại', v === null ? (K === 'pe' && !cuoi.thieu ? 'Lỗ 12 tháng' : '–') : so(v), 'dg-nay'], ['Trung vị', so(s.tv)], ['Vùng giữa (25–75%)', so(s.p25) + '–' + so(s.p75)], ['Thấp nhất–cao nhất', so(s.thap) + '–' + so(s.cao)]]
        .map(function (x) { return '<div class="' + (x[2] || '') + '"><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>'; }).join('');
      q('.dg-cg').innerHTML = '<li><i></i>' + tenK + '</li><li><i class="dg-i2"></i>Trung vị</li><li><i class="dg-i3"></i>Vùng giữa 25–75%</li><li>Từ ' + tuKhi + ' đến ' + thang(cuoi.n) + '</li>';
      if (s.cao > s.tran * 1.0001) G.push(K === 'pe' ? 'Đường ngắt ở những đoạn P/E trên ' + so(s.tran) + ' lần, vì lợi nhuận 12 tháng quá nhỏ.' : 'Đường ngắt ở những đoạn P/B trên ' + so(s.tran) + ' lần.');
      if (K === 'pe' && D.some(function (d) { return d.pe === null && !d.thieu; })) G.push('Vùng xám: lỗ 12 tháng, không có P/E.');
      var ph = (dg.ph || []).filter(function (p) { return t(p[0]) > D[0].x; });
      if (ph.length) G.push('Vạch chấm: số cổ phiếu tăng do phát hành thêm (' + ph.slice(-3).map(function (p) { return thang(p[0]) + ': +' + f(p[1], 0) + '%'; }).join('; ') + '), ' + tenK + ' có thể nhảy bậc.');
      G.push((K === 'pe' ? 'P/E = vốn hóa / lợi nhuận sau thuế công ty mẹ 4 quý gần nhất' : 'P/B = vốn hóa / vốn chủ sở hữu công ty mẹ') + ' (đến ' + sach(dg.quy).replace('/', '/20') + '); thống kê theo phiên cuối mỗi tuần. Không phải khuyến nghị đầu tư.');
      q('.dg-ghi').innerHTML = G.join(' ');
      hinh(D, s, ph);
    }

    function hinh(D, s, ph) {
      var W = Math.floor(khung.clientWidth), H = khung.clientHeight; if (W < 60) return;
      var x0 = 40, x1 = W - 12, coLo = K === 'pe' && D.some(function (e) { return e.pe === null && !e.thieu; }), y0 = coLo ? 24 : 12, y1 = H - 26, a = D[0].x, b = D[D.length - 1].x, R = '', i, d;
      var lo = Math.min(s.thap, s.p25), hi = s.p75, le;
      D.forEach(function (e) { if (e[K] !== null && e[K] <= s.tran * 1.0001) hi = Math.max(hi, e[K]); });
      le = (hi - lo) * .06 || hi * .1; lo = Math.max(0, lo - le); hi += le;
      var X = function (x) { return x0 + (x - a) / (b - a || 1) * (x1 - x0); }, Y = function (v) { return y1 - (v - lo) / (hi - lo) * (y1 - y0); };
      var k = buoc(lo, hi, 6), lt = 0; while (lt < 3 && Math.abs(k * Math.pow(10, lt) - Math.round(k * Math.pow(10, lt))) > 1e-6) lt++;
      for (i = Math.ceil(lo / k - 1e-9); i * k <= hi; i++) R += '<line class="dg-luoi" x1="' + x0 + '" x2="' + x1 + '" y1="' + Y(i * k).toFixed(1) + '" y2="' + Y(i * k).toFixed(1) + '"/><text x="' + (x0 - 6) + '" y="' + (Y(i * k) + 4).toFixed(1) + '" text-anchor="end">' + f(i * k, lt) + '</text>';
      // Trục thời gian: đầu tháng, cách nhau đủ rộng cho nhãn
      var thg = (x1 - x0) / ((b - a) / NGAY / 30.44 || 1), bt = [1, 2, 3, 6, 12, 24].filter(function (m) { return m * thg >= (m < 12 ? 66 : 40); })[0] || 24, n0 = new Date(a), nam0 = n0.getUTCFullYear(), m0 = n0.getUTCMonth();
      for (i = Math.ceil((m0 + (n0.getUTCDate() > 1 ? 1 : 0)) / bt) * bt; ; i += bt) {
        var tx = Date.UTC(nam0, i, 1); if (tx > b) break; d = new Date(tx);
        var nx = X(tx), ch = bt >= 12 ? '' + d.getUTCFullYear() : ('0' + (d.getUTCMonth() + 1)).slice(-2) + '/' + d.getUTCFullYear(), nua = bt >= 12 ? 16 : 26;
        R += '<line class="dg-luoi" x1="' + nx.toFixed(1) + '" x2="' + nx.toFixed(1) + '" y1="' + y1 + '" y2="' + (y1 + 5) + '" style="stroke:var(--chu-phu)"/><text x="' + Math.max(nua, Math.min(W - nua, nx)).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle">' + ch + '</text>';
      }
      R += '<rect class="dg-giua" x="' + x0 + '" width="' + (x1 - x0) + '" y="' + Y(s.p75).toFixed(1) + '" height="' + Math.max(1, Y(s.p25) - Y(s.p75)).toFixed(1) + '"/>';
      // Đoạn lỗ 12 tháng: nền xám, ghi chữ nếu không đè nhãn trước
      var dau = -1, nhanLo = '', nhanX = -99;
      for (i = 0; i <= D.length; i++) {
        var lo12 = K === 'pe' && D[i] && D[i].pe === null && !D[i].thieu;
        if (lo12 && dau < 0) dau = i;
        if (!lo12 && dau >= 0) {
          var xa = X(D[dau].x), xb = X(D[Math.min(i, D.length - 1)].x);
          R += '<rect class="dg-lo" x="' + xa.toFixed(1) + '" y="' + y0 + '" width="' + Math.max(2, xb - xa).toFixed(1) + '" height="' + (y1 - y0) + '"/>';
          var gl = Math.max(x0 + 38, Math.min(x1 - 38, (xa + xb) / 2));
          if (gl - nhanX > 84) { nhanX = gl; nhanLo += '<text class="dg-nhan" x="' + gl.toFixed(1) + '" y="' + (y0 - 8) + '" text-anchor="middle">Lỗ 12 tháng</text>'; }
          dau = -1;
        }
      }
      ph.forEach(function (p) { var px = X(t(p[0])).toFixed(1); R += '<line class="dg-ph" x1="' + px + '" x2="' + px + '" y1="' + y0 + '" y2="' + y1 + '"/>'; });
      R += '<line class="dg-tv" x1="' + x0 + '" x2="' + x1 + '" y1="' + Y(s.tv).toFixed(1) + '" y2="' + Y(s.tv).toFixed(1) + '"/>';
      var p = '', noi = false;
      D.forEach(function (e, j) {
        var v = e[K]; if (v === null || v > s.tran * 1.0001) { noi = false; return; }
        var tiep = D[j + 1] && D[j + 1][K] !== null && D[j + 1][K] <= s.tran * 1.0001;
        p += (noi ? 'L' : 'M') + X(e.x).toFixed(1) + ' ' + Y(v).toFixed(1) + (!noi && !tiep ? 'h.1' : ''); noi = true;
      });
      R += '<path class="dg-net" d="' + p + '"/>' + nhanLo;
      // Nhãn trung vị đặt ở bên có đường xa vạch hơn
      var xaTv = function (l) { var m = Infinity; D.forEach(function (e) { var ex = X(e.x); if (e[K] !== null && (l ? ex < x0 + 100 : ex > x1 - 100)) m = Math.min(m, Math.abs(Y(Math.min(e[K], s.tran)) - Y(s.tv) + 9)); }); return m; };
      var trai = xaTv(true) >= xaTv(false);
      R += '<text class="dg-nhan" x="' + (trai ? x0 + 4 : x1 - 4) + '" y="' + (Y(s.tv) - 6).toFixed(1) + '" text-anchor="' + (trai ? 'start' : 'end') + '">Trung vị ' + so(s.tv) + '</text>';
      var z = D[D.length - 1];
      if (z[K] !== null) R += '<circle class="dg-cham" r="4.5" cx="' + X(z.x).toFixed(1) + '" cy="' + Y(Math.min(z[K], s.tran)).toFixed(1) + '"/>';
      khung.innerHTML = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" tabindex="0" role="img" aria-label="' + ten[K] + ' của ' + ma + ' từ ' + thang(D[0].n) + ' đến ' + thang(z.n) + ': ' + (z[K] === null ? 'hiện không có số' : 'hiện tại ' + so(z[K]) + ' lần') + ', trung vị ' + so(s.tv) + ' lần. Phím trái, phải để xem từng ngày.">' + R +
        '<g visibility="hidden"><line class="dg-soi" y1="' + y0 + '" y2="' + y1 + '"/><circle class="dg-cham" r="4.5"/></g></svg><div class="dg-hop" role="status" hidden></div>';
      var svg = khung.firstChild, soi = svg.lastChild, hop = khung.lastChild, cur = -1;
      function hien(j) {
        cur = Math.max(0, Math.min(D.length - 1, j)); var e = D[cur], v = e[K], px = X(e.x);
        soi.setAttribute('visibility', 'visible'); soi.firstChild.setAttribute('x1', px); soi.firstChild.setAttribute('x2', px);
        soi.lastChild.setAttribute('visibility', v === null || v > s.tran * 1.0001 ? 'hidden' : 'inherit'); soi.lastChild.setAttribute('cx', px); soi.lastChild.setAttribute('cy', v === null ? 0 : Y(v));
        hop.innerHTML = '<b>' + ngay(e.n) + '</b>' + ten[K] + ': ' + (v === null ? (K === 'pe' && !e.thieu ? 'lỗ 12 tháng' : 'chưa đủ số') : so(v) + ' lần');
        hop.hidden = false;
        var r = hop.offsetWidth; hop.style.left = Math.max(0, Math.min(W - r, px > W / 2 ? px - r - 12 : px + 12)) + 'px';
      }
      function tat() { hop.hidden = true; soi.setAttribute('visibility', 'hidden'); soi.lastChild.setAttribute('visibility', 'inherit'); cur = -1; }
      function tro(e) {
        var x = e.clientX - svg.getBoundingClientRect().left, g = 0, m = Infinity;
        D.forEach(function (d, j) { var l = Math.abs(X(d.x) - x); if (l <= m) { m = l; g = j; } });
        if (g !== cur) hien(g);
      }
      svg.addEventListener('pointermove', tro); svg.addEventListener('pointerdown', tro); svg.addEventListener('blur', tat);
      svg.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') tat(); });
      svg.addEventListener('keydown', function (e) {
        var p = e.key, j = p === 'ArrowLeft' ? (cur < 0 ? D.length - 1 : cur - 1) : p === 'ArrowRight' ? (cur < 0 ? D.length - 1 : cur + 1) : p === 'Home' ? 0 : p === 'End' ? D.length - 1 : -9;
        if (j > -9) hien(j); else if (p === 'Escape' && cur >= 0) tat(); else return;
        e.preventDefault(); e.stopPropagation();   // không để tab_ma.js đổi mục phụ
      });
    }

    el.textContent = ''; el.appendChild(o); lam();
    // Đổi bề rộng (xoay máy, mở tab đang ẩn): vẽ lại
    var rong = khung.clientWidth, doi = function () { if (khung.clientWidth !== rong) { rong = khung.clientWidth; lam(); } };
    if (window.ResizeObserver) new ResizeObserver(doi).observe(o); else window.addEventListener('resize', doi);
  }

  window.ITCC_DG = { ve: ve };
})();
