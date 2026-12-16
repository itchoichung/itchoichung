/* Biểu đồ trang ngành bản 2 (dac-ta/nganh-v2.md). build.py chép sang assets/bieu-do-nganh.js.
   Mỗi biểu đồ: <div class="bdn" data-bdn><script type="application/json">{cấu hình}</script></div> do build/nganh_tab.py sinh.
   Cấu hình: kieu 'quy' | 'ma' | 'ngay'; nhan[]; truc {trai:{dv,le,tu0}, phai:{...}};
   chuoi[]: {ten, loai:'cot'|'duong'|'diem'|'vung', chong, truc, mau, du_lieu[], dv, le, an, net:'dut'};
   vach[]: {truc, gia, ten}; dai: {truc, tren[], duoi[]}; cao.
   Kèm thanh tab của trang ngành (.nt-tabs). Không dùng thư viện ngoài. */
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
  function thang(lo, hi, n, tu0) { // trả {lo, hi, buoc, n}
    if (tu0) { lo = Math.min(0, lo); hi = Math.max(0, hi); }
    if (hi === lo) { hi = lo + 1; }
    var buoc = dep((hi - lo) / n);
    var a = Math.floor(lo / buoc + 1e-9) * buoc, b = Math.ceil(hi / buoc - 1e-9) * buoc;
    return { lo: a, hi: b, buoc: buoc, n: Math.round((b - a) / buoc) };
  }
  function thangTheoN(lo, hi, n, tu0) { // cùng số vạch với trục trái để lưới thẳng hàng
    if (tu0) { lo = Math.min(0, lo); hi = Math.max(0, hi); }
    if (hi === lo) hi = lo + 1;
    var buoc = dep((hi - lo) / n), a;
    for (var k = 0; k < 8; k++) {
      a = Math.floor(lo / buoc + 1e-9) * buoc;
      if (a + n * buoc >= hi - 1e-9) break;
      buoc = dep(buoc * 1.01);
    }
    return { lo: a, hi: a + n * buoc, buoc: buoc, n: n };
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

  var UID = 0;
  function Bieu(box) {
    this.box = box;
    this.c = JSON.parse(box.querySelector('script[type="application/json"]').textContent);
    this.id = 'bdn' + (++UID);
    this.daChay = false;
    var c = this.c, self = this;
    c.chuoi = c.chuoi || [];
    c.chuoi.forEach(function (s) { s.an = !!s.an; });
    this.ve = document.createElement('div'); this.ve.className = 'bdn-ve'; box.appendChild(this.ve);
    this.tip = document.createElement('div'); this.tip.className = 'bdn-tip'; this.tip.setAttribute('role', 'status'); this.ve.appendChild(this.tip);
    // chú thích: bấm để ẩn/hiện chuỗi
    var cg = document.createElement('div'); cg.className = 'bdn-cg';
    c.chuoi.forEach(function (s) {
      if (s.khong_cg) return;
      var b = document.createElement('button'); b.type = 'button'; b.className = 'bdn-cg-o';
      b.setAttribute('aria-pressed', s.an ? 'false' : 'true');
      var ky = s.loai === 'duong' || s.loai === 'vung' ? '<i class="bdn-k-duong' + (s.net === 'dut' ? ' dut' : '') + '" style="--m:' + s.mau + '"></i>' : s.loai === 'diem' ? '<i class="bdn-k-diem" style="--m:' + s.mau + '"></i>' : '<i class="bdn-k-cot" style="--m:' + s.mau + '"></i>';
      b.innerHTML = ky + '<span>' + s.ten + '</span>';
      b.addEventListener('click', function () { s.an = !s.an; b.setAttribute('aria-pressed', s.an ? 'false' : 'true'); self.ve_lai(false); });
      cg.appendChild(b);
    });
    box.appendChild(cg);
    this.ve_lai(false);
    if ('ResizeObserver' in window) {
      var w0 = 0;
      new ResizeObserver(function (en) { var w = Math.round(en[0].contentRect.width); if (w && Math.abs(w - w0) > 2) { w0 = w; self.ve_lai(false); } }).observe(this.ve);
    } else window.addEventListener('resize', function () { self.ve_lai(false); });
    addEventListener('itcc-che-do', function () { self.ve_lai(false); });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting && !self.daChay) { self.daChay = true; self.ve_lai(true); io.disconnect(); } }, { threshold: 0.25 });
      io.observe(box);
    }
  }
  // biểu đồ tán xạ: c.diem [[tên, x, y]], c.truc {x:{ten,hau_to,le}, y:{...}}, c.vach_x, c.vach_y (trung vị)
  Bieu.prototype.ve_tan_xa = function () {
    var c = this.c, W = this.ve.clientWidth || 600, hep = W < 480, H = c.cao || Math.min(380, Math.max(280, W * 0.62));
    var L = 44, R = 16, T = 26, B = 34, pw = W - L - R, ph = H - T - B, self = this;
    var xs = c.diem.map(function (d) { return d[1]; }), ys = c.diem.map(function (d) { return d[2]; });
    var px = (Math.max.apply(0, xs) - Math.min.apply(0, xs)) * 0.06, py = (Math.max.apply(0, ys) - Math.min.apply(0, ys)) * 0.08;
    var cx = thang(Math.max(Math.min.apply(0, xs) >= 0 ? 0 : -1e9, Math.min.apply(0, xs) - px), Math.max.apply(0, xs) + px, hep ? 4 : 6, true), cy = thang(Math.min.apply(0, ys) - py, Math.max.apply(0, ys) + py, 4, false);
    var X = function (v) { return L + pw * (v - cx.lo) / (cx.hi - cx.lo); }, Y = function (v) { return T + ph * (1 - (v - cy.lo) / (cy.hi - cy.lo)); };
    var old = this.ve.querySelector('svg'); if (old) old.remove();
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, class: 'bdn-svg', role: 'img', 'aria-label': c.ten || '' }, null);
    this.ve.insertBefore(svg, this.tip);
    var tx = c.truc.x, ty = c.truc.y, k, t;
    // góc "rẻ so với sinh lời" tô nền
    if (c.vach_x !== undefined && c.vach_y !== undefined) {
      el('rect', { x: X(c.vach_x), y: Y(c.vach_y), width: W - R - X(c.vach_x), height: T + ph - Y(c.vach_y), fill: '#10B981', opacity: 0.07 }, svg);
      t = el('text', { x: W - R - 6, y: T + ph - 8, 'text-anchor': 'end', class: 'bdn-vach-t' }, svg); t.textContent = c.goc_tot || '';
    }
    for (k = 0; k <= cy.n; k++) { var v = cy.lo + cy.buoc * k; el('line', { x1: L, x2: W - R, y1: Y(v), y2: Y(v), class: 'bdn-luoi' }, svg); t = el('text', { x: L - 6, y: Y(v) + 4, 'text-anchor': 'end', class: 'bdn-truc' }, svg); t.textContent = vn(v, ty.le_truc || 1); }
    for (k = 0; k <= cx.n; k++) { var u = cx.lo + cx.buoc * k; el('line', { x1: X(u), x2: X(u), y1: T, y2: T + ph, class: 'bdn-luoi' }, svg); t = el('text', { x: X(u), y: H - B + 17, 'text-anchor': 'middle', class: 'bdn-truc' }, svg); t.textContent = vn(u, 0) + (tx.hau_to || ''); }
    t = el('text', { x: W - R, y: H - 2, 'text-anchor': 'end', class: 'bdn-dv' }, svg); t.textContent = tx.ten + ' →';
    t = el('text', { x: 4, y: T - 12, 'text-anchor': 'start', class: 'bdn-dv' }, svg); t.textContent = '↑ ' + ty.ten;
    if (c.vach_x !== undefined) el('line', { x1: X(c.vach_x), x2: X(c.vach_x), y1: T, y2: T + ph, class: 'bdn-vach' }, svg);
    if (c.vach_y !== undefined) el('line', { x1: L, x2: W - R, y1: Y(c.vach_y), y2: Y(c.vach_y), class: 'bdn-vach' }, svg);
    var da = [], diem = [];
    c.diem.slice().sort(function (a, b) { return a[1] - b[1]; }).forEach(function (d) {
      var x = X(d[1]), y = Y(d[2]);
      var mau = c.vach_x === undefined ? '#6366F1' : (d[1] >= c.vach_x && d[2] <= c.vach_y ? '#10B981' : d[1] < c.vach_x && d[2] > c.vach_y ? '#F43F5E' : '#6366F1');
      el('circle', { cx: x, cy: y, r: hep ? 5 : 6, fill: mau, stroke: 'var(--trang,#FFFFFF)', 'stroke-width': 1.5, opacity: 0.92 }, svg);
      diem.push([x, y, d, mau]);
    });
    diem.forEach(function (p) {
      var w = 7.4 * p[2][0].length + 2, ung = [[9, 4], [-9 - w, 4], [-w / 2, -10], [-w / 2, 17], [9, -6], [9, 14], [-9 - w, -6], [-9 - w, 14]], hop;
      for (var i = 0; i < ung.length; i++) {
        var a = p[0] + ung[i][0], b = p[1] + ung[i][1];
        hop = [a, b - 10, a + w, b + 2];
        if (hop[0] < L || hop[2] > W - R) continue;
        if (da.every(function (q) { return hop[2] < q[0] || hop[0] > q[2] || hop[3] < q[1] || hop[1] > q[3]; }) &&
            diem.every(function (q) { return q === p || q[0] < hop[0] - 6 || q[0] > hop[2] + 6 || q[1] < hop[1] - 6 || q[1] > hop[3] + 6; })) break;
      }
      da.push(hop);
      t = el('text', { x: hop[0], y: hop[3] - 2, class: 'bdn-nhan', fill: 'var(--chu-3,#333333)', style: 'font-size:11.5px' }, svg); t.textContent = p[2][0];
    });
    var nen = el('rect', { x: L, y: T, width: pw, height: ph, fill: 'transparent' }, svg);
    function hien(ev) {
      var r = svg.getBoundingClientRect(), mx = (ev.clientX - r.left) * W / r.width, my = (ev.clientY - r.top) * W / r.width;
      var g = null, dm = 1e9; diem.forEach(function (p) { var d2 = (p[0] - mx) * (p[0] - mx) + (p[1] - my) * (p[1] - my); if (d2 < dm) { dm = d2; g = p; } });
      if (!g || dm > 900) { self.tip.style.display = 'none'; return; }
      self.tip.innerHTML = '<b>' + g[2][0] + '</b><div><i style="background:' + g[3] + '"></i><span>' + tx.ten + '</span><em>' + vn(g[2][1], tx.le || 1) + (tx.hau_to || '') + '</em></div>'
        + '<div><i style="background:' + g[3] + '"></i><span>' + ty.ten + '</span><em>' + vn(g[2][2], ty.le || 2) + (ty.hau_to || '') + '</em></div>';
      self.tip.style.display = 'block';
      var sx = r.width / W, tw = self.tip.offsetWidth, x = g[0] * sx;
      self.tip.style.left = Math.max(0, x + 14 + tw > r.width ? x - 14 - tw : x + 14) + 'px'; self.tip.style.top = Math.max(0, g[1] * sx - 30) + 'px';
    }
    nen.addEventListener('pointermove', hien); nen.addEventListener('pointerdown', hien); nen.addEventListener('pointerleave', function () { self.tip.style.display = 'none'; });
  };
  Bieu.prototype.ve_lai = function (hieuUng) {
    if (this.c.kieu === 'tan_xa') return this.ve_tan_xa();
    var c = this.c, W = this.ve.clientWidth || 600, hep = W < 480;
    var H = c.cao || (hep ? 240 : 280);
    var coPhai = c.chuoi.some(function (s) { return s.truc === 'phai' && !s.an; }) || (c.truc && c.truc.phai && c.truc.phai.luon);
    var nhieuMa = c.kieu === 'ma' && (W - 60) / c.nhan.length < 26;
    var coDv = !!((c.truc && c.truc.trai && c.truc.trai.dv) || (coPhai && c.truc.phai && c.truc.phai.dv));
    var L = hep ? 40 : 52, R = coPhai ? (hep ? 40 : 52) : 12, T = coDv ? 26 : 14, B = nhieuMa ? 40 : 26;
    var pw = W - L - R, ph = H - T - B, N = c.nhan.length;
    var tt = { trai: [Infinity, -Infinity], phai: [Infinity, -Infinity] };
    var chong = {};
    c.chuoi.forEach(function (s) {
      if (s.an) return;
      var k = s.truc || 'trai';
      if (s.loai === 'cot' && s.chong) {
        var key = k + '|' + s.chong; chong[key] = chong[key] || { duong: new Array(N).fill(0), am: new Array(N).fill(0) };
        s.du_lieu.forEach(function (v, i) { if (v === null) return; if (v >= 0) chong[key].duong[i] += v; else chong[key].am[i] += v; });
      } else s.du_lieu.forEach(function (v) { if (v === null || isNaN(v)) return; tt[k][0] = Math.min(tt[k][0], v); tt[k][1] = Math.max(tt[k][1], v); });
    });
    Object.keys(chong).forEach(function (key) {
      var k = key.split('|')[0];
      chong[key].duong.forEach(function (v) { tt[k][1] = Math.max(tt[k][1], v); tt[k][0] = Math.min(tt[k][0], v); });
      chong[key].am.forEach(function (v) { tt[k][0] = Math.min(tt[k][0], v); });
    });
    if (c.dai) { var kd = c.dai.truc || 'trai'; c.dai.tren.concat(c.dai.duoi).forEach(function (v) { if (v !== null) { tt[kd][0] = Math.min(tt[kd][0], v); tt[kd][1] = Math.max(tt[kd][1], v); } }); }
    (c.vach || []).forEach(function (v) { var k = v.truc || 'trai'; tt[k][0] = Math.min(tt[k][0], v.gia); tt[k][1] = Math.max(tt[k][1], v.gia); });
    var cfT = (c.truc && c.truc.trai) || {}, cfP = (c.truc && c.truc.phai) || {};
    var nVach = hep ? 4 : 5;
    var cT = tt.trai[0] === Infinity ? { lo: 0, hi: 1, buoc: 0.25, n: 4 } : (function () {
      var lo = tt.trai[0], hi = tt.trai[1];
      if (!cfT.tu0 && cfT.tu0 !== undefined) { var pad = (hi - lo) * 0.08; lo -= pad; hi += pad; }
      return thang(lo, hi, nVach, cfT.tu0 !== false);
    })();
    var cP = null;
    if (coPhai && tt.phai[0] !== Infinity) {
      var lo = tt.phai[0], hi = tt.phai[1];
      if (cfP.tu0 === false) { var pad2 = (hi - lo) * 0.1; lo -= pad2; hi += pad2; }
      cP = thangTheoN(lo, hi, cT.n, cfP.tu0 !== false);
    }
    var yT = function (v) { return T + ph * (1 - (v - cT.lo) / (cT.hi - cT.lo)); };
    var yP = cP ? function (v) { return T + ph * (1 - (v - cP.lo) / (cP.hi - cP.lo)); } : yT;
    var bw = pw / N, x = function (i) { return L + bw * i + bw / 2; };
    if (c.kieu === 'ngay') { bw = pw / Math.max(1, N - 1); x = function (i) { return L + bw * i; }; }

    var old = this.ve.querySelector('svg'); if (old) old.remove();
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, class: 'bdn-svg', role: 'img', 'aria-label': (c.ten || '') }, null);
    this.ve.insertBefore(svg, this.tip);
    var defs = el('defs', {}, svg), self = this;
    // lưới + trục
    for (var k = 0; k <= cT.n; k++) {
      var gv = cT.lo + cT.buoc * k, yy = yT(gv);
      el('line', { x1: L, x2: W - R, y1: yy, y2: yy, class: Math.abs(gv) < 1e-9 ? 'bdn-0' : 'bdn-luoi' }, svg);
      var tl = el('text', { x: L - 6, y: yy + 4, 'text-anchor': 'end', class: 'bdn-truc' }, svg);
      tl.textContent = vn(gv, cfT.le_truc !== undefined ? cfT.le_truc : (cT.buoc < 1 ? (cT.buoc < 0.1 ? 2 : 1) : 0)) + (cfT.hau_to || '');
      if (cP) {
        var pv = cP.lo + cP.buoc * k, tr = el('text', { x: W - R + 6, y: yy + 4, 'text-anchor': 'start', class: 'bdn-truc' }, svg);
        tr.textContent = vn(pv, cfP.le_truc !== undefined ? cfP.le_truc : (cP.buoc < 1 ? (cP.buoc < 0.1 ? 2 : 1) : 0)) + (cfP.hau_to || '');
      }
    }
    if (cfT.dv) { var dt = el('text', { x: 4, y: T - 14, 'text-anchor': 'start', class: 'bdn-dv' }, svg); dt.textContent = cfT.dv; }
    if (cP && cfP.dv) { var dp = el('text', { x: W - 4, y: T - 14, 'text-anchor': 'end', class: 'bdn-dv' }, svg); dp.textContent = cfP.dv; }
    // nhãn trục x
    if (c.kieu === 'ngay') {
      var cuoi = -99, buocNhan = hep ? 6 : 3;
      c.nhan.forEach(function (d, i) {
        var mth = +d.slice(3, 5), truoc = i ? +c.nhan[i - 1].slice(3, 5) : -1;
        if (mth !== truoc && (mth - 1) % buocNhan === 0 && x(i) - cuoi > 40 && x(i) < W - R - 14) {
          cuoi = x(i);
          var t = el('text', { x: x(i), y: H - B + 17, 'text-anchor': 'middle', class: 'bdn-truc' }, svg); t.textContent = d.slice(3, 5) + '/' + d.slice(8, 10);
          el('line', { x1: x(i), x2: x(i), y1: T + ph, y2: T + ph + 4, class: 'bdn-luoi' }, svg);
        }
      });
    } else {
      var buoc = 1;
      if (c.kieu === 'quy') { var toiDa = Math.max(2, Math.floor(pw / (hep ? 44 : 50))); while (N / buoc > toiDa) buoc++; }
      c.nhan.forEach(function (n, i) {
        if ((N - 1 - i) % buoc) return;
        if (nhieuMa) {
          var doc = bw < 17, t2 = el('text', { x: 0, y: 0, 'text-anchor': 'end', class: 'bdn-truc bdn-ma', style: doc ? 'font-size:10.5px' : null, transform: 'translate(' + (x(i) + (doc ? 3.5 : 3)).toFixed(1) + ',' + (H - B + 7) + ') rotate(' + (doc ? -90 : -60) + ')' }, svg); t2.textContent = n;
        } else { var t = el('text', { x: x(i), y: H - B + 17, 'text-anchor': 'middle', class: 'bdn-truc' + (c.kieu === 'ma' ? ' bdn-ma' : '') }, svg); t.textContent = n; }
      });
    }
    // vùng vẽ (cắt để hiệu ứng mọc từ trái sang)
    var cid = this.id + 'c';
    var cp = el('clipPath', { id: cid }, defs), cr = el('rect', { x: L - 6, y: 0, width: hieuUng ? 0 : pw + 12, height: H }, cp);
    if (hieuUng) { var an = el('animate', { attributeName: 'width', from: 0, to: pw + 12, dur: '0.9s', fill: 'freeze', calcMode: 'spline', keySplines: '0.25 0.1 0.25 1', keyTimes: '0;1' }, cr); try { an.beginElement(); } catch (e) { } setTimeout(function () { cr.setAttribute('width', pw + 12); if (an.parentNode) an.remove(); }, 1000); }
    var g = el('g', { 'clip-path': 'url(#' + cid + ')' }, svg);
    // dải (bình quân ± độ lệch)
    if (c.dai) {
      var yd = (c.dai.truc === 'phai') ? yP : yT, up = [], dn = [];
      c.dai.tren.forEach(function (v, i) { if (v !== null) up.push(x(i).toFixed(1) + ',' + yd(v).toFixed(1)); });
      for (var i2 = c.dai.duoi.length - 1; i2 >= 0; i2--) if (c.dai.duoi[i2] !== null) dn.push(x(i2).toFixed(1) + ',' + yd(c.dai.duoi[i2]).toFixed(1));
      el('polygon', { points: up.concat(dn).join(' '), class: 'bdn-dai', fill: c.dai.mau || '#6366F1' }, g);
    }
    // cột
    var cotS = c.chuoi.filter(function (s) { return s.loai === 'cot' && !s.an; });
    var nhom = []; cotS.forEach(function (s) { var key = (s.truc || 'trai') + '|' + (s.chong || s.ten); if (nhom.indexOf(key) < 0) nhom.push(key); });
    var rongNhom = Math.min(bw * 0.72, nhom.length > 1 ? 18 * nhom.length : 34), rc = rongNhom / Math.max(1, nhom.length);
    var dinh = {};
    cotS.forEach(function (s) {
      var key = (s.truc || 'trai') + '|' + (s.chong || s.ten), gi = nhom.indexOf(key), yf = s.truc === 'phai' ? yP : yT;
      dinh[key] = dinh[key] || { duong: new Array(N).fill(0), am: new Array(N).fill(0), cuoi: [] };
      s.du_lieu.forEach(function (v, i) {
        if (v === null || isNaN(v)) return;
        var d = dinh[key], goc = v >= 0 ? d.duong[i] : d.am[i], ngon = goc + v;
        if (v >= 0) d.duong[i] = ngon; else d.am[i] = ngon;
        var x0 = x(i) - rongNhom / 2 + gi * rc + (nhom.length > 1 ? 1 : 0), w = rc - (nhom.length > 1 ? 2 : 0);
        var y1 = yf(Math.max(goc, ngon)), y2 = yf(Math.min(goc, ngon)), h = Math.max(0.6, y2 - y1);
        el('rect', { x: x0.toFixed(1), y: y1.toFixed(1), width: Math.max(1, w).toFixed(1), height: h.toFixed(1), fill: s.mau, rx: Math.min(2.5, w / 4), class: 'bdn-cot', 'data-i': i }, g);
      });
    });
    // vạch mốc
    (c.vach || []).forEach(function (v) {
      var yf = v.truc === 'phai' ? yP : yT, yy = yf(v.gia);
      el('line', { x1: L, x2: W - R, y1: yy, y2: yy, class: 'bdn-vach' }, svg);
      if (v.ten) { var t = el('text', { x: c.kieu === 'ma' ? W - R - 4 : L + 4, y: yy - 5, 'text-anchor': c.kieu === 'ma' ? 'end' : 'start', class: 'bdn-vach-t' }, svg); t.textContent = v.ten; }
    });
    // đường, vùng, điểm
    c.chuoi.forEach(function (s, si) {
      if (s.an || s.loai === 'cot') return;
      var yf = s.truc === 'phai' ? yP : yT;
      var xs = c.nhan.map(function (_, i) { return x(i); }), ys = s.du_lieu.map(function (v) { return v === null || isNaN(v) ? null : yf(v); });
      if (s.loai === 'diem') {
        s.du_lieu.forEach(function (v, i) {
          if (v === null) return; var cx = x(i), cy = yf(v), r = hep ? 4.5 : 5.5;
          el('path', { d: 'M' + cx.toFixed(1) + ',' + (cy - r).toFixed(1) + 'L' + (cx + r).toFixed(1) + ',' + (cy + r * 0.8).toFixed(1) + 'L' + (cx - r).toFixed(1) + ',' + (cy + r * 0.8).toFixed(1) + 'Z', fill: s.mau, class: 'bdn-diem' }, g);
        });
        return;
      }
      doanLien(xs, ys).forEach(function (p) {
        var d = duongMuot(p);
        if (s.loai === 'vung' && p.length > 1) {
          var gid = self.id + 'g' + si, lg = el('linearGradient', { id: gid, x1: 0, x2: 0, y1: 0, y2: 1 }, defs);
          el('stop', { offset: '0%', 'stop-color': s.mau, 'stop-opacity': 0.28 }, lg); el('stop', { offset: '100%', 'stop-color': s.mau, 'stop-opacity': 0.02 }, lg);
          el('path', { d: d + 'L' + p[p.length - 1][0].toFixed(1) + ',' + (T + ph) + 'L' + p[0][0].toFixed(1) + ',' + (T + ph) + 'Z', fill: 'url(#' + gid + ')' }, g);
        }
        el('path', { d: d, fill: 'none', stroke: s.mau, 'stroke-width': s.day || 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-dasharray': s.net === 'dut' ? '5 4' : null, class: 'bdn-duong' }, g);
        if (c.kieu !== 'ngay' && p.length <= 16) p.forEach(function (q) { el('circle', { cx: q[0].toFixed(1), cy: q[1].toFixed(1), r: 2.6, fill: s.mau, class: 'bdn-cham' }, g); });
      });
      // nhãn trực tiếp ở điểm cuối
      if (s.nhan_cuoi) {
        for (var j = s.du_lieu.length - 1; j >= 0; j--) if (s.du_lieu[j] !== null) break;
        if (j >= 0) { var t = el('text', { x: Math.min(x(j) + 6, W - R - 2), y: yf(s.du_lieu[j]) - 8, 'text-anchor': x(j) > W - R - 40 ? 'end' : 'start', class: 'bdn-nhan', fill: s.mau }, svg); t.textContent = vn(s.du_lieu[j], s.le || 0) + (s.hau_to || ''); }
      }
    });
    // lớp bắt chuột
    var tro = el('line', { x1: 0, x2: 0, y1: T, y2: T + ph, class: 'bdn-tro', visibility: 'hidden' }, svg);
    var nen = el('rect', { x: L, y: 0, width: pw, height: H, fill: 'transparent', class: 'bdn-bat' }, svg);
    function chiSo(ev) {
      var r = svg.getBoundingClientRect(), px = (ev.clientX - r.left) * (W / r.width);
      var i = c.kieu === 'ngay' ? Math.round((px - L) / bw) : Math.floor((px - L) / bw);
      return Math.max(0, Math.min(N - 1, i));
    }
    function hien(ev) {
      var i = chiSo(ev); tro.setAttribute('x1', x(i)); tro.setAttribute('x2', x(i)); tro.setAttribute('visibility', 'visible');
      [].forEach.call(svg.querySelectorAll('.bdn-cot'), function (b) { b.classList.toggle('mo', +b.getAttribute('data-i') !== i); });
      var h = '<b>' + (c.tieu_de_tip ? c.tieu_de_tip[i] : c.nhan[i]) + '</b>', tong = 0, coTong = false;
      c.chuoi.forEach(function (s) {
        if (s.an || s.khong_tip) return; var v = s.du_lieu[i];
        if (s.loai === 'cot' && s.chong && v !== null) { tong += v; coTong = true; }
        h += '<div><i style="background:' + s.mau + '"></i><span>' + s.ten + '</span><em>' + vn(v, s.le || 0) + (v === null ? '' : (s.hau_to || '')) + '</em></div>';
      });
      if (c.dai && c.dai.ten_tip) h += '<div class="bdn-tip-phu"><span>' + c.dai.ten_tip + '</span><em>' + vn(c.dai.giua[i], c.dai.le || 2) + '</em></div>';
      if (coTong && c.ten_tong) h += '<div class="bdn-tip-tong"><span>' + c.ten_tong + '</span><em>' + vn(tong, c.le_tong || 0) + (c.hau_to_tong || '') + '</em></div>';
      if (c.ghi_tip && c.ghi_tip[i]) h += '<p>' + c.ghi_tip[i] + '</p>';
      self.tip.innerHTML = h; self.tip.style.display = 'block';
      var r = svg.getBoundingClientRect(), sx = r.width / W, tw = self.tip.offsetWidth, px = x(i) * sx;
      var left = px + 14 + tw > r.width ? px - 14 - tw : px + 14;
      self.tip.style.left = Math.max(0, left) + 'px'; self.tip.style.top = (T * sx + 4) + 'px';
    }
    function tat() { tro.setAttribute('visibility', 'hidden'); self.tip.style.display = 'none'; [].forEach.call(svg.querySelectorAll('.bdn-cot.mo'), function (b) { b.classList.remove('mo'); }); }
    nen.addEventListener('pointermove', hien); nen.addEventListener('pointerdown', hien); nen.addEventListener('pointerleave', tat);
  };

  function khoiDong() {
    [].forEach.call(document.querySelectorAll('[data-bdn]'), function (b) {
      if (b.__bdn) return;
      if (!b.offsetParent && !b.closest('[hidden]')) return;
      if (b.closest('[hidden]')) return; // vẽ khi tab mở
      b.__bdn = new Bieu(b);
    });
  }

  // ---- thanh tab trang ngành ----
  function tab() {
    var thanh = document.querySelector('.nt-tabs'); if (!thanh) return;
    var nut = [].slice.call(thanh.querySelectorAll('[role="tab"]'));
    function mo(id, cuon) {
      var co = nut.some(function (n) { return n.getAttribute('data-tab') === id; }); if (!co) id = nut[0].getAttribute('data-tab');
      nut.forEach(function (n) {
        var on = n.getAttribute('data-tab') === id; n.setAttribute('aria-selected', on); n.tabIndex = on ? 0 : -1;
        var p = document.getElementById('tab-' + n.getAttribute('data-tab')); if (p) p.hidden = !on;
      });
      khoiDong();
      var dang = thanh.querySelector('[aria-selected="true"]'); if (dang && dang.scrollIntoView && thanh.scrollWidth > thanh.clientWidth) thanh.scrollLeft = dang.offsetLeft - 16;
      if (cuon) { var top = thanh.getBoundingClientRect().top + scrollY - 70; if (scrollY > top) scrollTo({ top: top, behavior: 'smooth' }); }
    }
    nut.forEach(function (n, k) {
      n.addEventListener('click', function () { var id = n.getAttribute('data-tab'); history.replaceState(null, '', '#' + id); mo(id, true); });
      n.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
        var m = nut[(k + d + nut.length) % nut.length]; m.focus(); m.click();
      });
    });
    // link nội trang (#so-sanh, #dinh-gia...) bấm ở chỗ khác cũng mở tab
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
      var id = a.getAttribute('href').slice(1);
      if (nut.some(function (n) { return n.getAttribute('data-tab') === id; })) { e.preventDefault(); history.replaceState(null, '', '#' + id); mo(id, true); }
    });
    addEventListener('hashchange', function () { mo(location.hash.slice(1), true); });
    mo(location.hash.slice(1), false);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { tab(); khoiDong(); }); else { tab(); khoiDong(); }
})();
