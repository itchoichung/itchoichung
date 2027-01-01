/* Biểu đồ trang ngành bản 3 (dac-ta/nganh-v3.md). build.py chép sang assets/bieu-do-nganh.js. Không thư viện ngoài.
   <div class="bdn" data-bdn><script type="application/json">{cấu hình}</script></div> do build/nganh_tab.py bd() và build/nganh_v3.py sinh.
   kieu 'quy' | 'ma' | 'ngay': nhan[], truc {trai, phai: {dv, le_truc, hau_to, tu0}}, chuoi[] {ten, loai cot|duong|vung|diem, chong, truc, mau, du_lieu[],
     le, hau_to, net, an, ma, day, nhan_cuoi}, vach[] {truc, gia, ten}, dai {truc, tren[], duoi[], mau}, khac {MÃ: []} (mã nằm trong cột "Các mã khác").
     Chuỗi truc 'phai' vẽ ở KHUNG THỨ HAI bên dưới, chung trục ngang (không vẽ hai trục tung chồng nhau).
   'tan_xa' (bong bóng), 'chu_ky' (đồng hồ), 'dong_chay' (100 đồng doanh thu), 'o_vuong' (bản đồ quy mô): xem từng hàm.
   Cũng ở đây: thanh tab, ô Làm nổi mã, xếp hạng và bản đồ P/B–ROE đọc từ bảng so sánh, lịch, tab Giá và dòng tiền, trang Các ngành. */
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  function vn(v, le) {
    if (v === null || v === undefined || isNaN(v)) return '—';
    var s = Math.abs(v).toLocaleString('vi-VN', { minimumFractionDigits: le, maximumFractionDigits: le });
    return (v < 0 && Math.abs(v) >= Math.pow(10, -le) / 2 ? '−' : '') + s;
  }
  function el(tag, at, cha) {
    var e = document.createElementNS(NS, tag);
    for (var k in at) if (at[k] !== null && at[k] !== undefined) e.setAttribute(k, at[k]);
    if (cha) cha.appendChild(e);
    return e;
  }
  function dep(x) { // bước "đẹp" >= x
    if (x <= 0) return 1;
    var e = Math.pow(10, Math.floor(Math.log(x) / Math.LN10));
    var b = [1, 2, 2.5, 5, 10];
    for (var i = 0; i < b.length; i++) if (b[i] * e >= x - 1e-12) return b[i] * e;
    return 10 * e;
  }
  function leBuoc(b) { return [0, 1, 2, 3].filter(function (n) { var z = b * Math.pow(10, n); return Math.abs(z - Math.round(z)) < 1e-6; })[0] || 0; }   // số lẻ đủ để ghi đúng bước trục
  function thang(lo, hi, n, tu0) { // trả {lo, hi, buoc, n}
    if (tu0) { lo = Math.min(0, lo); hi = Math.max(0, hi); }
    if (hi === lo) { hi = lo + 1; }
    var buoc = dep((hi - lo) / n);
    var a = Math.floor(lo / buoc + 1e-9) * buoc, b = Math.ceil(hi / buoc - 1e-9) * buoc;
    return { lo: a, hi: b, buoc: buoc, n: Math.round((b - a) / buoc) };
  }
  // đường mượt không vọt quá điểm (monotone cubic)
  function duongMuot(p) {
    if (p.length < 2) return '';
    if (p.length === 2) return 'M' + p[0][0] + ',' + p[0][1] + 'L' + p[1][0] + ',' + p[1][1];
    var n = p.length, d = [], m = [], i;
    for (i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (i = 0; i < n - 1; i++) {
      if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
      var a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
      if (s > 9) { var t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
    }
    var o = 'M' + p[0][0].toFixed(1) + ',' + p[0][1].toFixed(1);
    for (i = 0; i < n - 1; i++) {
      var h = (p[i + 1][0] - p[i][0]) / 3;
      o += 'C' + (p[i][0] + h).toFixed(1) + ',' + (p[i][1] + m[i] * h).toFixed(1) + ' ' + (p[i + 1][0] - h).toFixed(1) + ',' + (p[i + 1][1] - m[i + 1] * h).toFixed(1) + ' ' + p[i + 1][0].toFixed(1) + ',' + p[i + 1][1].toFixed(1);
    }
    return o;
  }
  function doanLien(xs, ys) { // tách theo ô trống
    var out = [], cur = [];
    for (var i = 0; i < xs.length; i++) {
      if (ys[i] === null || ys[i] === undefined || isNaN(ys[i])) { if (cur.length) out.push(cur); cur = []; }
      else cur.push([xs[i], ys[i]]);
    }
    if (cur.length) out.push(cur);
    return out;
  }

  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
  function chu(svg, x, y, s, cls, neo, them) { var a = { x: (+x).toFixed(1), y: (+y).toFixed(1), 'text-anchor': neo || 'start', class: cls }; for (var k in them || {}) a[k] = them[k]; var t = el('text', a, svg); t.textContent = s; return t; }
  function dau(v, le) { return (v > 0 ? '+' : '') + vn(v, le); }
  function tv(a) { a = a.slice().sort(function (x, y) { return x - y; }); var n = a.length; return n ? (n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2) : null; }
  // Không thêm ?t=: khác địa chỉ là tải lại file mà khối khác của trang vừa tải (trang-chu.json 32 KB). Máy chủ đã cho nhớ tối đa 10 phút
  function phien(p, f) { return fetch('assets/data/' + p + '.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(f); }
  var GIAM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var BANG = ['var(--bn-1)', 'var(--bn-2)', 'var(--bn-3)', 'var(--bn-4)', 'var(--bn-5)', 'var(--bn-6)', 'var(--bn-7)', 'var(--bn-8)'];
  var NOI = '', DS = [];           // mã đang làm nổi, mọi biểu đồ đã vẽ

  var UID = 0;
  function Bieu(box, cfg) {
    this.box = box; this.c = cfg || JSON.parse(box.querySelector('script[type="application/json"]').textContent);
    this.id = 'bdn' + (++UID); this.i = null;
    var c = this.c, self = this; c.chuoi = c.chuoi || [];
    this.ve = h('div', 'bdn-ve'); this.ve.tabIndex = 0; this.ve.setAttribute('role', 'group'); this.ve.setAttribute('aria-label', (c.ten || 'Biểu đồ') + '. Phím mũi tên trái, phải để đọc số.');
    box.appendChild(this.ve);
    this.tip = h('div', 'bdn-tip'); this.tip.setAttribute('role', 'status'); this.ve.appendChild(this.tip);
    this.cg = h('div', 'bdn-cg'); box.appendChild(this.cg); this.chu_giai();
    this.w0 = 0; this.ve_lai(!GIAM && !c.tinh);
    if ('ResizeObserver' in window) new ResizeObserver(function (en) { var w = Math.round(en[0].contentRect.width); if (w && Math.abs(w - self.w0) > 2) self.ve_lai(false); }).observe(this.ve);
    this.ve.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (e.key === 'Escape') { self.tat && self.tat(); return; }
      if (!d || !self.hien) return; e.preventDefault(); self.i = self.i === null ? (d > 0 ? 0 : self.so_diem - 1) : (self.i + d + self.so_diem) % self.so_diem; self.hien(self.i);
    });
    this.ve.addEventListener('blur', function () { self.i = null; self.tat && self.tat(); });
    DS.push(this); this.nut_so();
  }
  // nút "Bảng số": xem đúng số của biểu đồ dưới dạng bảng
  Bieu.prototype.nut_so = function () {
    var f = this.box.closest('.nt-o'), self = this, cu = f && f.querySelector('.nv-so-nut'), ok = this.c.nhan && this.c.nhan.length <= 400 && this.c.chuoi.length; if (cu) { cu.remove(); var t = f.querySelector('.nv-so'); if (t) t.remove(); this.ve.hidden = this.cg.hidden = false; } if (!f || !ok) return;
    var b = h('button', 'nv-so-nut', 'Bảng số'); b.type = 'button'; b.setAttribute('aria-pressed', 'false'); f.appendChild(b);
    b.addEventListener('click', function () {
      var on = b.getAttribute('aria-pressed') !== 'true', c = self.c, o = f.querySelector('.nv-so'); b.setAttribute('aria-pressed', on); b.textContent = on ? 'Biểu đồ' : 'Bảng số';
      if (on && !o) { var S = c.chuoi, i, x = '<table><thead><tr><th>' + (c.kieu === 'ma' ? 'Mã' : 'Kỳ') + '</th>' + S.map(function (s) { return '<th>' + s.ten + '</th>'; }).join('') + '</tr></thead><tbody>'; for (var k = 0; k < c.nhan.length; k++) { i = c.kieu === 'ma' ? k : c.nhan.length - 1 - k; x += '<tr><th>' + c.nhan[i] + '</th>' + S.map(function (s) { return '<td>' + vn(s.du_lieu[i], s.le || 0) + (s.hau_to === '%' && s.du_lieu[i] !== null ? '%' : '') + '</td>'; }).join('') + '</tr>'; } o = h('div', 'nv-so', x + '</tbody></table>'); o.tabIndex = 0; self.box.appendChild(o); }
      if (o) o.hidden = !on; self.ve.hidden = self.cg.hidden = on; if (!on) self.ve_lai(false);
    });
  };
  Bieu.prototype.doi = function (cfg) { this.c = cfg; cfg.chuoi = cfg.chuoi || []; this.i = null; this.chu_giai(); this.nut_so(); this.ve_lai(!GIAM); };
  Bieu.prototype.chu_giai = function () {
    var self = this, cg = this.cg; cg.innerHTML = '';
    var co = this.c.chuoi.filter(function (s) { return !s.khong_cg; }); if (co.length < 2) return;
    co.forEach(function (s) {
      var b = h('button', 'bdn-cg-o'); b.type = 'button'; b.setAttribute('aria-pressed', s.an ? 'false' : 'true');
      b.innerHTML = '<i class="bdn-k-' + (s.loai === 'duong' || s.loai === 'vung' ? 'duong' + (s.net === 'dut' ? ' dut' : '') : s.loai === 'diem' ? 'diem' : 'cot') + '" style="--m:' + s.mau + '"></i><span>' + s.ten + '</span>';
      b.addEventListener('click', function () { s.an = !s.an; b.setAttribute('aria-pressed', s.an ? 'false' : 'true'); self.ve_lai(false); });
      cg.appendChild(b);
    });
  };
  Bieu.prototype.svg = function (W, H) {
    var old = this.ve.querySelector('svg'); if (old) old.remove(); this.tip.style.display = 'none'; this.w0 = W;
    var s = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, class: 'bdn-svg', role: 'img', 'aria-label': this.c.ten || '' }); this.ve.insertBefore(s, this.tip); return s;
  };
  Bieu.prototype.dat_tip = function (html, x, y) {
    var t = this.tip; t.innerHTML = html; t.style.display = 'block'; var W = this.ve.clientWidth, tw = t.offsetWidth;
    t.style.left = Math.max(0, Math.min(W - tw, x + 14 + tw > W ? x - 14 - tw : x + 14)) + 'px'; t.style.top = Math.max(0, y) + 'px';
  };
  Bieu.prototype.ve_lai = function (hu) { var k = this.c.kieu; (k === 'tan_xa' ? this.tan_xa : k === 'chu_ky' ? this.chu_ky : k === 'dong_chay' ? this.dong_chay : k === 'o_vuong' ? this.o_vuong : k === 'o_nganh' ? this.o_nganh : this.truc_xy).call(this, hu); };
  function dongTip(mau, ten, so) { return '<div>' + (mau ? '<i style="background:' + mau + '"></i>' : '') + '<span>' + ten + '</span><em>' + so + '</em></div>'; }
  // chọn điểm gần nhất (tán xạ, chu kỳ)
  Bieu.prototype.gan = function (svg, W, diem, tip) {
    var self = this; this.so_diem = diem.length;
    this.hien = function (i) { var p = diem[i], r = svg.getBoundingClientRect().width / W; self.dat_tip(tip(p), p.x * r, p.y * r - 30); svg.querySelectorAll('[data-d]').forEach(function (e) { e.classList.toggle('chon', +e.getAttribute('data-d') === i); }); };
    this.tat = function () { self.tip.style.display = 'none'; svg.querySelectorAll('.chon').forEach(function (e) { e.classList.remove('chon'); }); };
    function dc(ev) {
      var r = svg.getBoundingClientRect(), mx = (ev.clientX - r.left) * W / r.width, my = (ev.clientY - r.top) * W / r.width, g = -1, dm = 1e9;
      diem.forEach(function (p, i) { var d = Math.max(0, Math.hypot(p.x - mx, p.y - my) - (p.r || 6)); if (d < dm) { dm = d; g = i; } }); return dm < 26 ? g : -1;
    }
    svg.addEventListener('pointermove', function (e) { var i = dc(e); if (i < 0) self.tat(); else self.hien(i); });
    svg.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') self.tat(); });
    svg.addEventListener('click', function (e) { var i = dc(e); if (i < 0) return; self.hien(i); if (diem[i].link && e.pointerType !== 'touch') location.href = diem[i].link; else if (diem[i].ma) noiMa(NOI === diem[i].ma ? '' : diem[i].ma); });
  };
  // đặt nhãn né nhau
  function nhanDiem(svg, diem, hop, cls) {
    var da = [].map.call(svg.querySelectorAll('.bdn-goc,.bdn-pha'), function (t) { var b = t.getBBox(); return [b.x, b.y, b.x + b.width, b.y + b.height]; });
    diem.slice().sort(function (a, b) { return (b.uu || 0) - (a.uu || 0) || (b.r || 0) - (a.r || 0); }).forEach(function (p) {
      var w = 7.2 * p.ten.length + 2, r = (p.r || 6) + 3, u = [[r, 4], [-r - w, 4], [-w / 2, -r - 1], [-w / 2, r + 11], [r * .8, -r * .7], [r * .8, r + 7], [-r * .8 - w, -r * .7], [-r * .8 - w, r + 7]], tot = null;
      if ((p.r || 0) * 2 > w + 4) u.unshift([-w / 2, 4]);
      for (var i = 0; i < u.length && !tot; i++) {
        var a = p.x + u[i][0], b = p.y + u[i][1], q = [a, b - 11, a + w, b + 3];
        if (q[0] < hop[0] || q[2] > hop[2] || q[1] < hop[1] || q[3] > hop[3]) continue;
        if (da.every(function (z) { return q[2] < z[0] || q[0] > z[2] || q[3] < z[1] || q[1] > z[3]; }) && diem.every(function (z) { var R = (z.r || 6); return z === p || z.x + R < q[0] || z.x - R > q[2] || z.y + R < q[1] || z.y - R > q[3]; })) tot = q;
      }
      if (!tot) return;             // không còn chỗ: đọc bằng rê chuột
      da.push(tot); chu(svg, tot[0], tot[3] - 3, p.ten, (cls || 'bdn-nhan') + (p.mo ? ' mo' : ''), 'start');
    });
  }

  /* bong bóng: c.diem [{ten, x, y, r2 (cỡ), ma, link, mau, phu}], truc {x:{ten,hau_to,le}, y}, vach_x, vach_y, goc [trên trái, trên phải, dưới trái, dưới phải], khung {x:[a,b], y:[a,b]} */
  Bieu.prototype.tan_xa = function () {
    var c = this.c, W = this.ve.clientWidth || 600, hep = W < 520, H = c.cao || Math.round(Math.min(480, Math.max(340, W * .58))), L = 52, R = 20, T = 28, B = 40, pw = W - L - R, ph = H - T - B;
    c.diem = c.diem || (c.diem_ds || []);
    var D0 = c.diem.map(function (d) { return Array.isArray(d) ? { ten: d[0], x: d[1], y: d[2], ma: d[0] } : d; });
    var kx = D0.map(function (d) { return d.x; }), ky = D0.map(function (d) { return d.y; }), mx = Math.max.apply(0, D0.map(function (d) { return d.r2 || 0; })), max = Math.max, min = Math.min;
    var ax = min.apply(0, kx), bx = max.apply(0, kx), ay = min.apply(0, ky), by = max.apply(0, ky), dx = (bx - ax || 1) * .09, dy = (by - ay || 1) * .12;
    var cx = thang(ax >= 0 ? max(0, ax - dx) : ax - dx, bx + dx, hep ? 4 : 7), cy = thang(ay >= 0 ? max(0, ay - dy) : ay - dy, by + dy, 5);
    var X = function (v) { return L + pw * (v - cx.lo) / (cx.hi - cx.lo); }, Y = function (v) { return T + ph * (1 - (v - cy.lo) / (cy.hi - cy.lo)); };
    var svg = this.svg(W, H), k, tx = c.truc.x, ty = c.truc.y, vx = c.vach_x, vy = c.vach_y;
    if (vx !== undefined && vy !== undefined) {
      var o = [[L, T, X(vx), Y(vy)], [X(vx), T, W - R, Y(vy)], [L, Y(vy), X(vx), T + ph], [X(vx), Y(vy), W - R, T + ph]];
      (c.nen_goc || [null, null, null, 'var(--bn-tot)']).forEach(function (m, i) { if (m) el('rect', { x: o[i][0], y: o[i][1], width: max(0, o[i][2] - o[i][0]), height: max(0, o[i][3] - o[i][1]), fill: m, opacity: .07 }, svg); });
    }
    for (k = 0; k <= cy.n; k++) { var v = cy.lo + cy.buoc * k; el('line', { x1: L, x2: W - R, y1: Y(v), y2: Y(v), class: Math.abs(v) < 1e-9 ? 'bdn-0' : 'bdn-luoi' }, svg); chu(svg, L - 7, Y(v) + 4, vn(v, leBuoc(cy.buoc)) + (ty.hau_truc || ''), 'bdn-truc', 'end'); }
    for (k = 0; k <= cx.n; k++) { var u = cx.lo + cx.buoc * k; el('line', { x1: X(u), x2: X(u), y1: T, y2: T + ph, class: Math.abs(u) < 1e-9 ? 'bdn-0' : 'bdn-luoi' }, svg); chu(svg, X(u), H - B + 17, vn(u, leBuoc(cx.buoc)) + (tx.hau_to || ''), 'bdn-truc', 'middle'); }
    chu(svg, W - R, H - 5, tx.ten + ' →', 'bdn-dv', 'end'); chu(svg, 2, 13, '↑ ' + ty.ten, 'bdn-dv');
    if (vx !== undefined) el('line', { x1: X(vx), x2: X(vx), y1: T, y2: T + ph, class: 'bdn-vach' }, svg);
    if (vy !== undefined) el('line', { x1: L, x2: W - R, y1: Y(vy), y2: Y(vy), class: 'bdn-vach' }, svg);
    if (c.goc) [[L + 8, T + 16, 'start'], [W - R - 8, T + 16, 'end'], [L + 8, T + ph - 9, 'start'], [W - R - 8, T + ph - 9, 'end']].forEach(function (p, i) { if (c.goc[i]) chu(svg, p[0], p[1], hep && c.goc_hep ? c.goc_hep[i] : c.goc[i], 'bdn-goc', p[2]); });
    var ds = D0.map(function (d) { return { x: X(d.x), y: Y(d.y), r: d.r2 && mx ? max(5, Math.sqrt(d.r2 / mx) * (hep ? 24 : 34)) : (hep ? 6 : 7), ten: d.ten, d: d, ma: d.ma, link: d.link, uu: NOI && d.ma === NOI ? 9 : 0, mo: NOI && c.theo_ma !== false && d.ma !== NOI && D0.some(function (q) { return q.ma === NOI; }) }; }).sort(function (a, b) { return b.r - a.r; });
    ds.forEach(function (p, i) { el('circle', { cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: p.r.toFixed(1), fill: p.d.mau || 'var(--bn-1)', class: 'bdn-bong' + (p.mo ? ' mo' : '') + (p.uu ? ' noi' : ''), 'data-d': i }, svg); });
    nhanDiem(svg, ds, [L, T, W - R, T + ph]);
    this.gan(svg, W, ds, function (p) { return '<b>' + (p.d.tieu_de || p.ten) + '</b>' + dongTip('', tx.ten, vn(p.d.x, tx.le === undefined ? 1 : tx.le) + (tx.hau_to || '')) + dongTip('', ty.ten, vn(p.d.y, ty.le === undefined ? 2 : ty.le) + (ty.hau_to || '')) + (p.d.phu || ''); });
  };

  /* đồng hồ chu kỳ: c.duoi [[quý, x, y, 'nền dương?']] (1 ngành) ; ngang: tăng trưởng lợi nhuận, dọc: sinh lời so với bình quân */
  Bieu.prototype.chu_ky = function (hu) {
    var c = this.c, W = this.ve.clientWidth || 600, hep = W < 480, H = c.cao || Math.min(440, Math.max(330, W * .72)), L = 12, R = 12, T = 24, B = 26, pw = W - L - R, ph = H - T - B, P = c.duoi;
    var mx = Math.max(20, Math.min(100, Math.max.apply(0, P.map(function (p) { return Math.abs(p[1]); })))) * 1.12, my = Math.max.apply(0, P.map(function (p) { return Math.abs(p[2]); })) * 1.3 || 1;
    var X = function (v) { v = Math.max(-100, Math.min(100, v)); return L + pw * (v + mx) / (2 * mx); }, Y = function (v) { return T + ph * (1 - (v + my) / (2 * my)); }, x0 = X(0), y0 = Y(0), svg = this.svg(W, H), df = el('defs', {}, svg);
    var cuoi = P[P.length - 1], dang = (cuoi[1] >= 0 ? 1 : 0) + (cuoi[2] >= 0 ? 0 : 2);
    [['Hạ nhiệt', 'var(--bn-4)', L, T, 'start', L + 12, T + 24], ['Thịnh vượng', 'var(--bn-tot)', x0, T, 'end', W - R - 12, T + 24], ['Khó khăn', 'var(--bn-xau)', L, y0, 'start', L + 12, T + ph - 12], ['Phục hồi', 'var(--bn-1)', x0, y0, 'end', W - R - 12, T + ph - 12]].forEach(function (q, i) {
      if (i === dang) {   // tên pha đặt ở góc xa vệt chấm nhất trong ô
        var xa = -1; [[q[5], q[6], q[4]], [i % 2 ? x0 + 12 : x0 - 12, q[6], i % 2 ? 'start' : 'end'], [q[5], i < 2 ? y0 - 14 : y0 + 28, q[4]], [i % 2 ? x0 + 12 : x0 - 12, i < 2 ? y0 - 14 : y0 + 28, i % 2 ? 'start' : 'end']].forEach(function (g) {
          var gx = g[0] + (g[2] === 'start' ? 1 : -1) * (hep ? 34 : 52), d = Math.min.apply(0, P.map(function (p, j) { var a = X(p[1]), b = Y(p[2]), n = P[j + 1] || p; return Math.min(Math.hypot((a - gx) / 2, b - g[1] + 6), Math.hypot(((a + X(n[1])) / 2 - gx) / 2, (b + Y(n[2])) / 2 - g[1] + 6)); }));
          if (d > xa + 6) { xa = d; q[5] = g[0]; q[6] = g[1]; q[4] = g[2]; } });
      }
      el('rect', { x: q[2] + 1.5, y: q[3] + 1.5, width: pw / 2 - 3, height: ph / 2 - 3, rx: 12, fill: q[1], opacity: i === dang ? .2 : .07 }, svg);
      chu(svg, q[5], q[6], q[0], 'bdn-pha' + (i === dang ? ' dang' : ''), q[4], hep && i === dang ? { style: 'font-size:15px' } : null);
    });
    el('line', { x1: L, x2: W - R, y1: y0, y2: y0, class: 'bdn-0' }, svg); el('line', { x1: x0, x2: x0, y1: T, y2: T + ph, class: 'bdn-0' }, svg);
    var tn = c.ten_ngang || 'lợi nhuận'; chu(svg, L, H - 6, '← ' + tn + ' giảm', 'bdn-dv'); chu(svg, W - R, H - 6, tn + ' tăng →', 'bdn-dv', 'end'); chu(svg, x0, 14, '↑ ' + (hep ? 'sinh lời' : c.ten_doc) + ' cao hơn bình quân 5 năm', 'bdn-dv', 'middle');
    var pt = P.map(function (p, i) { return { x: X(p[1]), y: Y(p[2]), r: i === P.length - 1 ? 9 : 3.5 + i * .35, p: p }; });
    pt.forEach(function (p, i) { if (i) el('line', { x1: pt[i - 1].x.toFixed(1), y1: pt[i - 1].y.toFixed(1), x2: p.x.toFixed(1), y2: p.y.toFixed(1), class: 'bdn-duoi', opacity: .25 + .6 * i / pt.length, 'stroke-width': 1.6 + i * .28 }, svg); });
    pt.forEach(function (p, i) { if (i === pt.length - 1) { if (!GIAM) el('circle', { cx: p.x, cy: p.y, r: 9, class: 'bdn-nhip' }, svg); } el('circle', { cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: p.r, class: 'bdn-moc' + (i === pt.length - 1 ? ' cuoi' : ''), opacity: .45 + .55 * i / pt.length, 'data-d': i }, svg); });
    nhanDiem(svg, [pt[0], pt[pt.length - 1]].map(function (p, i) { return { x: p.x, y: p.y, r: p.r, ten: p.p[0], uu: i }; }), [L, T + 30, W - R, T + ph - 26]);
    this.gan(svg, W, pt, function (p) { return '<b>' + p.p[0] + '</b>' + dongTip('', tn.charAt(0).toUpperCase() + tn.slice(1) + ' 4 quý so cùng kỳ', p.p[3] === false ? (p.p[1] > 0 ? 'từ lỗ sang lãi' : 'lỗ thêm') : dau(p.p[1], 1) + '%') + dongTip('', c.ten_doc + ' so bình quân', dau(p.p[2], 2) + ' điểm %'); });
  };

  /* 100 đồng doanh thu: c.nguon [[tên, đồng, màu]] (tùy chọn), c.buoc [[tên, đồng, 'tru'|'cong', màu, 'tên cột mốc sau bước']], c.dich tên phần còn lại, c.dau tên cột đầu.
     Dải và thanh mỏng hơn DAY px được vẽ dày DAY px cho dễ thấy (số ghi vẫn là số thật); mỗi bước hẹp hơn 96 px (124 px khi có khoản cộng thêm) thì chuyển sang bản màn hẹp để tên không đè nhau */
  Bieu.prototype.dong_chay = function (hu) {
    var c = this.c, W = this.ve.clientWidth || 600, con = 100, self = this, dong = [], N = c.nguon || [], DAY = 4;
    if (W < Math.max(620, (N.length ? 300 : 158) + (c.buoc.length + (N.length ? .7 : .15)) * (c.buoc.some(function (b) { return b[2] === 'cong'; }) ? 124 : 96))) {   // màn hẹp: thác nước nằm ngang
      N.forEach(function (n) { dong.push([n[0], n[1], 0, n[2]]); }); var g0 = 0; if (N.length) { dong.forEach(function (d) { d[2] = g0; g0 += d[1]; }); } else dong.push([c.dau, 100, 0, 'var(--bn-1)']);
      c.buoc.forEach(function (b) { if (b[2] === 'cong') { dong.push([b[0], b[1], con, b[3], '+']); con += b[1]; } else { con -= b[1]; dong.push([b[0], b[1], con, b[3], '−']); } }); dong.push([c.dich, c.dich_so === undefined ? con : c.dich_so, 0, 'var(--bn-tot)']);
      var lo = Math.min.apply(0, dong.map(function (d) { return Math.min(0, d[2]); })), mxx = Math.max.apply(0, dong.map(function (d) { return d[2] + d[1]; })) - lo, hh = 40, H1 = dong.length * hh + 4, s1 = this.svg(W, H1);
      dong.forEach(function (d, i) { var y = i * hh, w = Math.max(DAY, Math.abs(d[1]) / mxx * W), x = Math.max(0, Math.min(W - w, (Math.min(d[2], d[2] + d[1]) - lo) / mxx * W)); chu(s1, 0, y + 13, d[0], 'bdn-truc bdn-ma'); chu(s1, W, y + 13, (d[4] || '') + vn(d[1], 1), 'bdn-so', 'end'); el('rect', { x: 0, y: y + 19, width: W, height: 13, rx: 3, class: 'bdn-ranh' }, s1); el('rect', { x: x.toFixed(1), y: y + 19, width: w.toFixed(1), height: 13, rx: 3, fill: d[3] }, s1); });
      this.so_diem = 0; this.hien = null; return;
    }
    var n = c.buoc.length, coN = N.length, H = 384, T = 58, TL = 1.85, L = coN ? 150 : 8, R = 150, bw = 10, cot = (W - L - R) / (n + (coN ? .7 : .15)), svg = this.svg(W, H), y0 = T, x = L, df = el('defs', {}, svg);
    function dai(x1, a1, a2, x2, b1, b2, m, o) { var xm = (x1 + x2) / 2, manh = !o && Math.max(a2 - a1, b2 - b1) < 10;   // dải mảnh: thêm viền để đoạn dốc không teo thành sợi chỉ
      return el('path', { d: 'M' + x1 + ',' + a1 + 'C' + xm + ',' + a1 + ' ' + xm + ',' + b1 + ' ' + x2 + ',' + b1 + 'V' + b2 + 'C' + xm + ',' + b2 + ' ' + xm + ',' + a2 + ' ' + x1 + ',' + a2 + 'Z', fill: m, opacity: o || (manh ? .6 : .38), stroke: manh ? m : null, 'stroke-width': manh ? 3 : null, class: 'bdn-song' }, svg); }
    if (coN) {
      var yN = T - 14, yy = y0, gap = 16; x = L;
      N.forEach(function (q) { var hN = q[1] * TL; el('rect', { x: 0, y: yN, width: bw, height: Math.max(2, hN), rx: 2, fill: q[2] }, svg); dai(bw, yN, yN + hN, x + cot * .55, yy, yy + hN, q[2]); chu(svg, bw + 8, yN + Math.max(12, hN / 2 + 4) - (hN > 34 ? 7 : 0), q[0], 'bdn-truc bdn-ma'); chu(svg, bw + 8 + (hN > 34 ? 0 : q[0].length * 6.9 + 6), yN + Math.max(12, hN / 2 + 4) + (hN > 34 ? 9 : 0), vn(q[1], 1), 'bdn-so'); yN += hN + gap; yy += hN; });
      x += cot * .55;
    }
    function moc(xx, gt, ten, m) { if (!ten) { el('rect', { x: xx, y: y0, width: bw, height: Math.max(2, gt * TL), rx: 2, fill: m }, svg); return; } el('rect', { x: xx, y: y0, width: bw, height: Math.max(2, gt * TL), rx: 2, fill: m }, svg); chu(svg, xx, 16, ten, 'bdn-truc bdn-ma'); chu(svg, xx, 36, vn(gt, 1), 'bdn-to'); }
    moc(x, 100, c.dau, 'var(--bn-1)');
    c.buoc.forEach(function (b, i) {
      var truoc = con, cong = b[2] === 'cong', xs = x + bw, xe = x + cot, m; con = cong ? con + b[1] : con - b[1]; m = i === n - 1 ? 'var(--bn-tot)' : 'var(--bn-1)';
      if (Math.min(truoc, con) > 0) dai(xs, y0, y0 + Math.min(truoc, con) * TL, xe, y0, y0 + Math.min(truoc, con) * TL, m, i === n - 1 ? .42 : .3);
      var hb = Math.max(DAY, b[1] * TL), hd = Math.min(truoc, con) < 0 ? Math.max(DAY, Math.max(truoc, con) * TL) : hb, day = Math.max(y0 + hd, y0 + Math.max(truoc, con) * TL),   // hd: bề dày ở đầu nối cột mốc; mốc âm (chi vượt thu) thì chỉ dày bằng phần dương
          yb = H - 46 - hb, xb = x + cot * .74;
      if (cong) { dai(x + cot * .42, H - 46 - hb, H - 46, xe, day - hd, day, b[3]); el('rect', { x: x + cot * .42 - 6, y: H - 46 - hb, width: 6, height: hb, rx: 2, fill: b[3] }, svg); xb = x + cot * .42 - 6; }
      else { dai(xs, day - hd, day, xb, yb, yb + hb, b[3]); el('rect', { x: xb, y: yb, width: 6, height: hb, rx: 2, fill: b[3] }, svg); }
      var bn = xb + cot < W ? 'middle' : 'middle'; chu(svg, xb + 3, H - 28, b[0], 'bdn-truc bdn-ma', bn); chu(svg, xb + 3, H - 10, (cong ? '+' : '−') + vn(b[1], 1), 'bdn-so', bn);
      x = xe; if (i < n - 1) moc(x, con, b[4] || '', con < 0 ? 'var(--bn-xau)' : 'var(--bn-1)');
    });
    var hc = Math.max(3, con * TL); el('rect', { x: x, y: y0, width: 14, height: hc, rx: 3, fill: 'var(--bn-tot)' }, svg);
    chu(svg, x + 24, y0 + 6, c.dich, 'bdn-truc bdn-ma'); chu(svg, x + 24, y0 + 36, vn(c.dich_so === undefined ? con : c.dich_so, 1), 'bdn-rat-to'); chu(svg, x + 24, y0 + 54, 'đồng', 'bdn-truc');
    this.so_diem = 0; this.hien = null;
  };

  /* bản đồ quy mô: c.o [{ten, v, mau (số), nhan, phu, ma, link}], c.nguong mức đậm nhất, c.dv */
  function mauNhiet(x, ng) { if (x === null || x === undefined || isNaN(x)) return 'var(--bn-o-trong)'; var a = Math.min(1, Math.abs(x) / ng); return 'color-mix(in oklab, var(' + (x >= 0 ? '--bn-o-tang' : '--bn-o-giam') + ') ' + Math.round(22 + 78 * a) + '%, var(--bn-o-giua))'; }
  function xepO(ds, x, y, w, hh) {   // squarify
    var out = [], tong = ds.reduce(function (s, d) { return s + d.v; }, 0), con = ds.slice(), S = w * hh / tong;
    while (con.length) {
      var ngan = Math.min(w, hh), hang = [], t = 0, tot = Infinity;
      while (con.length) { var a = con[0].v * S, t2 = t + a, xau = 0; hang.concat([con[0]]).forEach(function (d) { var k = d.v * S, s = t2 / ngan, r = Math.max(k / s / s, s * s / k); if (r > xau) xau = r; }); if (xau > tot && hang.length) break; tot = xau; t = t2; hang.push(con.shift()); }
      var day = t / ngan, p = 0; hang.forEach(function (d) { var k = d.v * S / day; out.push(w >= hh ? { d: d, x: x, y: y + p, w: day, h: k } : { d: d, x: x + p, y: y, w: k, h: day }); p += k; });
      if (w >= hh) { x += day; w -= day; } else { y += day; hh -= day; }
    }
    return out;
  }
  Bieu.prototype.o_vuong = function () {
    var c = this.c, W = this.ve.clientWidth || 600, H = c.cao ? (W < 520 ? c.cao * 1.05 : c.cao) : Math.round(Math.min(420, Math.max(300, W * .5))), svg = this.svg(W, H), self = this;
    var ds = c.o.filter(function (d) { return d.v > 0; }).sort(function (a, b) { return b.v - a.v; }), tong = ds.reduce(function (s, d) { return s + d.v; }, 0), o = xepO(ds, 0, 0, W, H), co = NOI && ds.some(function (d) { return d.ma === NOI; });
    o.forEach(function (q, i) {
      var g = el('g', { class: 'bdn-o' + (co && q.d.ma !== NOI ? ' mo' : ''), 'data-d': i }, svg), w = q.w - 3, hh = q.h - 3;
      el('rect', { x: q.x + 1.5, y: q.y + 1.5, width: Math.max(1, w), height: Math.max(1, hh), rx: 7, style: 'fill:' + mauNhiet(q.d.mau, c.nguong) }, g);
      var f = Math.max(12, Math.min(26, Math.sqrt(w * hh) / 5.5)), ten = q.d.ten; if (ten.length * f * .62 > w - 12) f = Math.max(12, (w - 12) / ten.length / .62);
      if (w > ten.length * f * .58 + 6 && hh > f + 8) {
        var hai = hh > f * 1.2 + 34 && w > 56; chu(g, q.x + q.w / 2, q.y + q.h / 2 + (hai ? -2 : f * .36), ten, 'bdn-o-ten', 'middle', { style: 'font-size:' + f.toFixed(1) + 'px' });
        if (hai) chu(g, q.x + q.w / 2, q.y + q.h / 2 + Math.max(16, f * .78), q.d.nhan, 'bdn-o-phu', 'middle', { style: 'font-size:' + Math.max(12, f * .62).toFixed(1) + 'px' });
      }
    });
    this.so_diem = o.length;
    this.hien = function (i) { var q = o[i]; self.dat_tip('<b>' + (q.d.tieu_de || q.d.ten) + '</b>' + dongTip('', c.ten_v, vn(q.d.v, 0) + ' ' + c.dv) + dongTip('', 'Tỷ trọng', vn(q.d.v / tong * 100, 1) + '%') + dongTip('', c.ten_mau, q.d.nhan) + (q.d.phu || ''), (q.x + q.w / 2) * self.ve.clientWidth / W, q.y + 8); };
    this.tat = function () { self.tip.style.display = 'none'; };
    svg.addEventListener('pointermove', function (e) { var g = e.target.closest('[data-d]'); if (g) self.hien(+g.getAttribute('data-d')); }); svg.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') self.tat(); });
    svg.addEventListener('click', function (e) { var g = e.target.closest('[data-d]'); if (!g) return; var d = o[+g.getAttribute('data-d')].d; if (d.link && e.pointerType !== 'touch') location.href = d.link; else if (d.ma) noiMa(NOI === d.ma ? '' : d.ma); else self.hien(+g.getAttribute('data-d')); });
    this.ve.onkeydown = function (e) { if (e.key === 'Enter' && self.i !== null && o[self.i].d.link) location.href = o[self.i].d.link; };
  };

  /* cột, đường, vùng, điểm theo quý | mã | ngày */
  Bieu.prototype.truc_xy = function (hu) {
    var c = this.c, W = this.ve.clientWidth || 600, hep = W < 480, N = c.nhan.length, self = this, cf = c.truc || {}, S = c.chuoi.slice();
    if (c.khac && NOI && c.khac[NOI]) {   // tách mã đang chọn khỏi "Các mã khác"
      S = S.map(function (s) { return s.la_khac ? Object.assign({}, s, { du_lieu: s.du_lieu.map(function (v, i) { return v === null ? null : v - (c.khac[NOI][i] || 0); }) }) : s; });
      S.push({ ten: NOI, ma: NOI, loai: 'cot', chong: 'a', mau: 'var(--bn-noi)', du_lieu: c.khac[NOI], le: S[0].le, hau_to: S[0].hau_to });
    }
    S = S.filter(function (s) { return !s.an; });
    var coNoi = NOI && (c.kieu === 'ma' ? c.nhan.indexOf(NOI) >= 0 : S.some(function (s) { return s.ma === NOI; }));
    var mo = function (s, i) { return coNoi && (c.kieu === 'ma' ? c.nhan[i] !== NOI : s.ma && s.ma !== NOI); };
    var khung = ['trai', 'phai'].filter(function (k) { return S.some(function (s) { return (s.truc || 'trai') === k; }); }); if (!khung.length) khung = ['trai'];
    var leCan = khung.reduce(function (m, k) {   // lề trái đủ chỗ cho số dài nhất của trục
      var T = {}; S.forEach(function (s) { if ((s.truc || 'trai') !== k) return; s.du_lieu.forEach(function (v, i) { if (v === null || isNaN(v)) return; var o = (s.chong || s.ten) + i + (v < 0); T[o] = (T[o] || 0) + v; }); });
var d = Object.keys(T).map(function (o) { return T[o]; }), mx = Math.max.apply(0, d.map(Math.abs)) * 2.1, am = d.some(function (v) { return v < 0; }); return mx < 1000 ? m : Math.max(m, vn(am ? -mx : mx, 0).length * 7.4 + ((cf[k] || {}).hau_to || '').length * 7 + 10);
    }, 0);
    var hai = khung.length > 1, L = c.le_trai || Math.max(hep ? 48 : 54, Math.round(leCan)), nhieuMa = c.kieu === 'ma' && (W - L - 10) / N < 30, soLe = nhieuMa && (W - L - 12) / N < 13, B = soLe ? 66 : nhieuMa ? 40 : 26, H1 = c.cao || (hep ? 220 : 240), H2 = hai ? (hep ? 122 : 132) : 0, H = H1 + H2 + B, pw = W - L - 12;
    var bw = pw / N, x = function (i) { return L + bw * i + bw / 2; }; if (c.kieu === 'ngay') { bw = pw / Math.max(1, N - 1); x = function (i) { return L + bw * i; }; }
    var svg = this.svg(W, H), defs = el('defs', {}, svg), g = el('g', {}, svg), nhan = [];
    var bien = function (ds, a, b) { var lo = 1e9, hi = -1e9; ds.forEach(function (p) { p.forEach(function (y, i) { if (y !== null && x(i) >= a && x(i) <= b) { lo = Math.min(lo, y); hi = Math.max(hi, y); } }); }); return [lo, hi]; };   // vùng cao thấp các đường chiếm trong khoảng ngang a..b
    if (hu) { var cid = this.id + 'c', cp = el('clipPath', { id: cid }, defs), cr = el('rect', { x: 0, y: 0, width: 0, height: H }, cp); g.setAttribute('clip-path', 'url(#' + cid + ')'); var t0 = 0; requestAnimationFrame(function b(t) { t0 = t0 || t; var k = Math.min(1, (t - t0) / 800); cr.setAttribute('width', W * (1 - Math.pow(1 - k, 3)) + 1); if (k < 1) requestAnimationFrame(b); else g.removeAttribute('clip-path'); }); }
    khung.forEach(function (kh, ki) {
      var q = cf[kh] || {}, T = (ki ? H1 + 42 : 24), ph = (ki ? H2 - 42 : H1 - 24), Sk = S.filter(function (s) { return (s.truc || 'trai') === kh; }), lo = Infinity, hi = -Infinity, chong = {};
      function mr(v) { if (v !== null && v !== undefined && !isNaN(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }
      Sk.forEach(function (s) { if (s.loai === 'cot' && s.chong) { var a = chong[s.chong] = chong[s.chong] || [new Array(N).fill(0), new Array(N).fill(0)]; s.du_lieu.forEach(function (v, i) { if (v) a[v > 0 ? 0 : 1][i] += v; }); } else s.du_lieu.forEach(mr); });
      Object.keys(chong).forEach(function (k) { chong[k][0].forEach(mr); chong[k][1].forEach(mr); });
      if (c.dai && (c.dai.truc || 'trai') === kh) c.dai.tren.concat(c.dai.duoi).forEach(mr);
      (c.vach || []).forEach(function (v) { if ((v.truc || 'trai') === kh) mr(v.gia); });
      if (lo === Infinity) { lo = 0; hi = 1; }
      var coCot = Sk.some(function (s) { return s.loai === 'cot'; }), tu0 = coCot || q.tu0 === true; if (!tu0) { var pad = (hi - lo) * .1 || 1; lo = lo >= 0 ? Math.max(0, lo - pad) : lo - pad; hi += pad; }
      var th = lo === 0 && hi > 99 && hi < 100.6 ? { lo: 0, hi: hi, buoc: 25, n: 4 } : thang(lo, hi, ki ? 2 : (hep ? 4 : 5), tu0), Y = function (v) { return T + ph * (1 - (v - th.lo) / (th.hi - th.lo)); }, le = leBuoc(th.buoc);
      var dv_ = (ki && Sk.length === 1 ? Sk[0].ten + (q.dv && Sk[0].ten.toLowerCase().indexOf(q.dv.toLowerCase()) < 0 && q.dv.indexOf(' / ') < 0 ? ', ' + q.dv.replace(/ (so )?cùng kỳ/, '') : Sk[0].hau_to ? ',' + (Sk[0].hau_to[0] === ' ' ? '' : ' ') + Sk[0].hau_to : '') : q.dv || ''); chu(svg, 2, T - 11, dv_.length * 6.2 > W - 4 ? dv_.replace(/ \([^)]*\)/g, '') : dv_, 'bdn-dv');
      var lb = c.kieu === 'ngay' ? null : 1;
      for (var k = 0; k <= th.n; k++) { var gv = th.lo + th.buoc * k; el('line', { x1: L, x2: W - 12, y1: Y(gv), y2: Y(gv), class: Math.abs(gv) < 1e-9 ? 'bdn-0' : 'bdn-luoi' }, svg).parentNode.insertBefore(svg.lastChild, g); chu(svg, L - 6, Y(gv) + 4, vn(gv, le) + (q.hau_to || ''), 'bdn-truc', 'end'); }
      if (c.dai && (c.dai.truc || 'trai') === kh) { var up = c.dai.tren.map(function (v, i) { return x(i).toFixed(1) + ',' + Y(v).toFixed(1); }), dn = c.dai.duoi.map(function (v, i) { return x(i).toFixed(1) + ',' + Y(v).toFixed(1); }).reverse(); el('polygon', { points: up.concat(dn).join(' '), class: 'bdn-dai', fill: c.dai.mau || 'var(--bn-1)' }, g); }
      var cot = Sk.filter(function (s) { return s.loai === 'cot'; }), nh = []; cot.forEach(function (s) { var key = s.chong || s.ten; if (nh.indexOf(key) < 0) nh.push(key); });
      var rn = Math.min(bw * .76, nh.length > 1 ? 22 * nh.length : 38), rc = rn / Math.max(1, nh.length), dinh = {}, ngay = c.kieu === 'ngay';
      cot.forEach(function (s) {
        var key = s.chong || s.ten, gi = nh.indexOf(key), d = dinh[key] = dinh[key] || [new Array(N).fill(0), new Array(N).fill(0)];
        s.du_lieu.forEach(function (v, i) {
          if (!v || isNaN(v)) return; var a = d[v > 0 ? 0 : 1], g0 = a[i], n1 = g0 + v; a[i] = n1;
          var x0 = x(i) - rn / 2 + gi * rc + (nh.length > 1 ? .75 : 0), w = Math.max(1, rc - (nh.length > 1 ? 1.5 : 0)), y1 = Y(Math.max(g0, n1)), hh = Math.max(.8, Y(Math.min(g0, n1)) - y1 - (s.chong ? .8 : 0));
          el('rect', { x: x0.toFixed(1), y: y1.toFixed(1), width: w.toFixed(1), height: Math.max(.6, hh).toFixed(1), fill: s.mau_am && v < 0 ? s.mau_am : s.mau, rx: Math.min(3, w / 4, hh / 2).toFixed(1), class: 'bdn-cot' + (mo(s, i) ? ' an' : ''), 'data-i': i }, g);
        });
      });
      var duong_ = Sk.filter(function (s) { return s.loai !== 'cot' && s.loai !== 'diem'; }).map(function (s) { return s.du_lieu.map(function (v) { return v === null || isNaN(v) ? null : Y(v); }); });
      (c.vach || []).forEach(function (v) { if ((v.truc || 'trai') !== kh) return; el('line', { x1: L, x2: W - 12, y1: Y(v.gia), y2: Y(v.gia), class: 'bdn-vach' }, svg); var ph_ = c.kieu === 'ma' && !v.trai; if (!v.ten) return; var yv = Y(v.gia), xv = L + 4, dv = v.trai || yv - T < 12 ? 15 : -5, rv = v.ten.length * 6.4;
        if (!ph_ && c.kieu === 'ngay') tim: for (var a = L + 4; a + rv < W - 80; a += 12) for (var h = 0; h < 2; h++) { var o = h ? 15 : -5, m = bien(duong_, a - 4, a + rv + 4); if (yv + o - 12 > T && (m[0] > yv + o + 5 || m[1] < yv + o - 13)) { xv = a; dv = o; rv = 0; break tim; } }
        if (!ph_ && c.kieu === 'ngay' && rv && duong_.length) { chu(svg, W - 12, T - 11, '┄ ' + v.ten, 'bdn-vach-t', 'end'); return; }   // không còn chỗ trống: ghi ở góc trên
        chu(svg, ph_ ? W - 14 : xv, yv + dv, v.ten, 'bdn-vach-t', ph_ ? 'end' : 'start'); });
      Sk.forEach(function (s, si) {
        if (s.loai === 'cot') return; var ys = s.du_lieu.map(function (v) { return v === null || isNaN(v) ? null : Y(v); }), xs = c.nhan.map(function (_, i) { return x(i); });
        if (s.loai === 'diem') { ys.forEach(function (y, i) { if (y !== null) el('path', { d: 'M' + x(i).toFixed(1) + ',' + (y - 6).toFixed(1) + 'l6,6l-6,6l-6,-6Z', fill: s.mau, class: 'bdn-diem' + (mo(s, i) ? ' an' : '') }, g); }); return; }
        doanLien(xs, ys).forEach(function (p) {
          var d = c.kieu === 'ngay' && p.length > 90 ? 'M' + p.map(function (z) { return z[0].toFixed(1) + ',' + z[1].toFixed(1); }).join('L') : duongMuot(p); if (p.length === 1) el('circle', { cx: p[0][0], cy: p[0][1], r: 3, fill: s.mau }, g);
          if (s.loai === 'vung' && p.length > 1) { var id = self.id + 'g' + ki + si, lg = el('linearGradient', { id: id, x1: 0, x2: 0, y1: 0, y2: 1 }, defs); el('stop', { offset: '0%', style: 'stop-color:' + s.mau, 'stop-opacity': .3 }, lg); el('stop', { offset: '100%', style: 'stop-color:' + s.mau, 'stop-opacity': .02 }, lg); el('path', { d: d + 'L' + p[p.length - 1][0].toFixed(1) + ',' + (T + ph) + 'L' + p[0][0].toFixed(1) + ',' + (T + ph) + 'Z', fill: 'url(#' + id + ')' }, g); }
          el('path', { d: d, fill: 'none', stroke: s.mau, 'stroke-width': s.ma && s.ma === NOI ? 3.4 : s.day || 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-dasharray': s.net === 'dut' ? '5 5' : null, class: 'bdn-duong' + (mo(s, 0) ? ' an' : '') }, g);
        });
        var j = s.du_lieu.length - 1; while (j >= 0 && s.du_lieu[j] === null) j--;
        if (j >= 0) el('circle', { cx: x(j).toFixed(1), cy: Y(s.du_lieu[j]).toFixed(1), r: 4, fill: s.mau, class: 'bdn-diem' + (mo(s, 0) ? ' an' : '') }, g);
        if (j >= 0 && (s.nhan_cuoi || (ki && Sk.length === 1))) { var chu_ = vn(s.du_lieu[j], Math.abs(s.du_lieu[j]) >= 1000 ? 0 : s.le || 0) + (s.hau_to || ''), xn = Math.min(x(j) + 4, W - 6), yn = Y(s.du_lieu[j]), m = bien(duong_, xn - chu_.length * 7.4 - 4, xn + 8), len = m[0] - 9, xuong = m[1] + 18;
          if (Sk.length === duong_.length && duong_.length < 3) { var tren = duong_.length === 1 ? (yn - len < 14 || xuong > T + ph - 2) && len > T + 8 : yn <= Math.min.apply(0, duong_.map(function (p) { return p[j] === null ? 1e9 : p[j]; })); yn = tren ? len : xuong; } else yn -= 9;
          nhan.push([xn, yn, chu_, T]); }
      });
    });
    nhan.forEach(function (n, i) { for (var k = 0; k < i; k++) if (Math.abs(n[1] - nhan[k][1]) < 14) n[1] = nhan[k][1] + (n[1] > nhan[k][1] ? 15 : -15); chu(svg, n[0], Math.max(n[3] - 1, n[1]), n[2], 'bdn-nhan', 'end'); });
    // nhãn trục ngang
    var yB = H1 + H2;
    if (c.kieu === 'ngay') { var nm = function (d) { return +d.slice(6, 10) * 12 + +d.slice(3, 5); }, dai_ = nm(c.nhan[N - 1]) - nm(c.nhan[0]) > 6, cu = -99, bn = N < 45 ? 0 : [3, 6, 12].filter(function (k) { return pw / Math.max(1, nm(c.nhan[N - 1]) - nm(c.nhan[0])) * k > (k === 3 ? 52 : 43); })[0] || 12; c.nhan.forEach(function (d, i) { var m = +d.slice(3, 5), tr = i ? +c.nhan[i - 1].slice(3, 5) : -1; if (bn ? (i && m !== tr && (m - 1) % (N < 140 && c.theo_phien ? 1 : bn) === 0) : (N - 1 - i) % (hep ? 9 : N > 26 ? 5 : 3) === 0) { if (x(i) - cu > 42 && x(i) < W - 20) { cu = x(i); chu(svg, x(i), yB + 17, bn || dai_ ? d.slice(3, 5) + '/' + d.slice(8, 10) : d.slice(0, 5), 'bdn-truc', 'middle'); } } }); }
    else {
      var bu = 1, td = Math.max(2, Math.floor(pw / (12 + 6.6 * c.nhan[0].length))); if (c.kieu === 'quy') while (N / bu > td) bu++;
      c.nhan.forEach(function (n, i) { if ((N - 1 - i) % bu) return; var m = c.kieu === 'ma' && coNoi && n !== NOI; if (nhieuMa) { var t = chu(svg, 0, 0, n, 'bdn-truc bdn-ma' + (m ? ' mo' : ''), 'end', { transform: 'translate(' + (x(i) + 4).toFixed(1) + ',' + (yB + 8 + (soLe && i % 2 ? 28 : 0)) + ') rotate(' + (bw < 17 ? -90 : -55) + ')' }); t.removeAttribute('x'); t.removeAttribute('y'); } else chu(svg, Math.min(x(i), W - 1 - 3.4 * n.length), yB + 17, n, 'bdn-truc' + (c.kieu === 'ma' ? ' bdn-ma' : '') + (m ? ' mo' : ''), 'middle'); });
    }
    var tro = el('line', { y1: 20, y2: yB, class: 'bdn-tro', visibility: 'hidden' }, svg), nen = el('rect', { x: L, y: 0, width: pw, height: H, fill: 'transparent' }, svg);
    this.so_diem = N;
    this.hien = function (i) {
      tro.setAttribute('x1', x(i)); tro.setAttribute('x2', x(i)); tro.setAttribute('visibility', 'visible');
      if (N < 60) svg.querySelectorAll('.bdn-cot').forEach(function (b) { b.classList.toggle('mo', +b.getAttribute('data-i') !== i); });
      var t = '<b>' + (c.tieu_de_tip ? c.tieu_de_tip[i] : c.nhan[i]) + '</b>', tong = 0, co = 0;
      S.forEach(function (s) { if (s.khong_tip) return; var v = s.du_lieu[i]; if (s.loai === 'cot' && s.chong && v !== null) { tong += v; co++; } if (S.length > 9 && v === null) return; t += dongTip(s.mau_am && v < 0 ? s.mau_am : s.mau, s.ten, vn(v, s.le || 0) + (v === null || v === undefined ? '' : s.hau_to || '')); });
      if (co > 1 && c.ten_tong) t += '<div class="bdn-tip-tong"><span>' + c.ten_tong + '</span><em>' + vn(tong, c.le_tong || 0) + (c.hau_to_tong || '') + '</em></div>';
      if (c.ghi_tip && c.ghi_tip[i]) t += '<p>' + c.ghi_tip[i] + '</p>';
      self.dat_tip(t, x(i) * self.ve.clientWidth / W, 26);
    };
    this.tat = function () { tro.setAttribute('visibility', 'hidden'); self.tip.style.display = 'none'; svg.querySelectorAll('.bdn-cot.mo').forEach(function (b) { b.classList.remove('mo'); }); };
    function chi(e) { var r = svg.getBoundingClientRect(), p = (e.clientX - r.left) * W / r.width; self.hien(Math.max(0, Math.min(N - 1, c.kieu === 'ngay' ? Math.round((p - L) / bw) : Math.floor((p - L) / bw)))); }
    nen.addEventListener('pointermove', chi); nen.addEventListener('pointerdown', chi); nen.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') self.tat(); });
    if (c.kieu === 'ma') nen.addEventListener('click', function (e) { var r = svg.getBoundingClientRect(), i = Math.max(0, Math.min(N - 1, Math.floor(((e.clientX - r.left) * W / r.width - L) / bw))); noiMa(NOI === c.nhan[i] ? '' : c.nhan[i]); });
  };

  // ---- định giá ngành tự cập nhật mỗi tối: assets/data/nganh-dinh-gia.json (cong-cu-moi/nganh/dinh_gia_nganh.py) ----
  // Số dựng sẵn trong trang là số gốc lấy tay; có file thì nối thêm điểm mới, sửa câu đọc, ô đầu trang, bảng và thanh từng mã. Không có file: giữ nguyên.
  (function () {
    var trang = location.pathname.split('/').pop().replace(/(\.html)?$/, '.html'), tong = trang === 'nganh.html', tab = document.getElementById('tab-dinh-gia');
    if (!tong && !tab) return;
    function dmy(s) { return s.slice(8) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4); }
    function iso(s) { return s.slice(6) + '-' + s.slice(3, 5) + '-' + s.slice(0, 2); }
    function so(t) { var v = parseFloat((t || '').replace(/\./g, '').replace(',', '.').replace('−', '-')); return isNaN(v) ? null : v; }
    function thapCao(a, b) { return a < b ? 'thấp' : 'cao'; }
    function doiChu(goc, tu, sang) { var w = document.createTreeWalker(goc, 4), n; while ((n = w.nextNode())) if (tu.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(tu, sang); }
    function cauHinh(b, sua) { // sửa cấu hình một biểu đồ, đã vẽ hay chưa
      var t = b.querySelector('script[type="application/json"]'), c = b.__b ? b.__b.c : JSON.parse(t.textContent); sua(c);
      if (b.__b) b.__b.doi(c); else t.textContent = JSON.stringify(c);
    }
    function lech(td, x) { // ô "Chênh lệch" của bảng từng mã
      td.className = x === null ? '' : x < -.15 ? 'nt-re' : x > .15 ? 'nt-dat' : ''; td.textContent = x === null ? '—' : dau(x * 100, 0) + '%';
    }

    function trangCon(d) {
      var ngay = dmy(d.ngay);
      [['pb', 'P/B'], ['pe', 'P/E']].forEach(function (k) {
        var s = d[k[0]], f = [].filter.call(tab.querySelectorAll('figure.nt-o'), function (x) { return x.querySelector('figcaption b').textContent.indexOf(k[1] + ' ngành') === 0; })[0]; if (!s || !f) return;
        var nay = s.v[s.v.length - 1], tb = s.tb, sd = s.sd;
        cauHinh(f.querySelector('[data-bdn]'), function (c) {
          var q = c.chuoi[0], giu = []; c.nhan.forEach(function (n, i) { var t = iso(n); if (t >= d.tu && t !== d.bo && t < d.n[0]) giu.push(i); });
          c.nhan = giu.map(function (i) { return c.nhan[i]; }).concat(d.n.map(dmy)); q.du_lieu = giu.map(function (i) { return q.du_lieu[i]; }).concat(s.v);
          c.dai.tren = c.nhan.map(function () { return +(tb + sd).toFixed(2); }); c.dai.duoi = c.nhan.map(function () { return +(tb - sd).toFixed(2); });
          c.vach[0] = { gia: +tb.toFixed(2), ten: 'bình quân 3 năm ' + vn(tb, 2) };
        });
        var p = f.querySelector('.nt-doc'), pc = vn(Math.abs(nay / tb - 1) * 100, 0) + '%';
        p.innerHTML = p.innerHTML.replace(/hiện <b>[\s\S]*?dải thường gặp\./, 'hiện <b>' + vn(nay, 2) + ' lần</b>, <b>' + thapCao(nay, tb) + ' hơn bình quân 3 năm ' + pc + '</b>' + (nay < tb - sd ? ' và dưới đáy dải thường gặp.' : nay > tb + sd ? ' và trên đỉnh dải thường gặp.' : ', vẫn trong dải thường gặp.'))
          .replace(/ (Đây là mức (thấp|cao) nhất 3 năm\.|Cao nhất 3 năm [\d,.]+, thấp nhất [\d,]+\.)/, nay <= s.min ? ' Đây là mức thấp nhất 3 năm.' : nay >= s.max ? ' Đây là mức cao nhất 3 năm.' : ' Cao nhất 3 năm ' + vn(s.max, 2) + ', thấp nhất ' + vn(s.min, 2) + '.');
        document.querySelectorAll('.nv-kpi').forEach(function (o) {
          if (o.querySelector('span').textContent.indexOf(k[1] + ' ngành,') !== 0) return;
          o.querySelector('span').textContent = k[1] + ' ngành, ' + ngay.slice(0, 5); o.querySelector('b').textContent = vn(nay, 2) + ' lần'; o.querySelector('em').textContent = thapCao(nay, tb) + ' hơn bình quân 3 năm ' + pc;
        });
      });
      var bang = tab.querySelector('[data-block="bang-dinh-gia"]');
      if (bang) {
        var trungVi = /Trung vị 3 năm/.test(bang.textContent);   // bốn ngành tiêu dùng: P/E trên 60 lần thì không so
        bang.querySelectorAll('.nt-dg tbody tr').forEach(function (r) {
          var td = r.children, ca = r.classList.contains('nt-tong'), x = ca ? null : d.ma[td[0].textContent.trim()]; if (!ca && !x) return;
          [['pe', 1], ['pb', 4]].forEach(function (k, i) {
            var s = d[k[0]], a = ca ? s && s.v[s.v.length - 1] : x[i], b = ca ? s && s.tb : so(td[k[1] + 1].textContent); if (ca && !s) return;
            td[k[1]].textContent = a > 0 ? vn(a, 2) : '—'; if (ca) td[k[1] + 1].textContent = vn(b, 2);
            lech(td[k[1] + 2], !(a > 0) || !b || (!ca && trungVi && !i && a > 60) ? null : a / b - 1);
          });
        });
        doiChu(bang, /(giá (?:đóng cửa|phiên)) \d\d\/\d\d\/\d{4}/, '$1 ' + ngay);
      }
      var dai = tab.querySelector('.nv-dai'), fd = dai && dai.closest('figure'); if (!fd) return;
      fd.querySelectorAll('.nv-dai').forEach(function (o) {
        var pb = o.getAttribute('data-lop') === 'PB', le = pb ? 2 : 1, thap = [], cao = [], ds = [];
        o.querySelectorAll('.nv-dai-o').forEach(function (r) {
          var m = r.getAttribute('data-m'), v = d.ma[m] && d.ma[m][pb ? 1 : 0], sm = r.querySelectorAll('small'), lo = so(sm[0].textContent), hi = so(sm[1].textContent), u = r.querySelector('u'), i = r.querySelector('i'), vt = parseFloat(i.style.left) / 100;
          if (v > 0 && v < (pb ? 15 : 60)) {
            var a = Math.min(lo, v), b = Math.max(hi, v), w = (b - a) || 1, t = parseFloat(u.style.left) / 100, g = parseFloat(u.style.width) / 100;
            u.style.left = ((lo - a + t * (hi - lo)) / w * 100).toFixed(1) + '%'; u.style.width = Math.max(1, g * (hi - lo) / w * 100).toFixed(1) + '%';
            sm[0].textContent = vn(a, le); sm[1].textContent = vn(b, le); r.querySelector('em').textContent = vn(v, le);
            vt = (v - a) / w; i.style.left = (vt * 100).toFixed(1) + '%'; i.className = vt < .25 ? 'thap' : vt > .75 ? 'cao' : '';
          } else if (d.ma[m]) { r.hidden = true; return; }        // quý mới lỗ: không còn P/E để đặt chấm
          ds.push([vt, r]);
        });
        ds.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (x) { o.appendChild(x[1]); var m = x[1].getAttribute('data-m'); if (x[0] < .25) thap.push(m); else if (x[0] > .75) cao.push(m); });
        var c = fd.querySelector('.nt-doc [data-lop="' + o.getAttribute('data-lop') + '"]'), ten = function (a) { return a.length ? '<b>' + a.join(', ') + '</b>' : 'không mã nào'; };
        if (c) c.innerHTML = (pb ? 'P/B' : 'P/E') + ' nằm ở <b>phần tư thấp nhất</b> của vùng 3 năm: ' + ten(thap) + '; phần tư cao nhất: ' + ten(cao) + '.';
      });
      doiChu(fd.querySelector('figcaption'), /hiện tại, ngày \d\d\/\d\d\/\d{4}/, 'hiện tại, ngày ' + ngay);
    }

    function trangTong(T) {
      var L = {}, n = 0, du = 0; Object.keys(T).forEach(function (t) { var s = T[t].pb; if (s) { var v = s.v[s.v.length - 1]; L[t] = { v: v, tb: s.tb, p: (v / s.tb - 1) * 100 }; } });
      document.querySelectorAll('figure.nt-o [data-bdn]').forEach(function (b) {
        if (b.closest('figure').querySelector('figcaption b').textContent.indexOf('Lãi tăng rồi, giá') !== 0) return;
        var re = [], cao = [];
        cauHinh(b, function (c) { c.diem.forEach(function (x) {
          var s = L[x.link]; du++; if (s) { x.y = +s.p.toFixed(1); x.phu = x.phu.replace(/(P\/B ngành<\/span><em>)[^<]*/, '$1' + vn(s.v, 2) + ' lần').replace(/(Bình quân 3 năm<\/span><em>)[^<]*/, '$1' + vn(s.tb, 2) + ' lần'); }
          x.mau = x.x > 0 && x.y < 0 ? 'var(--bn-tot)' : 'var(--bn-1)'; if (x.y < 0) n++; else cao.push(x.ten); if (x.x > 0 && x.y < 0) re.push(x);
        }); });
        re.sort(function (a, z) { return a.y - z.y; });
        b.closest('figure').querySelector('.nt-doc').innerHTML = '<b>' + re.length + ' ngành</b> lãi tăng mà P/B thấp hơn thường lệ; chênh nhiều nhất: <b>' + re.slice(0, 3).map(function (x) { return x.ten + ' (' + dau(x.y, 0) + '%)'; }).join(', ') + '</b>. ' + (cao.length ? 'P/B cao hơn bình quân: ' + cao.join(', ') + '. ' : '') + 'Giá thấp có thể vì thị trường lo lợi nhuận đã qua đỉnh, không có nghĩa là sẽ tăng.';
      });
      if (du) document.querySelectorAll('.nv-dau-t p').forEach(function (p) { p.innerHTML = p.innerHTML.replace(/<b>\d+\/\d+ ngành<\/b> có P\/B/, '<b>' + n + '/' + du + ' ngành</b> có P/B'); });
      var bg = document.querySelector('.nv-xep'), cot = bg ? [].map.call(bg.querySelectorAll('thead th'), function (t) { return t.textContent.trim(); }) : [], a = cot.indexOf('P/B'), z = cot.indexOf('P/B so bình quân 3 năm');
      if (a > 0 && z > 0) bg.querySelectorAll('tbody tr').forEach(function (r) { var k = r.querySelector('a'), s = k && L[k.getAttribute('href')]; if (!s) return; r.children[a].textContent = vn(s.v, 2); r.children[a].setAttribute('data-v', s.v); r.children[z].textContent = dau(s.p, 0) + '%'; r.children[z].setAttribute('data-v', s.p.toFixed(3)); });
    }
    phien('nganh-dinh-gia', function (d) { if (tong) trangTong(d.trang); else if (d.trang[trang]) trangCon(d.trang[trang]); }).catch(function () {});
  })();

  // ---- giá hàng hóa, tỷ giá, lợi suất tự cập nhật mỗi tối: assets/data/nganh-hang-hoa.json (cong-cu-moi/nganh/hang_hoa.py) ----
  // Nối điểm mới vào khối Yếu tố đẩy kéo và khối chọn yếu tố, tính lại hướng 3 tháng cùng luật với nganh_v3.huong. Yếu tố không có trong tệp: giữ số dựng sẵn.
  (function () {
    var the = document.querySelector('.nv-dl'), kp = document.querySelector('.dsk[data-dsk]'); if (!the || !kp) return;
    var NG = 864e5;
    function ms(s) { return new Date(+s.slice(0, 4), s.slice(5, 7) - 1, +s.slice(8, 10)).getTime(); }
    function hai(n) { return ('0' + n).slice(-2); }
    function ngay(t) { var d = new Date(t); return hai(d.getDate()) + '/' + hai(d.getMonth() + 1) + '/' + d.getFullYear(); }
    function noi(p, moi) { // nối theo nhịp sẵn có của đường (tháng, tuần, ngày): điểm mới cùng kỳ thay điểm cũ
      var k = p.slice(-13).map(function (x, i, a) { return i ? x[0] - a[i - 1][0] : 0; }).slice(1).sort(function (a, b) { return a - b; }), nhip = k[k.length >> 1] / NG, cuoi = p[p.length - 1][0], r = p.slice();
      function ky(t) { var d = new Date(t); return nhip > 20 ? d.getFullYear() * 12 + d.getMonth() : nhip >= 5 ? Math.floor((t / NG + 3.3) / 7) : t; }
      moi.forEach(function (x) { var t = ms(x[0]); if (t <= cuoi) return; if (ky(r[r.length - 1][0]) === ky(t)) r.pop(); r.push([t, x[1]]); });
      return r;
    }
    function huong(c) {
      var p = c.p, z = p[p.length - 1], a = p.reduce(function (m, x) { return Math.abs(x[0] - z[0] + 88 * NG) < Math.abs(m[0] - z[0] + 88 * NG) ? x : m; });
      if (Math.abs(a[0] - z[0] + 88 * NG) > 25 * NG) return null;
      var phan = c.dv.charAt(0) === '%', x = phan ? z[1] - a[1] : (z[1] / a[1] - 1) * 100, d = Math.abs(x) < (phan ? .1 : 1.5) ? 0 : x > 0 ? 1 : -1;
      return [d * c.tot, d > 0 ? '▲' : d < 0 ? '▼' : '■', phan ? dau(x, 2) + ' điểm % trong 3 tháng' : dau(x, 1) + '% trong 3 tháng'];
    }
    function chay(d) {
      var K = kp._dsk, cfg = K ? K.c : null, doi = false; if (!cfg) return;
      Object.keys(cfg.cs).forEach(function (id) {
        var c = cfg.cs[id], m = d.cs[id]; if (!m || !m.length || !c.tot) return;
        if (ms(m[m.length - 1][0]) <= c.p[c.p.length - 1][0]) return;
        c.p = noi(c.p, m); var h = huong(c); if (!h) return; c.nghia = h; doi = true;
        var li = the.querySelector('li[data-id="' + id + '"]'), z = c.p[c.p.length - 1]; if (!li) return;
        li.className = 'n' + h[0]; li.querySelector('.nv-dl-s b').textContent = vn(z[1], c.so_le); li.querySelector('.nv-dl-s span').textContent = c.dv + ' · ' + ngay(z[0]);
        li.querySelector('.nv-dl-h').innerHTML = '<i>' + h[1] + '</i><b>' + (h[0] > 0 ? 'Có lợi' : h[0] < 0 ? 'Bất lợi' : 'Đi ngang') + '</b><span>' + h[2] + '</span>';
      });
      if (!doi) return;
      var n = { '1': 0, '-1': 0, '0': 0 }, li = the.querySelectorAll('li'), ids = Object.keys(cfg.cs); li.forEach(function (x) { n[x.className.slice(1)]++; });
      var chu = the.parentNode.querySelector('.nt-doc'); chu.innerHTML = chu.innerHTML.replace(/Trong \d+ yếu tố: <b>\d+ đang có lợi<\/b>, <b>\d+ bất lợi<\/b>, \d+ đi ngang/, 'Trong ' + li.length + ' yếu tố: <b>' + n[1] + ' đang có lợi</b>, <b>' + n[-1] + ' bất lợi</b>, ' + n[0] + ' đi ngang');
      cfg.nhom = [[1, 'Đang có lợi cho lợi nhuận'], [-1, 'Đang bất lợi'], [0, 'Đi ngang']].map(function (g) { return { ten: g[1], ids: ids.filter(function (i) { return cfg.cs[i].nghia[0] === g[0]; }) }; }).filter(function (g) { return g.ids.length; });
      var chon = K.id; K.ids.length = 0; cfg.chon = chon; kp._dsk = ITCC_DSK.gan(kp, cfg);   // ids rỗng: bản cũ thôi nghe đổi link sâu
    }
    phien('nganh-hang-hoa', function (d) { if (kp._dsk) chay(d); else window.addEventListener('load', function () { chay(d); }); }).catch(function () {});
  })();

  // vẽ khi biểu đồ sắp vào màn hình và tab đang mở
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (en) { en.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); veO(e.target); } }); }, { rootMargin: '120px' }) : null;
  function veO(b) { if (!b.__b) b.__b = new Bieu(b); }
  function khoiDong(goc) { (goc || document).querySelectorAll('[data-bdn]').forEach(function (b) { if (b.__b || b.__cho || b.closest('[hidden]')) return; b.__cho = 1; if (io) io.observe(b); else veO(b); }); }
  // dùng phím Tab: vẽ ngay mọi biểu đồ của tab đang mở, nếu không tiêu điểm sẽ nhảy qua biểu đồ chưa vẽ
  document.addEventListener('keydown', function (e) { if (e.key === 'Tab') document.querySelectorAll('[data-bdn]').forEach(function (b) { if (!b.closest('[hidden]')) veO(b); }); });
  window.ITCC_BDN = { Bieu: Bieu, vn: vn, dau: dau, dongTip: dongTip, mauNhiet: mauNhiet };

  // ---- làm nổi một mã ở mọi biểu đồ, bảng, chuỗi giá trị ----
  var oMa = document.getElementById('nv-ma');
  function noiMa(m) {
    if (!oMa || (m && ![].some.call(oMa.options, function (o) { return o.value === m; }))) return;
    NOI = m || ''; oMa.value = NOI; oMa.parentNode.classList.toggle('co', !!NOI); try { sessionStorage.setItem('itcc_nganh_ma', NOI); } catch (e) { }
    DS.forEach(function (b) { if (b.ve.clientWidth) b.ve_lai(false); else b.cu = 1; });
    document.querySelectorAll('[data-m]').forEach(function (e) { e.classList.toggle('nv-noi', e.getAttribute('data-m') === NOI && !!NOI); });
    document.querySelectorAll('.tbl tbody tr,.nt-dg tbody tr,.nt-nhiet tbody tr').forEach(function (r) { var b = r.querySelector('td b,td:first-child'); r.classList.toggle('nv-noi', !!NOI && !!b && b.textContent.trim() === NOI); });
  }
  if (oMa) oMa.addEventListener('change', function () { noiMa(oMa.value); });

  // ---- tab ----
  var MO = {};                       // id tab -> hàm chạy lần đầu mở
  function tab() {
    var thanh = document.querySelector('.nt-tabs'); if (!thanh) return;
    var nut = [].slice.call(thanh.querySelectorAll('[role="tab"]')), khung = document.querySelector('.nv-thanh');
    function mo(id, cuon) {
      var dich = id && document.getElementById(id), o = dich && dich.closest('.nt-pane'); if (id && id.indexOf('cs-') === 0 && document.querySelector('[data-dsk]')) { id = 'tac-dong'; cuon = 0; } else if (o && o.id !== 'tab-' + id) { id = o.id.slice(4); if (cuon) setTimeout(function () { dich.scrollIntoView({ block: 'start' }); }, 60); cuon = 0; }   // neo tới một khối nằm trong thẻ đang ẩn
      if (!nut.some(function (n) { return n.getAttribute('data-tab') === id; })) id = nut[0].getAttribute('data-tab');
      nut.forEach(function (n) { var on = n.getAttribute('data-tab') === id; n.setAttribute('aria-selected', on); n.tabIndex = on ? 0 : -1; var p = document.getElementById('tab-' + n.getAttribute('data-tab')); if (p) p.hidden = !on; if (on && thanh.scrollWidth > thanh.clientWidth) thanh.scrollLeft = n.offsetLeft - 16; });
      if (MO[id]) { var f = MO[id]; delete MO[id]; f(); }
      khoiDong(); DS.forEach(function (b) { if (b.cu && b.ve.clientWidth) { b.cu = 0; b.ve_lai(false); } });
      if (cuon) { var top = khung.parentNode.getBoundingClientRect().top + scrollY; var y = document.getElementById('tab-' + id).getBoundingClientRect().top + scrollY - khung.offsetHeight - 14; if (scrollY > y || cuon === 2) scrollTo({ top: y, behavior: GIAM ? 'auto' : 'smooth' }); }
    }
    nut.forEach(function (n, k) {
      n.addEventListener('click', function () { var id = n.getAttribute('data-tab'); history.replaceState(null, '', '#' + id); mo(id, 1); });
      n.addEventListener('keydown', function (e) { var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; var m = nut[(k + d + nut.length) % nut.length]; m.focus(); m.click(); });
    });
    document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return; var id = a.getAttribute('href').slice(1); if (nut.some(function (n) { return n.getAttribute('data-tab') === id; })) { e.preventDefault(); history.replaceState(null, '', '#' + id); mo(id, 2); } });
    addEventListener('hashchange', function () { mo(location.hash.slice(1), 1); });
    mo(location.hash.slice(1), 0);
  }

  // ---- đọc bảng so sánh (sau khi giamoi.js quy đổi P/E, P/B theo giá mới) ----
  function soO(td) { if (!td) return null; var s = td.textContent.replace(/\s/g, ''); if (!s || s === '—' || s === '•••') return null; var m = s.match(/^[+−-]?[\d.]+(,\d+)?/); if (!m) return null; var v = parseFloat(m[0].replace(/\./g, '').replace(',', '.').replace('−', '-').replace('+', '')); return isNaN(v) ? null : v; }
  function docBang() {
    var cot = {}, thu = [];
    document.querySelectorAll('#tab-so-sanh .tbl').forEach(function (t) {
      var th = [].map.call(t.querySelectorAll('thead th'), function (x) { return x.textContent.replace(/[▲▼↕\s]+$/, '').trim(); });
      t.querySelectorAll('tbody tr').forEach(function (r) {
        var b = r.querySelector('td b'); if (!b) return; var ma = b.textContent.trim();
        [].forEach.call(r.children, function (td, i) { var n = th[i]; if (!i || !n || /Trang mã|mục tiêu|So với giá|Tên|Công ty/.test(n)) return; var v = soO(td); if (v === null) return; if (!cot[n]) { cot[n] = { ten: n, o: {}, dv: '', le: 0, thap: false }; thu.push(n); } var c = cot[n], s = td.textContent.trim(); c.o[ma] = { v: v, s: s }; if (/%/.test(s)) c.dv = '%'; if (td.classList.contains('best')) c.tot = v; });
      });
    });
    thu.forEach(function (n) { var c = cot[n], a = Object.keys(c.o).map(function (m) { return c.o[m].v; }); c.thap = /^P\/|Nợ|Vay|Chi phí|CIR|tồn kho|bồi thường/i.test(n) && !/Bao phủ/.test(n) || (c.tot !== undefined && c.tot === Math.min.apply(0, a) && c.tot !== Math.max.apply(0, a)); });
    return { cot: cot, thu: thu.filter(function (n) { return Object.keys(cot[n].o).length > 2; }) };
  }
  var CHON = '';
  function xepHang() {
    var o = document.getElementById('nv-xep-hang'); if (!o) return; o.innerHTML = ''; var B = docBang(); if (!B.thu.length) { o.closest('.nt-o').remove(); return; }
    var chip = h('div', 'nv-chip'), ve = h('div', 'nv-hang'), doc = o.parentNode.querySelector('.nt-doc'); chip.setAttribute('role', 'group'); chip.setAttribute('aria-label', 'Chọn chỉ tiêu xếp hạng'); o.appendChild(chip); o.appendChild(ve);
    function mo(n) {
      CHON = n; chip.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.textContent === n); });
      var c = B.cot[n], a = Object.keys(c.o).map(function (m) { return { m: m, v: c.o[m].v, s: c.o[m].s }; }).filter(function (d) { return !(/^P\/E/.test(n) && d.v <= 0); }).sort(function (x, y) { return c.thap ? x.v - y.v : y.v - x.v; });
      var g = tv(a.map(function (d) { return d.v; })), abs = a.map(function (d) { return Math.abs(d.v); }).sort(function (x, y) { return y - x; }), mx = abs[0]; if (abs.length > 4 && mx > 3 * abs[2]) mx = abs[2] * 1.15;
      var am = a.some(function (d) { return d.v < 0; }), zero = am ? 38 : 0;
      ve.innerHTML = a.map(function (d) { var w = Math.min(1, Math.abs(d.v) / mx) * (d.v < 0 ? zero : 100 - zero); return '<div class="nv-hang-o" data-m="' + d.m + '"><b>' + d.m + '</b><span class="nv-hang-t"><i style="left:' + (d.v < 0 ? zero - w : zero) + '%;width:' + Math.max(.6, w).toFixed(1) + '%;background:' + (d.v < 0 ? 'var(--bn-xau)' : (c.thap ? d.v <= g : d.v >= g) ? 'var(--bn-1)' : 'var(--bn-nhat)') + '"></i>' + (Math.abs(d.v) > mx ? '<u title="Cột đã cắt ngắn">»</u>' : '') + '</span><em>' + d.s + '</em></div>'; }).join('');
      doc.innerHTML = 'Dẫn đầu <b>' + n + '</b>: <b>' + a.slice(0, 3).map(function (d) { return d.m + ' (' + d.s + ')'; }).join(', ') + '</b>. Trung vị ' + a.length + ' mã: ' + vn(g, /,\d\d/.test(a[0].s) ? 2 : /,/.test(a[0].s) ? 1 : 0) + c.dv + (c.thap ? '. Xếp từ thấp lên cao; thấp hơn thường là tốt hơn hoặc rẻ hơn.' : '. Xếp từ cao xuống thấp.') + ' Màu đậm: tốt hơn trung vị.';
      if (NOI) noiMa(NOI);
    }
    B.thu.forEach(function (n) { var b = h('button', '', n); b.type = 'button'; b.addEventListener('click', function () { mo(n); }); chip.appendChild(b); });
    mo(B.cot[CHON] ? CHON : B.cot.ROE ? 'ROE' : B.thu[0]);
  }
  function banDoGia() {
    var o = document.getElementById('nv-ban-do'); if (!o) return; var B = docBang(), R = B.cot.ROE, P = B.cot['P/B'], hop = o.closest('.nt-o'); if (!R || !P) { hop.remove(); return; }
    phien('loc-ma', function (d) { var v = {}; d.ma.forEach(function (r) { v[r[0]] = r[8]; }); return v; }).catch(function () { return {}; }).then(function (vh) {
      var a = Object.keys(R.o).filter(function (m) { return P.o[m]; }).map(function (m) { return { ten: m, ma: m, x: R.o[m].v, y: P.o[m].v, r2: vh[m] || 0, phu: vh[m] ? dongTip('', 'Vốn hóa', vn(vh[m] / 1000, 1) + ' nghìn tỷ') : '' }; });
      var gx = tv(a.map(function (d) { return d.x; })), gy = tv(a.map(function (d) { return d.y; })), bo = a.length > 5 ? a.filter(function (d) { return d.y > gy * 3.2 || d.x > gx * 3.5 + 12 || d.x < -20; }) : []; a = a.filter(function (d) { return bo.indexOf(d) < 0; });
      var coVh = a.every(function (d) { return d.r2; }); a.forEach(function (d) { if (!coVh) d.r2 = 0; d.mau = d.x >= gx && d.y <= gy ? 'var(--bn-tot)' : d.x < gx && d.y > gy ? 'var(--bn-2)' : 'var(--bn-1)'; });
      veO2(o, { kieu: 'tan_xa', ten: 'Bản đồ P/B và ROE', diem: a, truc: { x: { ten: 'ROE', hau_to: '%', le: 1 }, y: { ten: 'P/B (lần)', le: 2 } }, vach_x: gx, vach_y: gy, goc: ['Sinh lời thấp, giá cao', 'Sinh lời cao, giá cao', 'Sinh lời thấp, giá thấp', 'Sinh lời cao, giá thấp'], goc_hep: ['ROE thấp, đắt', 'ROE cao, đắt', 'ROE thấp, rẻ', 'ROE cao, rẻ'] });
      var t = a.filter(function (d) { return d.x >= gx && d.y <= gy; }).map(function (d) { return d.ten; });
      hop.querySelector('.nt-doc').innerHTML = (t.length ? '<b>' + t.join(', ') + '</b> có ROE từ trung vị (' + vn(gx, 1) + '%) trở lên mà P/B không quá trung vị (' + vn(gy, 2) + ' lần).' : 'Không mã nào vừa có ROE trên trung vị (' + vn(gx, 1) + '%) vừa có P/B dưới trung vị (' + vn(gy, 2) + ' lần).') + ' Giá thấp có thể vì thị trường lo lợi nhuận sắp giảm.' + (bo.length ? ' Ngoài khung: ' + bo.map(function (d) { return d.ten + ' (ROE ' + vn(d.x, 1) + '%, P/B ' + vn(d.y, 2) + ')'; }).join(', ') + '.' : '') + (coVh ? ' Bong bóng càng to, vốn hóa càng lớn.' : '');
    });
  }
  function veO2(o, cfg) { if (o.__b) o.__b.doi(cfg); else o.__b = new Bieu(o, cfg); return o.__b; }

  // ---- lịch cần theo dõi ----
  function lich() {
    var o = document.getElementById('nv-lich'); if (!o) return; var ma = o.getAttribute('data-ds').split(' '), nay = new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10), ds = [];
    var y = +nay.slice(0, 4); [[y - 1, 4, y + '-01-30'], [y, 1, y + '-04-30'], [y, 2, y + '-07-30'], [y, 3, y + '-10-30'], [y, 4, (y + 1) + '-01-30']].some(function (q) { if (q[2] >= nay) { ds.push([q[2], 'Hạn công bố BCTC quý ' + q[1] + '/' + q[0], 'Kết quả của các mã trong ngành ra dồn dập trước hạn này; biểu đồ trên trang cập nhật sau đó', 'bctc']); return true; } });
    Promise.all([phien('co-tuc', function (d) { d.ds.forEach(function (r) { if (ma.indexOf(r[0]) >= 0 && r[3] >= nay) ds.push([r[3], r[0] + ' giao dịch không hưởng quyền', r[1] === 'tien' ? 'Cổ tức tiền ' + vn(r[2], 0) + ' đồng/cp' : (r[1] === 'cp' ? 'Cổ tức cổ phiếu ' : 'Thưởng cổ phiếu ') + vn(r[2], r[2] % 1 ? 1 : 0) + '%', 'ct']); }); }).catch(function () { }),
      phien('vi-mo', function (d) { (d.su_kien || []).forEach(function (s) { var p = s.ngay.split('/'), k = p[2] + '-' + p[1] + '-' + p[0]; if (k >= nay && !s.kq) ds.push([k, s.t, '', s.nong ? 'nong' : 'vm', s.nhan]); }); }).catch(function () { })]).then(function () {
      ds.sort(function (a, b) { return a[0] < b[0] ? -1 : 1; });
      o.innerHTML = ds.slice(0, 7).map(function (d) { var kh = d[4] && !/^\d\d\//.test(d[4]); return '<li class="' + d[3] + '"><time>' + (kh ? 'T' + d[0].slice(5, 7) : d[0].slice(8, 10) + '/' + d[0].slice(5, 7)) + '<small>' + d[0].slice(0, 4) + '</small></time><div><b>' + d[1] + '</b>' + (d[2] ? '<span>' + d[2] + '</span>' : '') + '</div></li>'; }).join('');
    });
  }

  // ---- tab Giá và dòng tiền: chỉ tải khi mở ----
  function gia() {
    var o = document.getElementById('nv-gia'); if (!o) return; var ma = o.getAttribute('data-ds').split(' '), bars = {}, ky = 63, KY = [[21, '1 tháng'], [63, '3 tháng'], [126, '6 tháng'], [250, '1 năm']];
    var q = function (s) { return o.querySelector(s); }, dmy = function (d) { return d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4); };
    Promise.all([phien('nganh', function (d) { return d.series.VNINDEX; })].concat(ma.map(function (m) { return phien(m.toLowerCase(), function (d) { bars[m] = {}; d.bars.forEach(function (b) { bars[m][b[0]] = b[4]; }); }).catch(function () { }); }))).then(function (r) {
      var vni = r[0];
      function ve() {
        var a = vni.slice(-ky - 1), ng = a.map(function (b) { return b[0]; }), dau0 = ng[0], cuoi = ng[ng.length - 1], du = Object.keys(bars).filter(function (m) { return bars[m][dau0] && bars[m][cuoi]; }), thieu = ma.filter(function (m) { return du.indexOf(m) < 0; });
        if (!du.length) return; var duongMa = {}; du.forEach(function (m) { var c = bars[m][dau0]; duongMa[m] = ng.map(function (d) { if (bars[m][d]) c = bars[m][d]; return c / bars[m][dau0] * 100; }); });
        var tb = ng.map(function (_, i) { return du.reduce(function (s, m) { return s + duongMa[m][i]; }, 0) / du.length; }), vi = a.map(function (b) { return b[1] / a[0][1] * 100; }), x1 = tb[tb.length - 1] - 100, x2 = vi[vi.length - 1] - 100, S = [{ ten: 'Bình quân ' + du.length + ' mã', loai: 'vung', mau: 'var(--bn-1)', du_lieu: tb, le: 1, nhan_cuoi: true, day: 3 }, { ten: 'VN-Index', loai: 'duong', mau: 'var(--bn-den)', du_lieu: vi, le: 1, nhan_cuoi: true, day: 2 }];
        if (NOI && duongMa[NOI]) S.push({ ten: NOI, loai: 'duong', mau: 'var(--bn-2)', du_lieu: duongMa[NOI], le: 1, nhan_cuoi: true });
        var f = q('#nv-gia-ss'); veO2(f, { kieu: 'ngay', theo_phien: 1, ten: 'Ngành so với VN-Index', nhan: ng.map(dmy), truc: { trai: { dv: dmy(dau0) + ' = 100', tu0: false } }, vach: [{ gia: 100, ten: '' }], chuoi: S });
        f.closest('.nt-o').querySelector('.nt-doc').innerHTML = 'Từ ' + dmy(dau0) + ' đến ' + dmy(cuoi) + ', bình quân các mã <b>' + dau(x1, 1) + '%</b>, VN-Index ' + dau(x2, 1) + '%: ngành <b>' + (x1 >= x2 ? 'mạnh hơn' : 'yếu hơn') + ' thị trường ' + vn(Math.abs(x1 - x2), 1) + ' điểm %</b>.' + (thieu.length ? ' Không tính ' + thieu.join(', ') + ' vì chưa đủ lịch sử giá trong kỳ.' : '');
        var p = du.map(function (m) { return [m, duongMa[m][ng.length - 1] - 100]; }).sort(function (a, b) { return b[1] - a[1]; }), tang = p.filter(function (d) { return d[1] > 0; }).length; f = q('#nv-gia-ma');
        veO2(f, { kieu: 'ma', ten: 'Mã nào tăng, mã nào giảm', nhan: p.map(function (d) { return d[0]; }), truc: { trai: { dv: '% thay đổi giá', hau_to: '%' } }, vach: [{ gia: x2, ten: 'VN-Index ' + dau(x2, 1) + '%', trai: x2 < 0 }], chuoi: [{ ten: 'Thay đổi giá', loai: 'cot', mau: 'var(--bn-tot)', mau_am: 'var(--bn-xau)', du_lieu: p.map(function (d) { return d[1]; }), le: 1, hau_to: '%' }] });
        f.closest('.nt-o').querySelector('.nt-doc').innerHTML = '<b>' + tang + '/' + p.length + ' mã tăng giá</b> trong ' + KY.filter(function (k) { return k[0] === ky; })[0][1] + '. Mạnh nhất <b>' + p[0][0] + ' (' + dau(p[0][1], 1) + '%)</b>, yếu nhất <b>' + p[p.length - 1][0] + ' (' + dau(p[p.length - 1][1], 1) + '%)</b>.';
      }
      var ch = q('.nv-ky'); KY.forEach(function (k) { if (vni.length <= k[0]) return; var b = h('button', '', k[1]); b.type = 'button'; b.setAttribute('aria-pressed', k[0] === ky); b.addEventListener('click', function () { ky = k[0]; [].forEach.call(ch.children, function (x) { x.setAttribute('aria-pressed', x === b); }); ve(); }); ch.appendChild(b); });
      ve(); if (oMa) oMa.addEventListener('change', ve);
    }).catch(function () { q('.nv-doi').textContent = 'Chưa tải được dữ liệu giá. Tải lại trang để thử lại.'; });
    phien('giao-dich', function (d) {
      var n = d.ngay.length, co = ma.filter(function (m) { return d.ma[m] && d.ma[m].p.length === n; }), rong = d.ngay.map(function (_, i) { return co.reduce(function (s, m) { var p = d.ma[m].p[i]; return s + ((p && p[2]) || 0) - ((p && p[3]) || 0); }, 0); });
      var ti = Math.max.apply(0, rong.map(Math.abs)) > 1e6 ? 1e9 : 1; rong = rong.map(function (v) { return v / ti; }); var ld = 0, luy = rong.map(function (v) { return ld += v; }), tong = ld;
      veO2(q('#nv-gia-nn'), { kieu: 'quy', ten: 'Khối ngoại mua bán ròng', nhan: d.ngay.map(function (x) { return x.slice(8, 10) + '/' + x.slice(5, 7); }), tieu_de_tip: d.ngay.map(dmy), truc: { trai: { dv: 'tỷ đồng mỗi phiên' }, phai: { dv: 'tỷ đồng' } }, chuoi: [{ ten: 'Mua ròng trong phiên', loai: 'cot', mau: 'var(--bn-tot)', mau_am: 'var(--bn-xau)', du_lieu: rong, le: 1, hau_to: ' tỷ' }, { ten: 'Cộng dồn', loai: 'duong', truc: 'phai', mau: 'var(--bn-1)', du_lieu: luy, le: 0, hau_to: ' tỷ' }] });
      var t = co.map(function (m) { return [m, d.ma[m].p.reduce(function (s, p) { return s + ((p && p[2]) || 0) - ((p && p[3]) || 0); }, 0) / ti]; }).sort(function (a, b) { return b[1] - a[1]; }), mua = rong.filter(function (v) { return v > 0; }).length;
      q('#nv-gia-nn').closest('.nt-o').querySelector('.nt-doc').innerHTML = 'Trong ' + n + ' phiên đến ' + dmy(d.ngay[n - 1]) + ', khối ngoại <b>' + (tong >= 0 ? 'mua' : 'bán') + ' ròng ' + vn(Math.abs(tong), 0) + ' tỷ đồng</b> ở ' + co.length + ' mã; ' + mua + '/' + n + ' phiên mua ròng.';
      veO2(q('#nv-gia-nnma'), { kieu: 'ma', ten: 'Khối ngoại mua bán mã nào', nhan: t.map(function (d) { return d[0]; }), truc: { trai: { dv: 'tỷ đồng, cộng ' + n + ' phiên' } }, chuoi: [{ ten: 'Mua bán ròng', loai: 'cot', mau: 'var(--bn-tot)', mau_am: 'var(--bn-xau)', du_lieu: t.map(function (d) { return d[1]; }), le: 1, hau_to: ' tỷ' }], cao: innerWidth > 860 ? 372 : 0 });
      var a = t[0], b = t[t.length - 1]; q('#nv-gia-nnma').closest('.nt-o').querySelector('.nt-doc').innerHTML = (a[1] > 0 ? 'Mua ròng nhiều nhất <b>' + a[0] + ' (' + dau(a[1], 0) + ' tỷ)</b>' : 'Không mã nào được mua ròng') + (b[1] < 0 ? '; bán ròng nhiều nhất <b>' + b[0] + ' (' + vn(b[1], 0) + ' tỷ)</b>.' : '.');
    }).catch(function () { });
  }
  MO.gia = gia;

  // ---- đổi chế độ xem trong một ô (nút .nv-doi-nut) ----
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-xem]'); if (!b) return; var f = b.closest('.nt-o'), k = b.getAttribute('data-xem'); f.querySelectorAll('[data-xem]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); f.querySelectorAll('[data-lop]').forEach(function (x) { x.hidden = x.getAttribute('data-lop') !== k; }); khoiDong(f); });

  // ---- trang tổng (nganh.html): bản đồ nhiệt theo ngành, khối ngoại theo ngành, bảng xếp ----
  Bieu.prototype.o_nganh = function () {
    var c = this.c, W = this.ve.clientWidth || 600, hep = W < 620, H = hep ? 1080 : 620, svg = this.svg(W, H), self = this, o = [];
    var G = c.nhom.map(function (g) { return { v: g.o.reduce(function (s, d) { return s + d.v; }, 0), g: g }; }).filter(function (g) { return g.v > 0; }).sort(function (a, b) { return b.v - a.v; });
    var tong = G.reduce(function (s, g) { return s + g.v; }, 0); G.forEach(function (g) { g.v0 = g.v; g.v = Math.max(g.v, tong * (hep ? .02 : .012)); });   // ngành nhỏ vẫn đủ chỗ đọc tên
    xepO(G, 0, 0, W, H).forEach(function (q) {
      var g = q.d.g, x = q.x + 2, y = q.y + 2, w = q.w - 4, hh = q.h - 4, dt = 19, a = el('a', { href: g.link, 'aria-label': 'Ngành ' + g.ten }, svg), ten = g.ten + ' ' + (g.nhan || ''); if (ten.length * 6.7 > w - 6) ten = g.ten; while (ten.length * 6.9 > w - 4 && ten.length > 3) ten = ten.slice(0, -2) + '…';
      el('rect', { x: x, y: y, width: Math.max(1, w), height: dt, fill: 'transparent' }, a); chu(a, x + 3, y + 13.5, ten, 'bdn-o-ng');
      xepO(g.o.slice().sort(function (a, b) { return b.v - a.v; }), x, y + dt, w, Math.max(1, hh - dt)).forEach(function (p) { p.g = g; o.push(p); });
    });
    o.forEach(function (q, i) {
      var g = el('g', { class: 'bdn-o', 'data-d': i }, svg), w = q.w - 2, hh = q.h - 2; el('rect', { x: q.x + 1, y: q.y + 1, width: Math.max(1, w), height: Math.max(1, hh), rx: 4, style: 'fill:' + (q.d.mau === null ? 'var(--bn-xam)' : mauNhiet(q.d.mau, c.nguong)) }, g);
      var f = Math.max(12, Math.min(24, Math.sqrt(w * hh) / 4.6)); if (q.d.ten.length * f * .68 > w - 4) f = Math.max(12, (w - 4) / q.d.ten.length / .68);
      if (w > 29 && hh > 16) { var hai = hh > f + 24 && w > 46; chu(g, q.x + q.w / 2, q.y + q.h / 2 + (hai ? -1 : f * .36), q.d.ten, 'bdn-o-ten', 'middle', { style: 'font-size:' + f.toFixed(1) + 'px' }); if (hai) chu(g, q.x + q.w / 2, q.y + q.h / 2 + Math.max(14, f * .8), q.d.nhan, 'bdn-o-phu', 'middle', { style: 'font-size:' + Math.max(12, f * .58).toFixed(1) + 'px' }); }
    });
    this.so_diem = o.length;
    this.hien = function (i) { var q = o[i]; self.dat_tip('<b>' + q.d.ten + ' · ' + q.g.ten + '</b>' + dongTip('', 'Vốn hóa', vn(q.d.v / 1000, 1) + ' nghìn tỷ') + dongTip('', c.ten_mau, q.d.nhan), q.x + q.w / 2, q.y + 8); };
    this.tat = function () { self.tip.style.display = 'none'; };
    svg.addEventListener('pointermove', function (e) { var g = e.target.closest('[data-d]'); if (g) self.hien(+g.getAttribute('data-d')); else self.tat(); }); svg.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') self.tat(); });
    svg.addEventListener('click', function (e) { var g = e.target.closest('[data-d]'); if (g && e.pointerType !== 'touch') location.href = o[+g.getAttribute('data-d')].d.ten.toLowerCase() + '.html'; });
    this.ve.onkeydown = function (e) { if (e.key === 'Enter' && self.i !== null && self.i !== undefined) location.href = o[self.i].d.ten.toLowerCase() + '.html'; };
  };
  function trangTong() {
    var o = document.getElementById('nt-ban-do'); if (!o) return; var NH = JSON.parse(o.getAttribute('data-nhom')), hop = o.closest('.nt-o'), doc = hop.querySelector('.nt-doc'), chip = h('div', 'nv-chip'), ve = h('div'); o.appendChild(chip); o.appendChild(ve); chip.setAttribute('role', 'group'); chip.setAttribute('aria-label', 'Chọn cách tô màu');
    phien('trang-chu', function (T) {
      var M = {}; T.ma.forEach(function (r) { M[r[0]] = r; });
      function ds(f) { return NH.map(function (g) { var a = g[2].filter(function (m) { return M[m] && M[m][5]; }).map(function (m) { var v = f(m); return { ten: m, v: M[m][5], mau: v, nhan: v === null ? 'chưa có số' : dau(v, 1) + '%' }; }), s = 0, w = 0; a.forEach(function (d) { if (d.mau !== null) { s += d.v * d.mau; w += d.v; } }); return { ten: g[0], link: g[1], o: a, tb: w ? s / w : null, nhan: w ? dau(s / w, 1) + '%' : '' }; }); }
      function phu(s) { hop.querySelector('figcaption span').textContent = s + ' · ô càng to vốn hóa càng lớn'; }
      function gia() {
        var a = ds(function (m) { return M[m][3]; }), x = a.filter(function (g) { return g.tb !== null; }).sort(function (p, q) { return q.tb - p.tb; }), t = x.filter(function (g) { return g.tb > 0; }).length;
        phu('Thay đổi giá phiên ' + T.asof + ', các mã trên HOSE'); veO2(ve, { kieu: 'o_nganh', ten: 'Bản đồ nhiệt các ngành', nhom: a, nguong: 3, ten_mau: 'Giá phiên này', chuoi: [] });
        doc.innerHTML = 'Phiên ' + T.asof + ': <b>' + t + '/' + x.length + ' ngành tăng</b> (bình quân theo vốn hóa). Khá nhất <b>' + x[0].ten + ' (' + dau(x[0].tb, 1) + '%)</b>, yếu nhất <b>' + x[x.length - 1].ten + ' (' + dau(x[x.length - 1].tb, 1) + '%)</b>.';
      }
      var nut = [['Giá trong phiên', gia]];
      function veNut() { chip.innerHTML = ''; nut.forEach(function (n, i) { var b = h('button', '', n[0]); b.type = 'button'; b.setAttribute('aria-pressed', !i); b.addEventListener('click', function () { [].forEach.call(chip.children, function (x) { x.setAttribute('aria-pressed', x === b); }); n[1](); }); chip.appendChild(b); }); }
      veNut(); gia();
      phien('giao-dich', function (D) {
        var n = D.ngay.length, tong = function (m, k) { var r = D.ma[m]; if (!r || r.p.length !== n) return null; return r.p.slice(-k).reduce(function (s, p) { return p ? [s[0] + (p[2] || 0) - (p[3] || 0), s[1] + (p[1] || 0)] : s; }, [0, 0]); };
        [5, 30].forEach(function (k) { nut.push(['Khối ngoại ' + k + ' phiên', function () {
          var a = ds(function (m) { var r = tong(m, k); return r && r[1] ? r[0] / r[1] * 100 : null; }), x = a.filter(function (g) { return g.tb !== null; }).sort(function (p, q) { return q.tb - p.tb; });
          phu('Khối ngoại mua trừ bán so với giá trị giao dịch, ' + k + ' phiên'); veO2(ve, { kieu: 'o_nganh', ten: 'Khối ngoại theo ngành', nhom: a, nguong: 20, ten_mau: 'Mua ròng / giao dịch', chuoi: [] });
          doc.innerHTML = 'Màu là phần mua ròng của khối ngoại trong tổng giao dịch ' + k + ' phiên: xanh là mua nhiều hơn bán. Được mua mạnh nhất so với quy mô giao dịch: <b>' + x[0].ten + '</b>; bị bán mạnh nhất: <b>' + x[x.length - 1].ten + '</b>.'; }]); });
        veNut();
        var a = NH.map(function (g) { return [g[0], g[2].reduce(function (s, m) { var r = tong(m, 30); return s + (r ? r[0] : 0); }, 0)]; }).sort(function (p, q) { return q[1] - p[1]; }), f = document.getElementById('nt-nn'), mx = Math.max.apply(0, a.map(function (d) { return Math.abs(d[1]); })), am = a[a.length - 1][1] < 0, z = am ? 50 : 0;
        f.className = 'nv-hang nv-hang-nn'; f.innerHTML = a.map(function (d) { var w = Math.abs(d[1]) / mx * (am ? 49 : 100); return '<div class="nv-hang-o"><b>' + d[0] + '</b><span class="nv-hang-t"><i style="left:' + (d[1] < 0 ? z - w : z) + '%;width:' + Math.max(.4, w).toFixed(1) + '%;background:var(--bn-' + (d[1] < 0 ? 'xau' : 'tot') + ')"></i></span><em>' + dau(d[1], 0) + ' tỷ</em></div>'; }).join('');
        var mua = a.filter(function (d) { return d[1] > 0; }), tg = a.reduce(function (s, d) { return s + d[1]; }, 0), ng = function (d) { return d.slice(8, 10) + '/' + d.slice(5, 7); };
        f.closest('.nt-o').querySelector('.nt-doc').innerHTML = 'Từ ' + ng(D.ngay[0]) + ' đến ' + ng(D.ngay[n - 1]) + ', khối ngoại <b>' + (tg < 0 ? 'bán' : 'mua') + ' ròng ' + vn(Math.abs(tg), 0) + ' tỷ đồng</b> ở các mã trong 18 ngành. ' + (mua.length ? '<b>' + mua.length + ' ngành được mua ròng</b>, nhiều nhất ' + mua[0][0] + ' (' + dau(mua[0][1], 0) + ' tỷ)' : 'Không ngành nào được mua ròng') + '; bán ròng nhiều nhất <b>' + a[a.length - 1][0] + ' (' + dau(a[a.length - 1][1], 0) + ' tỷ)</b>.';
      }).catch(function () { document.getElementById('nt-nn').closest('.nt-o').remove(); });
    }).catch(function () { hop.remove(); });
    var bang = document.querySelector('.nv-xep'); if (!bang) return; var tb = bang.tBodies[0], cot = bang.tHead.rows[0].cells;
    function xep(i, giam) { [].slice.call(tb.rows).sort(function (a, b) { var x = a.cells[i].getAttribute('data-v'), y = b.cells[i].getAttribute('data-v'); if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1; var s = i ? x - y : x.localeCompare(y, 'vi'); return giam ? -s : s; }).forEach(function (r) { tb.appendChild(r); }); [].forEach.call(cot, function (c, k) { if (k === i) c.setAttribute('aria-sort', giam ? 'descending' : 'ascending'); else c.removeAttribute('aria-sort'); }); }
    [].forEach.call(cot, function (c, i) { c.firstChild.addEventListener('click', function () { var s = c.getAttribute('aria-sort'); xep(i, s ? s !== 'descending' : !(i < 2 || i > 6)); }); }); xep(3, true);
  }
  function chay() {
    trangTong(); tab(); khoiDong();
    if ('IntersectionObserver' in window) { var dg = new IntersectionObserver(function (en) { en.forEach(function (e) { e.target.classList.toggle('nv-dung', !e.isIntersecting); }); }); document.querySelectorAll('.nv-dau').forEach(function (e) { dg.observe(e); }); }
    lich(); if (document.getElementById('nv-ban-do')) { var x = 0; MO['so-sanh'] = function () { if (x++) return; banDoGia(); xepHang(); if (!window.MutationObserver) return; var t = 0, mo = new MutationObserver(function () { clearTimeout(t); t = setTimeout(function () { banDoGia(); xepHang(); }, 400); });   // giamoi.js quy đổi P/E, P/B theo giá mới
      document.querySelectorAll('#tab-so-sanh .tbl tbody').forEach(function (b) { mo.observe(b, { childList: true, characterData: true, subtree: true }); }); }; if (location.hash === '#so-sanh') MO['so-sanh'](); }
    var m = ''; try { m = sessionStorage.getItem('itcc_nganh_ma') || ''; } catch (e) { } if (m) noiMa(m);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', chay); else chay();
})();
