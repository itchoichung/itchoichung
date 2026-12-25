/* itchoichung — trang Lọc cổ phiếu (loc-co-phieu.html). Đặc tả: dac-ta/loc-co-phieu.md (repo công cụ).
   Bản gốc ở repo công cụ build/loc_co_phieu.js, build.py chép sang assets/loc-co-phieu.js.
   Dữ liệu:
   - assets/data/loc-co-phieu.json (công khai): giá, % 1 phiên / 1 tháng, vốn hóa, GTGD TB20, ngành, VN30.
   - Supabase loc_co_phieu (chỉ thành viên đã duyệt): kỹ thuật nâng cao + số cơ bản.
   - assets/data/loc-ma.json (công khai, như co-phieu.html): P/E, P/B mã có hồ sơ, quy theo giá mới.
   - Trong giờ giao dịch: thành viên gia_hien_tai, khách gia_khach (gói khách chỉ đổi 1 lần/giờ), hỏi lại 5 phút/lần.
   - Bộ lọc đã lưu: Supabase bo_loc_da_luu (chính chủ, tối đa 5). Điều kiện đang dùng nhớ ở localStorage itcc_loc. */
(function () {
  var goc = document.getElementById('lc'); if (!goc) return;
  var SB = 'https://jbsvjwcjbeoeqzdzrlbt.supabase.co', SBK = 'sb_publishable_lWtx4QgQ4d80zVLt2K7XsA_-nDLBUzc';
  var LS = 'itcc_loc', TOI_DA = 5;
  var $ = function (id) { return document.getElementById(id); };
  var Q = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var IC_KHOA = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.2"/><rect x="4" y="10" width="16" height="11" rx="2.5" fill="currentColor"/></svg>';
  var so = function (x, d) { return x == null || isNaN(x) ? '—' : Number(x).toLocaleString('vi-VN', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }).replace(/^-/, '−'); };
  var mau = function (x) { return x > 0 ? 'lc-t' : x < 0 ? 'lc-g' : 'lc-d'; };
  var pc = function (x, d) { return x == null ? '<span class="lc-khong">—</span>' : '<span class="' + mau(x) + '">' + (x > 0 ? '+' : '') + so(x, d == null ? 1 : d) + '%</span>'; };
  // chip % theo màu giá (dac-ta/he-thong-giao-dien.md mục 2.6): các cột % giá; cột tăng trưởng giữ chữ màu
  var pcc = function (x, d) { return x == null ? '<span class="lc-khong">—</span>' : '<span class="cg ' + (x > 0 ? 'cg-u' : x < 0 ? 'cg-d' : 'cg-v') + '">' + (x > 0 ? '+' : '') + so(x, d == null ? 1 : d) + '%</span>'; };
  var tyS = function (x) { return x == null ? '<span class="lc-khong">—</span>' : '<span class="' + mau(x) + '">' + (x > 0 ? '+' : '') + so(x, 1) + '</span>'; };
  var dmy = function (iso) { return iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : ''; };
  var gioVN = function () { var v = new Date(Date.now() + 7 * 36e5); return { thu: v.getUTCDay(), ph: v.getUTCHours() * 60 + v.getUTCMinutes() }; };
  var trongGio = function () { var g = gioVN(); return g.thu > 0 && g.thu < 6 && g.ph >= 540 && g.ph <= 915; };
  var DT = function () { return window.matchMedia('(max-width:480px)').matches; };

  // ---------- Quyền (khóa giao diện; số thành viên chỉ có khi Supabase trả về) ----------
  var QUYEN = (function () { var tv = false; try { tv = localStorage.getItem('itcc_tv') === '1'; } catch (e) {} return { tv: tv, dn: tv }; })();
  var TOKEN = null;

  // ---------- Dữ liệu ----------
  var KH = null, TV = null, LM = {}, ROWS = [], IDX = {}, TP = '', ASOF = '', NG = {};

  // ---------- Định nghĩa tiêu chí ----------
  // k: 'so' (Lớn hơn / Nhỏ hơn / Trong khoảng), 'chon' (danh sách lựa chọn), 'nganh', 'ma' (giá so MA)
  // ky: có chọn kỳ Quý / 4 quý; kh: khách dùng được; n: nhóm; sn: nhóm nhỏ (Kỹ thuật)
  var MA_CHON = [['tren', 'Trên'], ['duoi', 'Dưới'], ['cach', 'Cách trong khoảng (%)']];
  var TC = [
    { id: 'gia', n: 'kt', sn: 'Giá và biến động', t: 'Giá', dv: 'đồng', k: 'so', kh: 1, v: function (r) { return r.gia; } },
    { id: 'p1', n: 'kt', sn: 'Giá và biến động', t: '% thay đổi 1 phiên', dv: '%', k: 'so', kh: 1, v: function (r) { return r.p1; } },
    { id: 'p1th', n: 'kt', sn: 'Giá và biến động', t: '% thay đổi 1 tháng', dv: '%', k: 'so', kh: 1, v: function (r) { return r.p1th; } },
    { id: 'p1t', n: 'kt', sn: 'Giá và biến động', t: '% thay đổi 1 tuần', dv: '%', k: 'so', v: function (r) { return r.tv.p1t; } },
    { id: 'p3th', n: 'kt', sn: 'Giá và biến động', t: '% thay đổi 3 tháng', dv: '%', k: 'so', v: function (r) { return r.tv.p3th; } },
    { id: 'p6th', n: 'kt', sn: 'Giá và biến động', t: '% thay đổi 6 tháng', dv: '%', k: 'so', v: function (r) { return r.tv.p6th; } },
    { id: 'p1n', n: 'kt', sn: 'Giá và biến động', t: '% thay đổi 1 năm', dv: '%', k: 'so', v: function (r) { return r.tv.p1n; } },
    { id: 'ytd', n: 'kt', sn: 'Giá và biến động', t: '% từ đầu năm', dv: '%', k: 'so', v: function (r) { return r.tv.ytd; } },
    { id: 'dinh52', n: 'kt', sn: 'Giá và biến động', t: 'Cách đỉnh 52 tuần', dv: '%', k: 'so', v: function (r) { return r.tv.dinh52 == null ? null : -r.tv.dinh52; } },
    { id: 'day52', n: 'kt', sn: 'Giá và biến động', t: 'Cao hơn đáy 52 tuần', dv: '%', k: 'so', v: function (r) { return r.tv.day52; } },
    { id: 'ma20', n: 'kt', sn: 'Xu hướng', t: 'Giá so MA20', k: 'ma', v: function (r) { return r.tv.ma20 ? (r.gia / r.tv.ma20 - 1) * 100 : null; } },
    { id: 'ma50', n: 'kt', sn: 'Xu hướng', t: 'Giá so MA50', k: 'ma', v: function (r) { return r.tv.ma50 ? (r.gia / r.tv.ma50 - 1) * 100 : null; } },
    { id: 'ma200', n: 'kt', sn: 'Xu hướng', t: 'Giá so MA200', k: 'ma', v: function (r) { return r.tv.ma200 ? (r.gia / r.tv.ma200 - 1) * 100 : null; } },
    { id: 'ma20_50', n: 'kt', sn: 'Xu hướng', t: 'MA20 so MA50', k: 'chon', c: [['tren', 'MA20 trên MA50'], ['duoi', 'MA20 dưới MA50']], v: function (r) { return r.tv.ma20 && r.tv.ma50 ? (r.tv.ma20 > r.tv.ma50 ? 'tren' : 'duoi') : null; } },
    { id: 'ma50_200', n: 'kt', sn: 'Xu hướng', t: 'MA50 so MA200', k: 'chon', c: [['tren', 'MA50 trên MA200'], ['duoi', 'MA50 dưới MA200']], v: function (r) { return r.tv.ma50 && r.tv.ma200 ? (r.tv.ma50 > r.tv.ma200 ? 'tren' : 'duoi') : null; } },
    { id: 'ma200_len', n: 'kt', sn: 'Xu hướng', t: 'MA200 đi lên (so 1 tháng trước)', k: 'chon', c: [['co', 'Đang đi lên'], ['khong', 'Không đi lên']], v: function (r) { return r.tv.ma200_len == null ? null : (r.tv.ma200_len ? 'co' : 'khong'); } },
    { id: 'rsi', n: 'kt', sn: 'Động lượng', t: 'RSI 14 phiên', dv: '0–100', k: 'so', v: function (r) { return r.tv.rsi; } },
    { id: 'macd', n: 'kt', sn: 'Động lượng', t: 'MACD so đường tín hiệu', k: 'chon', c: [['tren', 'Trên đường tín hiệu'], ['duoi', 'Dưới đường tín hiệu'], ['catlen', 'Vừa cắt lên (≤ 3 phiên)'], ['catxuong', 'Vừa cắt xuống (≤ 3 phiên)']],
      v: function (r) { return r.tv.macd == null ? null : r.tv.macd > 0 ? 'tren' : 'duoi'; },
      ok: function (r, d) { var m = r.tv.macd, c = r.tv.macd_cat; if (m == null) return false;
        if (d.a === 'tren') return m > 0; if (d.a === 'duoi') return m < 0;
        if (d.a === 'catlen') return m > 0 && c != null && c <= 3; return m < 0 && c != null && c <= 3; } },
    { id: 'rs', n: 'kt', sn: 'Động lượng', t: 'Sức mạnh giá', dv: '0–100', k: 'so', v: function (r) { return r.tv.rs; }, ghi: 'Xếp hạng lãi 3–12 tháng so các mã HOSE có GTGD TB20 ≥ 10 tỷ' },
    { id: 'hang_nganh', n: 'kt', sn: 'Động lượng', t: 'Hạng ngành theo sức mạnh giá', dv: '1 = mạnh nhất', k: 'so', v: function (r) { return r.tv.hang_nganh; } },
    { id: 'gt20', n: 'kt', sn: 'Thanh khoản và khối ngoại', t: 'GTGD TB 20 phiên', dv: 'tỷ đồng', k: 'so', kh: 1, v: function (r) { return r.gt20; } },
    { id: 'kl_tb20', n: 'kt', sn: 'Thanh khoản và khối ngoại', t: 'KL phiên so TB 20 phiên', dv: 'lần', k: 'so', v: function (r) { return r.tv.kl_tb20; } },
    { id: 'nn5', n: 'kt', sn: 'Thanh khoản và khối ngoại', t: 'Khối ngoại ròng 5 phiên', dv: 'tỷ đồng', k: 'so', v: function (r) { return r.tv.nn5; } },
    { id: 'nn20', n: 'kt', sn: 'Thanh khoản và khối ngoại', t: 'Khối ngoại ròng 20 phiên', dv: 'tỷ đồng', k: 'so', v: function (r) { return r.tv.nn20; } },
    { id: 'nganh', n: 'chung', t: 'Ngành', k: 'nganh', kh: 1 },
    { id: 'nhom', n: 'chung', t: 'Nhóm', k: 'chon', kh: 1, c: [['vn30', 'Rổ VN30'], ['ngoai', 'Ngoài rổ VN30']], v: function (r) { return r.vn30 ? 'vn30' : 'ngoai'; } },
    { id: 'vh', n: 'chung', t: 'Vốn hóa', dv: 'tỷ đồng', k: 'so', kh: 1, v: function (r) { return r.vh; } },
    { id: 'pe', n: 'cb', t: 'P/E', dv: 'lần', k: 'so', v: function (r) { return r.pe; } },
    { id: 'pb', n: 'cb', t: 'P/B', dv: 'lần', k: 'so', v: function (r) { return r.pb; } },
    { id: 'dt', n: 'cb', t: 'Tăng trưởng doanh thu', dv: '% so cùng kỳ', k: 'so', ky: 1, v: function (r, d) { return d && d.ky === '4q' ? r.tv.dt_4q : r.tv.dt_q; } },
    { id: 'ln', n: 'cb', t: 'Tăng trưởng LNST', dv: '% so cùng kỳ', k: 'so', ky: 1, v: function (r, d) { return d && d.ky === '4q' ? r.tv.ln_4q : r.tv.ln_q; } },
    { id: 'bg', n: 'cb', t: 'Biên lãi gộp', dv: '%', k: 'so', ky: 1, v: function (r, d) { return d && d.ky === '4q' ? r.tv.bg_4q : r.tv.bg_q; } },
    { id: 'br', n: 'cb', t: 'Biên lãi ròng', dv: '%', k: 'so', ky: 1, v: function (r, d) { return d && d.ky === '4q' ? r.tv.br_4q : r.tv.br_q; } },
    { id: 'q_tang', n: 'cb', t: 'Số quý liên tiếp LNST tăng', dv: 'quý', k: 'so', v: function (r) { return r.tv.q_tang; } }
  ];
  var TCI = {}; TC.forEach(function (t) { TCI[t.id] = t; });
  var NHOM = { kt: 'Kỹ thuật', chung: 'Chung', cb: 'Cơ bản' };

  // Bộ lọc mẫu (dac-ta mục 2b)
  // mo: một câu nói rõ bộ lọc gồm điều kiện gì (hiện dưới hàng nút khi chọn). Tên trung tính, không hàm ý nên mua hay bán.
  // Ngưỡng có số lẻ ghi dạng chữ kiểu Việt ('1,5'): soNhap coi dấu chấm là phân cách nghìn nên 1.5 sẽ thành 15.
  var MAU = [
    { id: 'xh', t: 'Xu hướng tăng', mo: 'Giá trên MA50, MA50 trên MA200 và MA200 đang đi lên; cách đỉnh 52 tuần không quá 25%, cao hơn đáy 52 tuần ít nhất 30%; GTGD TB20 trên 10 tỷ.',
      dk: [{ id: 'ma50', a: 'tren' }, { id: 'ma50_200', a: 'tren' }, { id: 'ma200_len', a: 'co' }, { id: 'dinh52', op: 'lt', a: 25 }, { id: 'day52', op: 'gt', a: 30 }, { id: 'gt20', op: 'gt', a: 10 }] },
    { id: 'dinh', t: 'Sát đỉnh 52 tuần kèm khối lượng', mo: 'Giá cách đỉnh 52 tuần dưới 3%, khối lượng phiên gần nhất trên 1,5 lần trung bình 20 phiên; GTGD TB20 trên 5 tỷ.',
      dk: [{ id: 'dinh52', op: 'lt', a: 3 }, { id: 'kl_tb20', op: 'gt', a: '1,5' }, { id: 'gt20', op: 'gt', a: 5 }] },
    { id: 'kl', t: 'Khối lượng đột biến', mo: 'Khối lượng phiên gần nhất trên 2 lần trung bình 20 phiên, giá tăng trên 2% trong phiên; GTGD TB20 trên 5 tỷ.',
      dk: [{ id: 'kl_tb20', op: 'gt', a: 2 }, { id: 'p1', op: 'gt', a: 2 }, { id: 'gt20', op: 'gt', a: 5 }] },
    { id: 'sau', t: 'Giảm sâu nhưng còn trên MA200', mo: 'Giá giảm hơn 15% trong 1 tháng nhưng vẫn nằm trên MA200; GTGD TB20 trên 5 tỷ.',
      dk: [{ id: 'p1th', op: 'lt', a: -15 }, { id: 'ma200', a: 'tren' }, { id: 'gt20', op: 'gt', a: 5 }] },
    { id: 'day', t: 'Sát đáy 52 tuần', mo: 'Giá cao hơn đáy 52 tuần dưới 5%; GTGD TB20 trên 5 tỷ.',
      dk: [{ id: 'day52', op: 'lt', a: 5 }, { id: 'gt20', op: 'gt', a: 5 }] },
    { id: 'gt', t: 'Định giá thấp, lợi nhuận tăng', cb: 1, mo: 'P/E từ 0 đến 10 lần, P/B dưới 1,5 lần, LNST 4 quý gần nhất tăng so với cùng kỳ; vốn hóa trên 1.000 tỷ. Chỉ xét mã có số cơ bản.',
      dk: [{ id: 'pe', op: 'kh', a: 0, b: 10 }, { id: 'pb', op: 'lt', a: '1,5' }, { id: 'ln', op: 'gt', a: 0, ky: '4q' }, { id: 'vh', op: 'gt', a: 1000 }] }
  ];

  // ---------- Trạng thái ----------
  var MAC_DINH_KH = [{ id: 'gt20', op: 'gt', a: 10 }, { id: 'vh', op: 'gt', a: 1000 }];
  var ST = { dk: null, mau: '', tab: 'dk', chip: 'vh', sx: 'vh', tang: false, trang: 1, luu: [], chon: '' };
  try { var cu = JSON.parse(localStorage.getItem(LS) || 'null'); if (cu && cu.dk) ST.dk = cu.dk; } catch (e) {}
  if (!ST.dk) ST.dk = MAC_DINH_KH.slice();
  // Bộ lọc trên địa chỉ (chia sẻ, đánh dấu): ?loc=id_op_a_b_ky_x_y_ngành1+ngành2~... (&mau=xh khi đang dùng bộ mẫu).
  // Mở trang có ?loc thì dùng bộ lọc đó thay cho bản nhớ trong localStorage.
  var URL_TRUONG = ['op', 'a', 'b', 'ky', 'x', 'y'];
  function maHoaDk(dk) {
    return dk.map(function (d) {
      var p = [d.id].concat(URL_TRUONG.map(function (k) { return d[k] == null ? '' : String(d[k]).replace(/[_~+&#]/g, ''); }), [(d.ds || []).join('+')]);
      while (p.length > 1 && p[p.length - 1] === '') p.pop();
      return p.join('_');
    }).join('~');
  }
  function giaiMaDk(s) {
    return String(s || '').split('~').map(function (x) {
      var p = x.split('_'), d = { id: p[0] }; if (!TCI[d.id]) return null;
      URL_TRUONG.forEach(function (k, i) { if (p[i + 1] != null && p[i + 1] !== '') d[k] = p[i + 1]; });
      if (p[7]) d.ds = p[7].split(/[+ ]/);
      return d;
    }).filter(Boolean);
  }
  function luuUrl() {
    try {
      var q = ST.dk.length ? '?loc=' + encodeURIComponent(maHoaDk(ST.dk)).replace(/%2B/g, '+').replace(/%2C/g, ',') + (ST.mau ? '&mau=' + ST.mau : '') : '';
      history.replaceState(null, '', location.pathname + q + location.hash);
    } catch (e) {}
  }
  (function () {
    var u = new URLSearchParams(location.search), l = u.get('loc');
    if (l) { var dk = giaiMaDk(l); if (dk.length) { ST.dk = dk; ST.mau = (u.get('mau') || '').replace(/[^a-z]/g, ''); } }
  })();
  function nhoLS() { try { localStorage.setItem(LS, JSON.stringify({ dk: ST.dk })); } catch (e) {} luuUrl(); }
  var dungDuoc = function (t) { return t.kh || QUYEN.tv; };
  var dkDung = function () { return ST.dk.filter(function (d) { return TCI[d.id] && dungDuoc(TCI[d.id]); }); };

  // ---------- Lọc ----------
  function soNhap(x) { if (x === '' || x == null) return null; var v = parseFloat(String(x).replace(/\./g, '').replace(',', '.')); return isNaN(v) ? null : v; }
  function datDk(r, d) {
    var t = TCI[d.id];
    if (t.ok) return t.ok(r, d);
    if (t.k === 'nganh') return !d.ds || !d.ds.length || d.ds.indexOf(r.nganh) >= 0;
    var v = t.v(r, d);
    if (t.k === 'chon') return !d.a || v === d.a;
    if (t.k === 'ma') {
      if (v == null) return false;
      if (d.a === 'tren') return v > 0; if (d.a === 'duoi') return v < 0;
      var a = soNhap(d.x), b = soNhap(d.y); return (a == null || v >= a) && (b == null || v <= b);
    }
    var a1 = soNhap(d.a), b1 = soNhap(d.b);
    if (a1 == null && (d.op !== 'kh' || b1 == null)) return true;   // ô trống: chưa lọc
    if (v == null) return false;                                     // mã không có số: rớt
    if (d.op === 'gt') return v > a1; if (d.op === 'lt') return v < a1;
    return (a1 == null || v >= a1) && (b1 == null || v <= b1);
  }
  function loc(dk) { return ROWS.filter(function (r) { for (var i = 0; i < dk.length; i++) if (!datDk(r, dk[i])) return false; return true; }); }

  // ---------- Ghép dữ liệu ----------
  // Luật penny chung cả web (dac-ta/ho-so-ma.md mục 3, Hưng 16/12/2026): bảng lọc không gồm mã giá dưới 9.000 đ, trừ vốn hóa trên 5.000 tỷ.
  // Script đã bỏ ở nguồn (loc_co_phieu.py, khóa luat_penny); không có nút xem lại mã penny.
  function laPenny(o) { var L = KH.luat_penny || { gia_duoi: 9000, tru_von_hoa_tren_ty: 5000 }; return o.gia > 0 && o.gia < L.gia_duoi && !(o.vh > L.tru_von_hoa_tren_ty); }
  function ghep() {
    var c = KH.cot, iMa = c.indexOf('ma');
    var tvc = TV ? TV.cot : [];
    ROWS = KH.ma.map(function (a) {
      var o = {}; c.forEach(function (k, i) { o[k] = a[i]; });
      o.tv = {}; if (TV && TV.ma[a[iMa]]) TV.ma[a[iMa]].forEach(function (x, i) { o.tv[tvc[i]] = x; });
      o.gia0 = o.gia; o.vh0 = o.vh;
      var lm = LM[o.ma];
      o.link = lm ? lm.f : null;
      return o;
    }).filter(function (o) { return !laPenny(o); });   // file cũ (trước 16/12/2026) còn mã penny: bỏ ở đây
    IDX = {}; ROWS.forEach(function (r) { IDX[r.ma] = r; });
    ROWS.forEach(tinhCb);
  }
  function tinhCb(r) {   // P/E, P/B: mã có hồ sơ quy theo giá mới; mã chỉ có KQKD dùng P/E tính từ LNST 4 quý
    var lm = LM[r.ma];
    if (lm && lm.g) { r.pe = lm.pe ? Math.round(lm.pe * r.gia / lm.g * 10) / 10 : null; r.pb = lm.pb ? Math.round(lm.pb * r.gia / lm.g * 100) / 100 : null; }
    else { r.pe = r.tv.pe_4q != null ? Math.round(r.tv.pe_4q * r.gia / r.gia0 * 10) / 10 : null; r.pb = null; }
  }
  var coCb = function (r) { return r.pe != null || r.pb != null || r.tv.q != null; };

  // ---------- Vẽ tiêu chí ----------
  function oSo(d, k, nhan, gt) { return '<input inputmode="decimal" aria-label="' + esc(nhan) + '" data-k="' + k + '" value="' + esc(gt == null ? '' : String(gt).replace('.', ',')) + '">'; }
  function dongTc(d, i) {
    var t = TCI[d.id], ten = t.t + (t.dv ? ' <small>(' + esc(t.dv) + ')</small>' : ''), h = '';
    if (t.k === 'so') {
      var op = d.op || 'gt';
      h = '<select data-k="op" aria-label="Điều kiện ' + esc(t.t) + '"><option value="gt"' + (op === 'gt' ? ' selected' : '') + '>Lớn hơn</option><option value="lt"' + (op === 'lt' ? ' selected' : '') + '>Nhỏ hơn</option><option value="kh"' + (op === 'kh' ? ' selected' : '') + '>Trong khoảng</option></select>'
        + oSo(d, 'a', t.t + (op === 'kh' ? ' từ' : ''), d.a) + (op === 'kh' ? '<span aria-hidden="true">–</span>' + oSo(d, 'b', t.t + ' đến', d.b) : '');
      if (t.ky) h += '<select class="lc-ky" data-k="ky" aria-label="Kỳ ' + esc(t.t) + '"><option value="q"' + (d.ky !== '4q' ? ' selected' : '') + '>Quý gần nhất</option><option value="4q"' + (d.ky === '4q' ? ' selected' : '') + '>4 quý gần nhất</option></select>';
    } else if (t.k === 'chon') {
      h = '<select data-k="a" style="flex:1" aria-label="' + esc(t.t) + '"><option value="">Tất cả</option>' + t.c.map(function (c) { return '<option value="' + c[0] + '"' + (d.a === c[0] ? ' selected' : '') + '>' + c[1] + '</option>'; }).join('') + '</select>';
    } else if (t.k === 'ma') {
      h = '<select data-k="a" aria-label="' + esc(t.t) + '">' + MA_CHON.map(function (c) { return '<option value="' + c[0] + '"' + ((d.a || 'tren') === c[0] ? ' selected' : '') + '>' + c[1] + '</option>'; }).join('') + '</select>'
        + (d.a === 'cach' ? oSo(d, 'x', t.t + ' từ %', d.x) + '<span aria-hidden="true">–</span>' + oSo(d, 'y', t.t + ' đến %', d.y) : '');
    } else if (t.k === 'nganh') {
      var ds = d.ds || [];
      h = '<details><summary>' + (ds.length ? ds.length + ' ngành đã chọn' : 'Tất cả ngành') + '</summary><div class="lc-ng-ds">'
        + Object.keys(NG).sort(function (a, b) { return NG[a].localeCompare(NG[b], 'vi'); }).map(function (k) {
          return '<label><input type="checkbox" data-ng="' + k + '"' + (ds.indexOf(k) >= 0 ? ' checked' : '') + '>' + esc(NG[k]) + '</label>'; }).join('') + '</div></details>';
    }
    var co = '';
    if (t.n === 'cb' && TV) { var n = ROWS.filter(function (r) { return t.id === 'pe' || t.id === 'pb' ? r[t.id] != null : t.v(r, d) != null; }).length; co = '<span class="lc-co">Có số cho ' + n + ' mã; mã khác không hiện khi bật tiêu chí này.</span>'; }
    if (t.ghi) co = '<span class="lc-co">' + esc(t.ghi) + '</span>';
    return '<div class="lc-tcd" data-i="' + i + '"><span class="lc-ten">' + ten + '</span><button type="button" class="lc-x" data-bo aria-label="Bỏ tiêu chí ' + esc(t.t) + '">×</button><div class="lc-dk">' + h + '</div>' + co + '</div>';
  }
  function khoaO(ten) {
    return '<div class="lc-khoa">' + IC_KHOA + '<span>' + ten + (QUYEN.dn ? ' Mở khi tài khoản được duyệt.' : ' dành cho thành viên. <a href="dang-nhap.html?ve=loc-co-phieu.html">Đăng nhập</a>') + '</span></div>';
  }
  function veTc() {
    var dk = ST.dk, dem = { kt: 0, chung: 0, cb: 0 }, html = { kt: '', chung: '', cb: '' }, snCu = '';
    var thuTu = TC.map(function (t) { return t.id; });
    var ds = dk.map(function (d, i) { return [d, i]; }).filter(function (x) { return TCI[x[0].id] && dungDuoc(TCI[x[0].id]); })
      .sort(function (a, b) { return thuTu.indexOf(a[0].id) - thuTu.indexOf(b[0].id); });
    ds.forEach(function (x) {
      var t = TCI[x[0].id]; dem[t.n]++;
      if (t.n === 'kt' && t.sn !== snCu) { html.kt += '<h4>' + esc(t.sn) + '</h4>'; snCu = t.sn; }
      html[t.n] += dongTc(x[0], x[1]);
    });
    Object.keys(html).forEach(function (n) {
      var el = goc.querySelector('[data-nhom="' + n + '"]');
      el.innerHTML = html[n] || '<p class="lc-trong">Chưa bật tiêu chí nào. <button type="button" class="lc-nut" data-mo-hop data-tab="' + n + '">+ Thêm</button></p>';
      var e2 = goc.querySelector('[data-dem="' + n + '"]'); if (e2) e2.textContent = dem[n] ? dem[n] + ' tiêu chí' : '';
    });
    var kk = goc.querySelector('[data-khoa="kt"]'), kc = goc.querySelector('[data-khoa="cb"]');
    kk.innerHTML = QUYEN.tv ? '' : khoaO('Xu hướng (MA20/50/200), RSI, MACD, sức mạnh giá, cách đỉnh 52 tuần, KL đột biến, khối ngoại ròng…');
    kc.innerHTML = QUYEN.tv ? '' : khoaO('P/E, P/B, tăng trưởng doanh thu và lợi nhuận, biên lãi');
    var n = ds.length; $('lc-mo-ngan').textContent = 'Bộ lọc (' + n + ')'; $('lc-ngan-tieu').textContent = 'Bộ lọc (' + n + ')';
  }

  // ---------- Bộ lọc mẫu ----------
  function veMau() {
    $('lc-mau').innerHTML = MAU.map(function (m) {
      var n = QUYEN.tv && TV ? loc(m.dk).length : (KH && KH.mau && KH.mau[m.id] != null ? KH.mau[m.id] : null);
      var ghi = (n != null ? n + ' mã' + (ASOF ? ' phiên ' + dmy(ASOF).slice(0, 5) : '') : '') + (m.cb ? (n != null ? ' · ' : '') + 'chỉ mã có số cơ bản' : '');
      return '<button type="button" data-mau="' + m.id + '" title="' + esc(m.mo) + '" aria-pressed="' + (ST.mau === m.id) + '"><b>' + esc(m.t) + (QUYEN.tv ? '' : '<span class="lc-ico">' + IC_KHOA + '</span>') + '</b><small>' + (ghi || 'Thành viên') + '</small></button>';
    }).join('');
    var dang = MAU.filter(function (m) { return m.id === ST.mau; })[0], mo = $('lc-mau-mo');
    if (mo) mo.innerHTML = (dang ? '<b>' + esc(dang.t) + ':</b> ' + esc(dang.mo) : 'Bấm một bộ lọc để nạp sẵn điều kiện, sau đó sửa tùy ý.') + ' Đây là cách lọc theo số liệu, không phải khuyến nghị đầu tư.';
  }

  // ---------- Cột kết quả ----------
  var C = {
    nganh: { t: 'Ngành', trai: 1, an: 'lc-an-900', v: function (r) { return NG[r.nganh] || ''; }, h: function (r) { return esc(NG[r.nganh] || ''); } },
    vh: { t: 'Vốn hóa (tỷ)', v: function (r) { return r.vh; }, h: function (r) { return so(r.vh); } },
    gt20: { t: 'GTGD TB20 (tỷ)', v: function (r) { return r.gt20; }, h: function (r) { return so(r.gt20, 1); } },
    p1th: { t: '% 1 tháng', v: function (r) { return r.p1th; }, h: function (r) { return pcc(r.p1th); } },
    p1t: { t: '% 1 tuần', tv: 1, v: function (r) { return r.tv.p1t; }, h: function (r) { return pcc(r.tv.p1t); } },
    p3th: { t: '% 3 tháng', tv: 1, v: function (r) { return r.tv.p3th; }, h: function (r) { return pcc(r.tv.p3th); } },
    p1n: { t: '% 1 năm', tv: 1, v: function (r) { return r.tv.p1n; }, h: function (r) { return pcc(r.tv.p1n); } },
    ytd: { t: 'Từ đầu năm', tv: 1, v: function (r) { return r.tv.ytd; }, h: function (r) { return pcc(r.tv.ytd); } },
    dinh52: { t: 'Cách đỉnh 52T', tv: 1, v: function (r) { return r.tv.dinh52 == null ? null : -r.tv.dinh52; }, h: function (r) { return r.tv.dinh52 == null ? '—' : so(-r.tv.dinh52, 1) + '%'; } },
    ma50: { t: 'Giá so MA50', tv: 1, v: function (r) { return TCI.ma50.v(r); }, h: function (r) { return pc(TCI.ma50.v(r)); } },
    ma200: { t: 'Giá so MA200', tv: 1, v: function (r) { return TCI.ma200.v(r); }, h: function (r) { return pc(TCI.ma200.v(r)); } },
    rsi: { t: 'RSI 14', tv: 1, v: function (r) { return r.tv.rsi; }, h: function (r) { return so(r.tv.rsi, 0); } },
    macd: { t: 'MACD', tv: 1, v: function (r) { return r.tv.macd; }, h: function (r) { var m = r.tv.macd, c = r.tv.macd_cat; return m == null ? '—' : (m > 0 ? '<span class="lc-t">Trên</span>' : '<span class="lc-g">Dưới</span>') + (c != null && c <= 3 ? ' · cắt ' + (c ? c + ' phiên trước' : 'phiên cuối') : ''); } },
    rs: { t: 'Sức mạnh giá', tv: 1, v: function (r) { return r.tv.rs; }, h: function (r) { return so(r.tv.rs); } },
    hang_nganh: { t: 'Hạng ngành', tv: 1, v: function (r) { return r.tv.hang_nganh; }, h: function (r) { return so(r.tv.hang_nganh); } },
    kl_tb20: { t: 'KL so TB20 (lần)', tv: 1, v: function (r) { return r.tv.kl_tb20; }, h: function (r) { return so(r.tv.kl_tb20, 1); } },
    nn5: { t: 'Ngoại ròng 5P (tỷ)', tv: 1, v: function (r) { return r.tv.nn5; }, h: function (r) { return tyS(r.tv.nn5); } },
    nn20: { t: 'Ngoại ròng 20P (tỷ)', tv: 1, v: function (r) { return r.tv.nn20; }, h: function (r) { return tyS(r.tv.nn20); } },
    pe: { t: 'P/E', tv: 1, v: function (r) { return r.pe; }, h: function (r) { return so(r.pe, 1); } },
    pb: { t: 'P/B', tv: 1, v: function (r) { return r.pb; }, h: function (r) { return so(r.pb, 2); } },
    q: { t: 'Kỳ báo cáo', tv: 1, v: function (r) { return r.tv.q; }, h: function (r) { return esc(r.tv.q || '—'); } },
    dt_q: { t: 'Tăng DT quý', tv: 1, v: function (r) { return r.tv.dt_q; }, h: function (r) { return pc(r.tv.dt_q); } },
    ln_q: { t: 'Tăng LNST quý', tv: 1, v: function (r) { return r.tv.ln_q; }, h: function (r) { return pc(r.tv.ln_q); } },
    ln_4q: { t: 'Tăng LNST 4 quý', tv: 1, v: function (r) { return r.tv.ln_4q; }, h: function (r) { return pc(r.tv.ln_4q); } },
    bg_4q: { t: 'Biên gộp 4 quý', tv: 1, v: function (r) { return r.tv.bg_4q; }, h: function (r) { return r.tv.bg_4q == null ? '—' : so(r.tv.bg_4q, 1) + '%'; } },
    br_4q: { t: 'Biên ròng 4 quý', tv: 1, v: function (r) { return r.tv.br_4q; }, h: function (r) { return r.tv.br_4q == null ? '—' : so(r.tv.br_4q, 1) + '%'; } },
    q_tang: { t: 'Quý LNST tăng liên tiếp', tv: 1, v: function (r) { return r.tv.q_tang; }, h: function (r) { return so(r.tv.q_tang); } }
  };
  // Cột phụ thuộc kỳ / không có sẵn ở trên
  function cotTc(d) {
    var t = TCI[d.id]; if (d.id === 'gia' || d.id === 'p1' || d.id === 'nhom') return null;
    if (C[d.id] && !t.ky) return d.id;
    var id = 'tc_' + d.id + (d.ky || '');
    if (!C[id]) C[id] = { t: t.t.replace('% thay đổi ', '% ').replace('Tăng trưởng ', 'Tăng ') + (t.ky ? (d.ky === '4q' ? ' 4 quý' : ' quý') : ''), tv: !t.kh,
      v: function (r) { return t.v(r, d); }, h: function (r) { var v = t.v(r, d); return t.k === 'ma' || /%|so cùng kỳ/.test(t.dv || '') ? pc(v) : t.k === 'chon' ? esc((t.c.filter(function (c) { return c[0] === v; })[0] || ['', '—'])[1]) : so(v, 1); } };
    return id;
  }
  var TAB = [
    { id: 'dk', t: 'Tiêu chí đang lọc' }, { id: 'tq', t: 'Tổng quan', c: ['nganh', 'vh', 'gt20', 'p1th'] },
    { id: 'kt', t: 'Kỹ thuật', tv: 1, c: ['ma50', 'ma200', 'rsi', 'macd', 'rs', 'hang_nganh'] },
    { id: 'bd', t: 'Biến động giá', tv: 1, c: ['p1t', 'p1th', 'p3th', 'p1n', 'ytd', 'dinh52'] },
    { id: 'tk', t: 'Thanh khoản', tv: 1, c: ['gt20', 'kl_tb20', 'nn5', 'nn20'] },
    { id: 'dg', t: 'Định giá', tv: 1, c: ['pe', 'pb', 'q'] },
    { id: 'tt', t: 'Tăng trưởng', tv: 1, c: ['q', 'dt_q', 'ln_q', 'ln_4q', 'bg_4q', 'br_4q', 'q_tang'] }
  ];
  function cotTab(id) {
    if (id === 'dk') {
      var a = ['nganh', 'vh'];
      dkDung().forEach(function (d) { var k = cotTc(d); if (k && a.indexOf(k) < 0) a.push(k); });
      return a;
    }
    return TAB.filter(function (t) { return t.id === id; })[0].c;
  }
  function chipCot() {
    var a = ['vh', 'gt20', 'p1th'];
    dkDung().forEach(function (d) { var k = cotTc(d); if (k && k !== 'nganh' && a.indexOf(k) < 0) a.push(k); });
    if (QUYEN.tv) ['rs', 'rsi', 'pe'].forEach(function (k) { if (a.indexOf(k) < 0) a.push(k); });
    return a;
  }

  // ---------- Vẽ kết quả ----------
  var KQ = [];
  function veKq() {
    var dk = dkDung();
    KQ = loc(dk);
    var dt = DT(), cots = dt ? [chipCot().indexOf(ST.chip) >= 0 ? ST.chip : 'vh'] : cotTab(ST.tab);
    if (!C[ST.sx] && ST.sx !== 'ma' && ST.sx !== 'gia' && ST.sx !== 'p1') ST.sx = 'vh';
    var gv = function (r) { return ST.sx === 'ma' ? r.ma : ST.sx === 'gia' ? r.gia : ST.sx === 'p1' ? r.p1 : C[ST.sx].v(r); };
    KQ.sort(function (a, b) {
      var x = gv(a), y = gv(b);
      if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1;
      if (typeof x === 'string') return ST.tang ? x.localeCompare(y) : y.localeCompare(x);
      return ST.tang ? x - y : y - x;
    });
    $('lc-so').textContent = so(KQ.length) + ' mã';
    $('lc-xem').textContent = 'Xem ' + so(KQ.length) + ' mã';
    var tenSx = ST.sx === 'ma' ? 'Mã' : ST.sx === 'gia' ? 'Giá' : ST.sx === 'p1' ? '% phiên' : C[ST.sx].t;
    $('lc-sx').textContent = 'Sắp xếp: ' + tenSx + (ST.tang ? ' tăng dần' : ' giảm dần');
    var coCbDk = dk.some(function (d) { return TCI[d.id].n === 'cb'; });
    var nCb = ROWS.filter(coCb).length;
    $('lc-ghi-cb').hidden = !coCbDk; $('lc-ghi-cb').textContent = 'Tiêu chí cơ bản chỉ xét ' + nCb + ' mã có số; mã khác không hiện.';
    // tab, chip
    $('lc-tab').innerHTML = TAB.map(function (t) { var k = t.tv && !QUYEN.tv; return '<button type="button" role="tab" data-tab="' + t.id + '" aria-selected="' + (ST.tab === t.id) + '"' + (k ? ' data-khoa' : '') + '>' + (k ? '<span class="lc-ico">' + IC_KHOA + '</span>' : '') + esc(t.t) + '</button>'; }).join('');
    $('lc-chip').innerHTML = chipCot().map(function (k) { return '<button type="button" data-chip="' + k + '" aria-pressed="' + (ST.chip === k) + '">' + esc(C[k].t) + '</button>'; }).join('');
    // bảng
    var th = function (k, t, cls) { var s = ST.sx === k ? ' aria-sort="' + (ST.tang ? 'ascending' : 'descending') + '"' : ''; return '<th scope="col"' + (cls ? ' class="' + cls + '"' : '') + s + '><button type="button" data-sx="' + k + '">' + esc(t) + '</button></th>'; };
    var h = '<thead><tr>' + th('ma', 'Mã', 'lc-trai') + th('gia', 'Giá (đ)') + th('p1', '% phiên' + ((PH || ASOF) ? ' ' + dmy(PH || ASOF).slice(0, 5) : ''), 'lc-an-dt')
      + cots.map(function (k) { return th(k, C[k].t, (C[k].trai ? 'lc-trai ' : '') + (C[k].an || '') + (k === 'nganh' ? ' lc-an-dt' : '')); }).join('') + '</tr></thead><tbody>';
    var moi = dt ? 20 : 50, tong = Math.max(1, Math.ceil(KQ.length / moi)); if (ST.trang > tong) ST.trang = tong;
    KQ.slice((ST.trang - 1) * moi, ST.trang * moi).forEach(function (r) {
      var ma = r.link ? '<a class="lc-ma" href="' + esc(r.link) + '">' + r.ma + '</a>' : '<span class="lc-ma">' + r.ma + '</span>';
      h += '<tr><td class="lc-trai">' + ma + '<span class="lc-ng">' + esc(NG[r.nganh] || '') + '</span></td>'
        + '<td>' + so(r.gia) + '<small>' + pc(r.p1) + '</small></td><td class="lc-an-dt">' + pcc(r.p1) + '</td>'
        + cots.map(function (k) { return '<td class="' + (C[k].trai ? 'lc-trai ' : '') + (C[k].an || '') + (k === 'nganh' ? ' lc-an-dt' : '') + '">' + C[k].h(r) + '</td>'; }).join('') + '</tr>';
    });
    $('lc-bang').innerHTML = h + '</tbody>';
    $('lc-bang').hidden = !KQ.length;
    // trang
    var tr = '';
    if (tong > 1) for (var p = 1; p <= tong; p++) tr += '<button type="button" data-trang="' + p + '"' + (p === ST.trang ? ' aria-current="page"' : '') + ' aria-label="Trang ' + p + '">' + p + '</button>';
    $('lc-trang').innerHTML = tr;
    // rỗng: gợi ý bỏ tiêu chí
    var rong = $('lc-rong'); rong.hidden = KQ.length > 0;
    if (!KQ.length) {
      var goi = dk.map(function (d, i) { var con = dk.filter(function (_, j) { return j !== i; }); return [d, loc(con).length]; })
        .filter(function (x) { return x[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 3);
      rong.innerHTML = '<p><b>Không có mã nào thỏa tất cả tiêu chí.</b>' + (goi.length ? ' Thử bỏ bớt một tiêu chí:' : ' Thử nới các ngưỡng.') + '</p><div>'
        + goi.map(function (x) { return '<button type="button" class="lc-nut" data-bo-id="' + x[0].id + '">Bỏ “' + esc(TCI[x[0].id].t) + '” → ' + x[1] + ' mã</button>'; }).join('') + '</div>';
    }
    veMau();
  }
  function veHet() { veTc(); veKq(); veLuu(); }
  function doi() { ST.trang = 1; nhoLS(); veKq(); }

  // ---------- Sự kiện: tiêu chí ----------
  var tc = $('lc-tc');
  tc.addEventListener('input', function (e) {
    var row = e.target.closest('.lc-tcd'); if (!row) return;
    var d = ST.dk[+row.dataset.i], k = e.target.dataset.k;
    if (e.target.dataset.ng) { var ds = Q('input[data-ng]:checked', row).map(function (x) { return x.dataset.ng; }); d.ds = ds; row.querySelector('summary').textContent = ds.length ? ds.length + ' ngành đã chọn' : 'Tất cả ngành'; ST.mau = ''; return doi(); }
    if (!k) return;
    d[k] = e.target.value; ST.mau = '';
    if (e.target.tagName === 'SELECT' && (k === 'op' || (k === 'a' && TCI[d.id].k === 'ma') || k === 'ky')) { veTc(); var s = tc.querySelector('.lc-tcd[data-i="' + row.dataset.i + '"] [data-k="' + k + '"]'); if (s) s.focus(); }
    doi();
  });
  tc.addEventListener('click', function (e) {
    var b = e.target.closest('[data-bo]'); if (!b) return;
    var i = +b.closest('.lc-tcd').dataset.i; ST.dk.splice(i, 1); ST.mau = ''; veTc(); doi();
  });
  function xoaHet() { ST.dk = []; ST.mau = ''; veTc(); doi(); }
  $('lc-xoa').addEventListener('click', xoaHet);
  goc.querySelector('[data-xoa-het]').addEventListener('click', xoaHet);
  goc.addEventListener('click', function (e) {
    var m = e.target.closest('[data-mau]');
    if (m) {
      if (!QUYEN.tv) { location.href = 'dang-nhap.html?ve=loc-co-phieu.html'; return; }
      var mm = MAU.filter(function (x) { return x.id === m.dataset.mau; })[0];
      ST.dk = JSON.parse(JSON.stringify(mm.dk)); ST.mau = mm.id; ST.tab = 'dk'; veTc(); doi(); return;
    }
    var t = e.target.closest('[data-tab]');
    if (t && t.closest('#lc-tab')) { if (t.hasAttribute('data-khoa')) { location.href = 'dang-nhap.html?ve=loc-co-phieu.html'; return; } ST.tab = t.dataset.tab; ST.trang = 1; veKq(); return; }
    var c = e.target.closest('[data-chip]'); if (c) { ST.chip = c.dataset.chip; ST.sx = c.dataset.chip; ST.tang = false; veKq(); return; }
    var s = e.target.closest('[data-sx]'); if (s) { var k = s.dataset.sx; if (ST.sx === k) ST.tang = !ST.tang; else { ST.sx = k; ST.tang = k === 'ma' || k === 'pe' || k === 'pb' || k === 'hang_nganh'; } veKq(); var f = $('lc-bang').querySelector('[data-sx="' + k + '"]'); if (f) f.focus(); return; }
    var p = e.target.closest('[data-trang]'); if (p) { ST.trang = +p.dataset.trang; veKq(); $('lc-kq-h').scrollIntoView({ block: 'start' }); return; }
    var bo = e.target.closest('[data-bo-id]'); if (bo) { ST.dk = ST.dk.filter(function (d) { return d.id !== bo.dataset.boId; }); ST.mau = ''; veTc(); doi(); return; }
    var mh = e.target.closest('[data-mo-hop]'); if (mh) { moHop(mh.dataset.tab || 'kt'); return; }
  });

  // ---------- Ngăn kéo điện thoại ----------
  var nen = null;
  function dongNgan() { tc.classList.remove('lc-mo-ngan'); $('lc-mo-ngan').setAttribute('aria-expanded', 'false'); if (nen) { nen.remove(); nen = null; } document.body.style.overflow = ''; }
  $('lc-mo-ngan').addEventListener('click', function () {
    tc.classList.add('lc-mo-ngan'); this.setAttribute('aria-expanded', 'true');
    nen = document.createElement('div'); nen.className = 'lc-nen-ngan'; nen.addEventListener('click', dongNgan); goc.appendChild(nen);
    document.body.style.overflow = 'hidden';
  });
  Q('[data-dong-ngan]', goc).forEach(function (b) { b.addEventListener('click', dongNgan); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && tc.classList.contains('lc-mo-ngan')) dongNgan(); });

  // ---------- Hộp thêm tiêu chí ----------
  var hop = $('lc-hop'), HT = 'kt';
  function veHop() {
    var tim = $('lc-tim').value.trim().toLowerCase();
    $('lc-hop-tab').innerHTML = ['kt', 'chung', 'cb'].map(function (n) { return '<button type="button" role="tab" data-ht="' + n + '" aria-selected="' + (HT === n && !tim) + '">' + NHOM[n] + '</button>'; }).join('');
    var co = {}; ST.dk.forEach(function (d) { co[d.id] = 1; });
    var sn = '', h = '';
    TC.filter(function (t) { return tim ? (t.t + ' ' + (t.dv || '')).toLowerCase().indexOf(tim) >= 0 : t.n === HT; }).forEach(function (t) {
      var nh = tim ? NHOM[t.n] : t.sn; if (nh && nh !== sn) { h += '<h4>' + esc(nh) + '</h4>'; sn = nh; }
      var k = !dungDuoc(t);
      h += '<label' + (k ? ' class="lc-k"' : '') + '><input type="checkbox" data-them="' + t.id + '"' + (co[t.id] ? ' checked' : '') + (k ? ' disabled' : '') + '> ' + esc(t.t) + (t.dv ? ' <small>(' + esc(t.dv) + ')</small>' : '') + (k ? ' <span class="lc-ico">' + IC_KHOA + '</span>' : '') + '</label>';
    });
    $('lc-hop-than').innerHTML = h || '<p class="lc-trong">Không có tiêu chí nào khớp.</p>';
    $('lc-hop-khoa').innerHTML = QUYEN.tv ? '' : (QUYEN.dn ? 'Tiêu chí có khóa mở khi tài khoản được duyệt.' : 'Tiêu chí có khóa dành cho thành viên. <a href="dang-nhap.html?ve=loc-co-phieu.html">Đăng nhập</a>');
  }
  function moHop(n) { HT = n; $('lc-tim').value = ''; veHop(); if (hop.showModal) hop.showModal(); else hop.setAttribute('open', ''); }
  $('lc-tim').addEventListener('input', veHop);
  hop.addEventListener('click', function (e) {
    if (e.target === hop || e.target.closest('[data-dong-hop]')) { hop.close ? hop.close() : hop.removeAttribute('open'); return; }
    var t = e.target.closest('[data-ht]'); if (t) { HT = t.dataset.ht; $('lc-tim').value = ''; veHop(); }
  });
  hop.addEventListener('change', function (e) {
    var id = e.target.dataset.them; if (!id) return;
    if (e.target.checked) { var t = TCI[id]; ST.dk.push(t.k === 'so' ? { id: id, op: 'gt', a: '' } : t.k === 'ma' ? { id: id, a: 'tren' } : t.k === 'nganh' ? { id: id, ds: [] } : { id: id, a: t.c[0][0] }); }
    else ST.dk = ST.dk.filter(function (d) { return d.id !== id; });
    ST.mau = ''; veTc(); doi();
  });

  // ---------- Bộ lọc đã lưu (thành viên) ----------
  function api(path, opt) {
    opt = opt || {}; var h = { apikey: SBK, Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' };
    if (opt.prefer) h.Prefer = opt.prefer;
    return fetch(SB + '/rest/v1/' + path, { method: opt.m || 'GET', headers: h, body: opt.b ? JSON.stringify(opt.b) : undefined, cache: 'no-store' })
      .then(function (r) { if (!r.ok) return r.json().catch(function () { return {}; }).then(function (j) { throw new Error(j.message || ('Lỗi ' + r.status)); }); return r.status === 204 ? null : r.json(); });
  }
  var LUU_UI = { mode: '', bao: '' };
  function veLuu() {
    var el = $('lc-luu'); if (!QUYEN.tv || !TOKEN) { el.innerHTML = ''; return; }
    if (LUU_UI.mode) {
      var cu = LUU_UI.mode === 'ten' ? (ST.luu.filter(function (x) { return String(x.id) === ST.chon; })[0] || {}).ten : '';
      el.innerHTML = '<input id="lc-ten" maxlength="60" aria-label="Tên bộ lọc" placeholder="Tên bộ lọc" value="' + esc(cu || '') + '"><button type="button" class="lc-nut lc-chinh" data-luu="ok">' + (LUU_UI.mode === 'ten' ? 'Đổi tên' : 'Lưu') + '</button><button type="button" class="lc-nut lc-mo" data-luu="huy">Hủy</button>' + (LUU_UI.bao ? '<span class="lc-bao" role="status">' + esc(LUU_UI.bao) + '</span>' : '');
      var i = $('lc-ten'); i.focus(); i.addEventListener('keydown', function (e) { if (e.key === 'Enter') luuOk(); if (e.key === 'Escape') { LUU_UI.mode = ''; veLuu(); } });
      return;
    }
    var n = ST.luu.length;
    el.innerHTML = '<select id="lc-chon" aria-label="Bộ lọc đã lưu"><option value="">Bộ lọc của tôi (' + n + '/' + TOI_DA + ')…</option>' + ST.luu.map(function (x) { return '<option value="' + x.id + '"' + (String(x.id) === ST.chon ? ' selected' : '') + '>' + esc(x.ten) + '</option>'; }).join('') + '</select>'
      + (ST.chon ? '<button type="button" class="lc-nut" data-luu="ghi">Lưu</button><button type="button" class="lc-nut" data-luu="ten">Đổi tên</button><button type="button" class="lc-nut lc-mo" data-luu="xoa">Xóa</button>' : '')
      + '<button type="button" class="lc-nut" data-luu="moi"' + (n >= TOI_DA ? ' disabled title="Tối đa ' + TOI_DA + ' bộ lọc"' : '') + '>Lưu thành bộ mới</button>'
      + (LUU_UI.bao ? '<span class="lc-bao" role="status">' + esc(LUU_UI.bao) + '</span>' : '');
    $('lc-chon').addEventListener('change', function () {
      ST.chon = this.value; LUU_UI.bao = '';
      var x = ST.luu.filter(function (y) { return String(y.id) === ST.chon; })[0];
      if (x && x.dieu_kien && x.dieu_kien.dk) { ST.dk = JSON.parse(JSON.stringify(x.dieu_kien.dk)); ST.mau = ''; veTc(); doi(); }
      veLuu();
    });
  }
  function taiLuu() { return api('bo_loc_da_luu?select=id,ten,dieu_kien&order=cap_nhat.desc').then(function (a) { ST.luu = a || []; veLuu(); }).catch(function () {}); }
  function bao(s) { LUU_UI.bao = s; veLuu(); setTimeout(function () { if (LUU_UI.bao === s) { LUU_UI.bao = ''; veLuu(); } }, 4000); }
  function luuOk() {
    var ten = ($('lc-ten').value || '').trim(); if (!ten) { $('lc-ten').focus(); return; }
    var p = LUU_UI.mode === 'ten' ? api('bo_loc_da_luu?id=eq.' + ST.chon, { m: 'PATCH', b: { ten: ten, cap_nhat: new Date().toISOString() } })
      : api('bo_loc_da_luu', { m: 'POST', prefer: 'return=representation', b: { ten: ten, dieu_kien: { v: 1, dk: ST.dk } } }).then(function (a) { if (a && a[0]) ST.chon = String(a[0].id); });
    p.then(function () { LUU_UI.mode = ''; return taiLuu(); }).then(function () { bao('Đã lưu.'); })
      .catch(function (e) { LUU_UI.bao = /5 bo loc/.test(e.message) ? 'Tối đa ' + TOI_DA + ' bộ lọc.' : /duplicate|unique/.test(e.message) ? 'Đã có bộ lọc cùng tên.' : 'Không lưu được, thử lại.'; veLuu(); });
  }
  $('lc-luu').addEventListener('click', function (e) {
    var b = e.target.closest('[data-luu]'); if (!b) return; var k = b.dataset.luu;
    if (k === 'moi' || k === 'ten') { LUU_UI.mode = k; LUU_UI.bao = ''; veLuu(); }
    else if (k === 'huy') { LUU_UI.mode = ''; LUU_UI.bao = ''; veLuu(); }
    else if (k === 'ok') luuOk();
    else if (k === 'ghi') api('bo_loc_da_luu?id=eq.' + ST.chon, { m: 'PATCH', b: { dieu_kien: { v: 1, dk: ST.dk }, cap_nhat: new Date().toISOString() } }).then(taiLuu).then(function () { bao('Đã lưu.'); }, function () { bao('Không lưu được, thử lại.'); });
    else if (k === 'xoa') { if (!confirm('Xóa bộ lọc này?')) return; api('bo_loc_da_luu?id=eq.' + ST.chon, { m: 'DELETE' }).then(function () { ST.chon = ''; return taiLuu(); }).then(function () { bao('Đã xóa.'); }, function () { bao('Không xóa được.'); }); }
  });

  // ---------- Xuất CSV ----------
  $('lc-csv').addEventListener('click', function () {
    var cots = cotTab(ST.tab), so2 = function (x) { return x == null ? '' : String(x).replace('.', ','); };
    var dong = [['Mã', 'Giá (đồng)', '% phiên'].concat(cots.map(function (k) { return C[k].t; }))];
    KQ.forEach(function (r) { dong.push([r.ma, r.gia, so2(r.p1)].concat(cots.map(function (k) { var v = C[k].v(r); return typeof v === 'number' ? so2(Math.round(v * 100) / 100) : v == null ? '' : k === 'nganh' ? NG[r.nganh] || '' : v; }))); });
    var csv = '﻿' + dong.map(function (d) { return d.map(function (x) { x = String(x == null ? '' : x); return /[;"\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }).join(';'); }).join('\r\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'loc-co-phieu-' + (ASOF || '').split('-').reverse().join('-') + '.csv'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  });

  // ---------- Giá trong phiên ----------
  // Trong giờ: 5 phút/lần. Ngoài giờ (kể cả sau 15:15): đọc một lần khi mở trang, nhận giá Supabase khi phiên của nó mới hơn
  // bản cuối ngày (bản cuối ngày chưa đẩy lên); nhãn ghi đúng ngày phiên (PH).
  var lanDau = true, PH = '';
  function giaTrongPhien() {
    if (document.hidden || (!lanDau && !trongGio())) return hen();
    lanDau = false;
    var h = { apikey: SBK }; if (TOKEN) h.Authorization = 'Bearer ' + TOKEN;
    var doc = function (b) { return fetch(SB + '/rest/v1/' + b + '?select=ma,phien,gia,pct,cap_nhat', { headers: h, cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }); };
    (QUYEN.tv && TOKEN ? doc('gia_hien_tai') : Promise.resolve([])).then(function (a) { return a && a.length ? a : doc('gia_khach'); }).then(function (a) {
      if (!a || !a.length) return;
      var moi = '', doi2 = false;
      a.forEach(function (x) { var r = IDX[x.ma]; if (!r || !x.gia || x.phien < ASOF || (x.phien === ASOF && !trongGio())) return;
        r.gia = x.gia; r.p1 = x.pct; if (r.vh0 && r.gia0) r.vh = Math.round(r.vh0 * x.gia / r.gia0);
        if (x.cap_nhat > moi) moi = x.cap_nhat; if (x.phien > PH) PH = x.phien; doi2 = true; });
      if (!doi2) return;
      ROWS.forEach(tinhCb);
      var t = new Date(moi); TP = isNaN(t) ? '' : ('0' + t.getHours()).slice(-2) + ':' + ('0' + t.getMinutes()).slice(-2);
      veDau(); veKq();
    }).then(hen, hen);
  }
  var hid = 0; function hen() { clearTimeout(hid); if (trongGio()) hid = setTimeout(giaTrongPhien, 5 * 60 * 1000); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && trongGio()) giaTrongPhien(); });

  function veDau() {
    $('lc-phu').textContent = so(ROWS.length) + ' mã HOSE (không gồm mã giá dưới 9.000 đ) · chỉ báo tính đến ' + dmy(ASOF) + (TP ? (trongGio() ? ' · giá trong phiên ' + dmy(PH).slice(0, 5) + ' cập nhật ' + TP : ' · giá đóng cửa ' + dmy(PH)) : ' · giá đóng cửa ' + dmy(ASOF))
      + (QUYEN.tv ? '' : ' · khách xem giá trong phiên 1 lần/giờ');
    var qq = ''; if (TV) { var dem = {}; ROWS.forEach(function (r) { if (r.tv.q) dem[r.tv.q] = (dem[r.tv.q] || 0) + 1; }); qq = Object.keys(dem).sort(function (a, b) { return dem[b] - dem[a]; })[0] || ''; }
    $('lc-cuoi').textContent = 'Số liệu tham khảo, không phải khuyến nghị đầu tư.' + (qq ? ' Số cơ bản theo báo cáo đã công bố, phần lớn là ' + qq.replace('Q', 'quý ') + '.' : '');
  }

  // ---------- Nạp ----------
  var J = function (u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).catch(function () { return null; }); };
  var sanSang = new Promise(function (r) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', r); else r(); });
  function napTv() {
    if (!QUYEN.tv || !TOKEN) return Promise.resolve(null);
    return fetch(SB + '/rest/v1/loc_co_phieu?select=asof,du_lieu&khoa=eq.tv', { headers: { apikey: SBK, Authorization: 'Bearer ' + TOKEN }, cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : []; }).then(function (a) { return a && a[0] ? a[0].du_lieu : null; }).catch(function () { return null; });
  }
  Promise.all([J('assets/data/loc-co-phieu.json'), J('assets/data/loc-ma.json'), sanSang.then(function () {
    var q = window.ITCC_QUYEN ? window.ITCC_QUYEN : Promise.resolve({ tv: false, dn: false });
    var p = window.ITCC_PHIEN ? window.ITCC_PHIEN().catch(function () { return null; }) : Promise.resolve(null);
    return Promise.all([q, p]);
  })]).then(function (x) {
    KH = x[0];
    if (!KH || !KH.ma) { $('lc-phu').textContent = 'Chưa có dữ liệu lọc.'; $('lc-so').textContent = '—'; $('lc-rong').hidden = false;
      $('lc-rong').innerHTML = '<div class="tt-khung" data-kieu="loi" role="alert"><b>Chưa tải được dữ liệu lọc</b><p>Có thể do mạng chập chờn. Tiêu chí đang chọn vẫn được giữ sau khi tải lại.</p><button type="button" class="btn btn-dark" onclick="location.reload()">Tải lại</button></div>'; return; }
    QUYEN = x[2][0] || QUYEN; TOKEN = x[2][1] ? x[2][1].access_token : null;
    goc.classList.toggle('lc-tv', !!(QUYEN.tv && TOKEN));
    NG = KH.nganh || {}; ASOF = KH.asof;
    var lm = x[1]; if (lm && lm.ma) { var c = lm.cot || []; var iF = c.indexOf('trang'), iG = c.indexOf('gia'), iPe = c.indexOf('pe'), iPb = c.indexOf('pb');
      lm.ma.forEach(function (a) { LM[a[0]] = { f: a[iF >= 0 ? iF : 5], g: a[iG >= 0 ? iG : 7], pe: a[iPe >= 0 ? iPe : 9], pb: a[iPb >= 0 ? iPb : 10] }; }); }
    return napTv().then(function (tv) {
      TV = tv; if (!TV) QUYEN = { tv: false, dn: QUYEN.dn };
      goc.classList.toggle('lc-tv', !!TV);
      ghep(); veDau(); veHet(); luuUrl();
      if (TV) taiLuu();
      giaTrongPhien();
    });
  });
  window.addEventListener('resize', function () { clearTimeout(window.__lcR); window.__lcR = setTimeout(function () { if (KH) veKq(); }, 150); });
})();
