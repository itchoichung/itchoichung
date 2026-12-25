/* itchoichung — hộp biểu đồ xem nhanh khi bấm một mã trong bảng mã. Đặc tả kho công cụ: dac-ta/bang-dien-popup-bieu-do.md.
   Nạp chậm: Bảng điện (loc-ma.js) và các bảng mã khác (hop-ma.js) nạp file này khi người xem bấm mã lần đầu; thư viện biểu đồ cũng chỉ nạp lúc đó.
   Dùng: ITCC_BD_HOP.mo({ ds: ['VCB', …], i: 0, nhom: 'Ngân hàng', thong: function (ma) → { ten, trang, gia, pct }, tra: function (ma) → phần tử nhận lại tiêu điểm })
   nhom, thong, tra có thể bỏ: tên công ty lấy ở assets/data/loc-ma.json, giá và % lấy từ nến.
   Biểu đồ gọn: nến, khối lượng, MA20, MA50, 1D/1W/1M. Cùng file giá, cùng màu nến và cách gộp nến tuần, tháng với trang mã (bieu-do-ve.js).
   Trong giờ giao dịch, khi hộp đang mở: đọc lại giá trong phiên của mã đang xem (thành viên 1 phút/lần, khách 5 phút/lần).
   Đổi file này thì đổi V trong hop-ma.js. */
(function () {
  if (window.ITCC_BD_HOP) return;
  var SB = 'https://jbsvjwcjbeoeqzdzrlbt.supabase.co', SBK = 'sb_publishable_lWtx4QgQ4d80zVLt2K7XsA_-nDLBUzc';   // khóa công khai, dữ liệu bảo vệ bằng RLS
  var THU_VIEN = 'assets/vendor/lightweight-charts-5.4.0.js';
  var MA20 = '#FF9800', MA50 = '#2962FF';
  var nf = new Intl.NumberFormat('vi-VN'), nf2 = new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  var css = '.bdp{border:0;border-radius:14px;padding:0;width:min(1100px,calc(100vw - 32px));height:min(680px,calc(100dvh - 32px));max-width:none;max-height:none;background:var(--trang,#FFFFFF);color:var(--chu,#111111);font-family:inherit;box-shadow:var(--bong-noi,0 12px 32px rgba(0,0,0,.25));overflow:hidden}' +
    '.bdp::backdrop{background:rgba(0,0,0,.5)}' +
    '.bdp-o{display:flex;flex-direction:column;height:100%;min-width:0;outline:0}' +
    '.bdp :focus-visible{outline:2px solid var(--chu,#111111);outline-offset:2px}' +
    '.bdp-dau{display:flex;align-items:center;gap:6px 12px;padding:8px 8px 8px 16px;border-bottom:1px solid var(--vien,#E5E5E5)}' +
    '.bdp-ma{margin:0;font-size:var(--co-20,20px);font-weight:800;line-height:1.2}' +
    '.bdp-ten{flex:1 1 0;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:var(--co-13,13px);color:var(--chu-phu,#555555)}' +
    '.bdp-gia{font-size:var(--co-15,15px);font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}' +
    '.bdp-gia small{font-size:var(--co-12,12px);font-weight:400;color:var(--chu-phu,#555555)}' +
    '.bdp-nut{display:inline-flex;align-items:center;justify-content:center;min-width:36px;min-height:36px;padding:0 10px;box-sizing:border-box;border:1px solid var(--xam,#D4D4D4);border-radius:10px;background:var(--trang,#FFFFFF);color:var(--chu,#111111);font:inherit;font-size:var(--co-13,13px);font-weight:600;line-height:1;cursor:pointer;text-decoration:none;white-space:nowrap}' +
    '.bdp-nut:hover{background:var(--nen,#F4F4F4)}.bdp-nut:disabled{opacity:.4;cursor:default;background:var(--trang,#FFFFFF)}' +
    '.bdp-nut[aria-pressed="true"]{background:var(--chu,#111111);color:var(--trang,#FFFFFF);border-color:var(--chu,#111111)}' +
    '.bdp-dong{border-color:transparent;font-size:var(--co-20,20px);font-weight:400}' +
    '.bdp-ho-so{background:var(--chu,#111111);color:var(--trang,#FFFFFF);border-color:var(--chu,#111111)}.bdp-ho-so:hover{background:var(--chu-3,#333333)}' +
    '.bdp-thanh{display:flex;align-items:center;flex-wrap:wrap;gap:6px;padding:8px 16px 0}' +
    '.bdp-tg{display:inline-flex;gap:4px}' +
    '.bdp-vt{font-size:var(--co-12,12px);color:var(--chu-phu,#555555);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:0 1 auto}' +
    '.bdp-gian{flex:1 1 0}' +
    '.bdp-ct{margin:0;padding:6px 16px 0;min-height:2.9em;font-size:var(--co-12,12px);line-height:1.45;font-variant-numeric:tabular-nums;color:var(--chu-3,#333333)}' +
    '.bdp-ct span{white-space:nowrap;margin-right:8px;display:inline-block}.bdp-ct i{font-style:normal;color:var(--chu-phu,#555555)}' +
    '.bdp-khung{position:relative;flex:1 1 0;min-height:0;margin:0 4px 0 8px}' +
    '.bdp-bd{position:absolute;inset:0}' +
    '.bdp-cho{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:var(--co-13,13px);color:var(--chu-phu,#555555);background:var(--trang,#FFFFFF)}.bdp-cho[hidden]{display:none}' +
    '.bdp-tang{color:var(--xanh,#0B7A35)}.bdp-giam{color:var(--do,#D71920)}.bdp-dung{color:var(--vang-dam,#A16207)}.bdp-nut[hidden]{display:none}' +
    '.bdp-chan{margin:0;padding:4px 16px 8px;font-size:var(--co-12,12px);color:var(--chu-phu,#555555)}' +
    '@media (max-width:600px){.bdp{width:calc(100vw - 12px);height:calc(100dvh - 12px);border-radius:10px}.bdp-dau{padding:6px 6px 6px 10px;gap:6px 8px}.bdp-ten{visibility:hidden}' +
    '.bdp-thanh{padding:6px 10px 0}.bdp-nut{min-width:40px;min-height:40px}.bdp-ct{padding:6px 10px 0;min-height:4.4em}.bdp-khung{margin:0 2px 0 4px}.bdp-chan{padding:4px 10px 6px}.bdp-vt{flex-basis:100%;order:9}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toi() { return !!(window.itccToi && window.itccToi()); }
  function dmy(s) { return s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4); }
  function phanTram(v) { return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2).replace('.', ',') + '%'; }
  function lop(v) { return v == null || !isFinite(v) ? '' : v > 0 ? 'bdp-tang' : v < 0 ? 'bdp-giam' : 'bdp-dung'; }
  function json(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(u + ': ' + r.status); return r.json(); }); }

  var tv = null;
  function taiThuVien() {
    if (window.LightweightCharts) return Promise.resolve();
    return tv || (tv = new Promise(function (ok, loi) {
      var s = document.createElement('script'); s.src = THU_VIEN; s.onload = function () { ok(); }; s.onerror = function () { tv = null; loi(new Error('thư viện biểu đồ')); };
      document.head.appendChild(s);
    }));
  }

  var hop, O = null, VT = 0, MA = '', KHUNG = 'D', lan = 0, SONG = null, TEN = null, tenTai = null, henSong = 0, demSong = 0, laTV = false;
  var chart, nen, kl, d20, d50, ngay = [], bars = [], idx = {}, ls = {}, tb20 = [], tb50 = [];
  function q(c) { return hop.querySelector(c); }

  function dung() {
    hop = document.createElement('dialog'); hop.className = 'bdp'; hop.setAttribute('aria-labelledby', 'bdp-ma');
    hop.innerHTML = '<div class="bdp-o" tabindex="-1">' +
      '<div class="bdp-dau"><h2 class="bdp-ma" id="bdp-ma"></h2><span class="bdp-ten"></span><span class="bdp-gia" aria-live="polite"></span>' +
      '<button type="button" class="bdp-nut bdp-dong" aria-label="Đóng" title="Đóng (Esc)">×</button></div>' +
      '<div class="bdp-thanh"><span class="bdp-tg" role="group" aria-label="Khung thời gian">' +
      '<button type="button" class="bdp-nut" data-k="D" aria-pressed="true" title="Nến ngày">1D</button><button type="button" class="bdp-nut" data-k="W" aria-pressed="false" title="Nến tuần">1W</button><button type="button" class="bdp-nut" data-k="M" aria-pressed="false" title="Nến tháng">1M</button></span>' +
      '<button type="button" class="bdp-nut bdp-lui" aria-label="Mã trước trong nhóm" title="Mã trước (phím ←)">‹</button><button type="button" class="bdp-nut bdp-toi" aria-label="Mã sau trong nhóm" title="Mã sau (phím →)">›</button>' +
      '<span class="bdp-vt"></span><span class="bdp-gian"></span><a class="bdp-nut bdp-ho-so" href="#">Mở hồ sơ mã</a></div>' +
      '<p class="bdp-ct" aria-hidden="true"></p>' +
      '<div class="bdp-khung"><div class="bdp-bd"></div><div class="bdp-cho" role="status">Đang tải biểu đồ…</div></div>' +
      '<p class="bdp-chan">Giá đã điều chỉnh. Không phải khuyến nghị đầu tư.</p></div>';
    document.body.appendChild(hop);
    q('.bdp-dong').addEventListener('click', function () { hop.close(); });
    q('.bdp-lui').addEventListener('click', function () { sang(-1); });
    q('.bdp-toi').addEventListener('click', function () { sang(1); });
    hop.addEventListener('click', function (e) { if (e.target === hop) hop.close(); });   // bấm ra ngoài hộp (vùng nền mờ)
    // Nghe ở document, không chỉ trong hộp: tiêu điểm rơi ra body (trang vẽ lại lúc vừa tải, bấm vào vùng biểu đồ) thì phím ← → vẫn đổi mã
    document.addEventListener('keydown', function (e) {
      if (!hop.open || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test((e.target && e.target.tagName) || '')) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); sang(-1); } else if (e.key === 'ArrowRight') { e.preventDefault(); sang(1); }
    });
    hop.addEventListener('close', function () {
      document.documentElement.style.overflow = cuon; lan++; clearInterval(henSong); henSong = 0;
      var e = O && O.tra ? O.tra(MA) : null; if (e && e.focus) e.focus();
    });
    [].forEach.call(hop.querySelectorAll('.bdp-tg button'), function (b) {
      b.addEventListener('click', function () {
        if (b.dataset.k === KHUNG) return;
        KHUNG = b.dataset.k;
        [].forEach.call(hop.querySelectorAll('.bdp-tg button'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        if (!ngay.length) return;
        var l = lan, m = MA;
        (KHUNG === 'D' ? Promise.resolve() : lichSu(m)).then(function () { if (l === lan) { ve(); khoang(); } });
      });
    });
  }
  var cuon = '';

  // ---------- nến ----------
  function gop() {   // nến tuần (từ thứ Hai), nến tháng: giống bieu-do-ve.js
    if (KHUNG === 'D') return ngay.slice();
    var o = [], key = null;
    ngay.forEach(function (b) {
      var k;
      if (KHUNG === 'W') { var d = new Date(b.time + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); k = d.toISOString().slice(0, 10); }
      else k = b.time.slice(0, 7);
      var c = o[o.length - 1];
      if (k !== key) { key = k; o.push({ time: b.time, open: b.open, high: b.high, low: b.low, close: b.close, vol: b.vol, tam: b.tam, ref: KHUNG === 'D' ? b.ref : 0 }); }
      else { c.high = Math.max(c.high, b.high); c.low = Math.min(c.low, b.low); c.close = b.close; c.vol += b.vol; if (b.tam) c.tam = b.tam; }
    });
    return o;
  }
  function trungBinh(n) {
    var o = [], s = 0;
    for (var i = 0; i < bars.length; i++) { s += bars[i].close; if (i >= n) s -= bars[i - n].close; o.push(i >= n - 1 ? s / n : null); }
    return o;
  }
  function mauNen() {
    return toi() ? { up: '#26D980', dn: '#FF4D5A', upT: '#8DEBBE', dnT: '#FF9EA5', klU: 'rgba(38,217,128,', klD: 'rgba(255,77,90,', a: '.6', aT: '.3' }
      : { up: '#0B7A35', dn: '#D71920', upT: '#7CC49A', dnT: '#EE8A8E', klU: 'rgba(11,122,53,', klD: 'rgba(215,25,32,', a: '.35', aT: '.18' };
  }
  function ve() {
    if (!chart) return;
    bars = gop(); idx = {}; bars.forEach(function (b, i) { idx[b.time] = i; });
    tb20 = trungBinh(20); tb50 = trungBinh(50);
    var mn = mauNen();
    nen.applyOptions({ upColor: mn.up, downColor: mn.dn, wickUpColor: mn.up, wickDownColor: mn.dn });
    nen.setData(bars.map(function (b) {
      var o = { time: b.time, open: b.open, high: b.high, low: b.low, close: b.close };
      if (b.tam) { o.color = o.wickColor = b.close >= b.open ? mn.upT : mn.dnT; }
      return o;
    }));
    kl.setData(bars.map(function (b, i) { return { time: b.time, value: b.vol, color: ((i && b.close < bars[i - 1].close) ? mn.klD : mn.klU) + (b.tam ? mn.aT : mn.a) + ')' }; }));
    var dl = function (a) { var o = []; a.forEach(function (v, i) { if (v != null) o.push({ time: bars[i].time, value: v }); }); return o; };
    d20.setData(dl(tb20)); d50.setData(dl(tb50));
    chu(null);
  }
  function khoang() {   // 1D: 6 tháng; 1W: 2 năm; 1M: 10 năm gần nhất
    var n = bars.length, so = KHUNG === 'D' ? 125 : KHUNG === 'W' ? 104 : 120;
    if (window.innerWidth <= 600 && KHUNG === 'D') so = 70;
    chart.timeScale().setVisibleLogicalRange({ from: Math.max(0, n - so) - 0.5, to: n + 1.5 });
  }
  function chu(b) {   // dòng O/H/L/C của nến đang rê, không rê thì nến cuối
    var e = q('.bdp-ct'); if (!bars.length) { e.textContent = ''; return; }
    b = b || bars[bars.length - 1];
    var i = idx[b.time], tr = i ? bars[i - 1] : null, moc = b.ref || (tr && !(b.tam && KHUNG === 'D') ? tr.close : 0);
    var ch = moc ? (b.close / moc - 1) * 100 : null, l = lop(ch);
    var k = function (t, v) { return '<span><i>' + t + '</i> <b class="' + l + '">' + nf2.format(v / 1000) + '</b></span>'; };
    e.innerHTML = '<span><b>' + dmy(b.time) + '</b></span>' + k('O', b.open) + k('H', b.high) + k('L', b.low) + k('C', b.close) +
      (ch === null ? '' : '<span><b class="' + l + '">' + phanTram(ch) + '</b></span>') + '<span><i>V</i> ' + nf.format(b.vol) + '</span>' +
      (tb20[i] != null ? '<span style="color:' + MA20 + '">MA20 <b>' + nf2.format(tb20[i] / 1000) + '</b></span>' : '') +
      (tb50[i] != null ? '<span style="color:' + MA50 + '">MA50 <b>' + nf2.format(tb50[i] / 1000) + '</b></span>' : '') +
      (b.tam ? '<span><i>tạm tính ' + esc(b.tam) + '</i></span>' : '');
  }
  function taoBieuDo() {
    if (chart) return;
    var L = window.LightweightCharts, ngayS = function (t) { return typeof t === 'string' ? t : t.year + '-' + ('0' + t.month).slice(-2) + '-' + ('0' + t.day).slice(-2); };
    chart = L.createChart(q('.bdp-bd'), {
      autoSize: true,
      layout: { attributionLogo: false, background: { color: '#FFFFFF' }, textColor: '#333333', fontFamily: getComputedStyle(document.body).fontFamily, fontSize: 12 },
      grid: { vertLines: { color: '#F1F1F1' }, horzLines: { color: '#F1F1F1' } },
      rightPriceScale: { borderColor: '#E5E5E5', scaleMargins: { top: 0.08, bottom: 0.24 } },
      timeScale: { borderColor: '#E5E5E5', rightOffset: 2,
        tickMarkFormatter: function (t, k) { var s = ngayS(t); return k === 0 ? s.slice(0, 4) : k === 1 ? 'Tháng ' + (+s.slice(5, 7)) : s.slice(8, 10) + '/' + s.slice(5, 7); } },
      crosshair: { mode: 0 },
      localization: { locale: 'vi-VN', timeFormatter: function (t) { return dmy(ngayS(t)); } },
      handleScale: { axisPressedMouseMove: true, mouseWheel: true, pinch: true },
      handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: false }
    });
    nen = chart.addSeries(L.CandlestickSeries, { priceFormat: { type: 'custom', minMove: 10, formatter: function (p) { return p < 0 ? '' : nf.format(Math.round(p)); } }, borderVisible: false, priceLineColor: '#555555' });
    kl = chart.addSeries(L.HistogramSeries, { priceScaleId: 'kl', priceFormat: { type: 'volume' }, lastValueVisible: false, priceLineVisible: false });
    chart.priceScale('kl').applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
    var duong = function (m) { return chart.addSeries(L.LineSeries, { color: m, lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false }); };
    d20 = duong(MA20); d50 = duong(MA50);
    chart.subscribeCrosshairMove(function (p) { chu(p && typeof p.time === 'string' ? bars[idx[p.time]] : null); });
    if (window.itccBD) window.itccBD(chart, function () { if (bars.length) ve(); });   // đổi chế độ sáng tối: nền, lưới, màu nến
  }

  // ---------- dữ liệu ----------
  function hang(r) { return { time: r[0], open: r[1], high: r[2], low: r[3], close: r[4], vol: r[5] }; }
  function lichSu(ma) {   // nến cũ hơn 500 phiên, chỉ cần cho 1W và 1M; ghép một lần cho mã đang xem
    var o = ls[ma] || (ls[ma] = { tai: null, gop: false });
    if (!o.tai) o.tai = json('assets/data/lich-su/' + ma.toLowerCase() + '.json').then(function (d) { return (d.bars || []).map(hang); }).catch(function () { return []; });
    return o.tai.then(function (cu) {
      if (ma !== MA || o.gop || !ngay.length) return;
      o.gop = true; var dau = ngay[0].time;
      ngay = cu.filter(function (b) { return b.time < dau; }).concat(ngay);
    });
  }
  function gioVN() { var v = new Date(Date.now() + 7 * 36e5); return { thu: v.getUTCDay(), ph: v.getUTCHours() * 60 + v.getUTCMinutes() }; }
  function trongGio() { var g = gioVN(); return g.thu > 0 && g.thu < 6 && g.ph >= 540 && g.ph <= 915; }
  function trongPhien(ma, l) {   // đọc giá trong phiên của mã đang xem: thêm hoặc thay nến hôm nay bằng giá tạm tính, đầu hộp theo giá mới
    var p = window.ITCC_PHIEN ? window.ITCC_PHIEN().catch(function () { return null; }) : Promise.resolve(null);
    p.then(function (ph) {
      var tok = ph && ph.access_token;
      var doc = function (bang) {
        var h = { apikey: SBK }; if (tok) h.Authorization = 'Bearer ' + tok;
        return fetch(SB + '/rest/v1/' + bang + '?select=ma,phien,mo,cao,thap,gia,kl,pct,tham_chieu,cap_nhat&ma=eq.' + encodeURIComponent(ma), { headers: h, cache: 'no-store' })
          .then(function (r) { return r.ok ? r.json() : []; }).then(function (a) { return a[0] || null; }).catch(function () { return null; });
      };
      return (tok ? doc('gia_hien_tai') : Promise.resolve(null)).then(function (d) { laTV = !!d; return d || doc('gia_khach'); });
    }).then(function (d) {
      if (l !== lan || !d || !ngay.length) return;
      var t = d.phien, cuoi = ngay[ngay.length - 1];
      if (!t || !d.gia || t < cuoi.time || (t === cuoi.time && !cuoi.tam)) return;   // file ngày đã có số chốt phiên
      if (SONG && SONG.cap_nhat === d.cap_nhat) return;                              // chưa có số mới
      SONG = d;
      var luc = new Date(Date.parse(d.cap_nhat) + 7 * 36e5).toISOString().slice(11, 16);
      var b = { time: t, open: +d.mo || +d.gia, high: +d.cao || +d.gia, low: +d.thap || +d.gia, close: +d.gia, vol: +d.kl || 0, tam: luc, ref: +d.tham_chieu || 0 };
      if (t === cuoi.time) ngay[ngay.length - 1] = b; else ngay.push(b);
      var r = chart.timeScale().getVisibleLogicalRange(), n0 = bars.length;
      ve(); dau();
      if (r && bars.length > n0) chart.timeScale().setVisibleLogicalRange({ from: r.from + 1, to: r.to + 1 });
    }).catch(function () { });
  }
  function nhipSong() {   // mỗi phút khi hộp đang mở: trong giờ giao dịch và tab đang hiện thì đọc lại (khách 5 phút/lần vì gói của khách đổi thưa)
    if (!hop || !hop.open || document.hidden || !trongGio() || !ngay.length) return;
    if (++demSong % (laTV ? 1 : 5)) return;
    trongPhien(MA, lan);
  }
  function tenCongTy() {   // tên công ty khi nơi gọi không đưa: bảng mã có hồ sơ, tải một lần
    return tenTai || (tenTai = json('assets/data/loc-ma.json').then(function (d) {
      var i = d.cot.indexOf('ma'), j = d.cot.indexOf('ten'); TEN = {};
      d.ma.forEach(function (r) { TEN[r[i]] = r[j]; });
    }).catch(function () { TEN = {}; }));
  }

  // ---------- mở, đổi mã ----------
  function giaHien() {   // giá và % ở đầu hộp: giá trong phiên vừa đọc, không có thì số nơi gọi đưa (Bảng điện), không có nữa thì nến cuối
    var t = O.thong ? O.thong(MA) || {} : {}, n = ngay.length, c = n ? ngay[n - 1] : null;
    if (SONG && SONG.ma === MA && c && c.tam) { var m = +SONG.tham_chieu || (n > 1 ? ngay[n - 2].close : 0); return { gia: +SONG.gia, pct: SONG.pct != null ? +SONG.pct : m ? (SONG.gia / m - 1) * 100 : null }; }
    if (t.gia) return { gia: t.gia, pct: t.pct };
    if (c) return { gia: c.close, pct: n > 1 ? (c.close / ngay[n - 2].close - 1) * 100 : null };
    return {};
  }
  function dau() {
    var t = O.thong ? O.thong(MA) || {} : {}, n = O.ds.length, g = giaHien(), ten = t.ten || (TEN && TEN[MA]) || '';
    q('.bdp-ma').textContent = MA;
    q('.bdp-ten').textContent = ten; q('.bdp-ten').title = ten;
    q('.bdp-gia').innerHTML = g.gia ? nf2.format(g.gia / 1000) + ' <small>nghìn đ</small>' + (g.pct == null || !isFinite(g.pct) ? '' : ' <span class="' + lop(g.pct) + '">' + phanTram(g.pct) + '</span>') : '';
    var hs = q('.bdp-ho-so'); hs.href = t.trang || (MA.toLowerCase() + '.html'); hs.setAttribute('aria-label', 'Mở hồ sơ mã ' + MA);
    q('.bdp-lui').disabled = VT <= 0; q('.bdp-toi').disabled = VT >= n - 1;
    q('.bdp-lui').hidden = q('.bdp-toi').hidden = n < 2;
    q('.bdp-vt').textContent = n < 2 ? '' : (O.nhom ? O.nhom + ' · ' : '') + (VT + 1) + '/' + n;
  }
  function sang(d) {
    var i = VT + d; if (!O || i < 0 || i >= O.ds.length) return;
    xem(i);
    var a = document.activeElement; if (!a || a.disabled || !hop.contains(a)) q('.bdp-o').focus();   // nút vừa mờ đi (đầu hoặc cuối nhóm): giữ tiêu điểm trong hộp
  }
  function xem(i) {
    VT = i; MA = O.ds[i]; SONG = null; var l = ++lan, ma = MA;
    dau();
    if (!TEN && !(O.thong && (O.thong(ma) || {}).ten)) tenCongTy().then(function () { if (l === lan) dau(); });
    var cho = q('.bdp-cho'); cho.hidden = false; cho.textContent = 'Đang tải biểu đồ…';
    ngay = []; bars = []; ls[ma] = null;
    Promise.all([taiThuVien(), json('assets/data/' + ma.toLowerCase() + '.json')]).then(function (r) {
      if (l !== lan) return;
      var b = r[1] && r[1].bars; if (!b || b.length < 2) throw new Error('không có nến');
      ngay = b.map(hang);
      return (KHUNG === 'D' ? Promise.resolve() : lichSu(ma)).then(function () {
        if (l !== lan) return;
        taoBieuDo(); ve(); khoang(); cho.hidden = true; dau();
        demSong = 0; trongPhien(ma, l);
      });
    }).catch(function () {   // không có file giá hoặc không nạp được thư viện: về hành vi cũ, sang trang hồ sơ
      if (l !== lan) return;
      var t = O.thong ? O.thong(ma) || {} : {}; location.href = t.trang || (ma.toLowerCase() + '.html');
    });
  }
  function mo(o) {
    if (!o || !o.ds || !o.ds.length) return false;
    if (!hop) dung();
    O = o;
    if (!hop.open) { cuon = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden'; hop.showModal(); }
    if (!henSong) henSong = setInterval(nhipSong, 60000);
    q('.bdp-o').focus();
    xem(Math.max(0, Math.min(o.ds.length - 1, o.i || 0)));
    return true;
  }
  window.ITCC_BD_HOP = { mo: mo };
})();
