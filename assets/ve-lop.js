/* itchoichung — Lớp vẽ gắn lên một biểu đồ có sẵn (trang Tín hiệu; Hưng 15/12/2026: "cần công cụ vẽ như trang cổ phiếu,
   đem hình vẽ từ trang cổ phiếu qua"). Cùng kiểu hình và cùng bảng Supabase hinh_ve (user_id, ma) với khối Biểu đồ giá trang mã
   (assets/bieu-do-ve.js), nên hình vẽ ở trang mã hiện ở đây và ngược lại. Chỉ admin được tải/lưu (rpc la_admin), như trang mã.
   Hình neo theo (ngày, giá): đổi khung nhìn, đổi mã rồi quay lại vẫn đúng chỗ.
   Gọi: var ve = ITCC_VE_LOP({ chart, nen, vung, thanh, ma, bars }) — vung: phần tử chứa biểu đồ (position:relative),
   thanh: phần tử để dựng thanh công cụ, bars(): mảng nến hiện tại [{time:'yyyy-mm-dd', …}].
   ve.doiMa(ma) khi đổi mã (lưu hình mã cũ còn chờ, tải hình mã mới). ve.dangBan() = đang vẽ dở/kéo hình (để trang không bắt phím).
   24/12/2026 (dac-ta/bieu-do-gia-nang-cap.md 2c, đợt 4): chọn hình thì hiện thanh sửa như trang mã (màu, độ dày, kiểu nét, độ đậm nền,
   sửa chữ, nhân đôi, ẩn, xóa); hoàn tác và làm lại; gõ chữ ngay trên biểu đồ; xóa hết không hỏi lại mà báo kèm nút Hoàn tác.
   Hình dùng chung trường với trang mã: n (kiểu nét: 2 đứt, 1 chấm), o (độ đậm nền), an (đang ẩn). */
(function () {
  'use strict';
  var URL_SB = 'https://jbsvjwcjbeoeqzdzrlbt.supabase.co';
  var KEY = 'sb_publishable_lWtx4QgQ4d80zVLt2K7XsA_-nDLBUzc'; // khóa công khai (giống auth.js); dữ liệu được bảo vệ bằng RLS
  var SVGNS = 'http://www.w3.org/2000/svg';
  var MAU = ['#F23645', '#FF9800', '#FFD600', '#22AB94', '#2962FF', '#9C27B0', '#787B86', '#111111'];
  var FIB = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
  // Mọi kiểu hình của trang mã (kể cả kiểu cũ ngang, tia) đều vẽ được; thanh công cụ có các công cụ như trang mã.
  var KIEU = { xu_huong: 2, ngang: 1, tia: 2, chu_nhat: 2, fibo: 2, chu: 1, do: 2, tron: 2, duong_dan: -1 };
  var I = function (d) { return '<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var MAT = '<path d="M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10z"/><circle cx="10" cy="10" r="2.4"/>', MAT_TAT = MAT + '<path d="M3 3l14 14"/>';
  var CONG_CU = [
    ['tro', 'Con trỏ: chọn hình, kéo biểu đồ', I('<path d="M4 3l11 6-5 1.5L8 16z"/>')],
    ['xu_huong', 'Đường xu hướng', I('<path d="M3 16L17 4"/><circle cx="3.5" cy="15.5" r="1.6" fill="currentColor"/><circle cx="16.5" cy="4.5" r="1.6" fill="currentColor"/>')],
    ['ngang', 'Đường ngang', I('<path d="M2 10h16"/><circle cx="10" cy="10" r="1.6" fill="currentColor"/>')],
    ['chu_nhat', 'Hình chữ nhật', I('<rect x="3" y="5" width="14" height="10" rx="1"/>')],
    ['tron', 'Vòng tròn', I('<circle cx="10" cy="10" r="6.5"/><circle cx="10" cy="10" r="1.2" fill="currentColor"/>')],
    ['duong_dan', 'Đường dẫn (bấm đúp hoặc Enter để kết thúc)', I('<path d="M3 16l4-6 4 3 5-8"/><path d="M12.5 5H16v3.5"/>')],
    ['fibo', 'Fibonacci thoái lui', I('<path d="M3 4h14M3 8h14M3 11.5h14M3 16h14"/>')],
    ['do', 'Đo khoảng giá', I('<path d="M4 3.5h12M4 16.5h12M10 16.5V4M7 7l3-3 3 3"/>')],
    ['chu', 'Chữ ghi chú', I('<path d="M4 5h12M10 5v11"/>')]
  ];
  var CSS = '.vl-thanh{display:flex;flex-wrap:wrap;align-items:center;gap:2px 4px;padding:4px 6px;border:1px solid var(--vien,#E5E5E5);border-bottom:0;border-radius:12px 12px 0 0;background:var(--nen-2,#F7F7F7)}' +
    '.vl-thanh+.kb-bd{border-radius:0 0 12px 12px}' +
    '.vl-nut{display:flex;align-items:center;justify-content:center;width:32px;height:32px;padding:0;border:0;border-radius:8px;background:none;color:var(--chu-2,#333333);cursor:pointer}' +
    '.vl-nut:hover:not(:disabled){background:var(--vien,#E5E5E5)}.vl-nut:disabled{opacity:.35;cursor:default}' +
    '.vl-nut[aria-pressed="true"]{background:var(--chu,#111111);color:var(--trang,#FFFFFF)}' +
    '.vl-ngan{width:1px;height:20px;background:var(--vien-dam,#E0E0E0);margin:0 4px}' +
    '.vl-mau{width:18px;height:18px;border-radius:50%;border:2px solid var(--trang,#FFFFFF);box-shadow:0 0 0 1px var(--xam,#D4D4D4);padding:0;cursor:pointer}' +
    '.vl-mau[aria-pressed="true"]{box-shadow:0 0 0 2px var(--chu,#111111)}' +
    '.vl-tt{margin-left:auto;font-size:12px;color:var(--chu-mo,#666666);padding:0 4px}.vl-tt.loi{color:var(--do,#D71920)}.vl-tt.tot{color:var(--xanh,#0B7A35)}' +
    '.vl-ve{position:absolute;left:0;top:0;z-index:4;touch-action:none;pointer-events:none}' +
    '.vl-nut[hidden],.vl-sua[hidden],.vl-sua [hidden],.vl-bao[hidden]{display:none}' +
    '.vl-sua{position:absolute;z-index:8;display:flex;flex-wrap:wrap;max-width:calc(100% - 8px);box-sizing:border-box;align-items:center;gap:4px;padding:5px 6px;border:1px solid var(--vien,#E5E5E5);border-radius:10px;background:var(--trang,#FFFFFF);box-shadow:0 6px 20px rgba(0,0,0,.18)}' +
    '.vl-st{font-size:12px;font-weight:600;color:var(--chu,#111111);padding:0 4px 0 2px;white-space:nowrap}' +
    '.vl-sm{width:20px;height:20px;flex:none;border-radius:50%;border:2px solid var(--trang,#FFFFFF);box-shadow:0 0 0 1px var(--xam,#D4D4D4);padding:0;cursor:pointer}' +
    '.vl-sm[aria-pressed="true"]{box-shadow:0 0 0 2px var(--chu,#111111)}' +
    '.vl-smk{position:relative;width:20px;height:20px;flex:none;border-radius:50%;overflow:hidden;box-shadow:0 0 0 1px var(--xam,#D4D4D4);cursor:pointer;background:conic-gradient(#F23645,#FFD600,#22AB94,#2962FF,#9C27B0,#F23645)}' +
    '.vl-smk input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}' +
    '.vl-sn{width:1px;height:20px;flex:none;background:var(--vien,#E5E5E5);margin:0 2px}' +
    '.vl-sd,.vl-sx{display:flex;align-items:center;justify-content:center;width:28px;height:28px;flex:none;padding:0;border:0;border-radius:6px;background:none;color:var(--chu-2,#333333);cursor:pointer}' +
    '.vl-sd:hover,.vl-sx:hover{background:var(--vien,#E5E5E5)}.vl-sd[aria-pressed="true"]{background:var(--chu,#111111);color:var(--trang,#FFFFFF)}' +
    '.vl-sd i{display:block;width:16px;background:currentColor;border-radius:1px}' +
    '.vl-so{font:inherit;font-size:12px;height:28px;padding:2px 4px;border:1px solid var(--vien,#E5E5E5);border-radius:6px;background:var(--trang,#FFFFFF);color:var(--chu,#111111)}' +
    '.vl-chu-o{position:absolute;z-index:9;width:200px;box-sizing:border-box;font:inherit;font-size:13px;font-weight:600;padding:5px 8px;border:1px solid var(--chu,#111111);border-radius:6px;background:var(--trang,#FFFFFF);color:var(--chu,#111111)}' +
    '.vl-bao{position:absolute;z-index:9;left:50%;bottom:38px;transform:translateX(-50%);display:flex;align-items:center;gap:10px;width:max-content;max-width:calc(100% - 16px);box-sizing:border-box;padding:7px 8px 7px 12px;font-size:13px;border:1px solid var(--vien,#E5E5E5);border-radius:10px;background:var(--trang,#FFFFFF);color:var(--chu,#111111);box-shadow:0 6px 20px rgba(0,0,0,.18)}' +
    '.vl-bao button{flex:none;white-space:nowrap;font:inherit;font-size:13px;font-weight:600;padding:4px 10px;border:1px solid var(--vien,#E5E5E5);border-radius:6px;background:none;color:var(--chu,#111111);cursor:pointer}' +
    '.vl-bao button:hover{background:var(--vien,#E5E5E5)}' +
    '@media (max-width:600px){.vl-tt{flex-basis:100%;margin-left:0}.vl-nut{width:30px;height:30px}' +
    '.vl-sua{left:0;right:0;max-width:none;flex-wrap:nowrap;overflow-x:auto;border-radius:0;border-left:0;border-right:0;box-shadow:none;padding:4px 6px}' +
    '.vl-sd,.vl-sx{width:36px;height:36px}.vl-so{height:36px}' +
    '.vl-sm,.vl-smk{width:36px;height:36px;border:8px solid var(--trang,#FFFFFF);box-sizing:border-box;box-shadow:none;background-clip:padding-box}.vl-smk{overflow:visible}.vl-smk input{inset:-8px;width:36px;height:36px}' +
    '.vl-sm{outline:1px solid var(--vien,#E5E5E5);outline-offset:-8px}.vl-sm[aria-pressed="true"]{box-shadow:none;outline:2px solid var(--chu,#111111);outline-offset:-7px}}';
  var TEN = { xu_huong: 'Đường xu hướng', ngang: 'Đường ngang', tia: 'Tia', chu_nhat: 'Hình chữ nhật', fibo: 'Fibonacci', chu: 'Chữ', 'do': 'Đo khoảng giá', tron: 'Vòng tròn', duong_dan: 'Đường dẫn' };
  var NET = [[0, 'Nét liền', ''], [2, 'Nét đứt', '4 3'], [1, 'Nét chấm', '0.1 3.2']], CO_NET = { xu_huong: 1, ngang: 1, tia: 1, chu_nhat: 1, tron: 1, duong_dan: 1, fibo: 1 }, CO_NEN = { chu_nhat: 0.08, tron: 0.15 };

  window.ITCC_VE_LOP = function (o) {
    if (!document.getElementById('vl-css')) { var st = document.createElement('style'); st.id = 'vl-css'; st.textContent = CSS; document.head.appendChild(st); }
    var chart = o.chart, nen = o.nen, vung = o.vung, thanh = o.thanh;
    var nf = new Intl.NumberFormat('vi-VN');
    var S = { ma: o.ma, cc: 'tro', mau: '#FFD600', w: 2, hinh: [], chon: -1, tam: null, hoan_tac: [], lam_lai: [], dn: null, hen: 0, cho_luu: false, da_tai: false, lan: 0 };
    var bars = [], idx = {};
    function napBars() { bars = (o.bars() || []).filter(function (b) { return b && typeof b.time === 'string'; }); idx = {}; bars.forEach(function (b, i) { idx[b.time] = i; }); }
    function toi() { return !!(window.itccToi && itccToi()); }

    var svg = document.createElementNS(SVGNS, 'svg'); svg.setAttribute('class', 'vl-ve'); svg.setAttribute('aria-hidden', 'true'); vung.appendChild(svg);

    // ---------- ngày <-> chỉ số phiên ----------
    function ngayCong(d, n) { var t = new Date(d + 'T00:00:00Z'); while (n > 0) { t.setUTCDate(t.getUTCDate() + 1); var w = t.getUTCDay(); if (w !== 0 && w !== 6) n--; } return t.toISOString().slice(0, 10); }
    function soNgayLam(a, b) { var t = new Date(a + 'T00:00:00Z'), e = new Date(b + 'T00:00:00Z'), n = 0; while (t < e) { t.setUTCDate(t.getUTCDate() + 1); var w = t.getUTCDay(); if (w !== 0 && w !== 6) n++; } return n; }
    function ngayRaL(d) {
      if (d in idx) return idx[d];
      var cuoi = bars[bars.length - 1].time;
      if (d > cuoi) return bars.length - 1 + soNgayLam(cuoi, d);
      if (d < bars[0].time) return -soNgayLam(d, bars[0].time);
      var lo = 0, hi = bars.length - 1;
      while (lo < hi) { var m = (lo + hi + 1) >> 1; if (bars[m].time <= d) lo = m; else hi = m - 1; }
      return lo;
    }
    function lRaNgay(l) { l = Math.round(l); if (l < 0) l = 0; if (l <= bars.length - 1) return bars[l].time; return ngayCong(bars[bars.length - 1].time, l - (bars.length - 1)); }
    function raXY(pt) { if (!bars.length) return null; var x = chart.timeScale().logicalToCoordinate(ngayRaL(pt.t)), y = nen.priceToCoordinate(pt.p); return (x === null || y === null) ? null : { x: x, y: y }; }
    function tuXY(x, y) { var l = chart.timeScale().coordinateToLogical(x), p = nen.coordinateToPrice(y); if (l === null || p === null) return null; return { t: lRaNgay(l), p: Math.round(p * 100) / 100 }; }

    // ---------- vẽ ----------
    function el(tag, at, cha) { var e = document.createElementNS(SVGNS, tag); for (var k in at) e.setAttribute(k, at[k]); (cha || svg).appendChild(e); return e; }
    function rong() { var w = vung.clientWidth; try { w -= chart.priceScale('right').width(); } catch (e) {} return w; }
    function cao() { var h = vung.clientHeight; try { h -= chart.timeScale().height(); } catch (e) {} return h; }
    function nhan(g, x, y, s, mau, neo, co, dam) {
      var t = el('text', { x: x, y: y, fill: mau, 'font-size': co || 11, 'font-weight': dam ? 700 : 500, 'text-anchor': neo, 'paint-order': 'stroke', stroke: toi() ? '#131316' : '#FFFFFF', 'stroke-width': 3, 'stroke-linejoin': 'round' }, g);
      t.textContent = s; return t;
    }
    function hop(g, x, y, s) {
      var t = el('text', { x: x, y: y, fill: '#FFFFFF', 'font-size': 12, 'font-weight': 600, 'text-anchor': 'middle' }, g); t.textContent = s;
      var bb = t.getBBox(), dx = Math.max(4 - (bb.x - 8), Math.min(0, rong() - 4 - (bb.x + bb.width + 8)));
      if (dx) { t.setAttribute('x', x + dx); bb = t.getBBox(); }
      g.insertBefore(el('rect', { x: bb.x - 8, y: bb.y - 4, width: bb.width + 16, height: bb.height + 8, rx: 6, fill: '#2A2E39', 'fill-opacity': 0.95 }, g), t);
    }
    function chuDo(h) {
      var p0 = h.a[0].p, p1 = h.a[1].p, pct = p0 ? (p1 / p0 - 1) * 100 : 0, n = Math.abs(ngayRaL(h.a[1].t) - ngayRaL(h.a[0].t)), d = p1 - p0;
      return (d >= 0 ? '+' : '-') + nf.format(Math.abs(Math.round(d))) + ' (' + (pct >= 0 ? '+' : '') + pct.toFixed(2).replace('.', ',') + '%) · ' + n + ' phiên';
    }
    function veHinh(h, chon, tam) {
      var g = el('g', {});
      var w = (h.w || 2) + (chon ? 1 : 0), mau = h.m || S.mau, A = h.a.map(raXY);
      if (A.some(function (a) { return !a; })) { g.remove(); return; }
      var net = { stroke: mau, 'stroke-width': w, fill: 'none', 'stroke-linecap': 'round' };
      var dut = tam ? '5 4' : h.n === 2 ? (w * 3) + ' ' + (w * 2.5) : h.n === 1 ? '0.1 ' + (w * 2.2) : '';   // kiểu nét: đứt, chấm (như trang mã)
      if (dut) net['stroke-dasharray'] = dut;
      var a = A[0], b = A[1];
      if (h.k === 'xu_huong') el('line', Object.assign({ x1: a.x, y1: a.y, x2: b.x, y2: b.y }, net), g);
      else if (h.k === 'tia') {
        var dx = b.x - a.x, dy = b.y - a.y, k = Math.abs(dx) < 1e-6 ? 1e4 : (dx > 0 ? (rong() - a.x) : -a.x) / dx;
        if (Math.abs(dx) < 1e-6) el('line', Object.assign({ x1: a.x, y1: a.y, x2: a.x, y2: dy > 0 ? cao() : 0 }, net), g);
        else el('line', Object.assign({ x1: a.x, y1: a.y, x2: a.x + dx * k, y2: a.y + dy * k }, net), g);
      } else if (h.k === 'ngang') {
        el('line', Object.assign({ x1: 0, y1: a.y, x2: rong(), y2: a.y }, net), g);
        nhan(g, rong() - 6, a.y - 6, nf.format(Math.round(h.a[0].p)), mau, 'end');
      } else if (h.k === 'chu_nhat') {
        el('rect', { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(b.x - a.x), height: Math.abs(b.y - a.y), stroke: mau, 'stroke-width': w, fill: mau, 'fill-opacity': h.o >= 0 ? h.o : 0.08, 'stroke-dasharray': dut, 'stroke-linecap': 'round' }, g);
      } else if (h.k === 'fibo') {
        var x1 = Math.min(a.x, b.x), x2 = Math.max(Math.max(a.x, b.x), rong() - 70);
        FIB.forEach(function (f) {
          var p = h.a[1].p + (h.a[0].p - h.a[1].p) * f, y = nen.priceToCoordinate(p); if (y === null) return;
          el('line', { x1: x1, y1: y, x2: x2, y2: y, stroke: mau, 'stroke-width': f === 0 || f === 1 ? w : 1, 'stroke-opacity': f === 0.5 || f === 0.618 ? 1 : 0.75, 'stroke-dasharray': dut, 'stroke-linecap': 'round' }, g);
          nhan(g, Math.max(4, Math.min(x1 + 4, rong() - 112)), y - 4, (f * 100).toFixed(1).replace('.', ',').replace(',0', '') + '% · ' + nf.format(Math.round(p)), mau, 'start');
        });
        el('line', Object.assign({ x1: a.x, y1: a.y, x2: b.x, y2: b.y }, net, { 'stroke-dasharray': '3 4', 'stroke-width': 1 }), g);
      } else if (h.k === 'tron') {
        el('circle', { cx: a.x, cy: a.y, r: Math.hypot(b.x - a.x, b.y - a.y), stroke: mau, 'stroke-width': w, fill: mau, 'fill-opacity': h.o >= 0 ? h.o : 0.15, 'stroke-dasharray': dut, 'stroke-linecap': 'round' }, g);
      } else if (h.k === 'duong_dan') {
        el('path', Object.assign({ d: 'M' + A.map(function (p) { return p.x + ' ' + p.y; }).join('L'), 'stroke-linejoin': 'round' }, net), g);
        var q = A[A.length - 1], j = A.length - 2; while (j > 0 && Math.hypot(A[j].x - q.x, A[j].y - q.y) < 1) j--;
        var p0 = A[j];
        if (p0 && Math.hypot(q.x - p0.x, q.y - p0.y) >= 1) {
          var g0 = Math.atan2(q.y - p0.y, q.x - p0.x), L = 10 + w * 2;
          el('path', Object.assign({ d: 'M' + (q.x - L * Math.cos(g0 - 0.45)) + ' ' + (q.y - L * Math.sin(g0 - 0.45)) + 'L' + q.x + ' ' + q.y + 'L' + (q.x - L * Math.cos(g0 + 0.45)) + ' ' + (q.y - L * Math.sin(g0 + 0.45)), 'stroke-linejoin': 'round' }, net, { 'stroke-dasharray': '' }), g);
        }
      } else if (h.k === 'do') {
        var len = h.a[1].p >= h.a[0].p, xa = Math.min(a.x, b.x), xb = Math.max(a.x, b.x);
        if (xb - xa < 24) { xa -= 12; xb += 12; }
        var xg = (xa + xb) / 2, dd = len ? 8 : -8;
        el('line', { x1: xa, y1: a.y, x2: xb, y2: a.y, stroke: mau, 'stroke-width': w }, g);
        el('line', { x1: xa, y1: b.y, x2: xb, y2: b.y, stroke: mau, 'stroke-width': w }, g);
        el('line', { x1: xg, y1: a.y, x2: xg, y2: b.y, stroke: mau, 'stroke-width': w, 'stroke-dasharray': tam ? '5 4' : '' }, g);
        el('path', { d: 'M' + (xg - 6) + ' ' + (b.y + dd) + 'L' + xg + ' ' + b.y + 'L' + (xg + 6) + ' ' + (b.y + dd), stroke: mau, 'stroke-width': w, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
        hop(g, xg, len ? b.y - 14 : b.y + 24, chuDo(h));
      } else if (h.k === 'chu') {
        var t = nhan(g, a.x, a.y, h.s || '', mau, 'start', 14, true);
        if (chon && t) { var bb = t.getBBox(); el('rect', { x: bb.x - 4, y: bb.y - 3, width: bb.width + 8, height: bb.height + 6, fill: 'none', stroke: mau, 'stroke-dasharray': '3 3' }, g); }
      }
      if (chon) A.forEach(function (p) { el('circle', { cx: p.x, cy: p.y, r: 5, fill: '#FFFFFF', stroke: mau, 'stroke-width': 2 }, g); });
    }
    var chuKy = '';
    function veLai() {
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      var W0 = Math.max(0, rong()), H0 = Math.max(0, cao());
      svg.setAttribute('width', W0); svg.setAttribute('height', H0); svg.style.width = W0 + 'px'; svg.style.height = H0 + 'px';
      if (!bars.length) return;
      S.hinh.forEach(function (h, i) { if (!h.an) veHinh(h, i === S.chon, false); });
      if (S.tam) veHinh(S.tam, false, true);
      viTriPop();
    }
    function theoDoi() { // vẽ lại khi khung nhìn hoặc thang giá đổi (kéo trục giá không có sự kiện riêng)
      if (bars.length && vung.isConnected) {
        var ts = chart.timeScale(), c = bars[bars.length - 1].close || 1;
        var k = [ts.logicalToCoordinate(0), ts.logicalToCoordinate(bars.length - 1), nen.priceToCoordinate(c), nen.priceToCoordinate(c * 1.1), rong(), cao(), S.hinh.length].join('|');
        if (k !== chuKy) { chuKy = k; veLai(); }
      }
      requestAnimationFrame(theoDoi);
    }

    // ---------- chọn, vẽ, sửa ----------
    function kc(px, py, a, b) { var dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / l2)) : 0; return Math.hypot(px - a.x - t * dx, py - a.y - t * dy); }
    function trungHinh(x, y, tay) {
      var tot = -1, min = tay || 10;
      S.hinh.forEach(function (h, i) {
        if (h.an) return;
        var A = h.a.map(raXY); if (A.some(function (a) { return !a; })) return;
        var a = A[0], b = A[1], d = 1e9;
        if (h.k === 'xu_huong') d = kc(x, y, a, b);
        else if (h.k === 'tia') { var dx = b.x - a.x, dy = b.y - a.y, k = Math.abs(dx) < 1e-6 ? 1e4 : Math.abs((dx > 0 ? rong() - a.x : a.x) / dx); d = kc(x, y, a, { x: a.x + dx * k, y: a.y + dy * k }); }
        else if (h.k === 'ngang') d = Math.abs(y - a.y);
        else if (h.k === 'chu_nhat') { var x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), y0 = Math.min(a.y, b.y), y1 = Math.max(a.y, b.y); d = (x >= x0 - 6 && x <= x1 + 6 && y >= y0 - 6 && y <= y1 + 6) ? Math.min(Math.abs(x - x0), Math.abs(x - x1), Math.abs(y - y0), Math.abs(y - y1), 8) : 1e9; }
        else if (h.k === 'fibo') { if (x >= Math.min(a.x, b.x) - 6) FIB.forEach(function (f) { var yy = nen.priceToCoordinate(h.a[1].p + (h.a[0].p - h.a[1].p) * f); if (yy !== null) d = Math.min(d, Math.abs(y - yy)); }); }
        else if (h.k === 'do') d = (x >= Math.min(a.x, b.x) - 12 && x <= Math.max(a.x, b.x) + 12 && y >= Math.min(a.y, b.y) - 6 && y <= Math.max(a.y, b.y) + 6) ? 0 : 1e9;
        else if (h.k === 'tron') { var rr = Math.hypot(b.x - a.x, b.y - a.y), dc = Math.hypot(x - a.x, y - a.y); d = dc <= rr ? Math.min(Math.abs(dc - rr), 8) : dc - rr; }
        else if (h.k === 'duong_dan') { for (var j = 1; j < A.length; j++) d = Math.min(d, kc(x, y, A[j - 1], A[j])); }
        else if (h.k === 'chu') d = (x >= a.x - 6 && x <= a.x + 9 * (h.s || '').length + 6 && y >= a.y - 18 && y <= a.y + 6) ? 0 : 1e9;
        if (d < min) { min = d; tot = i; }
      });
      return tot;
    }
    function ghiHoanTac() { S.hoan_tac.push(JSON.stringify(S.hinh)); if (S.hoan_tac.length > 50) S.hoan_tac.shift(); S.lam_lai = []; }
    function doi() { veLai(); nutTT(); henLuu(); }
    function datCongCu(cc) {
      S.cc = cc; S.tam = null;
      thanh.querySelectorAll('[data-cc]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.cc === cc ? 'true' : 'false'); });
      svg.style.pointerEvents = cc === 'tro' ? 'none' : 'auto'; svg.style.cursor = cc === 'tro' ? '' : 'crosshair';
      veLai();
    }
    function viTri(ev) { var r = svg.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }
    svg.addEventListener('pointerdown', function (ev) {
      if (S.cc === 'tro' || !bars.length) return;
      ev.preventDefault();
      var v = viTri(ev), pt = tuXY(v.x, v.y); if (!pt) return;
      var n = KIEU[S.cc];
      if (n === 1) {
        var h = { k: S.cc, m: S.mau, w: S.w, a: [pt] };
        if (S.cc === 'chu') { datCongCu('tro'); moChu(pt, -1); return; }
        ghiHoanTac(); S.hinh.push(h); S.chon = S.hinh.length - 1; datCongCu('tro'); doi(); return;
      }
      if (n === -1) {
        if (!S.tam) { S.tam = { k: S.cc, m: S.mau, w: S.w, a: [pt, pt] }; veLai(); return; }
        var nt = S.tam.a.length, truoc = raXY(S.tam.a[nt - 2]);
        if ((truoc && Math.hypot(truoc.x - v.x, truoc.y - v.y) < 5) || nt >= 30) { xongDuong(); return; }
        S.tam.a[nt - 1] = pt; S.tam.a.push(pt); veLai(); return;
      }
      if (!S.tam) { S.tam = { k: S.cc, m: S.mau, w: S.w, a: [pt, pt] }; veLai(); return; }
      S.tam.a[1] = pt;
      if (S.tam.a[0].t === pt.t && S.tam.a[0].p === pt.p) return;
      ghiHoanTac(); S.hinh.push(S.tam); S.chon = S.hinh.length - 1; S.tam = null; datCongCu('tro'); doi();
    });
    svg.addEventListener('pointermove', function (ev) { if (!S.tam) return; var v = viTri(ev), pt = tuXY(v.x, v.y); if (pt) { S.tam.a[S.tam.a.length - 1] = pt; veLai(); } });
    svg.addEventListener('dblclick', function () { xongDuong(); });
    function xongDuong() {
      if (!S.tam || KIEU[S.tam.k] !== -1) return;
      S.tam.a.pop();
      if (S.tam.a.length < 2) { S.tam = null; veLai(); return; }
      ghiHoanTac(); S.hinh.push(S.tam); S.chon = S.hinh.length - 1; S.tam = null; datCongCu('tro'); doi();
    }
    chart.subscribeClick(function (p) { if (S.cc === 'tro' && p && p.point && !keoXong) { S.chon = trungHinh(p.point.x, p.point.y); veLai(); nutTT(); } keoXong = false; });

    // kéo chấm tròn để dời một điểm, kéo thân hình để dời cả hình
    var keo = null, keoXong = false;
    function lp(x, y) { var l = chart.timeScale().coordinateToLogical(x), p = nen.coordinateToPrice(y); return (l === null || p === null) ? null : { l: l, p: p }; }
    function viTriVung(ev) { var r = vung.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }
    vung.addEventListener('pointerdown', function (ev) {
      if (S.cc !== 'tro' || !bars.length || ev.button > 0 || ev.target.closest('button,a,input,select,.vl-sua,.vl-bao')) return;
      var v = viTriVung(ev); if (v.x > rong() || v.y > cao()) return;
      var tay = ev.pointerType === 'touch' ? 18 : 9, k = -1;
      if (S.chon >= 0) S.hinh[S.chon].a.map(raXY).forEach(function (a, j) { if (a && Math.hypot(a.x - v.x, a.y - v.y) <= tay) k = j; });
      var i = k >= 0 ? S.chon : trungHinh(v.x, v.y, tay);
      if (i < 0) return;
      var q = lp(v.x, v.y); if (!q) return;
      ev.stopPropagation(); ev.preventDefault();
      S.chon = i; keo = { i: i, k: k, q: q, goc: JSON.stringify(S.hinh[i].a), da: false };
      veLai(); nutTT();
    }, true);
    ['mousedown', 'touchstart'].forEach(function (t) { vung.addEventListener(t, function (ev) { if (keo) { ev.stopPropagation(); if (ev.cancelable) ev.preventDefault(); } }, { capture: true, passive: false }); });
    window.addEventListener('pointermove', function (ev) {
      if (!keo) return;
      var v = viTriVung(ev), q = lp(v.x, v.y); if (!q) return;
      var h = S.hinh[keo.i], goc = JSON.parse(keo.goc);
      if (!keo.da) { if (Math.abs(q.l - keo.q.l) < 0.5 && Math.abs(nen.priceToCoordinate(q.p) - nen.priceToCoordinate(keo.q.p)) < 3) return; ghiHoanTac(); keo.da = true; }
      if (keo.k >= 0) h.a[keo.k] = { t: lRaNgay(q.l), p: Math.round(q.p * 100) / 100 };
      else { var dl = Math.round(q.l - keo.q.l), dp = q.p - keo.q.p; h.a = goc.map(function (pt) { return { t: lRaNgay(ngayRaL(pt.t) + dl), p: Math.round((pt.p + dp) * 100) / 100 }; }); }
      veLai();
    });
    window.addEventListener('pointerup', function () { if (!keo) return; var da = keo.da; keo = null; keoXong = true; setTimeout(function () { keoXong = false; }, 0); if (da) doi(); else veLai(); });
    function suaChu() { var h = S.hinh[S.chon]; if (h && h.k === 'chu') moChu(null, S.chon); }
    // Ô nhập chữ ngay tại chỗ: Enter hoặc bấm ra ngoài là xong, Esc là bỏ. pt: điểm đặt chữ mới; i: hình chữ đang sửa
    var oChu = null;
    function moChu(pt, i) {
      xongChu(true);
      var h = i >= 0 ? S.hinh[i] : null, p = raXY(h ? h.a[0] : pt); if (!p) return;
      var o = document.createElement('input'); o.type = 'text'; o.className = 'vl-chu-o'; o.maxLength = 80; o.value = h ? h.s || '' : ''; o.placeholder = 'Ghi chú';
      o.setAttribute('aria-label', 'Nội dung ghi chú, tối đa 80 ký tự');
      o.style.left = Math.max(4, Math.min(p.x - 6, rong() - 204)) + 'px'; o.style.top = Math.max(4, Math.min(p.y - 24, cao() - 36)) + 'px';
      vung.appendChild(o); oChu = { o: o, pt: pt, i: i };
      o.addEventListener('keydown', function (ev) { ev.stopPropagation(); if (ev.key === 'Enter') { ev.preventDefault(); xongChu(true); } else if (ev.key === 'Escape') xongChu(false); });
      var t0 = Date.now();                                        // cú bấm đặt chữ còn nhả chuột sau khi ô hiện: mất tiêu điểm ngay lúc đó thì lấy lại, không coi là xong
      o.addEventListener('blur', function () { if (Date.now() - t0 < 400) setTimeout(function () { if (oChu && oChu.o === o) o.focus(); }, 0); else xongChu(true); });
      ['pointerdown', 'mousedown', 'touchstart', 'click', 'dblclick'].forEach(function (t) { o.addEventListener(t, function (ev) { ev.stopPropagation(); }); });
      setTimeout(function () { o.focus(); o.select(); }, 0);
      veLai();
    }
    function xongChu(luu) {
      if (!oChu) return;
      var c = oChu, s = c.o.value.trim().slice(0, 80); oChu = null; c.o.remove();
      if (!luu || !s) { veLai(); return; }
      if (c.i >= 0) { var h = S.hinh[c.i]; if (!h || h.s === s) { veLai(); return; } ghiHoanTac(); h.s = s; }
      else { ghiHoanTac(); S.hinh.push({ k: 'chu', m: S.mau, w: S.w, a: [c.pt], s: s }); S.chon = S.hinh.length - 1; }
      doi();
    }
    vung.addEventListener('dblclick', function (ev) { if (S.cc !== 'tro') return; var v = viTriVung(ev), i = trungHinh(v.x, v.y); if (i >= 0 && S.hinh[i].k === 'chu') { S.chon = i; suaChu(); } });
    function xoaChon() { if (S.chon < 0) return; ghiHoanTac(); S.hinh.splice(S.chon, 1); S.chon = -1; doi(); }
    function xoaHet() { var n = S.hinh.length; if (!n) return; ghiHoanTac(); S.hinh = []; S.chon = -1; doi(); baoTam('Đã xóa ' + n + ' hình của ' + S.ma); }   // không hỏi lại: xóa ngay, báo 6 giây kèm nút Hoàn tác
    function hoanTac() { if (!S.hoan_tac.length) return; S.lam_lai.push(JSON.stringify(S.hinh)); anBao(); S.hinh = JSON.parse(S.hoan_tac.pop()); S.chon = -1; doi(); }
    function lamLai() { if (!S.lam_lai.length) return; S.hoan_tac.push(JSON.stringify(S.hinh)); S.hinh = JSON.parse(S.lam_lai.pop()); S.chon = -1; doi(); }
    function nhanDoi() { // bản sao lệch 3 nến sang phải và thấp hơn 1,5% để thấy ngay, đang được chọn
      var h = S.hinh[S.chon]; if (!h) return;
      ghiHoanTac(); var c = JSON.parse(JSON.stringify(h));
      c.a = h.a.map(function (pt) { return { t: lRaNgay(ngayRaL(pt.t) + 3), p: Math.round(pt.p * 0.985 * 100) / 100 }; });
      S.hinh.push(c); S.chon = S.hinh.length - 1; doi();
    }
    function anChon() { if (S.chon < 0) return; ghiHoanTac(); S.hinh[S.chon].an = 1; S.chon = -1; doi(); }
    function soAn() { return S.hinh.filter(function (h) { return h.an; }).length; }
    function hienHet() { if (!soAn()) return; ghiHoanTac(); S.hinh.forEach(function (h) { delete h.an; }); doi(); }
    var henBao = 0, elBao = null;
    function baoTam(chu) { // dòng báo 6 giây ở đáy biểu đồ, kèm nút Hoàn tác (thay hộp xác nhận của trình duyệt)
      if (!elBao) { elBao = document.createElement('div'); elBao.className = 'vl-bao'; elBao.setAttribute('role', 'status'); vung.appendChild(elBao); elBao.addEventListener('click', function (ev) { if (ev.target.closest('button')) hoanTac(); }); }
      elBao.innerHTML = '<span></span><button type="button">Hoàn tác</button>'; elBao.firstChild.textContent = chu; elBao.hidden = false;
      clearTimeout(henBao); henBao = setTimeout(anBao, 6000);
    }
    function anBao() { clearTimeout(henBao); if (elBao) elBao.hidden = true; }
    function datMau(m) {
      S.mau = m;
      thanh.querySelectorAll('[data-m]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.m === m ? 'true' : 'false'); });
      if (S.chon >= 0 && S.hinh[S.chon] && S.hinh[S.chon].m !== m) { ghiHoanTac(); S.hinh[S.chon].m = m; doi(); }
    }

    // ---------- thanh công cụ ----------
    thanh.classList.add('vl-thanh'); thanh.setAttribute('role', 'toolbar'); thanh.setAttribute('aria-label', 'Công cụ vẽ');
    thanh.innerHTML = CONG_CU.map(function (c) { return '<button type="button" class="vl-nut" data-cc="' + c[0] + '" aria-pressed="false" title="' + c[1] + '" aria-label="' + c[1] + '">' + c[2] + '</button>'; }).join('') +
      '<span class="vl-ngan"></span>' + MAU.map(function (m) { return '<button type="button" class="vl-mau" data-m="' + m + '" style="background:' + m + '" aria-pressed="false" title="Màu ' + m + '" aria-label="Màu ' + m + '"></button>'; }).join('') +
      '<span class="vl-ngan"></span>' +
      '<button type="button" class="vl-nut" data-act="hoan" title="Hoàn tác (Ctrl+Z)" aria-label="Hoàn tác">' + I('<path d="M7 5L3 9l4 4"/><path d="M3 9h9a5 5 0 010 10h-2"/>') + '</button>' +
      '<button type="button" class="vl-nut" data-act="lam" title="Làm lại (Ctrl+Y)" aria-label="Làm lại">' + I('<path d="M13 5l4 4-4 4"/><path d="M17 9H8a5 5 0 000 10h2"/>') + '</button>' +
      '<button type="button" class="vl-nut" data-act="hien" title="Hiện lại các hình đang ẩn" aria-label="Hiện lại các hình đang ẩn" hidden>' + I(MAT) + '</button>' +
      '<button type="button" class="vl-nut" data-act="het" title="Xóa hết hình trên mã này" aria-label="Xóa hết hình">' + I('<path d="M4 6h12M8 6V4h4v2M6 6l1 11h6l1-11M9 9v5M11 9v5"/>') + '</button>' +
      '<span class="vl-tt" role="status"></span>';
    var elTT = thanh.querySelector('.vl-tt');
    thanh.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.cc) datCongCu(b.dataset.cc === S.cc && b.dataset.cc !== 'tro' ? 'tro' : b.dataset.cc);
      else if (b.dataset.m) datMau(b.dataset.m);
      else if (b.dataset.act === 'hoan') hoanTac();
      else if (b.dataset.act === 'lam') lamLai();
      else if (b.dataset.act === 'hien') hienHet();
      else if (b.dataset.act === 'het') xoaHet();
    });
    function nutTT() {
      var q = function (a) { return thanh.querySelector('[data-act="' + a + '"]'); };
      q('het').disabled = !S.hinh.length; q('hoan').disabled = !S.hoan_tac.length; q('lam').disabled = !S.lam_lai.length;
      var n = soAn(), hi = q('hien'); hi.hidden = !n; hi.title = 'Hiện lại ' + n + ' hình đang ẩn'; hi.setAttribute('aria-label', hi.title);
    }

    // ---------- thanh sửa chung: hiện cạnh hình đang chọn (điện thoại: nằm ở đáy khung) ----------
    var pop = document.createElement('div'); pop.className = 'vl-sua'; pop.hidden = true; pop.setAttribute('role', 'toolbar'); pop.setAttribute('aria-label', 'Sửa hình đang chọn'); vung.appendChild(pop);
    pop.innerHTML = '<b class="vl-st"></b>' + MAU.slice(0, 6).map(function (m) { return '<button type="button" class="vl-sm" data-m="' + m + '" style="background:' + m + '" aria-label="Màu ' + m + '" aria-pressed="false"></button>'; }).join('') +
      '<label class="vl-smk" title="Màu khác"><input type="color" aria-label="Màu khác"></label>' +
      '<span class="vl-sn"></span>' + [1, 2, 3, 4].map(function (n) { return '<button type="button" class="vl-sd" data-w="' + n + '" title="' + n + ' px" aria-label="Độ dày ' + n + ' px" aria-pressed="false"><i style="height:' + n + 'px"></i></button>'; }).join('') +
      '<span class="vl-sn" data-nhom="net"></span>' + NET.map(function (n) { return '<button type="button" class="vl-sd" data-n="' + n[0] + '" data-nhom="net" title="' + n[1] + '" aria-label="' + n[1] + '" aria-pressed="false"><svg width="18" height="6" viewBox="0 0 18 6" aria-hidden="true"><path d="M1 3h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-dasharray="' + n[2] + '"/></svg></button>'; }).join('') +
      '<select class="vl-so" aria-label="Độ đậm nền hình">' + [[0, 'Không nền'], [0.08, 'Nền 8%'], [0.15, 'Nền 15%'], [0.3, 'Nền 30%']].map(function (o) { return '<option value="' + o[0] + '">' + o[1] + '</option>'; }).join('') + '</select>' +
      '<span class="vl-sn"></span><button type="button" class="vl-sx" data-sua="chu" title="Sửa chữ" aria-label="Sửa chữ ghi chú">' + I('<path d="M13.5 3.5l3 3L7 16H4v-3z"/>') + '</button>' +
      '<button type="button" class="vl-sx" data-sua="doi" title="Nhân đôi" aria-label="Nhân đôi hình">' + I('<path d="M8 8h8v8H8zM5 12H4V4h8v1"/>') + '</button>' +
      '<button type="button" class="vl-sx" data-sua="an" title="Ẩn (hiện lại bằng nút con mắt trên thanh công cụ)" aria-label="Ẩn hình này">' + I(MAT_TAT) + '</button>' +
      '<button type="button" class="vl-sx" data-sua="xoa" title="Xóa (Delete)" aria-label="Xóa hình này">' + I('<path d="M4 6h12M8 6V4h4v2M6 6l1 11h6l1-11"/>') + '</button>';
    function suaTT(k, v) { // đổi màu, độ dày, kiểu nét, độ đậm nền của hình đang chọn
      var h = S.hinh[S.chon]; if (!h) return;
      var kk = { mau: 'm', w: 'w', net: 'n', nen: 'o' }[k];
      if (k === 'w') S.w = v;
      if (k === 'mau') { datMau(v); return; }
      if (h[kk] === v || (k === 'net' && (h.n || 0) === v)) return;
      ghiHoanTac(); h[kk] = v; doi();
    }
    pop.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.m) suaTT('mau', b.dataset.m);
      else if (b.dataset.w) suaTT('w', +b.dataset.w);
      else if (b.dataset.n) suaTT('net', +b.dataset.n);
      else if (b.dataset.sua === 'chu') suaChu();
      else if (b.dataset.sua === 'doi') nhanDoi();
      else if (b.dataset.sua === 'an') anChon();
      else if (b.dataset.sua === 'xoa') xoaChon();
    });
    pop.addEventListener('change', function (ev) {
      var e = ev.target;
      if (e.type === 'color') suaTT('mau', e.value.toUpperCase());
      else if (e.classList.contains('vl-so')) suaTT('nen', +e.value);
    });
    ['pointerdown', 'mousedown', 'touchstart', 'dblclick'].forEach(function (t) { pop.addEventListener(t, function (ev) { ev.stopPropagation(); }); });
    function viTriPop() {
      var h = S.chon >= 0 && !keo && !oChu && S.cc === 'tro' ? S.hinh[S.chon] : null;   // đang cầm công cụ vẽ, đang kéo hình hoặc đang gõ chữ thì ẩn thanh, kẻo che mất chỗ bấm
      if (!h || h.an) { pop.hidden = true; return; }
      var A = h.a.map(raXY).filter(Boolean); if (!A.length) { pop.hidden = true; return; }
      var x = Math.min.apply(null, A.map(function (p) { return p.x; })), y = Math.min.apply(null, A.map(function (p) { return p.y; }));
      var mau = h.m || S.mau, day = h.w || 2, net = h.n || 0;
      pop.querySelector('.vl-st').textContent = TEN[h.k] || '';
      pop.querySelectorAll('[data-m]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.m.toLowerCase() === String(mau).toLowerCase() ? 'true' : 'false'); });
      var mk = pop.querySelector('.vl-smk input'); if (/^#[0-9a-f]{6}$/i.test(mau) && document.activeElement !== mk) mk.value = mau;
      pop.querySelectorAll('[data-w]').forEach(function (b) { b.setAttribute('aria-pressed', +b.dataset.w === day ? 'true' : 'false'); });
      var coNet = !!CO_NET[h.k], coNen = h.k in CO_NEN;
      pop.querySelectorAll('[data-nhom="net"]').forEach(function (b) { b.hidden = !coNet; if (b.dataset.n) b.setAttribute('aria-pressed', +b.dataset.n === net ? 'true' : 'false'); });
      var so = pop.querySelector('.vl-so'); so.hidden = !coNen; if (coNen) so.value = String(h.o >= 0 ? h.o : CO_NEN[h.k]);
      pop.querySelector('[data-sua="chu"]').hidden = h.k !== 'chu';
      pop.hidden = false;
      var dayTruc = 0; try { dayTruc = chart.timeScale().height(); } catch (e) {}
      if (window.innerWidth <= 600) { pop.style.left = pop.style.top = ''; pop.style.bottom = dayTruc + 'px'; return; }   // điện thoại: thanh nằm ở đáy khung, không che nến
      pop.style.bottom = '';
      var pw = pop.offsetWidth, ph = pop.offsetHeight;
      pop.style.left = Math.max(4, Math.min(x, rong() - pw - 4)) + 'px';
      pop.style.top = (y - ph - 12 < 4 ? Math.min(y + 16, cao() - ph - 4) : y - ph - 12) + 'px';
    }
    function bao(s, loai) { elTT.textContent = s; elTT.className = 'vl-tt' + (loai ? ' ' + loai : ''); }
    document.addEventListener('keydown', function (ev) {
      if (/INPUT|TEXTAREA|SELECT/.test((ev.target || {}).tagName || '') || (ev.target || {}).isContentEditable) return;
      if (!vung.isConnected) return;                              // biểu đồ đã bị gỡ khỏi trang
      if (ev.key === 'Escape') { if (S.tam || S.cc !== 'tro' || S.chon >= 0) { S.tam = null; S.chon = -1; datCongCu('tro'); nutTT(); } }
      else if ((ev.key === 'Delete' || ev.key === 'Backspace') && S.chon >= 0) { ev.preventDefault(); xoaChon(); }
      else if (ev.key === 'Enter' && S.tam && KIEU[S.tam.k] === -1) { ev.preventDefault(); xongDuong(); }
      else if ((ev.ctrlKey || ev.metaKey) && (ev.key.toLowerCase() === 'y' || (ev.shiftKey && ev.key.toLowerCase() === 'z'))) { if (S.lam_lai.length) { ev.preventDefault(); lamLai(); } }
      else if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z' && S.hoan_tac.length) { ev.preventDefault(); hoanTac(); }
    });

    // ---------- lưu / tải theo tài khoản (bảng hinh_ve, chung với trang mã) ----------
    function api(path, opt, token) {
      opt = opt || {};
      var h = Object.assign({ apikey: KEY, 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, opt.headers || {});
      return fetch(URL_SB + path, Object.assign({}, opt, { headers: h })).then(function (r) { return r.text().then(function (t) { if (!r.ok) throw new Error(t || r.status); return t ? JSON.parse(t) : null; }); });
    }
    function phien() { return typeof window.ITCC_PHIEN === 'function' ? window.ITCC_PHIEN() : Promise.resolve(null); }
    function henLuu() {
      if (!S.da_tai) return;
      if (!S.dn) { bao('Hình chỉ hiện tạm, chưa lưu (cần tài khoản quản trị).', ''); return; }
      clearTimeout(S.hen); S.cho_luu = true; bao('Đang lưu…');
      S.hen = setTimeout(function () { luu(S.ma, S.hinh.slice()); }, 700);
    }
    function luu(ma, hinh) {
      S.cho_luu = false;
      return phien().then(function (p) {
        if (!p) throw 0;
        var t = p.access_token;
        return (hinh.length
          ? api('/rest/v1/hinh_ve?on_conflict=user_id,ma', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ ma: ma, du_lieu: { v: 1, hinh: hinh }, cap_nhat: new Date().toISOString() }) }, t)
          : api('/rest/v1/hinh_ve?ma=eq.' + ma, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }, t)).then(function () {
          if (ma !== S.ma) return;
          var d = new Date(); bao('Đã lưu ' + ma + ' lúc ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + ' · cùng hình với trang mã', 'tot');
        });
      }).catch(function () { if (ma === S.ma) bao('Chưa lưu được (mất kết nối?). Hình vẫn còn, sẽ thử lại ở lần vẽ sau.', 'loi'); });
    }
    function taiHinh() {
      var ma = S.ma, lan = ++S.lan;
      S.da_tai = false;
      return (S.dn !== null ? Promise.resolve(S.dn) : phien().then(function (p) {
        if (!p) return false;
        return api('/rest/v1/rpc/la_admin', { method: 'POST', body: '{}' }, p.access_token).then(function (ad) { return ad === true; }, function () { return false; });
      })).then(function (ad) {
        S.dn = ad;
        if (lan !== S.lan) return;
        if (!ad) { S.da_tai = true; bao(''); return; }
        return phien().then(function (p) { return api('/rest/v1/hinh_ve?select=du_lieu&ma=eq.' + encodeURIComponent(ma), {}, p.access_token); }).then(function (r) {
          if (lan !== S.lan) return;   // đã đổi sang mã khác trong lúc tải
          var d = r && r[0] && r[0].du_lieu;
          S.hinh = (d && Array.isArray(d.hinh)) ? d.hinh.filter(function (h) { return h && KIEU[h.k] && Array.isArray(h.a) && h.a.length; }) : [];
          S.da_tai = true; chuKy = ''; veLai(); nutTT();
          bao(S.hinh.length ? S.hinh.length + ' hình đã lưu của ' + ma + ' (chung với trang mã)' : 'Hình vẽ tự lưu, hiện cả ở trang mã ' + ma, 'tot');
        });
      }).catch(function () { if (lan === S.lan) { S.da_tai = true; bao('Không tải được hình đã lưu.', 'loi'); } });
    }

    function doiMa(ma) {
      if (!ma || ma === S.ma) return;
      if (S.cho_luu) { clearTimeout(S.hen); luu(S.ma, S.hinh.slice()); }   // còn hình chưa lưu của mã cũ: lưu ngay
      xongChu(false); anBao();
      S.ma = ma; S.hinh = []; S.chon = -1; S.tam = null; S.hoan_tac = []; S.lam_lai = []; chuKy = '';
      datCongCu('tro'); nutTT(); bao('Đang mở hình của ' + ma + '…');
      taiHinh(); if (cbg) cbg.doiMa(ma);
    }
    datCongCu('tro'); datMau('#FFD600'); nutTT();
    napBars(); taiHinh(); requestAnimationFrame(theoDoi);
    // Cảnh báo giá (assets/canh-bao.js, chỉ admin): chuột phải lên biểu đồ để đặt mức; cùng bảng canh_bao_gia với trang mã
    var cbg = window.ITCC_CANH_BAO ? ITCC_CANH_BAO.gan({ chart: chart, nen: nen, vung: vung, ma: S.ma, bars: function () { return bars; }, ban: function () { return !!(S.tam || keo || oChu || S.cc !== 'tro'); } }) : null;
    return {
      doiMa: doiMa,
      napLai: function () { napBars(); chuKy = ''; veLai(); },   // gọi sau khi trang đặt lại dữ liệu nến
      dangBan: function () { return !!(S.tam || keo || oChu || S.cc !== 'tro' || S.chon >= 0 || (cbg && cbg.dangBan())); }
    };
  };
})();
