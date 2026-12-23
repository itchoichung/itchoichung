/* itchoichung — Công thức chỉ báo kỹ thuật phổ biến (công thức chuẩn, ai cũng tra được) cho biểu đồ trang Tín hiệu.
   Mỗi hàm nhận mảng nến {time, open, high, low, close, value} và trả mảng cùng độ dài; phần tử null là chưa đủ dữ liệu.
   Không chứa thuật toán tín hiệu hay kịch bản của bot (các mức đó tính trên máy nhà). */
(function () {
  function rong(n) { var o = new Array(n); for (var i = 0; i < n; i++) o[i] = null; return o; }
  function dau(v) { for (var i = 0; i < v.length; i++) if (v[i] != null) return i; return v.length; }
  function cot(b, k) { return b.map(function (x) { return x[k]; }); }

  // Trung bình cộng n phiên
  function sma(v, n) {
    var o = rong(v.length), f = dau(v), s = 0;
    for (var i = f; i < v.length; i++) { s += v[i]; if (i - f >= n) s -= v[i - n]; if (i - f >= n - 1) o[i] = s / n; }
    return o;
  }
  // Trung bình hàm mũ (hệ số 2/(n+1), mồi bằng giá đầu tiên)
  function ema(v, n) {
    var o = rong(v.length), f = dau(v), k = 2 / (n + 1), e;
    for (var i = f; i < v.length; i++) { e = i === f ? v[i] : v[i] * k + e * (1 - k); if (i - f >= n - 1) o[i] = e; }
    return o;
  }
  // Trung bình làm mượt kiểu Wilder (dùng cho RSI, ADX)
  function wilder(v, n) {
    var o = rong(v.length), f = dau(v), s = 0, e;
    for (var i = f; i < v.length; i++) {
      if (i - f < n) { s += v[i]; if (i - f === n - 1) { e = s / n; o[i] = e; } }
      else { e = (e * (n - 1) + v[i]) / n; o[i] = e; }
    }
    return o;
  }

  function bollinger(b, n, m) {
    var c = cot(b, 'close'), giua = sma(c, n), tren = rong(c.length), duoi = rong(c.length);
    for (var i = n - 1; i < c.length; i++) {
      var s = 0; for (var j = i - n + 1; j <= i; j++) s += (c[j] - giua[i]) * (c[j] - giua[i]);
      var sd = Math.sqrt(s / n); tren[i] = giua[i] + m * sd; duoi[i] = giua[i] - m * sd;
    }
    return { giua: giua, tren: tren, duoi: duoi };
  }

  function rsi(b, n) {
    var c = cot(b, 'close'), tang = rong(c.length), giam = rong(c.length), o = rong(c.length);
    for (var i = 1; i < c.length; i++) { var d = c[i] - c[i - 1]; tang[i] = Math.max(d, 0); giam[i] = Math.max(-d, 0); }
    var at = wilder(tang, n), ag = wilder(giam, n);
    for (i = 0; i < c.length; i++) if (at[i] != null) o[i] = ag[i] === 0 ? 100 : 100 - 100 / (1 + at[i] / ag[i]);
    return o;
  }

  function macd(b, nhanh, cham, tin) {
    var c = cot(b, 'close'), e1 = ema(c, nhanh), e2 = ema(c, cham), m = rong(c.length), h = rong(c.length);
    for (var i = 0; i < c.length; i++) if (e1[i] != null && e2[i] != null) m[i] = e1[i] - e2[i];
    var s = ema(m, tin);
    for (i = 0; i < c.length; i++) if (s[i] != null) h[i] = m[i] - s[i];
    return { macd: m, tin: s, hist: h };
  }

  // Supertrend (n, m): gia = đường đang dùng (dưới giá khi tăng, trên giá khi giảm), huong = 1 / -1
  function supertrend(b, n, m) {
    var L = b.length, tr = b.map(function (x, i) { return i ? Math.max(x.high - x.low, Math.abs(x.high - b[i - 1].close), Math.abs(x.low - b[i - 1].close)) : x.high - x.low; });
    var atr = wilder(tr, n), gia = rong(L), huong = rong(L), tren, duoi, h = 1;
    for (var i = n - 1; i < L; i++) {
      var hl = (b[i].high + b[i].low) / 2, u = hl + m * atr[i], d = hl - m * atr[i], c = b[i].close;
      if (tren == null) { tren = u; duoi = d; }
      else {
        var ct = b[i - 1].close; h = c > tren ? 1 : c < duoi ? -1 : h;
        tren = u < tren || ct > tren ? u : tren; duoi = d > duoi || ct < duoi ? d : duoi;
      }
      gia[i] = h > 0 ? duoi : tren; huong[i] = h;
    }
    return { gia: gia, huong: huong };
  }

  function stochastic(b, n, k, d) {
    var tho = rong(b.length);
    for (var i = n - 1; i < b.length; i++) {
      var hh = -Infinity, ll = Infinity;
      for (var j = i - n + 1; j <= i; j++) { hh = Math.max(hh, b[j].high); ll = Math.min(ll, b[j].low); }
      tho[i] = hh === ll ? 50 : (b[i].close - ll) / (hh - ll) * 100;
    }
    var K = sma(tho, k); return { k: K, d: sma(K, d) };
  }

  function adx(b, n) {
    var L = b.length, tr = rong(L), pdm = rong(L), mdm = rong(L);
    for (var i = 1; i < L; i++) {
      var x = b[i], p = b[i - 1], len = x.high - p.high, xuong = p.low - x.low;
      tr[i] = Math.max(x.high - x.low, Math.abs(x.high - p.close), Math.abs(x.low - p.close));
      pdm[i] = len > xuong && len > 0 ? len : 0; mdm[i] = xuong > len && xuong > 0 ? xuong : 0;
    }
    var atr = wilder(tr, n), sp = wilder(pdm, n), sm = wilder(mdm, n), pdi = rong(L), mdi = rong(L), dx = rong(L);
    for (i = 0; i < L; i++) if (atr[i]) {
      pdi[i] = 100 * sp[i] / atr[i]; mdi[i] = 100 * sm[i] / atr[i];
      dx[i] = pdi[i] + mdi[i] ? 100 * Math.abs(pdi[i] - mdi[i]) / (pdi[i] + mdi[i]) : 0;
    }
    return { adx: wilder(dx, n), pdi: pdi, mdi: mdi };
  }

  function obv(b) {
    var o = rong(b.length); if (!b.length) return o; o[0] = 0;
    for (var i = 1; i < b.length; i++) o[i] = o[i - 1] + (b[i].close > b[i - 1].close ? b[i].value : b[i].close < b[i - 1].close ? -b[i].value : 0);
    return o;
  }

  function mfi(b, n) {
    var tp = b.map(function (x) { return (x.high + x.low + x.close) / 3; }), o = rong(b.length);
    for (var i = n; i < b.length; i++) {
      var duong = 0, am = 0;
      for (var j = i - n + 1; j <= i; j++) { var dong = tp[j] * b[j].value; if (tp[j] > tp[j - 1]) duong += dong; else if (tp[j] < tp[j - 1]) am += dong; }
      o[i] = am === 0 ? 100 : 100 - 100 / (1 + duong / am);
    }
    return o;
  }

  // Đỉnh, đáy trong 250 phiên gần nhất (khoảng 52 tuần)
  function dinhDay52(b) {
    var a = b.slice(-250), d = null, y = null;
    a.forEach(function (x) { if (!d || x.high > d.gia) d = { gia: x.high, time: x.time }; if (!y || x.low < y.gia) y = { gia: x.low, time: x.time }; });
    return { dinh: d, day: y };
  }

  // Hỗ trợ / kháng cự tự động: gom các đỉnh, đáy xoay chiều (cao/thấp nhất trong k phiên hai bên) nằm gần nhau (±1,5%)
  // thành một vùng; lấy 2 vùng gần nhất phía trên và 2 vùng gần nhất phía dưới giá hiện tại.
  function hoTroKhangCu(b, gia, k) {
    k = k || 5; var a = b.slice(-250), diem = [];
    for (var i = k; i < a.length - k; i++) {
      var cao = true, thap = true;
      for (var j = i - k; j <= i + k; j++) { if (a[j].high > a[i].high) cao = false; if (a[j].low < a[i].low) thap = false; }
      if (cao) diem.push(a[i].high); if (thap) diem.push(a[i].low);
    }
    diem.sort(function (x, y) { return x - y; });
    var vung = [];
    diem.forEach(function (g) {
      var v = vung[vung.length - 1];
      if (v && g <= v.tb * 1.015) { v.ds.push(g); v.tb = v.ds.reduce(function (s, x) { return s + x; }, 0) / v.ds.length; }
      else vung.push({ ds: [g], tb: g });
    });
    vung = vung.map(function (v) { return { gia: v.tb, lan: v.ds.length }; });
    var tren = vung.filter(function (v) { return v.gia > gia * 1.005; }).sort(function (x, y) { return x.gia - y.gia; }).slice(0, 2);
    var duoi = vung.filter(function (v) { return v.gia < gia * 0.995; }).sort(function (x, y) { return y.gia - x.gia; }).slice(0, 2);
    return { khangCu: tren, hoTro: duoi };
  }

  // Fibonacci hồi quy trên đợt sóng lớn nhất của n phiên gần nhất (đỉnh và đáy cao/thấp nhất)
  function fibonacci(b, n) {
    var a = b.slice(-(n || 126)); if (a.length < 10) return null;
    var iH = 0, iL = 0;
    a.forEach(function (x, i) { if (x.high > a[iH].high) iH = i; if (x.low < a[iL].low) iL = i; });
    var H = a[iH].high, L = a[iL].low, tang = iL < iH;   // đáy trước đỉnh: sóng tăng, đo mức hồi từ đỉnh xuống
    var muc = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1].map(function (r) { return { r: r, gia: tang ? H - (H - L) * r : L + (H - L) * r }; });
    return { tang: tang, dinh: { gia: H, time: a[iH].time }, day: { gia: L, time: a[iL].time }, muc: muc };
  }

  window.ITCC_CB = { sma: sma, ema: ema, cot: cot, bollinger: bollinger, rsi: rsi, macd: macd, supertrend: supertrend, stochastic: stochastic, adx: adx, obv: obv, mfi: mfi,
    dinhDay52: dinhDay52, hoTroKhangCu: hoTroKhangCu, fibonacci: fibonacci };
})();
