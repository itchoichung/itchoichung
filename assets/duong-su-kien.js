/* Đường chỉ số có sự kiện (dac-ta/duong-chi-so.md). build/duong_su_kien.py chép sang assets/duong-su-kien.js. Không thư viện ngoài.
   ITCC_DSK.gan(phần tử, cấu hình) hoặc <div class="dsk" data-dsk><script type="application/json">{cấu hình}</script></div>
   cấu hình: nhom [{ten, ids[]}], cs {id: {ten, dv, so_le, ky, p [[ms, số]], bac, moc [số, chữ], ngat (cộng dồn, ngắt mỗi năm), nguon, link, ghi_chu, them,
     nghia [-1|0|1, chữ, mức đổi], vi, sk [[ISO, tên ngắn, mô tả, link, mức]]}}, chon, hash (tiền tố link sâu), kem {id: id nên so cùng} */
(function () {
  var N = 864e5, GIAM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function so(v, le) { return (v < 0 ? '−' : '') + Math.abs(v).toLocaleString('vi-VN', { minimumFractionDigits: le, maximumFractionDigits: le }); }
  function hai(n) { return ('0' + n).slice(-2); }
  function iso(s) { var a = s.split('-'); return new Date(+a[0], a[1] - 1, +a[2]).getTime(); }
  function ngay(t) { var d = new Date(t); return hai(d.getDate()) + '/' + hai(d.getMonth() + 1) + '/' + d.getFullYear(); }
  function ky(c, t) { var d = new Date(t); return c.ky === 'tháng' ? 'T' + (d.getMonth() + 1) + '/' + d.getFullYear() : c.ky === 'quý' ? 'Quý ' + Math.ceil((d.getMonth() + 1) / 3) + '/' + d.getFullYear() : ngay(t); }
  function dv(c) { return c.dv.charAt(0) === '%' ? c.dv : ' ' + c.dv; }
  function dvGon(c) { return c.dv.charAt(0) === '%' ? '%' : c.dv === 'đ' ? ' đ' : ''; }
  function doi(c, a, b) {
    var d = b - a; if (Math.abs(d) < Math.pow(10, -c.so_le) / 2) return 'không đổi';
    var s = (d > 0 ? '+' : '−') + so(Math.abs(d), c.so_le) + (c.dv.charAt(0) === '%' ? ' điểm %' : c.dv === 'đ' ? ' đ' : '');
    return s + (c.dv.charAt(0) !== '%' && a > 0 && c.dv !== 'điểm' && Math.abs(d / a) >= .0005 ? ' (' + (d > 0 ? '+' : '−') + so(Math.abs(d / a * 100), 1) + '%)' : '');
  }
  function dep(x) { var e = Math.pow(10, Math.floor(Math.log(x) / Math.LN10)); return [1, 2, 2.5, 5, 10].filter(function (b) { return b * e >= x - 1e-12; })[0] * e; }
  var KH = [['6T', .5, '6 tháng'], ['1N', 1, '1 năm'], ['3N', 3, '3 năm'], ['Tất cả', 99, 'Toàn bộ lịch sử']];
  var CANVAS = document.createElement('canvas').getContext('2d');

  function Duong(el, cfg) {
    this.el = el; this.c = cfg; this.kh = 99; this.vs = '';
    var self = this, ids = this.ids = []; cfg.nhom.forEach(function (n) { n.ids = n.ids.filter(function (i) { return cfg.cs[i] && cfg.cs[i].p.length > 2; }); ids.push.apply(ids, n.ids); });
    cfg.nhom = cfg.nhom.filter(function (n) { return n.ids.length; });
    el.classList.add('dsk');
    el.innerHTML = '<div class="dsk-chon"><button type="button" data-b="-1" aria-label="Chỉ số trước">‹</button><select aria-label="Chọn chỉ số">' + cfg.nhom.map(function (n) { return '<optgroup label="' + esc(n.ten) + '">' + n.ids.map(function (i) { return '<option value="' + i + '">' + esc(cfg.cs[i].ten) + '</option>'; }).join('') + '</optgroup>'; }).join('') + '</select><button type="button" data-b="1" aria-label="Chỉ số sau">›</button></div>' +
      '<div class="dsk-hai"><nav class="dsk-ds" aria-label="Chọn chỉ số">' + cfg.nhom.map(function (n) {
        return '<h3>' + esc(n.ten) + '</h3>' + n.ids.map(function (i) { var c = cfg.cs[i], q = c.p[c.p.length - 1][1], g = c.nghia;
          return '<button type="button" data-id="' + i + '" aria-pressed="false"><span>' + esc(c.ten) + '</span><b>' + so(q, c.so_le) + (c.dv.charAt(0) === '%' ? '%' : '') + '</b>' + (g ? '<span class="dsk-lt"><i class="' + (g[0] > 0 ? 'dsk-tot' : g[0] < 0 ? 'dsk-xau' : '') + '">' + g[1] + '</i>' + esc(g[2]) + '</span>' : '') + '</button>'; }).join('');
      }).join('') + '</nav><div class="dsk-c"><div class="dsk-dau"><div class="dsk-t" aria-live="polite"></div><div class="dsk-dk"><div class="dsk-kh" role="group" aria-label="Khoảng thời gian"></div>' + (ids.length > 1 ? '<label class="dsk-vs">So với<select></select></label>' : '') + '</div></div>' +
      '<p class="dsk-cau"></p><div class="dsk-ve" tabindex="0" role="group"><div class="dsk-tip" role="status"></div></div><div class="dsk-duoi"></div></div></div>';
    this.q = function (s) { return el.querySelector(s); };
    this.ve = this.q('.dsk-ve'); this.tip = this.q('.dsk-tip'); this.sel = this.q('.dsk-chon select'); this.svs = this.q('.dsk-vs select');
    this.q('.dsk-ds').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) self.chon(b.dataset.id, true); });
    this.sel.addEventListener('change', function () { self.chon(self.sel.value, true); });
    this.q('.dsk-chon').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) self.chon(ids[(ids.indexOf(self.id) + +b.dataset.b + ids.length) % ids.length], true); });
    this.q('.dsk-kh').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { self.kh = +b.dataset.n; self.dung(true); } });
    if (this.svs) this.svs.addEventListener('change', function () { self.vs = self.svs.value; self.dung(false); });
    this.ve.addEventListener('pointermove', function (e) { self.re(e); });
    this.ve.addEventListener('pointerdown', function (e) { self.re(e); });
    this.ve.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') self.tat(); });
    this.ve.addEventListener('blur', function () { self.tat(); });
    this.ve.addEventListener('keydown', function (e) {
      var d = { ArrowRight: 1, ArrowLeft: -1 }[e.key], n = self.pts && self.pts.length; if (e.key === 'Escape') return self.tat();
      if (!d || !n) return; e.preventDefault(); self.i = self.i == null ? (d > 0 ? 0 : n - 1) : Math.max(0, Math.min(n - 1, self.i + d)); self.soi(self.i);
    });
    var ro = 0; if ('ResizeObserver' in window) new ResizeObserver(function (en) { var w = Math.round(en[0].contentRect.width); if (w && Math.abs(w - ro) > 1) { ro = w; self.bieu(false); } }).observe(this.ve);
    var h = cfg.hash && location.hash.slice(1), dau = h && h.indexOf(cfg.hash) === 0 && ids.indexOf(h.slice(cfg.hash.length)) >= 0 ? h.slice(cfg.hash.length) : null;
    this.chon(dau || (ids.indexOf(cfg.chon) >= 0 ? cfg.chon : ids[0]));
    if (dau) { var cuon = function () { (el.closest('.nt-o') || el).scrollIntoView({ block: 'start' }); }; cuon(); setTimeout(cuon, 600); }
    if (cfg.hash) window.addEventListener('hashchange', function () { var x = location.hash.slice(1); if (x.indexOf(cfg.hash) === 0 && ids.indexOf(x.slice(cfg.hash.length)) >= 0) { self.chon(x.slice(cfg.hash.length)); (el.closest('.nt-o') || el).scrollIntoView({ block: 'start', behavior: GIAM ? 'auto' : 'smooth' }); } });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { self.bieu(false); });
  }
  Duong.prototype.chon = function (id, tay) {
    var self = this, C = this.c; if (id === this.id) return; this.id = id; if (this.vs === id) this.vs = '';
    this.el.querySelectorAll('.dsk-ds button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.id === id); }); this.sel.value = id;
    if (this.svs) { var k = (C.kem || {})[id]; this.svs.innerHTML = '<option value="">không so</option>' + (k && C.cs[k] ? '<optgroup label="Nên xem cùng"><option value="' + k + '">' + esc(C.cs[k].ten) + '</option></optgroup>' : '') + '<optgroup label="Chỉ số khác">' + this.ids.filter(function (i) { return i !== id && i !== k; }).map(function (i) { return '<option value="' + i + '">' + esc(C.cs[i].ten) + '</option>'; }).join('') + '</optgroup>'; this.svs.value = this.vs; }
    if (tay && C.hash && history.replaceState) history.replaceState(null, '', '#' + C.hash + id);
    self.dung(true);
  };
  Duong.prototype.dung = function (hu) {   // phần chữ quanh biểu đồ
    var c = this.c.cs[this.id], P = c.p, cuoi = P[P.length - 1], tr = P[P.length - 2], nam = (cuoi[0] - P[0][0]) / N / 365, self = this;
    var ds = KH.filter(function (k) { return k[1] === 99 || (k[1] < nam * .9 && P.filter(function (p) { return p[0] >= cuoi[0] - k[1] * 365 * N; }).length > (c.bac ? 1 : 4)); });
    if (!ds.some(function (k) { return k[1] === self.kh; })) this.kh = 99;
    this.q('.dsk-kh').innerHTML = ds.map(function (k) { var t = k[1] === 99 ? 'Từ ' + new Date(P[0][0] + 5 * N).getFullYear() : k[0]; return '<button type="button" data-n="' + k[1] + '" title="' + k[2] + '" aria-pressed="' + (k[1] === self.kh) + '">' + t + '</button>'; }).join('');
    var t1 = this.t1 = Math.max(cuoi[0], c.bac ? Date.now() : 0, this.vs ? this.c.cs[this.vs].p.slice(-1)[0][0] : 0), t0 = this.t0 = this.kh === 99 ? (c.ngat ? new Date(new Date(P[0][0]).getFullYear(), 0, 1).getTime() : P[0][0]) : t1 - this.kh * 365 * N, pt = this.pts = P.filter(function (p) { return p[0] >= t0; });
    if (c.bac && (!pt.length || pt[0][0] > t0)) { var g = P.filter(function (p) { return p[0] < t0; }).pop(); if (g) pt.unshift([t0, g[1]]); }
    this.q('.dsk-t').innerHTML = '<h3>' + esc(c.ten) + '</h3><div class="dsk-so"><b>' + so(cuoi[1], c.so_le) + dv(c) + '</b><span>' + (c.bac ? 'giữ từ ' + ngay(cuoi[0]) + ', trước đó ' + so(tr[1], c.so_le) + dvGon(c) : (cuoi[0] - tr[0] > 0 ? doi(c, tr[1], cuoi[1]) + ' so với ' + (c.ky === 'tháng' || c.ky === 'quý' ? ky(c, tr[0]) : ngay(tr[0]).slice(0, 5)) : '') + ' · ' + ky(c, cuoi[0])) + '</span></div>';
    // một câu tính từ số liệu: đang ở đâu trong khoảng đang xem
    var cao = pt.reduce(function (a, b) { return b[1] > a[1] ? b : a; }), thap = pt.reduce(function (a, b) { return b[1] < a[1] ? b : a; }), cau; this.cao = cao; this.thap = thap;
    var tu = 'từ ' + hai(new Date(pt[0][0]).getMonth() + 1) + '/' + new Date(pt[0][0]).getFullYear();
    if (c.ngat) { var nt = P.filter(function (p) { return new Date(p[0]).getFullYear() < new Date(cuoi[0]).getFullYear(); }).pop(), ck = P.reduce(function (a, b) { return Math.abs(b[0] - (cuoi[0] - 365 * N)) < Math.abs(a[0] - (cuoi[0] - 365 * N)) ? b : a; }); cau = 'Cộng dồn từ đầu năm, mỗi năm bắt đầu lại từ 0.' + (nt ? ' Cả năm ' + new Date(nt[0]).getFullYear() + ' tăng <b>' + so(nt[1], c.so_le) + '%</b>; năm nay tới ' + ngay(cuoi[0]) + ' tăng <b>' + so(cuoi[1], c.so_le) + '%</b>.' : ''); }
    else if (cao[1] === thap[1]) cau = 'Không đổi trong khoảng đang xem.';
    else {
      var tg = 0, duoi = 0; pt.forEach(function (p, i) { var w = (i + 1 < pt.length ? pt[i + 1][0] : t1) - p[0]; tg += w; if (p[1] < cuoi[1]) duoi += w; }); var pc = Math.round(duoi / (tg || 1) * 100);
      cau = 'Tính ' + tu + ', mức hiện tại ' + (cuoi[1] === cao[1] ? 'là <b>cao nhất</b>' : cuoi[1] === thap[1] ? 'là <b>thấp nhất</b>' : 'cao hơn <b>' + (pc > 99 ? 'hơn 99' : pc) + '%</b> thời gian (' + (pc >= 80 ? 'vùng cao' : pc >= 60 ? 'nửa trên' : pc > 40 ? 'khoảng giữa' : pc > 20 ? 'nửa dưới' : 'vùng thấp') + ')') + '. Cao nhất <b>' + so(cao[1], c.so_le) + '</b> (' + ky(c, cao[0]) + '), thấp nhất <b>' + so(thap[1], c.so_le) + '</b> (' + ky(c, thap[0]) + ').';
    }
    this.q('.dsk-cau').innerHTML = (c.vi ? '<b>Vì sao đáng xem:</b> ' + esc(c.vi) + '. ' : '') + cau;
    this.ve.setAttribute('aria-label', 'Biểu đồ ' + c.ten + ' ' + tu + '. Phím mũi tên trái, phải để đọc từng điểm.');
    // sự kiện trong khoảng, đánh số theo thời gian
    var theoKy = c.ky === 'tháng' && new Date(P[0][0]).getDate() < 3 || c.ky === 'quý';
    var kc = P.slice(1).map(function (p, i) { return p[0] - P[i][0]; }).sort(function (a, b) { return a - b; })[P.length >> 1] / N || 7;   // khoảng cách thường gặp giữa hai kỳ
    this.sk = (c.sk || []).map(function (s) {
      var t = iso(s[0]), p = c.bac || theoKy ? P.filter(function (x) { return x[0] <= t + N / 2; }).pop() : P.reduce(function (a, b) { return Math.abs(b[0] - t) < Math.abs(a[0] - t) ? b : a; });
      if (!p || (!c.bac && Math.abs(p[0] - t) > (c.ky === 'quý' ? 93 : c.ky === 'tháng' ? 46 : Math.max(12, kc * 1.2)) * N)) return null; return { t: t, x: c.bac ? t : p[0], v: p[1], s: s, i: P.indexOf(p) };
    }).filter(function (s) { return s && s.x >= t0 - N && s.x <= t1; }).sort(function (a, b) { return a.t - b.t; });
    var hangNgay = (c.ky === 'ngày' || c.ky === 'phiên') && kc < 10;
    var li = this.sk.map(function (s, n) {
      var sau = ''; if (hangNgay) { var a = P[Math.max(0, s.i - 1)], b = P.filter(function (p) { return p[0] >= s.t + 30 * N; })[0]; if (b && b[0] - s.t < 45 * N) sau = '30 ngày sau: ' + doi(c, a[1], b[1]); }
      var web = s.s[3] ? s.s[3].replace(/^https?:\/\/(www\.)?/, '').split('/')[0] : '';
      return '<li data-n="' + n + '"><button type="button" aria-label="Xem sự kiện ' + (n + 1) + ' trên biểu đồ">' + (n + 1) + '</button><div><b>' + esc(s.s[1]) + '</b> <time>' + (theoKy && /-15$/.test(s.s[0]) ? ky(c, s.x) : ngay(s.t)) + '</time><p>' + esc(s.s[2]) + '</p><small>' + (sau ? sau + ' · ' : '') + (web ? '<a href="' + esc(s.s[3]) + '" target="_blank" rel="noopener">' + esc(web) + '</a>' : '') + '</small></div></li>';
    }).join('');
    this.q('.dsk-duoi').innerHTML = (li ? '<h4>Chuyện gì đã xảy ra? <span>' + this.sk.length + ' sự kiện trong khoảng đang xem</span></h4><ol class="dsk-skd">' + li + '</ol>' : '') +
      '<p class="dsk-cu">' + [c.them, c.ghi_chu && esc(c.ghi_chu), li && 'Sự kiện là việc diễn ra cùng thời điểm, không phải nguyên nhân duy nhất.', c.nguon && 'Nguồn số liệu: ' + (c.link ? '<a href="' + esc(c.link) + '" target="_blank" rel="noopener">' + esc(c.nguon) + '</a>' : esc(c.nguon)) + '.'].filter(Boolean).join(' ') + '</p>' +
      '<details class="dsk-bang"><summary>Bảng số</summary><div tabindex="0"></div></details>';
    this.q('.dsk-bang').addEventListener('toggle', function () { this.lastChild.innerHTML = '<table><thead><tr><th>Kỳ</th><th>' + esc(c.ten) + ' (' + esc(c.dv) + ')</th></tr></thead><tbody>' + pt.slice().reverse().map(function (p) { return '<tr><th>' + ky(c, p[0]) + '</th><td>' + so(p[1], c.so_le) + '</td></tr>'; }).join('') + '</tbody></table>'; }, { once: true });
    var ol = this.q('.dsk-skd'); if (ol) { ['pointerover', 'focusin', 'click'].forEach(function (l) { ol.addEventListener(l, function (e) { var x = e.target.closest('li'); if (x) { self.sang(+x.dataset.n); if (l === 'click' && e.target.tagName === 'BUTTON') self.ve.scrollIntoView({ block: 'nearest', behavior: GIAM ? 'auto' : 'smooth' }); } }); }); ol.addEventListener('pointerleave', function () { self.sang(-1); }); }
    this.bieu(hu);
  };
  Duong.prototype.sang = function (n) { this.el.querySelectorAll('.dsk-sk,.dsk-skd li').forEach(function (e) { e.classList.toggle('sang', +e.getAttribute('data-n') === n); }); };
  function duongVe(c, p, X, Y, x1, y0) {   // -> [đường, nền]
    var d = [], nen = '';
    if (c.bac) { var s = ''; p.forEach(function (q, i) { s += i ? 'H' + X(q[0]).toFixed(1) + 'V' + Y(q[1]).toFixed(1) : 'M' + X(q[0]).toFixed(1) + ' ' + Y(q[1]).toFixed(1); }); d = [s + 'H' + x1.toFixed(1)]; nen = d[0] + 'V' + y0 + 'H' + X(p[0][0]).toFixed(1) + 'Z'; }
    else {
      var k = [], cu = null; p.forEach(function (q) { var y = c.ngat ? new Date(q[0]).getFullYear() : 0; if (cu !== y) { cu = y; var dn = new Date(y, 0, 1).getTime(); k.push(c.ngat && X(dn) >= 0 ? [[dn, 0]] : []); } k[k.length - 1].push(q); });
      d = k.map(function (z) { return 'M' + z.map(function (q) { return X(q[0]).toFixed(1) + ' ' + Y(q[1]).toFixed(1); }).join('L'); });
      nen = k.map(function (z, i) { return d[i] + 'V' + y0 + 'H' + X(z[0][0]).toFixed(1) + 'Z'; }).join('');
    }
    return [d.join(''), nen];
  }
  function thang(lo, hi, n) { if (hi === lo) hi = lo + 1; var b = dep((hi - lo) / n), a = Math.floor(lo / b + 1e-9) * b, z = Math.ceil(hi / b - 1e-9) * b, o = []; for (var v = a; v <= z + b / 2; v += b) o.push(v); return o; }
  function le(b) { return [0, 1, 2, 3].filter(function (n) { var z = b * Math.pow(10, n); return Math.abs(z - Math.round(z)) < 1e-6; })[0] || 0; }
  Duong.prototype.bieu = function (hu) {
    var W = this.ve.clientWidth, self = this, c = this.c.cs[this.id], pt = this.pts; if (!W || !pt || pt.length < 1) return; this.tat();
    var hep = W < 560, H = hep ? 320 : 420, c2 = this.vs && this.c.cs[this.vs], H2 = c2 ? 150 : 0, L = 6, R = 0, T = 14, B = 26, t0 = this.t0, t1 = this.t1, x1, day = H - B;
    CANVAS.font = '600 13px ' + (getComputedStyle(this.ve).fontFamily || 'sans-serif');
    R = Math.max(hep ? 50 : 62, CANVAS.measureText(so(c.p.slice(-1)[0][1], c.so_le)).width + 18, c2 ? CANVAS.measureText(so(c2.p.slice(-1)[0][1], c2.so_le)).width + 18 : 0); x1 = W - R;   // lề phải đủ chỗ cho số cuối
    var X = this.X = function (t) { return L + (t - t0) / ((t1 - t0) || 1) * (x1 - L); };
    var v = pt.map(function (p) { return p[1]; }), lo = Math.min.apply(null, v), hi = Math.max.apply(null, v); if (c.moc) { lo = Math.min(lo, c.moc[0]); hi = Math.max(hi, c.moc[0]); } if (c.ngat) lo = Math.min(0, lo);
    var bien = hi - lo || 1, nhieu = this.sk.length > 1, dY = thang(lo - bien * (c.ngat ? 0 : nhieu ? .12 : .04), hi + bien * (nhieu ? .14 : .1), 5); if (lo >= 0) dY = dY.filter(function (x) { return x >= 0; });
    var ya = dY[0], yb = dY[dY.length - 1], Y = this.Y = function (z) { return T + (yb - z) / (yb - ya) * (day - T); }, g = [], b1 = le(dY[1] - dY[0]);
    dY.forEach(function (z) { g.push('<line class="dsk-ke" x1="' + L + '" x2="' + x1 + '" y1="' + Y(z).toFixed(1) + '" y2="' + Y(z).toFixed(1) + '"/>'); });
    // trục ngang: đầu năm hoặc đầu tháng
    var ngayDai = (t1 - t0) / N, buoc = ngayDai > 1000 ? 12 : ngayDai > 500 ? (hep ? 6 : 3) : ngayDai > 250 ? (hep ? 3 : 2) : (hep ? 2 : 1), D = new Date(t0), nhan = [];
    D = new Date(D.getFullYear(), 0, 1); while (D.getTime() <= t1) { if (D.getTime() >= t0 - 20 * N) nhan.push(new Date(Math.max(D.getTime(), t0))); D = new Date(D.getFullYear(), D.getMonth() + buoc, 1); }
    var truoc = -99; nhan.forEach(function (d, i) { var x = X(d.getTime()), s = buoc === 12 ? '' + d.getFullYear() : hai(d.getMonth() + 1) + '/' + ('' + d.getFullYear()).slice(2); if (x - truoc < 40 || x > x1 - 22) return; truoc = x; if (x > L + 2) g.push('<line class="dsk-ke" x1="' + x.toFixed(1) + '" x2="' + x.toFixed(1) + '" y1="' + T + '" y2="' + (day + H2) + '"/>'); g.push('<text x="' + (x + (x > L + 2 ? 4 : 0)).toFixed(1) + '" y="' + (H + H2 - 8) + '">' + s + '</text>'); });
    var dd = duongVe(c, pt, X, Y, X(t1), c.ngat ? Y(0) : day), cuoi = pt[pt.length - 1], yc = Y(cuoi[1]);
    g.push('<path class="dsk-nen" d="' + dd[1] + '"/>');
    if (c.moc) g.push('<line class="dsk-moc" x1="' + L + '" x2="' + x1 + '" y1="' + Y(c.moc[0]).toFixed(1) + '" y2="' + Y(c.moc[0]).toFixed(1) + '"/>');
    g.push('<path class="dsk-d' + (hu && !GIAM ? ' dsk-chay' : '') + '" pathLength="1" d="' + dd[0] + '"/>');
    dY.forEach(function (z) { if (Math.abs(Y(z) - yc) > 13) g.push('<text x="' + (W - 2) + '" y="' + (Y(z) + 4).toFixed(1) + '" text-anchor="end">' + so(z, b1) + '</text>'); });
    g.push('<circle class="dsk-cham" cx="' + X(c.bac ? t1 : cuoi[0]).toFixed(1) + '" cy="' + yc.toFixed(1) + '" r="4.5"/><text class="dsk-cuoi" x="' + (W - 2) + '" y="' + (yc + 4.5).toFixed(1) + '" text-anchor="end">' + so(cuoi[1], c.so_le) + '</text>');
    // ---- đặt nhãn: né đường, né nhau ----
    CANVAS.font = '600 12px ' + (getComputedStyle(this.ve).fontFamily || 'sans-serif');
    var hop = [], dayX = [], i; function rong(s) { return CANVAS.measureText(s).width + 6; }
    function yTai(x) { return dayX[Math.max(0, Math.min(dayX.length - 1, Math.round(x)))]; }
    (function () { // khoảng cao thấp của đường tại từng điểm ảnh ngang
      for (i = 0; i <= W; i++) dayX[i] = null; function gh(x, y) { x = Math.round(x); if (x < 0 || x > W) return; var a = dayX[x]; dayX[x] = a ? [Math.min(a[0], y), Math.max(a[1], y)] : [y, y]; }
      for (var k = 0; k < pt.length; k++) { var a = [X(pt[k][0]), Y(pt[k][1])], b = pt[k + 1] ? [X(pt[k + 1][0]), Y(pt[k + 1][1])] : c.bac ? [X(t1), a[1]] : a, n = Math.max(1, Math.ceil(b[0] - a[0])); for (var j = 0; j <= n; j++) gh(a[0] + (b[0] - a[0]) * j / n, c.bac ? a[1] : a[1] + (b[1] - a[1]) * j / n); if (c.bac) { gh(b[0], a[1]); gh(b[0], b[1]); } }
    })();
    function chamDuong(q) { for (var x = Math.floor(q[0]); x <= q[2]; x++) { var a = yTai(x); if (a && a[1] > q[1] - 3 && a[0] < q[3] + 3) return true; } return false; }
    function cham(q, r) { return r.some(function (z) { return q[0] < z[2] && q[2] > z[0] && q[1] < z[3] && q[3] > z[1]; }); }
    if (c.moc) { var qm = [L, Y(c.moc[0]) - 16, L + rong(c.moc[1]), Y(c.moc[0]) - 2]; if (chamDuong(qm)) qm = [L, Y(c.moc[0]) + 2, qm[2], Y(c.moc[0]) + 16]; hop.push(qm); g.push('<text x="' + L + '" y="' + (qm[3] - 3) + '">' + c.moc[1] + '</text>'); }
    // chấm đánh số nằm trên đường; hai chấm sát nhau thì đẩy một chấm ra, có vạch nối
    var sk = this.sk, r = 9, dau = []; sk.forEach(function (s) {
      s.px = Math.max(L + r, Math.min(x1 - r - 3, X(s.x))); s.py = Y(s.v); s.cy = s.py; for (var k = 0, u = [0, -20, 20, -40, 40, -60, 60]; k < u.length; k++) { var y = s.py + u[k], q = [s.px - r, y - r, s.px + r, y + r]; if (y > T + r - 4 && y < day - r && !cham(q, dau)) { s.cy = y; break; } } dau.push([s.px - r - 1, s.cy - r - 1, s.px + r + 1, s.cy + r + 1]);
    });
    hop = hop.concat(dau); hop.push([x1 - 6, yc - 9, W, yc + 9]);
    // cao nhất, thấp nhất
    var cn = c.bac || c.ngat || pt.length < 6 ? [] : [[this.cao, 'Cao nhất ', -1], [this.thap, 'Thấp nhất ', 1]];
    cn.forEach(function (m) {
      var x = X(m[0][0]), y = Y(m[0][1]), s = m[1] + so(m[0][1], c.so_le), w = rong(s), o = null; if (m[0] === cuoi) return;
      [0, 14, 26].some(function (d) { return [-w / 2, -w - 12, 12].some(function (dx) { var a = Math.max(L, Math.min(x1 - w, x + dx)), b = m[2] < 0 ? y - 22 - d : y + 8 + d, q = [a, b, a + w, b + 14]; if (b < 0 || b + 14 > day || cham(q, hop) || chamDuong(q)) return false; o = q; return true; }); });
      if (o) { hop.push(o); g.push('<text class="dsk-ct" x="' + (o[0] + 3).toFixed(1) + '" y="' + (o[3] - 3).toFixed(1) + '">' + s + '</text>'); }
    });
    // chữ của sự kiện: ưu tiên mức 1, rồi mới hơn
    var con = hep ? 4 : 99, kheo = []; sk.map(function (s, n) { return [s, n]; }).sort(function (a, b) { return (a[0].s[4] || 2) - (b[0].s[4] || 2) || b[0].t - a[0].t; }).forEach(function (z) {
      var s = z[0], ten = s.s[1], w = rong(ten), tot = null; if (con <= 0) return;
      for (var k = 0, u = [8, 22, 38, 56, 76, 98, 122, 148]; k < u.length && !tot; k++) for (var h = 0, U = s.py < (T + day) / 2 ? [-1, 1] : [1, -1]; h < 2 && !tot; h++) for (var m = 0, dx = [-w / 2, -8, 8 - w]; m < 3 && !tot; m++) {
        var a = Math.max(L, Math.min(x1 - 8 - w, s.px + dx[m])), b = U[h] < 0 ? s.cy - r - u[k] - 14 : s.cy + r + u[k], q = [a, b, a + w, b + 15]; if (b < 0 || b + 15 > day - 2 || s.px < a - 2 || s.px > a + w + 2) continue;
        var day2 = [s.px - 1, Math.min(s.cy, b + 15), s.px + 1, Math.max(s.cy, b)], khac = hop.filter(function (e) { return e !== dau[z[1]]; });
        if (cham([a - 3, b - 1, a + w + 3, b + 16], hop) || chamDuong(q) || cham(day2, khac) || cham(q, kheo)) continue; tot = q; s.day = day2; s.h = U[h];
      }
      if (tot) { s.q = tot; hop.push(tot); kheo.push(s.day); con--; } else s.q = null;
    });
    sk.forEach(function (s, n) { var t = '<g class="dsk-sk' + (hu && !GIAM ? ' dsk-hien' : '') + '" data-n="' + n + '">'; if (s.cy !== s.py) t += '<line x1="' + s.px.toFixed(1) + '" x2="' + s.px.toFixed(1) + '" y1="' + s.py.toFixed(1) + '" y2="' + s.cy.toFixed(1) + '"/>'; if (s.q) t += '<line x1="' + s.px.toFixed(1) + '" x2="' + s.px.toFixed(1) + '" y1="' + s.cy.toFixed(1) + '" y2="' + (s.h < 0 ? s.q[3] : s.q[1]).toFixed(1) + '"/><text class="t" x="' + (s.q[0] + 3).toFixed(1) + '" y="' + (s.q[1] + 12).toFixed(1) + '">' + esc(s.s[1]) + '</text>'; g.push(t + '<circle cx="' + s.px.toFixed(1) + '" cy="' + s.cy.toFixed(1) + '" r="' + r + '"/><text class="n" x="' + s.px.toFixed(1) + '" y="' + (s.cy + 4.2).toFixed(1) + '" text-anchor="middle">' + (n + 1) + '</text></g>'); });
    // chỉ số so cùng: khung riêng bên dưới, chung trục thời gian, thang riêng
    this.p2 = null; if (c2) {
      var p2 = c2.p.filter(function (p) { return p[0] >= t0 && p[0] <= t1; }); if (c2.bac) { var g2 = c2.p.filter(function (p) { return p[0] < t0; }).pop(); if (g2) p2.unshift([t0, g2[1]]); }
      var ty = H + 22, by = H + H2 - B - 2, z2 = p2.map(function (p) { return p[1]; }); g.push('<line class="dsk-ke" x1="' + L + '" x2="' + x1 + '" y1="' + (H - 4) + '" y2="' + (H - 4) + '"/><text class="dsk-ten2" x="' + L + '" y="' + (H + 12) + '">' + esc(c2.ten) + ' (' + esc(c2.dv) + ')</text>');
      if (p2.length > 1) { var l2 = Math.min.apply(null, z2), h2 = Math.max.apply(null, z2); if (h2 === l2) h2 = l2 + 1; var Y2 = this.Y2 = function (q) { return ty + (h2 - q) / (h2 - l2) * (by - ty); }, d2 = duongVe(c2, p2, X, Y2, X(t1), by), k2 = p2[p2.length - 1], y2 = Y2(k2[1]);
        g.push('<path class="dsk-nen b" d="' + d2[1] + '"/><path class="dsk-d b" d="' + d2[0] + '"/><circle class="dsk-cham b" cx="' + X(c2.bac ? t1 : k2[0]).toFixed(1) + '" cy="' + y2.toFixed(1) + '" r="4.5"/><text class="dsk-cuoi b" x="' + (W - 2) + '" y="' + (y2 + 4.5).toFixed(1) + '" text-anchor="end">' + so(k2[1], c2.so_le) + '</text>');
        [[h2, ty + 4], [l2, by + 4]].forEach(function (q) { if (Math.abs(q[1] - y2 - 4) > 13) g.push('<text x="' + (W - 2) + '" y="' + q[1] + '" text-anchor="end">' + so(q[0], c2.so_le) + '</text>'); });
        sk.forEach(function (s) { g.push('<line class="dsk-moc" style="opacity:.35" x1="' + s.px.toFixed(1) + '" x2="' + s.px.toFixed(1) + '" y1="' + ty + '" y2="' + by + '"/>'); }); this.p2 = p2; }
      else g.push('<text x="' + L + '" y="' + (H + 60) + '">Không có số trong khoảng đang xem.</text>');
    }
    g.push('<g class="dsk-s" style="display:none"><line class="dsk-soi" y1="' + T + '" y2="' + (c2 ? H + H2 - B : day) + '"/><circle class="dsk-cham" r="5"/><circle class="dsk-cham b" r="5"/></g>');
    var cu = this.ve.querySelector('svg'); if (cu) cu.remove(); this.ve.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 ' + W + ' ' + (H + H2) + '" width="' + W + '" height="' + (H + H2) + '" aria-hidden="true">' + g.join('') + '</svg>'); this.svg = this.ve.querySelector('svg');
  };
  Duong.prototype.re = function (e) {
    if (!this.svg) return; var b = this.svg.getBoundingClientRect(), mx = e.clientX - b.left, my = e.clientY - b.top, X = this.X, g = 0, dm = 1e9;
    var n = this.sk.findIndex(function (s) { return Math.hypot(s.px - mx, s.cy - my) < 14 || (s.q && mx > s.q[0] && mx < s.q[2] && my > s.q[1] - 2 && my < s.q[3] + 2); });
    this.pts.forEach(function (p, i) { var d = Math.abs(X(p[0]) - mx); if (d < dm) { dm = d; g = i; } });
    if (n >= 0) { var s = this.sk[n]; return this.soi(null, n, s); }
    this.i = g; this.soi(g);
  };
  Duong.prototype.soi = function (i, n, s) {
    var c = this.c.cs[this.id], p = s ? [s.x, s.v] : this.pts[i], x = this.X(p[0]), y = this.Y(p[1]), G = this.svg.querySelector('.dsk-s'), k = G.children, W = this.ve.clientWidth, c2 = this.p2 && this.c.cs[this.vs], self = this;
    G.style.display = ''; k[0].setAttribute('x1', x); k[0].setAttribute('x2', x); k[1].setAttribute('cx', x); k[1].setAttribute('cy', y); k[2].style.display = c2 ? '' : 'none';
    if (s === undefined) n = this.sk.findIndex(function (z) { return Math.abs(self.X(z.x) - x) < 1.5; }); this.sang(n);
    var h = (c2 ? '<i></i>' : '') + ky(c, p[0]) + '<b class="g">' + so(p[1], c.so_le) + dv(c) + '</b>';
    if (c2) { var q = this.p2.filter(function (z) { return z[0] <= p[0] + N; }).pop(); if (q) { k[2].setAttribute('cx', x); k[2].setAttribute('cy', this.Y2(q[1])); h += '<i class="b"></i>' + esc(c2.ten) + ': <b>' + so(q[1], c2.so_le) + dv(c2) + '</b>'; } else k[2].style.display = 'none'; }
    if (n >= 0) { var z = this.sk[n].s; h += '<span class="s"><b>' + (n + 1) + '. ' + esc(z[1]) + '</b><br>' + esc(z[2]) + '</span>'; }
    var t = this.tip; t.innerHTML = h; t.style.display = 'block'; var w = t.offsetWidth, cao = t.offsetHeight;
    t.style.left = Math.max(0, Math.min(W - w, x + 16 + w > W ? x - 16 - w : x + 16)) + 'px'; t.style.top = Math.max(0, y > 210 ? y - cao - 14 : y + 18) + 'px';
  };
  Duong.prototype.tat = function () { this.i = null; this.tip.style.display = 'none'; var G = this.svg && this.svg.querySelector('.dsk-s'); if (G) G.style.display = 'none'; this.sang(-1); };

  // Lịch sử nén: {t0: ngày đầu ISO, d: [số ngày cách điểm trước], v: [số]} -> [[ms, số]]
  function giai(o) { var a = o.t0.split('-'), n = 0; return o.d.map(function (k, i) { n += k; return [new Date(+a[0], a[1] - 1, +a[2] + n).getTime(), o.v[i]]; }); }
  window.ITCC_DSK = { gan: function (el, cfg) { return new Duong(el, cfg); }, giai: giai };
  function tuDong() {
    document.querySelectorAll('[data-dsk]').forEach(function (e) {
      if (e._dsk) return; var cfg = JSON.parse(e.querySelector('script').textContent); Object.keys(cfg.cs).forEach(function (i) { cfg.cs[i].p = giai(cfg.cs[i].p); }); e._dsk = new Duong(e, cfg);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tuDong); else tuDong();
})();
