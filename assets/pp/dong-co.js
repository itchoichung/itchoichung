/* itchoichung — động cơ "Tự thiết kế phương pháp" (dac-ta/tu-thiet-ke-phuong-phap.md).
   JavaScript thuần, không DOM: dùng chung cho trình duyệt (Web Worker) và Node (tín hiệu tối, kiểm chéo).
   Khung chung: không chứa luật hay ngưỡng của phương pháp nào; luật là JSON do người dùng ghép (mục 5.6 đặc tả).
   Bản gốc ở kho công cụ build/pp/dong-co.js; build.py chép sang assets/pp/dong-co.js. */
(function (goc) {
  'use strict';
  var PHIEN_BAN = '1.0.0';
  var PHI_MUA = 0.0015, PHI_BAN = 0.0025;           // mua 0,15%; bán 0,15% + thuế 0,1%
  var GIA_MIN = 9000, VON_HOA_GIU = 5000e9;           // phạm vi chung của web: giá ≥ 9.000 đ, trừ vốn hóa ≥ 5.000 tỷ
  var MOC_THIET_KE = [20120101, 20211231], MOC_KIEM_TRA = [20220101, 99991231];
  var GIOI_HAN = { vao: 8, ra: 5, loc_tt: 2, byte: 8192 };

  // ---------------- 1. Danh mục khối ----------------
  // t: nhãn (dùng {n} {m} {a} {b} {s}); ts: tham số mặc định [tên, mặc định, nhỏ nhất, lớn nhất]; nhom: để xếp bảng khối
  var TOAN_HANG = {
    gia:      { t: 'Giá đóng cửa', nhom: 'gia' },
    mo:       { t: 'Giá mở cửa', nhom: 'gia' },
    cao:      { t: 'Giá cao nhất phiên', nhom: 'gia' },
    thap:     { t: 'Giá thấp nhất phiên', nhom: 'gia' },
    dinh:     { t: 'Đỉnh {n} phiên', nhom: 'gia', ts: [['n', 20, 2, 250]] },
    day:      { t: 'Đáy {n} phiên', nhom: 'gia', ts: [['n', 20, 2, 250]] },
    pt:       { t: '% thay đổi {n} phiên', nhom: 'gia', ts: [['n', 5, 1, 250]], pt: true },
    ma:       { t: 'MA{n}', nhom: 'tb', ts: [['n', 50, 2, 250]] },
    ema:      { t: 'EMA{n}', nhom: 'tb', ts: [['n', 20, 2, 250]] },
    cach_ma:  { t: '% cách MA{n}', nhom: 'tb', ts: [['n', 50, 2, 250]], pt: true },
    rsi:      { t: 'RSI({n})', nhom: 'dl', ts: [['n', 14, 2, 50]] },
    macd:     { t: 'MACD({a}, {b}, {s})', nhom: 'dl', ts: [['a', 12, 2, 100], ['b', 26, 2, 100], ['s', 9, 2, 100]] },
    macd_th:  { t: 'đường tín hiệu MACD({a}, {b}, {s})', nhom: 'dl', ts: [['a', 12, 2, 100], ['b', 26, 2, 100], ['s', 9, 2, 100]] },
    macd_hist:{ t: 'histogram MACD({a}, {b}, {s})', nhom: 'dl', ts: [['a', 12, 2, 100], ['b', 26, 2, 100], ['s', 9, 2, 100]] },
    st:       { t: 'Supertrend({n}, {m})', nhom: 'dl', ts: [['n', 10, 2, 50], ['m', 3, 1, 10]] },
    st_huong: { t: 'hướng Supertrend({n}, {m})', nhom: 'dl', ts: [['n', 10, 2, 50], ['m', 3, 1, 10]] },
    kl:       { t: 'Khối lượng', nhom: 'kl' },
    kl_tb:    { t: 'KL TB {n} phiên', nhom: 'kl', ts: [['n', 20, 2, 250]] },
    gtgd_tb:  { t: 'GTGD TB {n} phiên (tỷ đồng)', nhom: 'kl', ts: [['n', 20, 2, 250]] },
    vni:      { t: 'VN-Index', nhom: 'tt' },
    vni_ma:   { t: 'MA{n} của VN-Index', nhom: 'tt', ts: [['n', 50, 2, 250]] },
    so:       { t: '{x}', nhom: 'so' }
  };
  var PHEP = {
    tren: 'trên', duoi: 'dưới', lon: 'lớn hơn', nho: 'nhỏ hơn', cat_len: 'cắt lên', cat_xuong: 'cắt xuống',
    vuot: 'vượt', trong_khoang: 'trong khoảng', tang_lien: 'tăng liên tiếp', giam_lien: 'giảm liên tiếp'
  };
  var PHEP_MOT = { tang_lien: 1, giam_lien: 1 };       // chỉ có toán hạng A (+ số phiên)

  // ---------------- 2. Gói dữ liệu ----------------
  // Định dạng (cong-cu-moi/pp/goi_du_lieu.py): "PPG1" | uint32 độ dài đầu | JSON đầu (UTF-8) | đệm 4 byte | Int32 mã hóa chênh lệch.
  // Thứ tự khối: lịch (yyyymmdd), VN-Index ×100, rồi từng mã: chỉ số ngày trong lịch, mở, cao, thấp, đóng (×100), khối lượng.
  function giai_goi(u8) {
    var dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    if (String.fromCharCode(u8[0], u8[1], u8[2], u8[3]) !== 'PPG1') throw new Error('Gói dữ liệu sai định dạng');
    var L = dv.getUint32(4, true), td = new TextDecoder('utf-8');
    var dau = JSON.parse(td.decode(u8.subarray(8, 8 + L)));
    var p = 8 + L; p += (4 - p % 4) % 4;
    function khoi(n, chia) {
      var a = new Float64Array(n), s = 0;
      for (var i = 0; i < n; i++) { s += dv.getInt32(p + 4 * i, true); a[i] = chia ? s / chia : s; }
      p += 4 * n; return a;
    }
    var nl = dau.so_phien, k = dau.don_vi_gia || 100;
    var lich = khoi(nl, 0), vni = khoi(nl, k);
    var ma = dau.ma.map(function (m) {
      var n = m[2];
      var d = khoi(n, 0), o = khoi(n, k), h = khoi(n, k), l = khoi(n, k), c = khoi(n, k), v = khoi(n, 0);
      return { ma: m[0], so_cp: m[1], nganh: m[3], n: n, d: d, o: o, h: h, l: l, c: c, v: v, _cache: {} };
    });
    return { v: dau.v, ngay_cuoi: dau.ngay_cuoi, nganh: dau.nganh || {}, lich: lich, vni: vni, ma: ma, _cache: {} };
  }

  // ---------------- 3. Chỉ báo (khớp pandas: rolling, ewm adjust=False) ----------------
  // Trung bình trượt đúng cách pandas rolling(n).mean() (cộng dồn Kahan, tách bù cộng / bù trừ, giữ nguyên giá trị khi n số liền nhau bằng nhau)
  // để số bằng nhau về toán (giá đóng cửa đúng bằng MA5) ra cùng kết quả so sánh như Python đang chạy.
  function sma(x, n) {
    var N = x.length, r = new Float64Array(N).fill(NaN);
    var sum = 0, nobs = 0, neg = 0, cA = 0, cR = 0, same = 0, prev = NaN, y, t, v, j;
    for (var i = 0; i < N; i++) {
      var s = Math.max(0, i - n + 1);
      if (i === 0) { sum = 0; nobs = 0; neg = 0; cA = 0; cR = 0; prev = x[0]; same = 0; }
      else {
        for (j = Math.max(0, i - n); j < s; j++) {   // bỏ phần tử ra khỏi cửa sổ
          v = x[j]; if (v !== v) continue;
          nobs--; y = -v - cR; t = sum + y; cR = t - sum - y; sum = t; if (v < 0 || Object.is(v, -0)) neg--;
        }
      }
      v = x[i];                                        // thêm phần tử mới
      if (v === v) {
        nobs++; y = v - cA; t = sum + y; cA = t - sum - y; sum = t; if (v < 0 || Object.is(v, -0)) neg++;
        if (v === prev) same++; else same = 1; prev = v;
      }
      if (nobs >= n && nobs > 0) {
        var kq = sum / nobs;
        if (same >= nobs) kq = prev; else if (neg === 0 && kq < 0) kq = 0; else if (neg === nobs && kq > 0) kq = 0;
        r[i] = kq;
      }
    }
    return r;
  }
  function ewm(x, alpha) {       // ewm(alpha, adjust=False), bỏ qua NaN ở đầu chuỗi
    var N = x.length, r = new Float64Array(N).fill(NaN), y = NaN;
    for (var i = 0; i < N; i++) {
      var v = x[i];
      if (v !== v) { r[i] = y; continue; }
      y = (y !== y) ? v : (1 - alpha) * y + alpha * v; r[i] = y;
    }
    return r;
  }
  function ema(x, n) { return ewm(x, 2 / (n + 1)); }
  function rsi(c, n) {           // Wilder: ewm(alpha=1/n) của phần tăng, phần giảm
    var N = c.length, u = new Float64Array(N).fill(NaN), g = new Float64Array(N).fill(NaN), r = new Float64Array(N).fill(NaN);
    for (var i = 1; i < N; i++) { var d = c[i] - c[i - 1]; u[i] = d > 0 ? d : 0; g[i] = d < 0 ? -d : 0; }
    var U = ewm(u, 1 / n), G = ewm(g, 1 / n);
    for (var j = 1; j < N; j++) r[j] = G[j] === 0 ? (U[j] === 0 ? NaN : 100) : 100 - 100 / (1 + U[j] / G[j]);
    return r;
  }
  function supertrend(m, n, k) { // như kich_ban.st_huong
    var N = m.n, h = m.h, l = m.l, c = m.c, tr = new Float64Array(N);
    for (var i = 0; i < N; i++) tr[i] = i === 0 ? h[0] - l[0] : Math.max(h[i] - l[i], Math.abs(h[i] - c[i - 1]), Math.abs(l[i] - c[i - 1]));
    var a = ewm(tr, 1 / n), fu = new Float64Array(N), fl = new Float64Array(N), di = new Float64Array(N), duong = new Float64Array(N);
    for (var j = 0; j < N; j++) { var hl = (h[j] + l[j]) / 2; fu[j] = hl + k * a[j]; fl[j] = hl - k * a[j]; di[j] = 1; }
    for (var q = 1; q < N; q++) {
      var ub = fu[q], lb = fl[q];
      fu[q] = (ub < fu[q - 1] || c[q - 1] > fu[q - 1]) ? ub : fu[q - 1];
      fl[q] = (lb > fl[q - 1] || c[q - 1] < fl[q - 1]) ? lb : fl[q - 1];
      di[q] = c[q] > fu[q - 1] ? 1 : (c[q] < fl[q - 1] ? -1 : di[q - 1]);
    }
    for (var z = 0; z < N; z++) duong[z] = di[z] === 1 ? fl[z] : fu[z];
    return { huong: di, duong: duong };
  }
  function cucTri(x, n, lon) {   // cao nhất / thấp nhất của n phiên TRƯỚC phiên này (không gồm phiên hiện tại)
    var N = x.length, r = new Float64Array(N).fill(NaN);
    for (var i = n; i < N; i++) { var b = x[i - n]; for (var q = i - n + 1; q < i; q++) b = lon ? (x[q] > b ? x[q] : b) : (x[q] < b ? x[q] : b); r[i] = b; }
    return r;
  }

  function nhan(a, b) { var r = new Float64Array(a.length); for (var i = 0; i < a.length; i++) r[i] = a[i] * b[i]; return r; }
  function khoa(o) { return JSON.stringify(o); }

  // Chuỗi của toán hạng trên một mã (theo phiên của mã), có bộ nhớ đệm
  function chuoi(goi, m, t) {
    var key = khoa(t); if (m._cache[key]) return m._cache[key];
    var N = m.n, r, i;
    switch (t.k) {
      case 'gia': r = m.c; break;
      case 'mo': r = m.o; break;
      case 'cao': r = m.h; break;
      case 'thap': r = m.l; break;
      case 'dinh': r = cucTri(m.h, t.n, true); break;
      case 'day': r = cucTri(m.l, t.n, false); break;
      case 'pt': r = new Float64Array(N).fill(NaN); for (i = t.n; i < N; i++) r[i] = (m.c[i] / m.c[i - t.n] - 1) * 100; break;
      case 'ma': r = sma(m.c, t.n); break;
      case 'ema': r = ema(m.c, t.n); break;
      case 'cach_ma': { var s = chuoi(goi, m, { k: 'ma', n: t.n }); r = new Float64Array(N); for (i = 0; i < N; i++) r[i] = (m.c[i] / s[i] - 1) * 100; break; }
      case 'rsi': r = rsi(m.c, t.n); break;
      case 'macd': case 'macd_th': case 'macd_hist': {
        var a = ema(m.c, t.a), b = ema(m.c, t.b), md = new Float64Array(N);
        for (i = 0; i < N; i++) md[i] = a[i] - b[i];
        var sg = ema(md, t.s);
        if (t.k === 'macd') r = md; else if (t.k === 'macd_th') r = sg;
        else { r = new Float64Array(N); for (i = 0; i < N; i++) r[i] = md[i] - sg[i]; }
        break;
      }
      case 'st': case 'st_huong': { var st = supertrend(m, t.n, t.m); r = t.k === 'st' ? st.duong : st.huong; break; }
      case 'kl': r = m.v; break;
      case 'kl_tb': r = sma(m.v, t.n); break;
      case 'gtgd_tb': { r = sma(nhan(m.c, m.v), t.n); var r2 = new Float64Array(N); for (i = 0; i < N; i++) r2[i] = r[i] / 1e9; r = r2; break; }
      case 'vni': case 'vni_ma': {
        var vk = khoa(t);
        if (!goi._cache[vk]) goi._cache[vk] = t.k === 'vni' ? goi.vni : sma(goi.vni, t.n);
        var V = goi._cache[vk]; r = new Float64Array(N); for (i = 0; i < N; i++) r[i] = V[m.d[i]]; break;
      }
      case 'so': r = { hang: t.x }; break;
      default: throw new Error('Không biết khối ' + t.k);
    }
    m._cache[key] = r; return r;
  }
  function gt(s, i) { return s.hang !== undefined ? s.hang : s[i]; }
  // So sánh có dung sai tương đối 1e-9: hai số bằng nhau về toán (vd giá đóng cửa đúng bằng MA5) không bị coi là lớn hơn vì sai số dấu phẩy động
  var EPS = 0;   // đặt 0: sma đã khớp pandas từng bit, giữ so sánh chặt như Python
  function lon(a, b) { return a > b + Math.abs(b) * EPS; }
  function nho(a, b) { return a < b - Math.abs(b) * EPS; }

  // Một điều kiện → mảng 0/1 theo phiên của mã
  function dieuKien(goi, m, d) {
    var key = 'dk' + khoa(d); if (m._cache[key]) return m._cache[key];
    var N = m.n, A = chuoi(goi, m, d.a), B = d.b ? chuoi(goi, m, d.b) : null, B2 = d.b2 ? chuoi(goi, m, d.b2) : null;
    var hs = d.he_so || 1, np = d.n_phien || 1, r = new Uint8Array(N), i, j;
    function b(i) { return gt(B, i) * hs; }
    switch (d.p) {
      case 'tren': case 'lon': case 'vuot': for (i = 0; i < N; i++) r[i] = lon(gt(A, i), b(i)) ? 1 : 0; break;
      case 'duoi': case 'nho': for (i = 0; i < N; i++) r[i] = nho(gt(A, i), b(i)) ? 1 : 0; break;
      case 'cat_len': case 'cat_xuong': {
        var len = d.p === 'cat_len', ev = new Uint8Array(N);
        for (i = 1; i < N; i++) {
          var a0 = gt(A, i), a1 = gt(A, i - 1), b0 = b(i), b1 = b(i - 1);
          ev[i] = len ? (lon(a0, b0) && !lon(a1, b1) && a1 === a1 && b1 === b1 ? 1 : 0) : (nho(a0, b0) && !nho(a1, b1) && a1 === a1 && b1 === b1 ? 1 : 0);
        }
        for (i = 0; i < N; i++) {
          if (np === 1) { r[i] = ev[i]; continue; }
          var con = len ? lon(gt(A, i), b(i)) : nho(gt(A, i), b(i)); if (!con) continue;
          for (j = i; j > i - np && j >= 0; j--) if (ev[j]) { r[i] = 1; break; }
        }
        break;
      }
      case 'trong_khoang': for (i = 0; i < N; i++) { var v = gt(A, i); r[i] = v >= gt(B, i) && v <= gt(B2, i) ? 1 : 0; } break;
      case 'tang_lien': case 'giam_lien': {
        var t = d.p === 'tang_lien';
        for (i = np; i < N; i++) { var ok = 1; for (j = i - np + 1; j <= i; j++) { var x0 = gt(A, j), x1 = gt(A, j - 1); if (!(t ? lon(x0, x1) : nho(x0, x1))) { ok = 0; break; } } r[i] = ok; }
        break;
      }
      default: throw new Error('Không biết phép ' + d.p);
    }
    m._cache[key] = r; return r;
  }
  function vaVoi(goi, m, ds, va) {  // ds: danh sách điều kiện hoặc nhóm {mot_trong:[…]} / {tat_ca:[…]}
    var N = m.n, r = new Uint8Array(N).fill(va ? 1 : 0);
    ds.forEach(function (d) {
      var x = d.mot_trong ? vaVoi(goi, m, d.mot_trong, false) : d.tat_ca ? vaVoi(goi, m, d.tat_ca, true) : dieuKien(goi, m, d);
      for (var i = 0; i < N; i++) r[i] = va ? (r[i] & x[i]) : (r[i] | x[i]);
    });
    return r;
  }

  // Mã có trong phạm vi luật không (rổ, ngành, danh sách) — không phụ thuộc phiên
  function trongPhamVi(luat, m) {
    var pv = luat.pham_vi || {};
    if (pv.loai === 'ma' || pv.loai === 'danh_sach') return (pv.ma || []).indexOf(m.ma) >= 0;
    if (pv.loai === 'nganh') return (pv.nganh || []).indexOf(m.nganh) >= 0;
    return true;
  }

  // Tín hiệu mua / bán theo phiên của một mã
  function tinHieu(goi, luat, m) {
    var N = m.n, pv = luat.pham_vi || {}, gmin = (pv.gtgd_min_ty == null ? 10 : pv.gtgd_min_ty);
    var vao = vaVoi(goi, m, (luat.vao && luat.vao.tat_ca) || [], true);
    if (luat.loc_tt && luat.loc_tt.length) { var tt = vaVoi(goi, m, luat.loc_tt, true); for (var q = 0; q < N; q++) vao[q] &= tt[q]; }
    var val = chuoi(goi, m, { k: 'gtgd_tb', n: 20 }), c = m.c, sl = m.so_cp || 0, i;
    var ok = new Uint8Array(N);
    for (i = 0; i < N; i++) ok[i] = vao[i] && val[i] >= gmin && (c[i] >= GIA_MIN || (sl && c[i] * sl >= VON_HOA_GIU)) ? 1 : 0;
    var ra = (luat.ra && luat.ra.mot_trong && luat.ra.mot_trong.length) ? vaVoi(goi, m, luat.ra.mot_trong, false) : new Uint8Array(N);
    return { vao: ok, ra: ra, val: val };
  }

  // ---------------- 4. Mô phỏng ----------------
  // tu, den: yyyymmdd. K: số mã tối đa cùng lúc (Infinity = không giới hạn vốn, chỉ ra danh sách lệnh như Python).
  // opt.tran_san (mặc định true): mở cửa ở giá trần thì không mua; cả phiên nằm sàn thì dời bán. opt.dong_cuoi: đóng vị thế còn mở ở giá đóng cửa phiên cuối.
  function mo_phong(goi, luat, opt) {
    opt = opt || {};
    var K = opt.K || (luat.von && luat.von.so_vi_the) || 5, uu = opt.uu_tien || (luat.von && luat.von.uu_tien) || 'gtgd';
    var tran_san = opt.tran_san !== false, ql = luat.quan_ly || {};
    var lich = goi.lich, NL = lich.length, g0 = 0, g1 = NL - 1;
    while (g0 < NL && lich[g0] < opt.tu) g0++;
    while (g1 >= 0 && lich[g1] > opt.den) g1--;
    var D = goi.ma.filter(function (m) { return trongPhamVi(luat, m); }).map(function (m) {
      var th = tinHieu(goi, luat, m), b = new Int32Array(NL).fill(-1);
      for (var i = 0; i < m.n; i++) b[m.d[i]] = i;
      var manh = uu === 'manh' ? chuoi(goi, m, { k: 'pt', n: 63 }) : null;
      return { m: m, th: th, b: b, manh: manh, pos: null, cho: null };
    });
    var co_von = isFinite(K), tien = 1, von_dau = 1, lenh = [], duong = [], ma_giu = 0;
    function lim(ngay) { return ngay >= 20130115 ? 0.07 : 0.05; }
    for (var g = g0; g <= g1; g++) {
      var ngay = lich[g];
      // a) khớp lệnh ở giá mở cửa
      for (var z = 0; z < D.length; z++) {
        var x = D[z], k = x.b[g]; if (k < 0 || !x.cho) continue;
        var m = x.m, o = m.o[k], ref = m.c[k - 1];
        if (x.cho.loai === 'BAN') {
          if (tran_san && k > 0 && o / ref - 1 <= -(lim(ngay) - 0.005) && (m.h[k] - m.l[k]) <= m.c[k] * 0.001) continue;  // sàn trắng: dời
          var p = x.pos, lai = o * (1 - PHI_BAN) / (p.mua * (1 + PHI_MUA)) - 1;
          lenh.push({ ma: m.ma, ngay_mua: lich[m.d[p.e]], gia_mua: p.mua, ngay_ban: ngay, gia_ban: o, lai: lai, ly_do: x.cho.ly, so_phien: k - p.e, e: p.e, kr: k });
          if (co_von) tien += p.sl * o * (1 - PHI_BAN);
          x.pos = null; x.cho = null; ma_giu--;
        } else {
          var mua_duoc = !(tran_san && k > 0 && o / ref - 1 >= lim(ngay) - 0.005);
          if (mua_duoc) {
            var sl = 0;
            if (co_von) { var tien_mua = Math.min(x.cho.tien, tien); sl = tien_mua / (o * (1 + PHI_MUA)); tien -= tien_mua; }
            x.pos = { e: k, mua: o, sl: sl, dinh: o }; ma_giu++;
          }
          x.cho = null;
        }
      }
      // b) giá trị tài khoản theo giá đóng cửa
      var gtri = tien;
      if (co_von) for (z = 0; z < D.length; z++) { var y = D[z]; if (y.pos) { var kk = y.b[g], mm = y.m; gtri += y.pos.sl * (kk >= 0 ? mm.c[kk] : mm.c[lastBar(y, g)]); } }
      // c) xét bán ở giá đóng cửa (khớp mở cửa phiên sau)
      var giu_sau = 0, ung = [];
      for (z = 0; z < D.length; z++) {
        var w = D[z], j = w.b[g];
        if (w.pos) {
          if (j < 0 || w.cho) { giu_sau++; continue; }
          var P = w.pos, c = w.m.c[j], ly = null, t2 = j + 1 >= P.e + 2;
          if (c > P.dinh) P.dinh = c;
          if (t2 && ql.cat_lo && c <= P.mua * (1 - ql.cat_lo)) ly = 'Cắt lỗ −' + so(ql.cat_lo * 100) + '%';
          else if (t2 && ql.chot_loi && c >= P.mua * (1 + ql.chot_loi)) ly = 'Chốt lời +' + so(ql.chot_loi * 100) + '%';
          else if (t2 && ql.truot && c <= P.dinh * (1 - ql.truot)) ly = 'Cắt lỗ trượt −' + so(ql.truot * 100) + '% từ đỉnh';
          else if (t2 && w.th.ra[j]) ly = 'Điều kiện bán';
          else if (ql.giu_toi_da && j + 1 === P.e + ql.giu_toi_da) ly = 'Hết ' + ql.giu_toi_da + ' phiên';
          if (ly && (g < g1 || !opt.dong_cuoi)) w.cho = { loai: 'BAN', ly: ly }; else giu_sau++;
          continue;
        }
        if (j < 0 || w.cho || !w.th.vao[j] || j + 1 >= w.m.n || g >= g1) continue;
        ung.push(w);
      }
      // d) chọn mã mua (hết chỗ thì xếp theo ưu tiên)
      if (ung.length) {
        var cho_trong = co_von ? K - giu_sau : Infinity;
        if (ung.length > cho_trong) {
          ung.sort(function (p1, p2) {
            var j1 = p1.b[g], j2 = p2.b[g];
            var v1 = uu === 'manh' ? p1.manh[j1] : p1.th.val[j1], v2 = uu === 'manh' ? p2.manh[j2] : p2.th.val[j2];
            return (v2 || -1e18) - (v1 || -1e18) || (p1.m.ma < p2.m.ma ? -1 : 1);
          });
        }
        for (z = 0; z < ung.length && z < cho_trong; z++) ung[z].cho = { loai: 'MUA', tien: co_von ? gtri / K : 0 };
      }
      if (co_von) duong.push([ngay, gtri]);
    }
    // e) đóng vị thế còn mở ở giá đóng cửa phiên cuối (chỉ khi tính thống kê giai đoạn)
    var mo = [];
    D.forEach(function (x) {
      if (!x.pos) return;
      var j = lastBar(x, g1), cu = x.m.c[j], P = x.pos;
      var rec = { ma: x.m.ma, ngay_mua: lich[x.m.d[P.e]], gia_mua: P.mua, ngay_ban: lich[x.m.d[j]], gia_ban: cu, lai: cu * (1 - PHI_BAN) / (P.mua * (1 + PHI_MUA)) - 1, ly_do: 'Hết giai đoạn (tính theo giá đóng cửa)', so_phien: j - P.e, mo: true };
      if (opt.dong_cuoi) lenh.push(rec); else mo.push(rec);
    });
    lenh.sort(function (a, b) { return a.ngay_ban - b.ngay_ban || (a.ma < b.ma ? -1 : 1); });
    return { lenh: lenh, mo: mo, duong: duong, von_dau: von_dau, tu: lich[g0], den: lich[g1], g0: g0, g1: g1 };
  }
  function lastBar(x, g) { for (var q = g; q >= 0; q--) if (x.b[q] >= 0) return x.b[q]; return 0; }
  function so(x) { return String(Math.round(x * 10) / 10).replace('.', ','); }

  // ---------------- 5. Thống kê ----------------
  function sutGiam(ds) {          // ds: [[ngày, giá trị]] → giảm sâu nhất, số tháng hồi
    var dinh = -Infinity, ngay_dinh = 0, sau = 0, hoi = 0, dang = null;
    for (var i = 0; i < ds.length; i++) {
      var v = ds[i][1];
      if (v >= dinh) { if (dang && dang.sau <= sau + 1e-12 && dang.sau === sau) hoi = Math.max(hoi, thang(dang.tu, ds[i][0])); dinh = v; ngay_dinh = ds[i][0]; dang = null; continue; }
      var dd = v / dinh - 1;
      if (!dang) dang = { tu: ngay_dinh, sau: 0 };
      if (dd < dang.sau) dang.sau = dd;
      if (dd < sau) { sau = dd; hoi = 0; }
    }
    var chua_hoi = !!(dang && dang.sau === sau && sau < 0);
    return { sau: sau, thang_hoi: chua_hoi ? null : hoi };
  }
  function thang(a, b) { var y1 = Math.floor(a / 1e4), m1 = Math.floor(a / 100) % 100, y2 = Math.floor(b / 1e4), m2 = Math.floor(b / 100) % 100; return (y2 - y1) * 12 + (m2 - m1); }
  function nam(a, b) { return (thang(a, b) + ((b % 100) - (a % 100)) / 30) / 12; }

  function thong_ke(goi, kq) {
    var L = kq.lenh, n = L.length, thang_ = L.filter(function (t) { return t.lai > 0; }), thua = L.filter(function (t) { return t.lai <= 0; });
    var tb = function (a, f) { return a.length ? a.reduce(function (s, t) { return s + f(t); }, 0) / a.length : null; };
    var lai = function (t) { return t.lai; };
    var chuoi_thua = 0, cur = 0; L.forEach(function (t) { cur = t.lai <= 0 ? cur + 1 : 0; if (cur > chuoi_thua) chuoi_thua = cur; });
    var sx = L.map(lai).sort(function (a, b) { return b - a; });
    var bo5 = sx.length > 5 ? sx.slice(5).reduce(function (s, x) { return s + x; }, 0) / (sx.length - 5) : null;
    var r = {
      tu: kq.tu, den: kq.den, so_lenh: n, ti_le_thang: n ? thang_.length / n : null, lai_tb: tb(L, lai), lai_tb_thang: tb(thang_, lai), lo_tb: tb(thua, lai),
      giu_tb: tb(L, function (t) { return t.so_phien; }), chuoi_thua: chuoi_thua, lai_tb_bo5: bo5,
      lai_max: n ? sx[0] : null, lo_max: n ? sx[sx.length - 1] : null
    };
    if (kq.duong.length) {
      var d = kq.duong, cuoi = d[d.length - 1][1], so_nam = Math.max(nam(d[0][0], d[d.length - 1][0]), 0.1);
      var sg = sutGiam(d);
      r.von_cuoi = cuoi; r.lai_nam = Math.pow(cuoi, 1 / so_nam) - 1; r.sut_giam = sg.sau; r.thang_hoi = sg.thang_hoi;
      // VN-Index cùng kỳ (mua giữ, không phí)
      var vi = [], V = goi.vni; for (var g = kq.g0; g <= kq.g1; g++) vi.push([goi.lich[g], V[g] / V[kq.g0]]);
      var sv = sutGiam(vi);
      r.vni_cuoi = vi[vi.length - 1][1]; r.vni_lai_nam = Math.pow(r.vni_cuoi, 1 / so_nam) - 1; r.vni_sut_giam = sv.sau;
      // từng năm
      var theo_nam = {}, dau = 1, nam_ht = Math.floor(d[0][0] / 1e4);
      for (var i = 0; i < d.length; i++) {
        var y = Math.floor(d[i][0] / 1e4);
        if (y !== nam_ht) { theo_nam[nam_ht] = d[i - 1][1] / dau - 1; dau = d[i - 1][1]; nam_ht = y; }
      }
      theo_nam[nam_ht] = cuoi / dau - 1; r.theo_nam = theo_nam;
      r.nam_lai = Object.keys(theo_nam).filter(function (y) { return theo_nam[y] > 0; }).length; r.so_nam = Object.keys(theo_nam).length;
      // đường vốn rút gọn theo tuần (thứ Sáu gần nhất)
      var rg = [], wk = -1;
      for (var q = 0; q < d.length; q++) { var w = Math.floor(q / 5); if (w !== wk || q === d.length - 1) { rg.push([d[q][0], round4(d[q][1]), round4(vi[q][1])]); wk = w; } }
      r.duong = rg;
    }
    return r;
  }
  function round4(x) { return Math.round(x * 1e4) / 1e4; }

  // Độ tin cậy (mục 6.2 đặc tả): 5 tiêu chí
  function tin_cay(tk, kt, meta) {
    meta = meta || {};
    var ds = [], diem = 0;
    var n = tk.so_lenh;
    var d1 = n >= 100 ? 1 : n >= 30 ? 0.5 : 0; diem += d1;
    ds.push({ muc: d1 === 1 ? 'dat' : d1 ? 'chua' : 'truot', chu: n < 30 ? 'Quá ít lệnh (' + n + '), kết quả gần như may rủi. Cần ít nhất 30, tốt từ 100' : 'Đủ lệnh để đánh giá: ' + n.toLocaleString('vi-VN') + ' lệnh (cần ít nhất 30, tốt từ 100)' });
    var d2 = tk.lai_tb_bo5 != null && tk.lai_tb_bo5 > 0 ? 1 : 0; diem += d2;
    ds.push({ muc: d2 ? 'dat' : 'truot', chu: tk.lai_tb_bo5 == null ? 'Chưa đủ lệnh để bỏ 5 lệnh lãi nhất' : (d2 ? 'Không dựa vào vài lệnh may mắn: bỏ 5 lệnh lãi nhất vẫn còn ' : 'Lãi dồn vào vài lệnh: bỏ 5 lệnh lãi nhất chỉ còn ') + pct(tk.lai_tb_bo5) + '/lệnh' });
    var d3 = tk.so_nam && tk.nam_lai / tk.so_nam >= 0.6 ? 1 : 0; diem += d3;
    ds.push({ muc: d3 ? 'dat' : 'truot', chu: 'Lãi ở ' + (tk.nam_lai || 0) + ' trên ' + (tk.so_nam || 0) + ' năm' + (d3 ? ', không chỉ một giai đoạn' : '') });
    var sua = meta.so_lan_doi_luat || 0, sau_kt = !!meta.sua_sau_kiem_tra;
    var d4 = sua <= 10 && !sau_kt ? 1 : 0; diem += d4;
    ds.push({ muc: d4 ? 'dat' : 'chua', chu: sau_kt ? 'Đã sửa luật sau khi xem kết quả kiểm tra: giai đoạn kiểm tra không còn là "bài thi chưa xem"' : 'Đã chỉnh ' + sua + ' lần' + (sua > 10 ? ': kết quả giai đoạn thiết kế có thể đẹp hơn thực tế' : '') });
    if (!kt) ds.push({ muc: 'chua', chu: 'Chưa kiểm tra trên giai đoạn 2022–nay' });
    else {
      var d5 = kt.so_lenh >= 20 && kt.lai_tb > 0 && tk.lai_tb > 0 && kt.lai_tb >= tk.lai_tb / 3 ? 1 : 0; diem += d5;
      ds.push({ muc: d5 ? 'dat' : 'truot', chu: kt.so_lenh < 20 ? 'Giai đoạn kiểm tra quá ít lệnh (' + kt.so_lenh + ')' : (d5 ? 'Vẫn lãi ở giai đoạn kiểm tra (' : 'Không giữ được ở giai đoạn kiểm tra (') + pct(kt.lai_tb) + '/lệnh)' });
    }
    var nhan = diem >= 4.5 ? 'Tốt' : diem >= 3.5 ? 'Khá' : diem >= 2.5 ? 'Trung bình' : diem >= 1.5 ? 'Hơi thấp' : 'Thấp';
    return { diem: diem, nhan: nhan, ds: ds };
  }
  function pct(x) { return x == null ? '—' : (x > 0 ? '+' : x < 0 ? '−' : '') + String(Math.abs(Math.round(x * 1000) / 10)).replace('.', ',') + '%'; }

  // Chạy hai giai đoạn. opt.kiem_tra=false thì không tính giai đoạn kiểm tra (giai đoạn đóng: không tính để khỏi lộ số).
  function chay(goi, luat, opt) {
    opt = opt || {};
    var loi = kiem_luat(luat); if (loi.length) throw new Error(loi.join('; '));
    var a = mo_phong(goi, luat, { tu: MOC_THIET_KE[0], den: MOC_THIET_KE[1], dong_cuoi: true, K: opt.K });
    var r = { dong_co: PHIEN_BAN, du_lieu: goi.ngay_cuoi, thiet_ke: thong_ke(goi, a), lenh_tk: a.lenh.slice(-500) };
    if (opt.kiem_tra) {
      var b = mo_phong(goi, luat, { tu: MOC_KIEM_TRA[0], den: MOC_KIEM_TRA[1], dong_cuoi: true, K: opt.K });
      r.kiem_tra = thong_ke(goi, b); r.lenh_kt = b.lenh.slice(-500);
    }
    r.tin_cay = tin_cay(r.thiet_ke, r.kiem_tra, opt.meta);
    return r;
  }

  // ---------------- 6. Kiểm luật ----------------
  function kiemToanHang(t, loi, cho) {
    if (!t || typeof t !== 'object' || !TOAN_HANG[t.k]) { loi.push(cho + ': khối không hợp lệ'); return; }
    if (t.k === 'so') { if (typeof t.x !== 'number' || !isFinite(t.x) || Math.abs(t.x) > 1e12) loi.push(cho + ': con số không hợp lệ'); return; }
    (TOAN_HANG[t.k].ts || []).forEach(function (s) {
      var v = t[s[0]]; if (typeof v !== 'number' || v % 1 || v < s[2] || v > s[3]) loi.push(cho + ': ' + s[0] + ' phải từ ' + s[2] + ' đến ' + s[3]);
    });
  }
  function kiemDk(d, loi, cho, sau) {
    if (d && (d.mot_trong || d.tat_ca)) {
      if (sau) { loi.push(cho + ': chỉ lồng nhóm một cấp'); return; }
      var ds = d.mot_trong || d.tat_ca; if (!Array.isArray(ds) || !ds.length) { loi.push(cho + ': nhóm trống'); return; }
      ds.forEach(function (x, i) { kiemDk(x, loi, cho + '.' + (i + 1), true); }); return;
    }
    if (!d || !PHEP[d.p]) { loi.push(cho + ': phép so không hợp lệ'); return; }
    kiemToanHang(d.a, loi, cho);
    if (!PHEP_MOT[d.p]) kiemToanHang(d.b, loi, cho);
    if (d.p === 'trong_khoang') kiemToanHang(d.b2, loi, cho);
    if (d.he_so != null && (typeof d.he_so !== 'number' || d.he_so < 0.5 || d.he_so > 5)) loi.push(cho + ': hệ số phải từ 0,5 đến 5');
    if (d.n_phien != null && (typeof d.n_phien !== 'number' || d.n_phien % 1 || d.n_phien < 1 || d.n_phien > 250)) loi.push(cho + ': số phiên phải từ 1 đến 250');
  }
  function kiem_luat(luat) {
    var loi = [];
    if (!luat || luat.v !== 1) return ['Luật không đúng phiên bản'];
    if (JSON.stringify(luat).length > GIOI_HAN.byte) loi.push('Luật quá dài');
    var vao = luat.vao && luat.vao.tat_ca, ra = (luat.ra && luat.ra.mot_trong) || [], ql = luat.quan_ly || {};
    if (!Array.isArray(vao) || !vao.length) loi.push('Chưa có điều kiện mua');
    else if (dem(vao) > GIOI_HAN.vao) loi.push('Tối đa ' + GIOI_HAN.vao + ' điều kiện mua');
    if (dem(ra) > GIOI_HAN.ra) loi.push('Tối đa ' + GIOI_HAN.ra + ' điều kiện bán');
    if ((luat.loc_tt || []).length > GIOI_HAN.loc_tt) loi.push('Tối đa ' + GIOI_HAN.loc_tt + ' điều kiện thị trường');
    (vao || []).forEach(function (d, i) { kiemDk(d, loi, 'Mua ' + (i + 1)); });
    ra.forEach(function (d, i) { kiemDk(d, loi, 'Bán ' + (i + 1)); });
    (luat.loc_tt || []).forEach(function (d, i) { kiemDk(d, loi, 'Thị trường ' + (i + 1)); });
    [['cat_lo', 0.005, 0.9], ['chot_loi', 0.005, 9], ['truot', 0.005, 0.9]].forEach(function (s) {
      var v = ql[s[0]]; if (v != null && (typeof v !== 'number' || v < s[1] || v > s[2])) loi.push('Mức ' + s[0] + ' không hợp lệ');
    });
    if (ql.giu_toi_da != null && (ql.giu_toi_da % 1 || ql.giu_toi_da < 2 || ql.giu_toi_da > 500)) loi.push('Giữ tối đa phải từ 2 đến 500 phiên');
    if (!ra.length && !ql.cat_lo && !ql.chot_loi && !ql.truot && !ql.giu_toi_da) loi.push('Chưa có cách bán');
    var pv = luat.pham_vi || {};
    if (pv.gtgd_min_ty != null && (typeof pv.gtgd_min_ty !== 'number' || pv.gtgd_min_ty < 1 || pv.gtgd_min_ty > 1000)) loi.push('Ngưỡng thanh khoản không hợp lệ');
    var vn = luat.von || {};
    if (vn.so_vi_the != null && [1, 2, 3, 4, 5, 6, 8, 10, 15, 20].indexOf(vn.so_vi_the) < 0) loi.push('Số mã cùng lúc không hợp lệ');
    return loi;
  }
  function dem(ds) { return ds.reduce(function (s, d) { return s + (d.mot_trong ? d.mot_trong.length : d.tat_ca ? d.tat_ca.length : 1); }, 0); }

  // ---------------- 7. Đọc thành câu ----------------
  function sVN(x) { var r = Math.round(x * 100) / 100; var s = Math.abs(r).toLocaleString('vi-VN', { maximumFractionDigits: 2 }); return (r < 0 ? '−' : '') + s; }
  function ten(t) {
    if (!t) return '?';
    var d = TOAN_HANG[t.k]; if (!d) return '?';
    if (t.k === 'so') return sVN(t.x);
    return d.t.replace(/\{(\w)\}/g, function (_, k) { return t[k]; });
  }
  function thuong(s) { return /^[A-ZĐÂĂÊÔƠƯÁÀẢÃẠÉÈẺẼẸÍÌỈĨỊÓÒỎÕỌÚÙỦŨỤÝỲỶỸỴ][a-zà-ỹđ]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s; }
  function cau_dk(d) {
    if (d.mot_trong) return 'một trong các điều kiện (' + d.mot_trong.map(cau_dk).join('; hoặc ') + ')';
    if (d.tat_ca) return '(' + d.tat_ca.map(cau_dk).join(', và ') + ')';
    var A = thuong(ten(d.a)), B = d.b ? thuong(ten(d.b)) : '', hs = d.he_so && d.he_so !== 1 ? d.he_so : null;
    if (d.a.k === 'st_huong' && d.b && d.b.k === 'so' && d.b.x === 0) {
      var stn = 'Supertrend(' + d.a.n + ', ' + d.a.m + ')';
      var m = { cat_len: stn + ' đổi sang tăng', cat_xuong: stn + ' đổi sang giảm', tren: stn + ' đang tăng', lon: stn + ' đang tăng', duoi: stn + ' đang giảm', nho: stn + ' đang giảm' }[d.p];
      if (m) return m + (d.n_phien > 1 && /đổi/.test(m) ? ' trong ' + d.n_phien + ' phiên gần nhất' : '');
    }
    var s;
    if (PHEP_MOT[d.p]) s = A + ' ' + PHEP[d.p] + ' ' + (d.n_phien || 1) + ' phiên';
    else if (d.p === 'trong_khoang') s = A + ' trong khoảng ' + B + ' đến ' + thuong(ten(d.b2));
    else s = A + ' ' + PHEP[d.p] + ' ' + (hs ? sVN(hs) + ' lần ' : '') + B;
    if (TOAN_HANG[d.a.k].pt && d.b && d.b.k === 'so') s += '%';
    if ((d.p === 'cat_len' || d.p === 'cat_xuong') && d.n_phien > 1) s += ' trong ' + d.n_phien + ' phiên gần nhất';
    return s;
  }
  var TEN_PV = { tat_ca: 'mọi mã HOSE', nganh: 'các mã thuộc ngành đã chọn', danh_sach: 'các mã trong danh sách của bạn', ma: 'các mã đã chọn' };
  function doc_cau(luat) {
    var pv = luat.pham_vi || {}, ql = luat.quan_ly || {};
    var c_pv = 'Áp dụng cho ' + (TEN_PV[pv.loai] || TEN_PV.tat_ca) + ' có giá trị giao dịch trung bình 20 phiên từ ' + sVN(pv.gtgd_min_ty == null ? 10 : pv.gtgd_min_ty) + ' tỷ đồng và giá từ 9.000 đ (trừ mã vốn hóa từ 5.000 tỷ).';
    var vao = ((luat.vao && luat.vao.tat_ca) || []).map(cau_dk).concat((luat.loc_tt || []).map(cau_dk));
    var c_vao = vao.length ? 'Mua ở giá mở cửa phiên sau khi ' + vao.join(', và ') + '.' : 'Chưa có điều kiện mua.';
    var ra = ((luat.ra && luat.ra.mot_trong) || []).map(cau_dk);
    if (ql.cat_lo) ra.push('giá đóng cửa lỗ ' + sVN(ql.cat_lo * 100) + '% so với giá mua');
    if (ql.chot_loi) ra.push('giá đóng cửa lãi ' + sVN(ql.chot_loi * 100) + '% so với giá mua');
    if (ql.truot) ra.push('giá đóng cửa rơi ' + sVN(ql.truot * 100) + '% từ mức cao nhất kể từ lúc mua');
    if (ql.giu_toi_da) ra.push('đã giữ ' + ql.giu_toi_da + ' phiên');
    var c_ra = ra.length ? 'Bán ở giá mở cửa phiên sau khi ' + ra.join(', hoặc ') + '; sớm nhất phiên T+2.' : 'Chưa có cách bán.';
    var vn = luat.von || {};
    var c_von = 'Giữ tối đa ' + (vn.so_vi_the || 5) + ' mã cùng lúc, chia đều vốn; nhiều tín hiệu hơn chỗ trống thì ưu tiên ' + (vn.uu_tien === 'manh' ? 'mã tăng mạnh nhất 63 phiên' : 'mã thanh khoản cao hơn') + '.';
    return { pham_vi: c_pv, vao: c_vao, ra: c_ra, von: c_von };
  }

  var API = {
    PHIEN_BAN: PHIEN_BAN, TOAN_HANG: TOAN_HANG, PHEP: PHEP, PHEP_MOT: PHEP_MOT, GIOI_HAN: GIOI_HAN, MOC_THIET_KE: MOC_THIET_KE, MOC_KIEM_TRA: MOC_KIEM_TRA,
    PHI_MUA: PHI_MUA, PHI_BAN: PHI_BAN,
    giai_goi: giai_goi, chay: chay, mo_phong: mo_phong, thong_ke: thong_ke, tin_cay: tin_cay, kiem_luat: kiem_luat, doc_cau: doc_cau, cau_dk: cau_dk, ten: ten,
    _noi: { sma: sma, ema: ema, rsi: rsi, supertrend: supertrend, cucTri: cucTri, dieuKien: dieuKien, chuoi: chuoi, tinHieu: tinHieu, sutGiam: sutGiam }
  };
  if (typeof module === 'object' && module.exports) module.exports = API; else goc.ITCC_PP = API;
})(typeof self !== 'undefined' ? self : this);
