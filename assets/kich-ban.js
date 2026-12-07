/* itchoichung — Biểu đồ tín hiệu & kịch bản giao dịch (trang Tín hiệu, chỉ admin).
   Chỉ đọc bảng kich_ban (các mức do máy chủ tính sẵn mỗi tối) và vẽ: nến, đường trung bình, 4 mức Mua 1, Mua 2, Chốt lời, Cắt lỗ.
   Gọi: ITCC_KB(phanTu, api, token). */
(function () {
  var MAU = { mua1: '#E8750A', mua2: '#1F5FBF', chot: '#0B7A35', cat: '#A50F15', UP: '#0B7A35', DN: '#D71920' };
  var PP = { BOT: 'Chiến lược bot (3 lớp)', MA: 'MA20 / MA50' };
  var TT = {
    MUA: ['pos', 'Tín hiệu mua'], DANG_GIU: ['pos', 'Đang giữ'], CHO: ['mid', 'Chờ về vùng mua'],
    KHONG_DU_BIEN: ['mid', 'Không đủ biên lời'], THUNG_CAT_LO: ['neg', 'Đã thủng mức cắt lỗ'], BAN: ['neg', 'Tín hiệu bán'],
    KHONG_XU_HUONG: ['mid', 'Chưa có xu hướng tăng'], KHONG_TIN_HIEU: ['mid', 'Không có tín hiệu'], THANH_KHOAN_THAP: ['mid', 'Thanh khoản thấp, bot bỏ qua']
  };
  var UU_TIEN = { MUA: 0, DANG_GIU: 1, CHO: 2, BAN: 3, KHONG_DU_BIEN: 4, THUNG_CAT_LO: 5 };
  var LOP = { UP: 'Uptrend', SIDE2: 'Sideway' };
  var KHUNG = { '3T': 63, '6T': 126, '1N': 260 };
  var nf = new Intl.NumberFormat('vi-VN');
  function so(x) { return x == null ? '—' : nf.format(Math.round(x)); }
  function pt(x) { return (x >= 0 ? '+' : '−') + Math.abs(x * 100).toFixed(1).replace('.', ',') + '%'; }
  function ngay(s) { return s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : ''; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  window.ITCC_KB = function (box, api, token) {
    var COT = 'ma,phuong_phap,ngay,xu_huong,trang_thai,lop,ngay_tin_hieu,gia,mua1,mua2,chot_loi,nguon_chot,cat_loi1,cat_loi2,ghi_chu';
    box.innerHTML = '<p class="sub">Đang tải biểu đồ…</p>';
    api('/rest/v1/kich_ban?select=' + COT, {}, token).then(function (ds) {
      if (!ds || !ds.length) { box.innerHTML = '<p class="sub">Chưa có kịch bản. Script chạy hằng tối sẽ ghi vào đây.</p>'; return; }
      var theo = {}; ds.forEach(function (r) { (theo[r.ma] = theo[r.ma] || {})[r.phuong_phap] = r; });
      var mas = Object.keys(theo).sort(function (a, b) {
        var ua = Math.min(UU_TIEN[(theo[a].BOT || {}).trang_thai] != null ? UU_TIEN[theo[a].BOT.trang_thai] : 9, UU_TIEN[(theo[a].MA || {}).trang_thai] != null ? UU_TIEN[theo[a].MA.trang_thai] + 0.5 : 9);
        var ub = Math.min(UU_TIEN[(theo[b].BOT || {}).trang_thai] != null ? UU_TIEN[theo[b].BOT.trang_thai] : 9, UU_TIEN[(theo[b].MA || {}).trang_thai] != null ? UU_TIEN[theo[b].MA.trang_thai] + 0.5 : 9);
        return ua - ub || (a < b ? -1 : 1);
      });
      function nhanMa(m) {
        var b = (theo[m].BOT || {}).trang_thai, a = (theo[m].MA || {}).trang_thai, g = [];
        if (b === 'MUA' || b === 'DANG_GIU' || b === 'BAN') g.push('bot: ' + TT[b][1].toLowerCase());
        if (a === 'MUA' || a === 'CHO') g.push('MA: ' + TT[a][1].toLowerCase());
        return m + (g.length ? ' · ' + g.join(', ') : '');
      }
      var chon = 'border:1px solid #D9D9D9;border-radius:8px;padding:6px 10px;font:inherit;background:#FFFFFF';
      box.innerHTML =
        '<div class="kb-dk" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px">' +
        '<select class="kb-ma" aria-label="Mã" style="' + chon + '">' + mas.map(function (m) { return '<option value="' + m + '">' + esc(nhanMa(m)) + '</option>'; }).join('') + '</select>' +
        '<select class="kb-pp" aria-label="Phương pháp" style="' + chon + '">' + Object.keys(PP).map(function (k) { return '<option value="' + k + '">' + PP[k] + '</option>'; }).join('') + '</select>' +
        '<span class="kb-khung" role="group" aria-label="Khung thời gian" style="display:inline-flex;gap:4px">' + Object.keys(KHUNG).map(function (k) { return '<button type="button" data-k="' + k + '" style="' + chon + ';cursor:pointer">' + k + '</button>'; }).join('') + '</span>' +
        '<label style="display:inline-flex;gap:4px;align-items:center"><input type="checkbox" class="kb-tb" checked> Đường trung bình</label>' +
        '<label style="display:inline-flex;gap:4px;align-items:center"><input type="checkbox" class="kb-kb" checked> Kịch bản</label></div>' +
        '<div class="kb-tt" style="margin-bottom:8px"></div>' +
        '<div class="kb-bd" style="position:relative;height:420px;border:1px solid #EEEEEE;border-radius:8px;overflow:hidden"><div class="kb-vung" style="position:absolute;left:0;pointer-events:none;background:rgba(232,117,10,.10);display:none;z-index:2"></div></div>' +
        '<div class="kb-bang" style="margin-top:10px"></div>';
      var $ = function (s) { return box.querySelector(s); };
      var elMa = $('.kb-ma'), elPP = $('.kb-pp'), elBD = $('.kb-bd'), elVung = $('.kb-vung');
      var khung = '6T', nenCache = {}, giaTP = {};
      var chart = LightweightCharts.createChart(elBD, {
        autoSize: true,
        layout: { background: { color: '#FFFFFF' }, textColor: '#555555', fontFamily: "'Be Vietnam Pro', system-ui, sans-serif" },
        grid: { vertLines: { color: '#F2F2F2' }, horzLines: { color: '#F2F2F2' } },
        rightPriceScale: { borderColor: '#E5E5E5' }, timeScale: { borderColor: '#E5E5E5' }, crosshair: { mode: 0 },
        localization: { locale: 'vi-VN', priceFormatter: function (p) { return nf.format(Math.round(p)); }, timeFormatter: function (t) { return ngay(typeof t === 'string' ? t : t.year + '-' + ('0' + t.month).slice(-2) + '-' + ('0' + t.day).slice(-2)); } },
        handleScroll: { vertTouchDrag: false }
      });
      // khung giá tự giãn để thấy các mức kịch bản, trừ mức quá xa giá hiện tại (trên 25%) để nến không bị dẹt
      var nen = chart.addCandlestickSeries({ upColor: MAU.UP, downColor: MAU.DN, borderUpColor: MAU.UP, borderDownColor: MAU.DN, wickUpColor: MAU.UP, wickDownColor: MAU.DN,
        autoscaleInfoProvider: function (goc) {
          var a = goc(); if (!a || !a.priceRange || !hien || !$('.kb-kb').checked || !hien.gia) return a;
          ['mua1', 'mua2', 'chot_loi', 'cat_loi1', 'cat_loi2'].forEach(function (k) {
            var g = +hien[k]; if (!hien[k] || Math.abs(g / hien.gia - 1) > 0.25) return;
            a.priceRange.minValue = Math.min(a.priceRange.minValue, g); a.priceRange.maxValue = Math.max(a.priceRange.maxValue, g);
          });
          return a;
        } });
      var kl = chart.addHistogramSeries({ priceScaleId: '', priceFormat: { type: 'volume' }, lastValueVisible: false, priceLineVisible: false });
      kl.priceScale().applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
      var tb1 = chart.addLineSeries({ color: '#E5585E', lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
      var tb2 = chart.addLineSeries({ color: '#4D4D4D', lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
      var duong = [], hien = null;

      function sma(b, n) { var o = [], s = 0; b.forEach(function (x, i) { s += x.close; if (i >= n) s -= b[i - n].close; if (i >= n - 1) o.push({ time: x.time, value: s / n }); }); return o; }
      function ema(b, n) { var o = [], k = 2 / (n + 1), e; b.forEach(function (x, i) { e = i ? x.close * k + e * (1 - k) : x.close; if (i >= n - 1) o.push({ time: x.time, value: e }); }); return o; }

      function veVung() {
        var r = hien; elVung.style.display = 'none';
        if (!r || !$('.kb-kb').checked || !r.mua1) return;
        var duoi = r.mua2 || r.mua1 * 0.99;
        var y1 = nen.priceToCoordinate(r.mua1), y2 = nen.priceToCoordinate(duoi);
        if (y1 == null || y2 == null) return;
        elVung.style.top = Math.min(y1, y2) + 'px'; elVung.style.height = Math.max(2, Math.abs(y2 - y1)) + 'px';
        elVung.style.width = (elBD.clientWidth - chart.priceScale('right').width()) + 'px';
        elVung.style.display = 'block';
      }
      chart.timeScale().subscribeVisibleLogicalRangeChange(function () { requestAnimationFrame(veVung); });
      if (window.ResizeObserver) new ResizeObserver(function () { requestAnimationFrame(veVung); }).observe(elBD);

      function datKhung() {
        var n = nen.data().length, k = KHUNG[khung];
        if (n) chart.timeScale().setVisibleLogicalRange({ from: Math.max(0, n - k), to: n + 2 });
        box.querySelectorAll('.kb-khung button').forEach(function (b) { var on = b.getAttribute('data-k') === khung; b.style.background = on ? '#111111' : '#FFFFFF'; b.style.color = on ? '#FFFFFF' : '#111111'; });
      }

      function giaHienTai(r) {
        var x = giaTP[r.ma];
        return x && x.gia && x.phien > r.ngay ? { gia: x.gia, nhan: 'trong phiên ' + new Date(Date.parse(x.cap_nhat) + 7 * 36e5).toISOString().slice(11, 16) } : { gia: r.gia, nhan: 'đóng cửa ' + ngay(r.ngay).slice(0, 5) };
      }

      function veMuc() {
        duong.forEach(function (d) { nen.removePriceLine(d); }); duong = [];
        var r = hien; if (!r) return;
        var ds = [['mua1', 'Mua 1', MAU.mua1, 0], ['mua2', 'Mua 2', MAU.mua2, 0], ['chot_loi', 'Chốt lời', MAU.chot, 0], ['cat_loi1', 'Cắt lỗ 1', MAU.cat, 0], ['cat_loi2', 'Cắt lỗ 2', MAU.cat, 2]]
          .filter(function (m) { return r[m[0]] != null; });
        if ($('.kb-kb').checked) {
          // tránh chồng nhãn trên trục giá: mức sát mức trước (dưới 0,8%) thì ẩn nhãn trục, vẫn còn đường và bảng bên dưới
          var truoc = null;
          ds.slice().sort(function (a, b) { return r[b[0]] - r[a[0]]; }).forEach(function (m) {
            var gia = +r[m[0]], sat = truoc != null && Math.abs(truoc / gia - 1) < 0.008;
            duong.push(nen.createPriceLine({ price: gia, color: m[2], lineWidth: 2, lineStyle: m[3], axisLabelVisible: !sat, title: sat ? '' : m[1] }));
            if (!sat) truoc = gia;
          });
        }
        var g = giaHienTai(r), t = TT[r.trang_thai] || ['mid', r.trang_thai];
        var rr = r.mua1 && r.chot_loi && r.cat_loi1 && r.mua1 > r.cat_loi1 ? (r.chot_loi - r.mua1) / (r.mua1 - r.cat_loi1) : null;
        $('.kb-tt').innerHTML = '<span class="tag ' + t[0] + '">' + t[1] + '</span> <b>' + r.ma + '</b> · ' + PP[r.phuong_phap] +
          (r.lop ? ' · ' + (LOP[r.lop] || r.lop) : '') + ' · Xu hướng: <b>' + esc(r.xu_huong || '—') + '</b>' +
          (r.ngay_tin_hieu ? ' · Tín hiệu ' + ngay(r.ngay_tin_hieu) : '') + ' · Giá ' + so(g.gia) + ' (' + g.nhan + ')' +
          (rr != null ? ' · Lời/lỗ kỳ vọng <b>' + rr.toFixed(1).replace('.', ',') + ':1</b>' : '') +
          (r.ghi_chu ? '<div class="sub" style="margin-top:4px">' + esc(r.ghi_chu) + '</div>' : '');
        $('.kb-bang').innerHTML = ds.length ? '<div style="overflow-x:auto"><table class="rt"><thead><tr><th>Mức</th><th class="r">Giá</th><th class="r">So với giá</th><th>Ghi chú</th></tr></thead><tbody>' +
          ds.map(function (m) {
            var gia = +r[m[0]], ghi = m[0] === 'chot_loi' ? esc(r.nguon_chot || '') : m[0] === 'cat_loi1' ? '−5% từ Mua 1' : m[0] === 'cat_loi2' ? '−5% từ Mua 2' : '';
            return '<tr><td style="white-space:nowrap"><span style="display:inline-block;width:14px;height:3px;background:' + m[2] + ';vertical-align:middle;margin-right:6px"></span>' + m[1] + '</td><td class="r">' + so(gia) + '</td><td class="r" style="white-space:nowrap">' + (g.gia ? pt(gia / g.gia - 1) : '—') + '</td><td>' + ghi + '</td></tr>';
          }).join('') + '</tbody></table></div>' : '<p class="sub">Phương pháp này chưa có kịch bản cho mã đang chọn.</p>';
        requestAnimationFrame(veVung); setTimeout(veVung, 120); setTimeout(veVung, 400);
      }

      function veTrungBinh(bars) {
        var on = $('.kb-tb').checked, bot = elPP.value === 'BOT';
        tb1.applyOptions({ visible: on, title: bot ? 'EMA9' : 'MA20' }); tb2.applyOptions({ visible: on, title: bot ? 'EMA26' : 'MA50' });
        tb1.setData(bot ? ema(bars, 9) : sma(bars, 20)); tb2.setData(bot ? ema(bars, 26) : sma(bars, 50));
      }

      function hienThi(doiMa) {
        var ma = elMa.value, r = (theo[ma] || {})[elPP.value];
        hien = r || null;
        var lay = nenCache[ma] ? Promise.resolve(nenCache[ma]) : api('/rest/v1/kich_ban?select=nen&ma=eq.' + encodeURIComponent(ma) + '&limit=1', {}, token).then(function (a) {
          var bars = ((a[0] || {}).nen || []).map(function (x) { return { time: x[0], open: x[1], high: x[2], low: x[3], close: x[4], value: x[5] }; });
          return (nenCache[ma] = bars);
        });
        var tp = giaTP[ma] !== undefined ? Promise.resolve() : api('/rest/v1/gia_hien_tai?select=ma,phien,gia,cap_nhat&ma=eq.' + encodeURIComponent(ma), {}, token)
          .then(function (a) { giaTP[ma] = a[0] || null; }).catch(function () { giaTP[ma] = null; });
        Promise.all([lay, tp]).then(function (k) {
          var bars = k[0];
          if (doiMa) {
            nen.setData(bars);
            kl.setData(bars.map(function (b) { return { time: b.time, value: b.value, color: b.close >= b.open ? 'rgba(11,122,53,.25)' : 'rgba(215,25,32,.25)' }; }));
          }
          veTrungBinh(bars);
          nen.setMarkers(r && r.ngay_tin_hieu && bars.some(function (b) { return b.time === r.ngay_tin_hieu; }) ?
            [{ time: r.ngay_tin_hieu, position: 'belowBar', color: r.trang_thai === 'BAN' ? MAU.DN : MAU.mua1, shape: r.trang_thai === 'BAN' ? 'arrowDown' : 'arrowUp', text: r.trang_thai === 'BAN' ? 'Bán' : 'Mua' }] : []);
          veMuc();
          if (doiMa) datKhung();
        }).catch(function () { $('.kb-tt').innerHTML = '<p class="sub">Không tải được dữ liệu giá của ' + esc(ma) + '.</p>'; });
      }

      elMa.addEventListener('change', function () { hienThi(true); });
      elPP.addEventListener('change', function () { hienThi(false); });
      $('.kb-tb').addEventListener('change', function () { hienThi(false); });
      $('.kb-kb').addEventListener('change', veMuc);
      box.querySelectorAll('.kb-khung button').forEach(function (b) { b.addEventListener('click', function () { khung = b.getAttribute('data-k'); datKhung(); }); });
      // bấm mã trong bảng vị thế / tín hiệu bên dưới để xem biểu đồ
      ITCC_KB.chonMa = function (ma) { if (!theo[ma]) return; elMa.value = ma; hienThi(true); box.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
      hienThi(true);
    }).catch(function () { box.innerHTML = '<p class="sub">Không tải được kịch bản. Thử tải lại trang.</p>'; });
  };
})();
