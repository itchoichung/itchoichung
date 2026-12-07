/* itchoichung — Biểu đồ tín hiệu & kịch bản giao dịch (trang Tín hiệu, chỉ admin).
   Chỉ đọc bảng kich_ban (các mức do máy chủ tính sẵn mỗi tối) và vẽ; không chứa cách tính.
   Gọi: ITCC_KB(phanTu, api, token). Trạng thái lưu trên địa chỉ trang: #ma=STB&pp=BOT&k=6T */
(function () {
  var MAU = { mua1: '#E8750A', mua2: '#1F5FBF', chot: '#0B7A35', cat: '#A50F15', UP: '#0B7A35', DN: '#D71920', tb1: '#E5585E', tb2: '#4D4D4D' };
  var PP = { BOT: 'Bot 3 lớp', MA: 'MA20 / MA50' };
  var TT = {
    MUA: ['pos', 'Tín hiệu mua'], DANG_GIU: ['pos', 'Đang giữ'], CHO: ['mid', 'Chờ về vùng mua'],
    KHONG_DU_BIEN: ['mid', 'Không đủ biên lời'], THUNG_CAT_LO: ['neg', 'Đã thủng mức cắt lỗ'], BAN: ['neg', 'Tín hiệu bán'],
    KHONG_XU_HUONG: ['xam', 'Chưa có xu hướng tăng'], KHONG_TIN_HIEU: ['xam', 'Không có tín hiệu'], THANH_KHOAN_THAP: ['xam', 'Thanh khoản thấp']
  };
  var NHOM = [['MUA', 'Tín hiệu mua'], ['DANG_GIU', 'Đang giữ'], ['CHO', 'Chờ về vùng mua'], ['BAN', 'Tín hiệu bán']];
  var LOP = { UP: 'Uptrend', SIDE2: 'Sideway' };
  var KHUNG = { '3T': 63, '6T': 126, '1N': 260 };
  var MUC = [['chot_loi', 'Chốt lời', MAU.chot, 0], ['mua1', 'Mua 1', MAU.mua1, 0], ['mua2', 'Mua 2', MAU.mua2, 0], ['cat_loi1', 'Cắt lỗ 1', MAU.cat, 0], ['cat_loi2', 'Cắt lỗ 2', MAU.cat, 2]];
  var nf = new Intl.NumberFormat('vi-VN');
  function so(x) { return x == null || isNaN(x) ? '—' : nf.format(Math.round(x)); }
  function pt(x, n) { return (x >= 0 ? '+' : '−') + Math.abs(x * 100).toFixed(n == null ? 1 : n).replace('.', ',') + '%'; }
  function ngay(s) { return s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : ''; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tStr(t) { return typeof t === 'string' ? t : t.year + '-' + ('0' + t.month).slice(-2) + '-' + ('0' + t.day).slice(-2); }
  function phienSau(s, n) {   // n phiên giao dịch (bỏ thứ 7, chủ nhật) sau ngày s
    var d = new Date(s + 'T00:00:00Z'), o = [];
    while (o.length < n) { d.setUTCDate(d.getUTCDate() + 1); var w = d.getUTCDay(); if (w && w < 6) o.push(d.toISOString().slice(0, 10)); }
    return o;
  }

  var CSS = '.kb{display:flex;flex-direction:column;gap:12px}' +
    '.kb-dk{display:flex;flex-wrap:wrap;gap:8px;align-items:center}' +
    '.kb-tim{flex:0 1 180px;min-width:120px;height:40px;border:1px solid #D4D4D4;border-radius:10px;padding:0 12px;font:inherit;font-weight:700;text-transform:uppercase}' +
    '.kb-tim:focus{outline:2px solid #D71920;outline-offset:1px}' +
    '.kb-seg{display:inline-flex;border:1px solid #D4D4D4;border-radius:10px;overflow:hidden;height:40px}' +
    '.kb-seg button{border:0;background:#FFFFFF;font:inherit;font-size:14px;font-weight:600;color:#444444;padding:0 12px;cursor:pointer;min-width:44px}' +
    '.kb-seg button+button{border-left:1px solid #E5E5E5}.kb-seg button[aria-pressed="true"]{background:#111111;color:#FFFFFF}' +
    '.kb-bat{display:inline-flex;align-items:center;gap:6px;height:40px;padding:0 10px;border:1px solid #E5E5E5;border-radius:10px;font-size:14px;cursor:pointer;user-select:none}' +
    '.kb-co{display:flex;flex-wrap:wrap;gap:10px 20px}' +
    '.kb-nhom{display:flex;flex-direction:column;gap:6px;flex:none}.kb-nhom>span{font-size:12px;font-weight:600;color:#666666;white-space:nowrap}' +
    '.kb-nhom>div{display:flex;flex-wrap:wrap;gap:6px}.kb-nhom{flex:0 1 auto;min-width:0}' +
    '.kb-chip{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 10px;border:1px solid #E5E5E5;border-radius:999px;background:#FFFFFF;font:inherit;font-size:14px;font-weight:700;cursor:pointer;white-space:nowrap}' +
    '.kb-chip small{font-weight:500;color:#666666;font-size:12px}.kb-chip:hover{border-color:#999999}.kb-chip[aria-pressed="true"]{border-color:#111111;background:#111111;color:#FFFFFF}.kb-chip[aria-pressed="true"] small{color:#DDDDDD}' +
    '.kb-cham{width:8px;height:8px;border-radius:50%;flex:none}' +
    '.kb-the{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:1px;background:#EEEEEE;border:1px solid #EEEEEE;border-radius:12px;overflow:hidden}' +
    '.kb-the>div{background:#FFFFFF;padding:12px 14px;display:flex;flex-direction:column;gap:4px;min-width:0}' +
    '.kb-the span{font-size:12px;color:#666666}.kb-the b{font-size:18px;font-variant-numeric:tabular-nums}.kb-the small{font-size:12px;color:#555555}' +
    '.kb-dau{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px 12px}.kb-dau h3{margin:0;font-size:26px;font-weight:800}.kb-dau .sub{font-size:14px}' +
    '.kb-ghi{font-size:13px;color:#555555;margin:0}' +
    '.kb-bd{position:relative;height:460px;border:1px solid #EEEEEE;border-radius:12px;overflow:hidden}' +
    '.kb-cg{position:absolute;left:10px;top:8px;z-index:3;font-size:12px;line-height:1.5;color:#333333;background:rgba(255,255,255,.85);padding:4px 8px;border-radius:6px;pointer-events:none;font-variant-numeric:tabular-nums;max-width:calc(100% - 90px)}' +
    '.kb-cg b{font-size:13px}.kb-cg i{font-style:normal;display:inline-block;width:10px;height:2px;vertical-align:middle;margin:0 4px 0 8px}' +
    '.kb-vung{position:absolute;pointer-events:none;background:rgba(232,117,10,.12);border-top:1px dashed rgba(232,117,10,.6);border-bottom:1px dashed rgba(31,95,191,.6);display:none;z-index:2}' +
    '.kb-thang{display:flex;flex-direction:column;border:1px solid #EEEEEE;border-radius:12px;overflow:hidden}' +
    '.kb-thang>div{display:grid;grid-template-columns:minmax(0,1fr) auto 88px;gap:12px;align-items:center;padding:10px 14px;border-top:1px solid #F0F0F0;font-variant-numeric:tabular-nums}' +
    '.kb-thang>div:first-child{border-top:0}.kb-thang .gia-ht{background:#F7F7F7}' +
    '.kb-thang .ten{display:flex;align-items:center;gap:8px;min-width:0}.kb-thang .ten small{display:block;font-size:12px;color:#666666;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.kb-thang .gia{font-weight:700;text-align:right}.kb-thang .kc{text-align:right;font-weight:600}' +
    '.kb-vach{width:14px;height:3px;border-radius:2px;flex:none}' +
    '.tag.xam{background:#F0F0F0;color:#555555}' +
    '@media (max-width:640px){.kb-tim{flex:1 1 100%}.kb-seg button{padding:0 9px;font-size:13px}.kb-bat{flex:1 1 40%;justify-content:center;font-size:13px}' +
    '.kb-co{flex-wrap:nowrap;overflow-x:auto;padding-bottom:4px}.kb-nhom>div{flex-wrap:nowrap}.kb-nhom{flex:none}.kb-ohl{display:none}' +
    '.kb-the{grid-template-columns:1fr 1fr}.kb-the>div:last-child:nth-child(odd){grid-column:1/-1}.kb-cg{max-width:calc(100% - 70px)}.kb-bd{height:360px}.kb-dau h3{font-size:22px}.kb-the b{font-size:16px}.kb-thang>div{grid-template-columns:minmax(0,1fr) auto 70px;padding:10px 12px}}';

  window.ITCC_KB = function (box, api, token) {
    if (!document.getElementById('kb-css')) { var st = document.createElement('style'); st.id = 'kb-css'; st.textContent = CSS; document.head.appendChild(st); }
    var COT = 'ma,phuong_phap,ngay,xu_huong,trang_thai,lop,ngay_tin_hieu,gia,mua1,mua2,chot_loi,nguon_chot,cat_loi1,cat_loi2,ghi_chu';
    box.innerHTML = '<p class="sub">Đang tải biểu đồ…</p>';
    api('/rest/v1/kich_ban?select=' + COT, {}, token).then(function (ds) {
      if (!ds || !ds.length) { box.innerHTML = '<p class="sub">Chưa có kịch bản. Script chạy hằng tối sẽ ghi vào đây.</p>'; return; }
      var theo = {}; ds.forEach(function (r) { (theo[r.ma] = theo[r.ma] || {})[r.phuong_phap] = r; });
      var mas = Object.keys(theo).sort();
      var phien = ds.reduce(function (a, r) { return r.ngay > a ? r.ngay : a; }, '');

      // Cơ hội: gom các mã theo trạng thái, cả hai phương pháp
      var co = NHOM.map(function (n) {
        var ds2 = [];
        Object.keys(PP).forEach(function (pp) { mas.forEach(function (m) { var r = theo[m][pp]; if (r && r.trang_thai === n[0]) ds2.push(r); }); });
        return [n, ds2];
      }).filter(function (x) { return x[1].length; });
      var chamMau = { MUA: MAU.UP, DANG_GIU: MAU.mua2, CHO: MAU.mua1, BAN: MAU.DN };

      box.innerHTML = '<div class="kb">' +
        '<div class="kb-dk">' +
        '<input class="kb-tim" list="kb-ds" placeholder="Nhập mã…" aria-label="Mã cổ phiếu" autocomplete="off" spellcheck="false"><datalist id="kb-ds">' + mas.map(function (m) { return '<option value="' + m + '">'; }).join('') + '</datalist>' +
        '<span class="kb-seg kb-pp" role="group" aria-label="Phương pháp">' + Object.keys(PP).map(function (k) { return '<button type="button" data-v="' + k + '">' + PP[k] + '</button>'; }).join('') + '</span>' +
        '<span class="kb-seg kb-k" role="group" aria-label="Khung thời gian">' + Object.keys(KHUNG).map(function (k) { return '<button type="button" data-v="' + k + '">' + k + '</button>'; }).join('') + '</span>' +
        '<label class="kb-bat"><input type="checkbox" class="kb-tb" checked> Trung bình</label>' +
        '<label class="kb-bat"><input type="checkbox" class="kb-kb" checked> Kịch bản</label></div>' +
        (co.length ? '<div class="kb-co" aria-label="Cơ hội phiên ' + ngay(phien) + '">' + co.map(function (x) {
          return '<div class="kb-nhom"><span>' + x[0][1] + ' (' + x[1].length + ')</span><div>' + x[1].map(function (r) {
            return '<button type="button" class="kb-chip" data-ma="' + r.ma + '" data-pp="' + r.phuong_phap + '"><span class="kb-cham" style="background:' + chamMau[r.trang_thai] + '"></span>' + r.ma + ' <small>' + (r.phuong_phap === 'BOT' ? 'Bot' : 'MA') + '</small></button>';
          }).join('') + '</div></div>';
        }).join('') + '</div>' : '') +
        '<div class="kb-tom"></div>' +
        '<div class="kb-bd"><div class="kb-cg"></div><div class="kb-vung"></div></div>' +
        '<div class="kb-thang"></div>' +
        '<p class="kb-ghi">Các mức tính lại mỗi tối sau phiên. Kịch bản đang giữ cố định theo ngày tín hiệu. Đường kẻ mức bắt đầu từ ngày tín hiệu (Bot) hoặc 20 phiên gần nhất (MA). Không phải khuyến nghị đầu tư.</p></div>';

      var $ = function (s) { return box.querySelector(s); };
      var elTim = $('.kb-tim'), elBD = $('.kb-bd'), elVung = $('.kb-vung'), elCG = $('.kb-cg');
      var tt = { ma: null, pp: 'BOT', k: '6T' }, nenCache = {}, giaTP = {}, bars = [], hien = null, batDau = null;
      // đọc trạng thái trên địa chỉ trang
      location.hash.replace(/^#/, '').split('&').forEach(function (kv) { var a = kv.split('='); if (a[0] in tt && a[1]) tt[a[0]] = decodeURIComponent(a[1]).toUpperCase(); });
      if (!theo[tt.ma]) tt.ma = co.length ? co[0][1][0].ma : mas[0];
      if (!PP[tt.pp]) tt.pp = 'BOT';
      if (!KHUNG[tt.k]) tt.k = '6T';
      if (!/ma=/.test(location.hash) && co.length) tt.pp = co[0][1][0].phuong_phap;

      var chart = LightweightCharts.createChart(elBD, {
        autoSize: true,
        layout: { background: { color: '#FFFFFF' }, textColor: '#555555', fontFamily: "'Be Vietnam Pro', system-ui, sans-serif", fontSize: 12 },
        grid: { vertLines: { visible: false }, horzLines: { color: '#F2F2F2' } },
        rightPriceScale: { borderColor: '#E5E5E5', scaleMargins: { top: 0.12, bottom: 0.18 } },
        timeScale: { borderColor: '#E5E5E5', rightOffset: 2 }, crosshair: { mode: 0 },
        localization: { locale: 'vi-VN', priceFormatter: function (p) { return nf.format(Math.round(p)); }, timeFormatter: function (t) { return ngay(tStr(t)); } },
        handleScroll: { vertTouchDrag: false }
      });
      var nen = chart.addCandlestickSeries({ upColor: MAU.UP, downColor: MAU.DN, borderUpColor: MAU.UP, borderDownColor: MAU.DN, wickUpColor: MAU.UP, wickDownColor: MAU.DN,
        lastValueVisible: false, priceLineStyle: 3, priceLineColor: '#888888',
        // khung giá giãn để thấy các mức, trừ mức xa giá hiện tại trên 25% để nến không bị dẹt
        autoscaleInfoProvider: function (goc) {
          var a = goc(); if (!a || !a.priceRange || !hien || !$('.kb-kb').checked || !hien.gia) return a;
          MUC.forEach(function (m) {
            var g = +hien[m[0]]; if (!hien[m[0]] || Math.abs(g / hien.gia - 1) > 0.25) return;
            a.priceRange.minValue = Math.min(a.priceRange.minValue, g); a.priceRange.maxValue = Math.max(a.priceRange.maxValue, g);
          });
          return a;
        } });
      var kl = chart.addHistogramSeries({ priceScaleId: 'kl', priceFormat: { type: 'volume' }, lastValueVisible: false, priceLineVisible: false });
      chart.priceScale('kl').applyOptions({ scaleMargins: { top: 0.88, bottom: 0 }, visible: false });
      var tuongLai = chart.addLineSeries({ visible: false, lastValueVisible: false, priceLineVisible: false });
      var nhe = { lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false };
      var tb1 = chart.addLineSeries(Object.assign({ color: MAU.tb1 }, nhe)), tb2 = chart.addLineSeries(Object.assign({ color: MAU.tb2 }, nhe));
      var mucS = {};
      MUC.forEach(function (m) { mucS[m[0]] = chart.addLineSeries({ color: m[2], lineWidth: 2, lineStyle: m[3], priceLineVisible: false, lastValueVisible: true, title: m[1], crosshairMarkerVisible: false, autoscaleInfoProvider: function () { return null; } }); });
      var tbData = [[], []];

      function sma(b, n) { var o = [], s = 0; b.forEach(function (x, i) { s += x.close; if (i >= n) s -= b[i - n].close; if (i >= n - 1) o.push({ time: x.time, value: s / n }); }); return o; }
      function ema(b, n) { var o = [], k = 2 / (n + 1), e; b.forEach(function (x, i) { e = i ? x.close * k + e * (1 - k) : x.close; if (i >= n - 1) o.push({ time: x.time, value: e }); }); return o; }

      // Nhãn trên trục giá: mức nào cách mức đã hiện dưới 20px thì ẩn nhãn (đường vẫn còn, số có ở bảng)
      function nhanTruc() {
        if (!hien || !$('.kb-kb').checked) return;
        var ds2 = MUC.filter(function (m) { return hien[m[0]] != null; }).map(function (m) { return { k: m[0], y: mucS[m[0]].priceToCoordinate(+hien[m[0]]) }; })
          .filter(function (x) { return x.y != null; }).sort(function (a, b) { return a.y - b.y; });
        var truoc = -99;
        ds2.forEach(function (x) {
          var hienNhan = x.y - truoc >= 20, ten = (MUC.find(function (m) { return m[0] === x.k; }) || [])[1];
          mucS[x.k].applyOptions({ lastValueVisible: hienNhan, title: hienNhan ? ten : '' }); if (hienNhan) truoc = x.y;
        });
      }
      function veVung() {
        elVung.style.display = 'none';
        var r = hien; if (!r || !$('.kb-kb').checked || !r.mua1 || !batDau) return;
        var y1 = nen.priceToCoordinate(+r.mua1), y2 = nen.priceToCoordinate(+(r.mua2 || r.mua1 * 0.99));
        var x = chart.timeScale().timeToCoordinate(batDau);
        if (y1 == null || y2 == null) return;
        var rong = elBD.clientWidth - chart.priceScale('right').width();
        x = x == null ? 0 : Math.max(0, x);
        elVung.style.left = x + 'px'; elVung.style.width = Math.max(0, rong - x) + 'px';
        elVung.style.top = Math.min(y1, y2) + 'px'; elVung.style.height = Math.max(3, Math.abs(y2 - y1)) + 'px';
        elVung.style.display = 'block';
      }
      function lamMoi() { requestAnimationFrame(function () { nhanTruc(); veVung(); }); }
      chart.timeScale().subscribeVisibleLogicalRangeChange(lamMoi);
      if (window.ResizeObserver) new ResizeObserver(lamMoi).observe(elBD);

      // Chú giải góc trái: giá của phiên dưới con trỏ (mặc định phiên cuối) và giá trị đường trung bình
      function chuGiai(t) {
        if (!bars.length) { elCG.innerHTML = ''; return; }
        var i = t ? bars.findIndex(function (b) { return b.time === t; }) : bars.length - 1;
        if (i < 0) i = bars.length - 1;
        var b = bars[i], tr = i ? bars[i - 1].close : b.open, bot = tt.pp === 'BOT';
        function tbAt(arr) { var x = arr.find(function (p) { return p.time === b.time; }); return x ? so(x.value) : '—'; }
        elCG.innerHTML = '<b>' + tt.ma + '</b> ' + ngay(b.time) + '<span class="kb-ohl"> · Mở ' + so(b.open) + ' Cao ' + so(b.high) + ' Thấp ' + so(b.low) + '</span> · Đóng <b style="color:' + (b.close >= tr ? MAU.UP : MAU.DN) + '">' + so(b.close) + ' ' + pt(b.close / tr - 1) + '</b>' +
          ($('.kb-tb').checked ? '<br><i style="background:' + MAU.tb1 + '"></i>' + (bot ? 'EMA9 ' : 'MA20 ') + tbAt(tbData[0]) + '<i style="background:' + MAU.tb2 + '"></i>' + (bot ? 'EMA26 ' : 'MA50 ') + tbAt(tbData[1]) : '');
      }
      chart.subscribeCrosshairMove(function (p) { chuGiai(p && p.time ? tStr(p.time) : null); });

      function giaHienTai(r) {
        var x = giaTP[r.ma];
        return x && x.gia && x.phien > r.ngay ? { gia: +x.gia, nhan: 'Trong phiên ' + new Date(Date.parse(x.cap_nhat) + 7 * 36e5).toISOString().slice(11, 16) } : { gia: +r.gia, nhan: 'Đóng cửa ' + ngay(r.ngay) };
      }

      function veTom(r) {
        if (!r) { $('.kb-tom').innerHTML = '<p class="sub">' + tt.ma + ' chưa có dữ liệu theo phương pháp này.</p>'; return; }
        var g = giaHienTai(r), t = TT[r.trang_thai] || ['xam', r.trang_thai];
        var rr = r.mua1 && r.chot_loi && r.cat_loi1 && +r.mua1 > +r.cat_loi1 ? (r.chot_loi - r.mua1) / (r.mua1 - r.cat_loi1) : null;
        var o = '<div class="kb-dau"><h3>' + r.ma + '</h3><span class="tag ' + t[0] + '">' + t[1] + '</span><span class="sub">' + PP[r.phuong_phap] + (r.lop ? ' · ' + (LOP[r.lop] || r.lop) : '') + '</span></div>';
        var o2 = '<div class="kb-the">' +
          '<div><span>Giá hiện tại</span><b>' + so(g.gia) + '</b><small>' + g.nhan + '</small></div>' +
          '<div><span>Xu hướng</span><b>' + esc(r.xu_huong || '—') + '</b><small>' + (r.phuong_phap === 'BOT' ? 'Theo bộ lọc của bot' : 'Theo MA50') + '</small></div>';
        if (r.mua1) {
          o2 += '<div><span>Lãi tới chốt lời</span><b style="color:' + MAU.chot + '">' + (r.chot_loi ? pt(r.chot_loi / r.mua1 - 1) : '—') + '</b><small>tính từ Mua 1</small></div>' +
            '<div><span>Lời/lỗ kỳ vọng</span><b>' + (rr != null ? rr.toFixed(1).replace('.', ',') + ' : 1' : '—') + '</b><small>lãi tới chốt lời / lỗ tới cắt lỗ 1</small></div>';
        }
        if (r.ngay_tin_hieu) o2 += '<div><span>' + (r.trang_thai === 'BAN' ? 'Ngày tín hiệu bán' : 'Ngày tín hiệu') + '</span><b>' + ngay(r.ngay_tin_hieu) + '</b><small>' + (r.trang_thai === 'MUA' ? 'khớp giá mở cửa phiên sau' : '&nbsp;') + '</small></div>';
        o2 += '</div>';
        $('.kb-tom').innerHTML = '<div style="display:flex;flex-direction:column;gap:10px">' + o + o2 + (r.ghi_chu ? '<p class="kb-ghi">' + esc(r.ghi_chu) + '</p>' : '') + '</div>';
      }

      function veThang(r) {
        var el = $('.kb-thang');
        if (!r || !r.mua1) { el.style.display = 'none'; return; }
        el.style.display = '';
        var g = giaHienTai(r).gia, can = { chot_loi: r.nguon_chot || '', cat_loi1: '−5% từ Mua 1', cat_loi2: '−5% từ Mua 2', mua1: r.phuong_phap === 'MA' ? 'MA20' : (r.trang_thai === 'DANG_GIU' ? 'Giá đã mua' : 'Giá tín hiệu'), mua2: r.phuong_phap === 'MA' ? 'MA50' : 'Vùng hỗ trợ' };
        var dong = MUC.filter(function (m) { return r[m[0]] != null; }).map(function (m) { return { gia: +r[m[0]], html: '<div><span class="ten"><span class="kb-vach" style="background:' + m[2] + '"></span><span>' + m[1] + '<small>' + esc(can[m[0]]) + '</small></span></span><span class="gia">' + so(r[m[0]]) + '</span><span class="kc" style="color:' + (r[m[0]] >= g ? MAU.UP : MAU.DN) + '">' + pt(r[m[0]] / g - 1) + '</span></div>' }; });
        dong.push({ gia: g, html: '<div class="gia-ht"><span class="ten"><span class="kb-vach" style="background:#888888"></span><span><b>Giá hiện tại</b></span></span><span class="gia">' + so(g) + '</span><span class="kc">0,0%</span></div>' });
        el.innerHTML = dong.sort(function (a, b) { return b.gia - a.gia; }).map(function (d) { return d.html; }).join('');
      }

      function veMuc() {
        var r = hien, bat = $('.kb-kb').checked;
        MUC.forEach(function (m) { mucS[m[0]].setData([]); });
        batDau = null;
        if (r && r.mua1 && bat && bars.length) {
          var n = bars.length, coNgay = r.ngay_tin_hieu && bars.some(function (b) { return b.time === r.ngay_tin_hieu; });
          batDau = r.phuong_phap === 'BOT' && coNgay ? r.ngay_tin_hieu : bars[Math.max(0, n - 20)].time;
          var het = phienSau(bars[n - 1].time, 10).pop();
          MUC.forEach(function (m) { if (r[m[0]] != null) mucS[m[0]].setData([{ time: batDau, value: +r[m[0]] }, { time: het, value: +r[m[0]] }]); });
        }
        veTom(r); veThang(r); lamMoi(); setTimeout(lamMoi, 150);
      }

      function datKhung() {
        var n = bars.length, k = KHUNG[tt.k];
        if (n) chart.timeScale().setVisibleLogicalRange({ from: Math.max(0, n - k), to: n + 10 });
      }

      function nutBam() {
        box.querySelectorAll('.kb-pp button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-v') === tt.pp); });
        box.querySelectorAll('.kb-k button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-v') === tt.k); });
        box.querySelectorAll('.kb-chip').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-ma') === tt.ma && b.getAttribute('data-pp') === tt.pp); });
        elTim.value = tt.ma;
        history.replaceState(null, '', location.pathname + location.search + '#ma=' + tt.ma + '&pp=' + tt.pp + '&k=' + tt.k);
      }

      function veTrungBinh() {
        var on = $('.kb-tb').checked, bot = tt.pp === 'BOT';
        tbData = [bot ? ema(bars, 9) : sma(bars, 20), bot ? ema(bars, 26) : sma(bars, 50)];
        tb1.setData(on ? tbData[0] : []); tb2.setData(on ? tbData[1] : []);
      }

      function hienThi(doiMa) {
        var ma = tt.ma; hien = (theo[ma] || {})[tt.pp] || null; nutBam();
        var lay = nenCache[ma] ? Promise.resolve(nenCache[ma]) : api('/rest/v1/kich_ban?select=nen&ma=eq.' + encodeURIComponent(ma) + '&limit=1', {}, token).then(function (a) {
          return (nenCache[ma] = ((a[0] || {}).nen || []).map(function (x) { return { time: x[0], open: x[1], high: x[2], low: x[3], close: x[4], value: x[5] }; }));
        });
        var tp = giaTP[ma] !== undefined ? Promise.resolve() : api('/rest/v1/gia_hien_tai?select=ma,phien,gia,cap_nhat&ma=eq.' + encodeURIComponent(ma), {}, token)
          .then(function (a) { giaTP[ma] = a[0] || null; }).catch(function () { giaTP[ma] = null; });
        Promise.all([lay, tp]).then(function (k) {
          if (ma !== tt.ma) return;   // đã chọn mã khác trong lúc tải
          if (doiMa) {
            bars = k[0];
            nen.setData(bars);
            kl.setData(bars.map(function (b) { return { time: b.time, value: b.value, color: b.close >= b.open ? 'rgba(11,122,53,.22)' : 'rgba(215,25,32,.22)' }; }));
            tuongLai.setData(bars.length ? phienSau(bars[bars.length - 1].time, 10).map(function (t) { return { time: t }; }) : []);
          }
          veTrungBinh();
          var r = hien;
          nen.setMarkers(r && r.ngay_tin_hieu && bars.some(function (b) { return b.time === r.ngay_tin_hieu; }) ?
            [{ time: r.ngay_tin_hieu, position: r.trang_thai === 'BAN' ? 'aboveBar' : 'belowBar', color: r.trang_thai === 'BAN' ? MAU.DN : MAU.mua1, shape: r.trang_thai === 'BAN' ? 'arrowDown' : 'arrowUp', text: r.trang_thai === 'BAN' ? 'Bán' : 'Mua' }] : []);
          veMuc(); chuGiai(null);
          if (doiMa) datKhung();
        }).catch(function () { $('.kb-tom').innerHTML = '<p class="sub">Không tải được dữ liệu giá của ' + esc(ma) + '.</p>'; });
      }

      function chonMa(ma, pp) {
        ma = String(ma || '').trim().toUpperCase(); if (!theo[ma]) return false;
        var doi = ma !== tt.ma; tt.ma = ma; if (pp && PP[pp]) tt.pp = pp; hienThi(doi); return true;
      }
      elTim.addEventListener('change', function () { if (!chonMa(elTim.value)) elTim.value = tt.ma; });
      elTim.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); if (!chonMa(elTim.value)) elTim.value = tt.ma; elTim.blur(); } });
      elTim.addEventListener('focus', function () { elTim.select(); });
      box.querySelectorAll('.kb-pp button').forEach(function (b) { b.addEventListener('click', function () { tt.pp = b.getAttribute('data-v'); hienThi(false); }); });
      box.querySelectorAll('.kb-k button').forEach(function (b) { b.addEventListener('click', function () { tt.k = b.getAttribute('data-v'); nutBam(); datKhung(); }); });
      box.querySelectorAll('.kb-chip').forEach(function (b) { b.addEventListener('click', function () { chonMa(b.getAttribute('data-ma'), b.getAttribute('data-pp')); }); });
      $('.kb-tb').addEventListener('change', function () { veTrungBinh(); chuGiai(null); });
      $('.kb-kb').addEventListener('change', function () { veMuc(); });
      // bấm mã trong bảng vị thế / tín hiệu bên dưới để xem biểu đồ
      ITCC_KB.chonMa = function (ma) { if (chonMa(ma, 'BOT')) box.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
      hienThi(true);
    }).catch(function () { box.innerHTML = '<p class="sub">Không tải được kịch bản. Thử tải lại trang.</p>'; });
  };
})();
