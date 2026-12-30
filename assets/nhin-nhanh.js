/* Thẻ "Nhìn nhanh" đầu tab Tổng quan trang mã (dac-ta/ho-so-ma.md mục Nhìn nhanh, 30/12/2026). Bản gốc build/nhin_nhanh.js,
   build/tab_ma.py chép thành assets/nhin-nhanh.js; tab_ma.js tải khi mở Tổng quan lần đầu. Công khai, không có nội dung khóa.
   Số: assets/data/<mã>.json (giá điều chỉnh), thong-tin-ma.json (EPS, BVPS, ROE, cổ tức), vnindex-nen.json; giá trong phiên qua ITCC_TP.
   Chỉ mô tả vị trí của giá, không xếp loại tốt xấu, không khuyến nghị. Thiếu số thì ẩn ô, không ghi 0. */
(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function so(v, d) { return v.toLocaleString('vi-VN', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function dau(v) { return v > 0 ? '+' : v < 0 ? '−' : ''; }
  function pt(v, d) { v *= 100; d = d == null ? 1 : d; if (Math.abs(v) < 0.5 / Math.pow(10, d)) v = 0; return dau(v) + so(Math.abs(v), d) + '%'; }
  function lop(v) { return Math.abs(v) < 0.0005 ? '' : v > 0 ? 'tm-len' : 'tm-xuong'; }
  function dm(n) { return n.slice(8, 10) + '/' + n.slice(5, 7); }
  function luiThang(n, k) { var t = new Date(n + 'T00:00:00Z'); t.setUTCMonth(t.getUTCMonth() - k); return t.toISOString().slice(0, 10); }
  function tb(a) { return a.reduce(function (s, x) { return s + x; }, 0) / a.length; }
  function json(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }

  // Công thức như chỉ báo trên biểu đồ (assets/chi-bao.js, bieu-do-ve.js): RSI, ATR làm trơn kiểu Wilder
  function rsi(c, n) {
    if (c.length <= n * 3) return null;
    var g = 0, l = 0, i, d;
    for (i = 1; i < c.length; i++) { d = c[i] - c[i - 1]; if (i <= n) { g += Math.max(d, 0) / n; l += Math.max(-d, 0) / n; } else { g = (g * (n - 1) + Math.max(d, 0)) / n; l = (l * (n - 1) + Math.max(-d, 0)) / n; } }
    return l === 0 ? 100 : 100 - 100 / (1 + g / l);
  }
  function atr(b, n) {
    if (b.length <= n * 3) return null;
    var e = 0;
    b.forEach(function (x, i) { var t = i ? Math.max(x[2] - x[3], Math.abs(x[2] - b[i - 1][4]), Math.abs(x[3] - b[i - 1][4])) : x[2] - x[3]; e = i < n ? e + t / n : (e * (n - 1) + t) / n; });
    return e;
  }

  // Mọi số của thẻ, tính một chỗ để phần hiện và phần chép dùng chung
  function tinh(b0, i, vni, song) {
    var b = b0.slice(), a = b[b.length - 1], o = { song: '', tc: 0 };
    if (song && song.phien > a[0] && +song.gia) {
      var tc = +song.tham_chieu || 0;
      if (tc && Math.abs(tc / a[4] - 1) > 0.001 && i.san !== 'UPCOM') { var he = tc / a[4]; b = b.map(function (x) { return [x[0], x[1] * he, x[2] * he, x[3] * he, x[4] * he, x[5]]; }); }   // ngày chốt quyền
      b.push([song.phien, +song.mo || +song.gia, +song.cao || +song.gia, +song.thap || +song.gia, +song.gia, +song.kl || 0]);
      o.song = new Date(Date.parse(song.cap_nhat) + 7 * 36e5).toISOString().slice(11, 16); o.tc = tc;
    }
    a = b[b.length - 1]; var g = a[4], c = b.map(function (x) { return x[4]; }), tc2 = o.tc || (b.length > 1 ? c[c.length - 2] : 0);
    o.ngay = a[0]; o.gia = g; o.doi = tc2 ? g / tc2 - 1 : null; o.chenh = tc2 ? g - tc2 : null;
    o.vh = i.cp ? g * i.cp / 1e9 : null;
    o.pe = i.eps === 'lo' || i.eps < 0 ? 'Lỗ' : i.eps > 0 ? g / i.eps : null; o.pb = i.bvps > 0 ? g / i.bvps : null;
    o.roe = i.roe == null ? null : i.roe; o.ct = i.ct == null ? null : i.ct; o.ts = o.ct == null ? null : o.ct / g;
    var nam = luiThang(a[0], 12), n1 = b.filter(function (x) { return x[0] > nam; });
    if (b[0][0] <= nam) { o.cao = Math.max.apply(null, n1.map(function (x) { return x[2]; })); o.thap = Math.min.apply(null, n1.map(function (x) { return x[3]; })); }
    var truoc = function (ds, n, k) { for (var j = ds.length - 1; j >= 0; j--) if (ds[j][0] <= n) return ds[j][k]; return null; };
    // So với VN-Index thì cả hai cùng tính tới phiên đã đóng gần nhất (file VN-Index không có điểm trong phiên)
    var dong = o.song ? b[b.length - 2] : a, vc = vni && vni.length && vni[vni.length - 1][0] === dong[0] ? vni[vni.length - 1] : null;
    o.kyNgay = dong[0]; o.ky = [[1, '1 tháng'], [3, '3 tháng'], [6, '6 tháng'], [12, '1 năm']].map(function (k) {
      var m = luiThang(dong[0], k[0]), p = truoc(b, m, 4), v = vc ? truoc(vni, m, 4) : null;
      return p ? { ten: k[1], v: dong[4] / p - 1, vni: v ? vc[4] / v - 1 : null } : null;
    }).filter(Boolean);
    o.ma = [20, 50, 200].map(function (n) { return c.length >= n ? { n: n, v: g / tb(c.slice(-n)) - 1 } : null; }).filter(Boolean);
    o.rsi = rsi(c, 14); var at = atr(b, 14); o.atr = at == null ? null : at / g;
    var xong = o.song ? b.slice(0, -1) : b, k = xong[xong.length - 1], t20 = xong.slice(-21, -1);   // khối lượng: phiên đã đóng gần nhất, không so phiên đang chạy dở
    if (t20.length === 20 && k[5]) { o.kl = k[5] / tb(t20.map(function (x) { return x[5]; })); o.klNgay = k[0]; }
    var g20 = xong.slice(-20); if (g20.length === 20) o.gt = tb(g20.map(function (x) { return x[5] * (x[2] + x[3] + x[4]) / 3; })) / 1e9;
    return o;
  }

  function chu(o, ma, i, mt) { // đoạn chữ để gửi khách: không xưng hô, không khuyến nghị
    var d = [], cong = function (a) { return a.filter(Boolean).join(' · '); };
    d.push(ma + ' · ' + i.ten + (i.san ? ' (' + i.san + ')' : ''));
    d.push('Giá ' + so(o.gia) + ' đ' + (o.doi == null ? '' : ' (' + pt(o.doi, 2) + ')') + ', ' + (o.song ? 'lúc ' + o.song + ' ngày ' : 'đóng cửa ') + dm(o.ngay) + '/' + o.ngay.slice(0, 4));
    d.push(cong([o.vh && 'Vốn hóa ' + so(o.vh) + ' tỷ', o.pe != null && 'P/E ' + (o.pe === 'Lỗ' ? 'lỗ' : so(o.pe, 1)), o.pb != null && 'P/B ' + so(o.pb, 2), o.roe != null && 'ROE ' + so(o.roe, 1) + '%', o.ct > 0 && 'Cổ tức tiền 12 tháng ' + so(o.ct) + ' đ (' + so(o.ts * 100, 1) + '%)']));
    if (o.ky.length) d.push('Giá đổi: ' + o.ky.map(function (k) { return k.ten + ' ' + pt(k.v) + (k.vni == null ? '' : ' (VN-Index ' + pt(k.vni) + ')'); }).join('; '));
    if (o.cao) d.push('Khoảng 52 tuần: ' + so(o.thap) + ' – ' + so(o.cao) + ' đ, giá đang ' + (o.gia >= o.cao ? 'ở đỉnh' : 'thấp hơn đỉnh ' + so((1 - o.gia / o.cao) * 100, 1) + '%'));
    if (mt) d.push(mt);
    d.push('Chi tiết: ' + location.origin + location.pathname + '#tong-quan');
    d.push('Thông tin tham khảo, không phải khuyến nghị đầu tư.');
    return d.filter(Boolean).join('\n');
  }
  // Giá mục tiêu của các CTCK: chỉ có khi khối 5 đã mở cho thành viên
  function mucTieu() {
    var k = document.querySelector('[data-block="dinh-gia-ctck"]'); if (!k) return '';
    var o = {}; k.querySelectorAll('.sub').forEach(function (x) { if (x.nextElementSibling) o[x.textContent.trim()] = x.nextElementSibling.textContent.trim(); });
    var n = k.querySelectorAll('tbody tr').length, tv = o['Giá mục tiêu trung vị'];
    return tv ? 'Giá mục tiêu trung vị của ' + n + ' CTCK trong 90 ngày: ' + tv + (o['Thấp nhất – cao nhất'] ? ' (thấp nhất – cao nhất ' + o['Thấp nhất – cao nhất'] + ')' : '') : '';
  }

  function o1(ten, v, phu, l) { return v == null || v === '' ? '' : '<div><dt>' + ten + '</dt><dd class="' + (l || '') + '">' + v + (phu ? ' <small>' + phu + '</small>' : '') + '</dd></div>'; }
  function ve(el, D) {
    var i = D.i, o = D.o = tinh(D.b, i, D.vni, D.song), h = '';
    h += '<div class="nn-dau"><div class="nn-ten"><b>' + D.ma + '</b><span>' + esc(i.ten) + (i.san ? ' · ' + esc(i.san) : '') + '</span></div>' +
      '<span class="nn-nut">' + (D.admin ? '<a class="nn-chep" href="tong-ket-phien.html?ky=ma&ma=' + D.ma + '">Tạo ảnh gửi khách</a>' : '') + '<button type="button" class="nn-chep">' + '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2"/><path d="M13 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/></svg><span aria-live="polite">Chép tóm tắt</span></button></span></div>';
    h += '<p class="nn-gia"><b>' + so(o.gia) + ' đ</b>' + (o.doi == null ? '' : '<span class="' + lop(o.doi) + '">' + dau(o.chenh) + so(Math.abs(o.chenh)) + ' (' + pt(o.doi, 2) + ')</span>') + '<small>' + (o.song ? o.song + ' · ' : 'Đóng cửa ') + dm(o.ngay) + '</small></p>';
    h += '<dl class="nn-o">' + o1('Vốn hóa', o.vh == null ? '' : so(o.vh) + ' tỷ') + o1('P/E 12 tháng', o.pe == null ? '' : o.pe === 'Lỗ' ? 'Lỗ' : so(o.pe, 1)) + o1('P/B', o.pb == null ? '' : so(o.pb, 2)) +
      o1('ROE 12 tháng', o.roe == null ? '' : so(o.roe, 1) + '%') + o1('Cổ tức tiền 12 tháng', o.ct == null ? '' : o.ct > 0 ? so(o.ts * 100, 1) + '%' : 'Không trả', o.ct > 0 ? so(o.ct) + ' đ' : '') + o1('Giá trị khớp TB 20 phiên', o.gt == null ? '' : so(o.gt, o.gt < 100 ? 1 : 0) + ' tỷ') + '</dl>';
    var hai = '';
    if (o.ky.length) {
      var co = o.ky.some(function (k) { return k.vni != null; });
      hai += '<div><h3>Giá thay đổi<small>đến ' + dm(o.kyNgay) + '</small></h3><table class="nn-bang"><thead><tr><th></th>' + o.ky.map(function (k) { return '<th scope="col">' + k.ten + '</th>'; }).join('') + '</tr></thead><tbody><tr><th scope="row">' + D.ma + '</th>' +
        o.ky.map(function (k) { return '<td class="' + lop(k.v) + '">' + pt(k.v) + '</td>'; }).join('') + '</tr>' + (co ? '<tr><th scope="row">VN-Index</th>' + o.ky.map(function (k) { return '<td>' + (k.vni == null ? '–' : pt(k.vni)) + '</td>'; }).join('') + '</tr>' : '') + '</tbody></table>' +
        (o.cao > o.thap ? '<div class="nn-52"><span>52 tuần</span><small>' + so(o.thap) + '</small><i role="img" aria-label="Giá ở ' + Math.round((o.gia - o.thap) / (o.cao - o.thap) * 100) + '% của khoảng 52 tuần"><i style="left:' + Math.max(0, Math.min(100, (o.gia - o.thap) / (o.cao - o.thap) * 100)).toFixed(1) + '%"></i></i><small>' + so(o.cao) + '</small></div>' : '') + '</div>';
    }
    var kt = o.ma.map(function (m) { return o1('Giá so với MA' + m.n, pt(m.v), '', lop(m.v)); }).join('') + o1('Giá so với đỉnh 52 tuần', o.cao ? pt(o.gia / o.cao - 1) : '') + o1('RSI (14)', o.rsi == null ? '' : so(o.rsi, 0)) +
      o1('Khối lượng ' + (o.klNgay ? dm(o.klNgay) : ''), o.kl == null ? '' : so(o.kl, 1) + ' lần', 'TB 20 phiên') + o1('Biên dao động một phiên', o.atr == null ? '' : so(o.atr * 100, 1) + '%', 'ATR 14');
    if (kt) hai += '<div><h3>Vị trí của giá<a class="tm-xem" href="#ky-thuat">Mở biểu đồ →</a></h3><dl class="nn-kt">' + kt + '</dl></div>';
    h += '<div class="nn-hai">' + hai + '</div>';
    h += '<p class="src">P/E, P/B, vốn hóa tính theo giá đang hiện' + (i.quy ? '; lợi nhuận, vốn chủ đến ' + esc(i.quy) : '') + '. Giá quá khứ đã điều chỉnh cổ tức và chia tách.</p>';
    if (el._h !== h) el.innerHTML = el._h = h;
  }

  function chep(el, D) {
    var t = chu(D.o, D.ma, D.i, mucTieu()), n = el.querySelector('button.nn-chep span'), bao = function (s) { n.textContent = s; clearTimeout(el._hen); el._hen = setTimeout(function () { n.textContent = 'Chép tóm tắt'; }, 2500); };
    var tay = function () { // trình duyệt chặn clipboard: hiện ô chữ đã bôi sẵn để tự chép
      var o = el.querySelector('textarea') || el.appendChild(document.createElement('textarea')); o.className = 'nn-tay'; o.rows = 9; o.readOnly = true; o.setAttribute('aria-label', 'Tóm tắt để chép'); o.value = t; o.focus(); o.select(); bao('Bôi sẵn, bấm chép');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { bao('Đã chép'); }, tay); else tay();
  }

  function mo(el) {
    var ma = el.getAttribute('data-ma'), u = 'assets/data/', D = { ma: ma };
    Promise.all([json(u + ma.toLowerCase() + '.json'), json(u + 'thong-tin-ma.json'), json(u + 'vnindex-nen.json')]).then(function (r) {
      var b = r[0] && r[0].bars, i = r[1] && r[1].ma[ma];
      if (!b || !b.length || !i) { el.innerHTML = '<p class="nn-loi">Chưa tải được số của ' + ma + '. <button type="button" class="nn-lai">Thử lại</button></p>'; el.querySelector('button').onclick = function () { mo(el); }; return; }
      D.b = b; D.i = i; D.vni = r[2] && r[2].du_lieu; ve(el, D);
      var den = b[b.length - 1][0]; if (window.ITCC_CHIA) ITCC_CHIA.quy(i, ma, r[1].gia, den).then(function (j) { if (j !== i) { D.i = j; ve(el, D); } });
      el.addEventListener('click', function (e) { if (e.target.closest('button.nn-chep')) chep(el, D); });
      if (window.ITCC_VAI) ITCC_VAI.then(function (v) { if (v === 'admin') { D.admin = 1; ve(el, D); } }, function () {});   // trang tạo ảnh: chỉ admin thấy đường dẫn (tong-ket-phien-a4.md mục 3)
      if (window.ITCC_TP) ITCC_TP.theoDoi(ma, function (x) { if (x && x.phien) { D.song = x; ve(el, D); } });
    });
  }
  window.ITCC_NN = { mo: mo, tinh: tinh, chu: chu };
})();
