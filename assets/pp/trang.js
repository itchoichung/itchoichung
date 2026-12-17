/* itchoichung — trang "Tự thiết kế phương pháp giao dịch" (phuong-phap.html). Đặc tả: dac-ta/tu-thiet-ke-phuong-phap.md (kho công cụ).
   Chỉ quản trị viên (Hưng 17/12/2026). Màn: danh sách (#ds), tạo 5 bước (#tao, #sua=<id>), kết quả chạy thử (#kq).
   Động cơ: assets/pp/dong-co.js (chung với máy nhà); chạy trong assets/pp/worker.js để trang không đứng.
   Supabase: pp_mau (mẫu), pp_cua_toi (của tôi, ghi qua rpc pp_luu), pp_gioi_han; gói giá ở Storage goi-gia (URL ký tạm).
   Bản gốc ở kho công cụ build/pp/trang.js; build.py chép sang assets/pp/trang.js. */
(function () {
  'use strict';
  var goc = document.getElementById('pp'); if (!goc || !window.ITCC_PP) return;
  var PP = window.ITCC_PP, TH = PP.TOAN_HANG, PHEP = PP.PHEP;
  var SB = 'https://jbsvjwcjbeoeqzdzrlbt.supabase.co', SBK = 'sb_publishable_lWtx4QgQ4d80zVLt2K7XsA_-nDLBUzc';
  var $ = function (id) { return document.getElementById(id); };
  var Q = function (s, el) { return Array.prototype.slice.call((el || goc).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var so = function (x, d) { return x == null || !isFinite(x) ? '—' : Number(x).toLocaleString('vi-VN', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); };
  var pt = function (x, d) { if (x == null || !isFinite(x)) return '—'; var v = x * 100; return (v > 0.0001 ? '+' : v < -0.0001 ? '−' : '') + so(Math.abs(v), d == null ? 1 : d) + '%'; };
  var ptm = function (x, d) { return '<span class="' + (x > 0 ? 'xanh-c' : x < 0 ? 'do-c' : '') + '">' + pt(x, d) + '</span>'; };
  var ngay = function (n) { n = String(n); return n.slice(6, 8) + '/' + n.slice(4, 6) + '/' + n.slice(0, 4); };
  var nam = function (n) { return String(n).slice(0, 4); };

  var S = { tok: null, mau: [], ds: [], gh: null, san_sang: false, goi: null, buoc: 1, id: null, ten: '', mau_id: null,
    luat: null, meta: { so_lan_doi_luat: 0, sua_sau_kiem_tra: false }, da_xem: false, mo_kt: false, lan: 0, luat_truoc: null, kq: null, chay_id: 0 };

  // ---------- Supabase ----------
  function api(duong, tuy) {
    tuy = tuy || {};
    var h = { apikey: SBK, 'Content-Type': 'application/json' }; if (S.tok) h.Authorization = 'Bearer ' + S.tok;
    Object.keys(tuy.headers || {}).forEach(function (k) { h[k] = tuy.headers[k]; });
    return fetch(SB + duong, { method: tuy.method || 'GET', headers: h, body: tuy.body }).then(function (r) {
      return r.text().then(function (t) {
        var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
        if (!r.ok) { var e2 = new Error((j && (j.message || j.msg)) || ('HTTP ' + r.status)); e2.status = r.status; throw e2; }
        return j;
      });
    });
  }
  var rpc = function (ten, body) { return api('/rest/v1/rpc/' + ten, { method: 'POST', body: JSON.stringify(body || {}) }); };
  function bao(html, loi) { var b = $('pp-bao'); b.hidden = !html; b.className = 'bao' + (loi ? ' loi' : ''); b.innerHTML = html || ''; }

  // ---------- Worker ----------
  var W = null, CHO = {};
  function moWorker() {
    var src = (document.querySelector('script[src*="pp/dong-co.js"]') || {}).src || '';
    var v = (/[?&]v=([^&]+)/.exec(src) || [])[1] || '0';
    W = new Worker('assets/pp/worker.js?d=' + v + '&v=' + (window.ITCC_PP_W || v));
    W.onmessage = function (e) {
      var d = e.data || {};
      if (d.loai === 'tien_do') { if (!S.san_sang) bao('<span class="xoay"></span>' + esc(d.chu)); }
      else if (d.loai === 'san_sang') { S.san_sang = true; S.goi = d; bao(''); veNganh(); capNhatNutChay(); $('pp-phu').textContent = 'Ghép luật mua, bán từ các khối có sẵn, chạy thử trên ' + so(d.so_ma) + ' mã HOSE từ 2012 tới phiên ' + ngay(d.ngay_cuoi) + ', xem có đáng tin không.'; }
      else if (d.loai === 'loi_nap') bao('Chưa tải được dữ liệu giá: ' + esc(d.chu) + ' <button type="button" class="nut nhe" id="thu-lai">Thử lại</button>', true);
      else if ((d.loai === 'kq' || d.loai === 'loi') && CHO[d.id]) { var f = CHO[d.id]; delete CHO[d.id]; f(d); }
    };
    W.onerror = function () { bao('Trình duyệt không chạy được bộ tính. Hãy tải lại trang.', true); };
    W.postMessage({ lenh: 'nap', cfg: { SB: SB, SBK: SBK, token: S.tok } });
  }
  goc.addEventListener('click', function (e) { if (e.target.id === 'thu-lai') { bao('<span class="xoay"></span>Đang thử lại…'); W.postMessage({ lenh: 'nap', cfg: { SB: SB, SBK: SBK, token: S.tok } }); } });
  function chayWorker(luat, K) {
    return new Promise(function (ok, loi) {
      var id = ++S.chay_id; CHO[id] = function (d) { if (d.loai === 'kq') ok(d.kq); else loi(new Error(d.chu)); };
      W.postMessage({ lenh: 'chay', id: id, luat: luat, K: K, meta: S.meta });
    });
  }

  // ---------- Luật mặc định, mẫu ----------
  function luatTrong() { return { v: 1, pham_vi: { loai: 'tat_ca', gtgd_min_ty: 10 }, vao: { tat_ca: [] }, ra: { mot_trong: [] }, loc_tt: [], quan_ly: { cat_lo: 0.07 }, von: { so_vi_the: 5, uu_tien: 'gtgd' } }; }
  function chuan(l) {
    l = JSON.parse(JSON.stringify(l || luatTrong()));
    l.pham_vi = l.pham_vi || { loai: 'tat_ca', gtgd_min_ty: 10 }; l.vao = l.vao || { tat_ca: [] }; l.ra = l.ra || { mot_trong: [] };
    l.loc_tt = l.loc_tt || []; l.quan_ly = l.quan_ly || {}; l.von = l.von || { so_vi_the: 5, uu_tien: 'gtgd' }; return l;
  }
  function toanHang(k) { var t = { k: k }; (TH[k].ts || []).forEach(function (s) { t[s[0]] = s[1]; }); if (k === 'so') t.x = 0; return t; }
  var D = function (a, p, b, them) { var d = { a: a, p: p }; if (b) d.b = b; return Object.assign(d, them || {}); };
  var T = function (k, x) { return Object.assign(toanHang(k), x || {}); };
  // Bảng khối: tên theo LOẠI điều kiện (không ghi số cụ thể), bấm vào thêm một dòng với số mặc định rồi người dùng tự đổi.
  var K = function (ten, d) { return [ten, d]; };
  var KHOI = {
    vao: [
      ['Giá và đường trung bình', [
        K('Giá cắt lên đường MA', D(T('gia'), 'cat_len', T('ma', { n: 20 }))),
        K('Giá nằm trên đường MA', D(T('gia'), 'tren', T('ma', { n: 50 }))),
        K('Giao cắt MA (MA ngắn cắt lên MA dài)', D(T('ma', { n: 20 }), 'cat_len', T('ma', { n: 50 }), { n_phien: 3 })),
        K('Giá cắt lên đường EMA', D(T('gia'), 'cat_len', T('ema', { n: 20 }))),
        K('Giao cắt EMA (EMA ngắn cắt lên EMA dài)', D(T('ema', { n: 9 }), 'cat_len', T('ema', { n: 26 }), { n_phien: 3 })),
        K('Giá vượt đỉnh N phiên', D(T('gia'), 'vuot', T('dinh', { n: 20 }))),
        K('Giá không cách MA quá X%', D(T('cach_ma', { n: 50 }), 'nho', T('so', { x: 5 }))),
        K('Đường MA đang đi lên', D(T('ma', { n: 50 }), 'tang_lien', null, { n_phien: 5 }))]],
      ['Động lượng', [
        K('RSI trên ngưỡng', D(T('rsi'), 'lon', T('so', { x: 50 }))),
        K('RSI dưới ngưỡng (quá bán)', D(T('rsi', { n: 2 }), 'nho', T('so', { x: 10 }))),
        K('MACD cắt lên đường tín hiệu', D(T('macd'), 'cat_len', T('macd_th'))),
        K('Supertrend đổi sang tăng', D(T('st_huong'), 'cat_len', T('so', { x: 0 }))),
        K('Tăng mạnh trong N phiên', D(T('pt'), 'lon', T('so', { x: 10 })))]],
      ['Khối lượng', [
        K('Khối lượng đột biến so với trung bình', D(T('kl'), 'lon', T('kl_tb'), { he_so: 1.5 })),
        K('Thanh khoản trung bình trên ngưỡng', D(T('gtgd_tb'), 'lon', T('so', { x: 50 })))]],
      ['Tự chọn', [K('Điều kiện trống (tự chọn chỉ báo)', D(T('gia'), 'tren', T('so', { x: 10000 })))]]
    ],
    ra: [
      ['Giá và đường trung bình', [
        K('Giá cắt xuống đường MA', D(T('gia'), 'cat_xuong', T('ma', { n: 20 }))),
        K('Giá nằm dưới đường MA', D(T('gia'), 'duoi', T('ma', { n: 20 }))),
        K('Giao cắt MA (MA ngắn cắt xuống MA dài)', D(T('ma', { n: 20 }), 'cat_xuong', T('ma', { n: 50 }))),
        K('Giá cắt xuống đường EMA', D(T('gia'), 'cat_xuong', T('ema', { n: 20 }))),
        K('Giao cắt EMA (EMA ngắn cắt xuống EMA dài)', D(T('ema', { n: 9 }), 'cat_xuong', T('ema', { n: 26 }))),
        K('Giá thủng đáy N phiên', D(T('gia'), 'duoi', T('day', { n: 10 })))]],
      ['Động lượng', [
        K('RSI trên ngưỡng (quá mua)', D(T('rsi'), 'lon', T('so', { x: 70 }))),
        K('Supertrend đổi sang giảm', D(T('st_huong'), 'cat_xuong', T('so', { x: 0 }))),
        K('MACD cắt xuống đường tín hiệu', D(T('macd'), 'cat_xuong', T('macd_th')))]],
      ['Tự chọn', [K('Điều kiện trống (tự chọn chỉ báo)', D(T('gia'), 'duoi', T('so', { x: 10000 })))]]
    ],
    tt: [['VN-Index', [K('VN-Index trên đường MA', D(T('vni'), 'tren', T('vni_ma')))]]]
  };
  var NHOM_TH = [['gia', 'Giá'], ['tb', 'Đường trung bình'], ['dl', 'Động lượng'], ['kl', 'Khối lượng'], ['tt', 'Thị trường']];

  // ---------- Câu đọc + cảnh báo ----------
  function luatHienTai() {
    var l = S.luat, pv = l.pham_vi;
    var chon = (Q('input[name=pv]:checked')[0] || {}).value || 'tat_ca';
    pv.loai = chon; pv.gtgd_min_ty = +$('pv-gtgd').value;
    if (chon === 'nganh') { pv.nganh = Q('#pv-nganh input:checked').map(function (x) { return x.value; }); delete pv.ma; }
    else if (chon === 'danh_sach') { pv.ma = ($('pv-ma').value.toUpperCase().match(/[A-Z0-9]{3}/g) || []).filter(function (x, i, a) { return a.indexOf(x) === i; }).slice(0, 100); delete pv.nganh; }
    else { delete pv.nganh; delete pv.ma; }
    var ql = {};
    Q('#quan-ly .ql').forEach(function (r) {
      var c = r.querySelector('input[type=checkbox]'), n = r.querySelector('input[type=number]');
      if (c.checked && n.value !== '') { var k = c.dataset.k, v = +n.value; ql[k] = k === 'giu_toi_da' ? Math.round(v) : v / 100; }
    });
    l.quan_ly = ql;
    l.von = { so_vi_the: +$('von-k').value, uu_tien: $('von-uu').value };
    return l;
  }
  function veCau() {
    var l = luatHienTai(), c = PP.doc_cau(l), loi = PP.kiem_luat(l), canh = [];
    $('cau').innerHTML = '<p>' + esc(c.pham_vi) + '</p><p><b>Mua.</b> ' + esc(c.vao.replace(/^Mua /, 'Mua ')) + '</p><p><b>Bán.</b> ' + esc(c.ra) + '</p><p>' + esc(c.von) + '</p>';
    if (!l.quan_ly.cat_lo && !l.quan_ly.truot) canh.push('Chưa có cắt lỗ: một lệnh xấu có thể mất rất nhiều.');
    if (l.pham_vi.loai === 'danh_sach' && (l.pham_vi.ma || []).length < 10) canh.push('Ít mã thì ít lệnh, kết quả dễ do may rủi.');
    if (l.pham_vi.loai === 'nganh' && !(l.pham_vi.nganh || []).length) canh.push('Chưa chọn ngành nào.');
    $('canh').innerHTML = loi.concat(canh).length ? '<div class="canh">' + loi.map(function (x) { return '<b>Chưa chạy được:</b> ' + esc(x); }).concat(canh.map(function (x) { return '<b>Lưu ý:</b> ' + esc(x); })).join('<br>') + '</div>' : '';
    capNhatNutChay();
  }
  function capNhatNutChay() {
    var n = $('nut-chay'); if (!n || !S.luat) return;
    var loi = PP.kiem_luat(S.luat);
    n.disabled = !S.san_sang || loi.length > 0;
    n.textContent = S.san_sang ? 'Chạy thử' : 'Đang tải dữ liệu…';
    $('lan-chay').textContent = S.lan ? 'Đã chạy ' + S.lan + ' lần, đổi luật ' + S.meta.so_lan_doi_luat + ' lần' : '';
  }

  // ---------- Bước 1: mẫu ----------
  function veMau() {
    var o = S.mau.map(function (m) {
      var k = m.kq || {};
      return '<button type="button" class="mau' + (S.mau_id === m.id ? ' on' : '') + '" data-mau="' + esc(m.id) + '"><span class="chip">' + esc(m.nhom) + '</span><b>' + esc(m.ten) + '</b><small>' + esc(m.y) + '</small>' +
        (k.so_lenh != null ? '<span class="kq so">' + so(k.so_lenh) + ' lệnh · có lãi ' + so(k.ti_le_thang * 100) + '% · <b>' + pt(k.lai_tb) + '</b>/lệnh</span>' : '<span class="kq">&nbsp;</span>') + '</button>';
    });
    o.push('<button type="button" class="mau' + (S.mau_id === 'moi' ? ' on' : '') + '" data-mau="moi"><span class="chip">Tự làm</span><b>Tự làm từ đầu</b><small>Bắt đầu trống, tự thêm điều kiện mua và bán.</small><span class="kq">&nbsp;</span></button>');
    $('mau-luoi').innerHTML = o.join('');
  }
  goc.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-mau]'); if (!b) return;
    var id = b.dataset.mau, m = S.mau.filter(function (x) { return x.id === id; })[0];
    S.mau_id = id; S.luat = chuan(m ? m.luat : null); if (!S.id) S.ten = m ? m.ten : '';
    napForm(); veMau(); veCau();
  });

  // ---------- Bước 2: phạm vi ----------
  function veNganh() {
    if (!S.goi) return;
    var dem = {}; S.goi.ma.forEach(function (m) { dem[m[1]] = (dem[m[1]] || 0) + 1; });
    var chon = (S.luat && S.luat.pham_vi.nganh) || [];
    $('pv-nganh').innerHTML = Object.keys(S.goi.nganh).filter(function (k) { return dem[k]; }).sort(function (a, b) { return S.goi.nganh[a].localeCompare(S.goi.nganh[b], 'vi'); })
      .map(function (k) { return '<label><input type="checkbox" value="' + esc(k) + '"' + (chon.indexOf(k) >= 0 ? ' checked' : '') + '>' + esc(S.goi.nganh[k]) + ' <span class="ghi">' + dem[k] + '</span></label>'; }).join('');
  }

  // ---------- Bước 3–4: dòng điều kiện ----------
  function chonTH(t, chiTT, coSo) {
    var o = NHOM_TH.filter(function (n) { return !chiTT || n[0] === 'tt'; }).map(function (n) {
      return '<optgroup label="' + n[1] + '">' + Object.keys(TH).filter(function (k) { return TH[k].nhom === n[0]; })
        .map(function (k) { return '<option value="' + k + '"' + (t && t.k === k ? ' selected' : '') + '>' + esc(TH[k].t.replace(/\((\{\w\}(, )?)+\)/, '').replace('{n}', ' N').replace(/\s+/g, ' ').trim().replace(/^./, function (c) { return c.toUpperCase(); })) + '</option>'; }).join('') + '</optgroup>';
    });
    if (coSo) o.push('<option value="so"' + (t && t.k === 'so' ? ' selected' : '') + '>Con số</option>');
    return o.join('');
  }
  function oThamSo(t, vt) {
    if (!t) return '';
    if (t.k === 'so') return '<input type="number" step="any" data-f="' + vt + '.x" value="' + esc(t.x) + '" aria-label="Con số">';
    return (TH[t.k].ts || []).map(function (s) { return '<label>' + s[0].toUpperCase() + ' <input type="number" min="' + s[2] + '" max="' + s[3] + '" data-f="' + vt + '.' + s[0] + '" value="' + esc(t[s[0]]) + '" aria-label="Tham số ' + s[0] + '"></label>'; }).join('');
  }
  function dongDk(d, i, ds) {
    var mot = PP.PHEP_MOT[d.p], cat = /^(cat_len|cat_xuong|vuot)$/.test(d.p), hs = /^(lon|nho)$/.test(d.p), tt = ds === 'tt';
    return '<div class="dk' + (ds === 'ra' ? ' ra' : '') + '" data-ds="' + ds + '" data-i="' + i + '">' +
      '<select data-f="a" aria-label="Chỉ báo A">' + chonTH(d.a, tt, false) + '</select>' + oThamSo(d.a, 'a') +
      '<select data-f="p" aria-label="Phép so">' + Object.keys(PHEP).map(function (p) { return '<option value="' + p + '"' + (p === d.p ? ' selected' : '') + '>' + PHEP[p] + '</option>'; }).join('') + '</select>' +
      (hs ? '<label>× <input type="number" step="0.1" min="0.5" max="5" data-f="he_so" value="' + esc(d.he_so || 1) + '" aria-label="Hệ số nhân"></label>' : '') +
      (mot ? '' : '<select data-f="b" aria-label="Chỉ báo B">' + chonTH(d.b, tt, true) + '</select>' + oThamSo(d.b, 'b')) +
      (d.p === 'trong_khoang' ? '<span class="ghi">đến</span><select data-f="b2" aria-label="Cận trên">' + chonTH(d.b2, tt, true) + '</select>' + oThamSo(d.b2, 'b2') : '') +
      (cat ? '<label>trong <input type="number" min="1" max="250" data-f="n_phien" value="' + esc(d.n_phien || 1) + '" aria-label="Số phiên"> phiên</label>' : '') +
      (mot ? '<input type="number" min="1" max="250" data-f="n_phien" value="' + esc(d.n_phien || 3) + '" aria-label="Số phiên"> <span class="ghi">phiên</span>' : '') +
      '<button type="button" class="x" data-xoa aria-label="Xóa điều kiện">×</button></div>';
  }
  function dsCua(ds) { return ds === 'vao' ? S.luat.vao.tat_ca : ds === 'ra' ? S.luat.ra.mot_trong : S.luat.loc_tt; }
  function veDk() {
    ['vao', 'ra', 'tt'].forEach(function (ds) {
      var a = dsCua(ds), noi = ds === 'ra' ? 'HOẶC' : 'VÀ';
      $('ds-' + ds).innerHTML = a.map(function (d, i) { return (i ? '<div class="va">' + noi + '</div>' : '') + dongDk(d, i, ds); }).join('') ||
        (ds === 'tt' ? '' : '<p class="ghi">Chưa có điều kiện ' + (ds === 'vao' ? 'mua' : 'bán (vẫn bán theo bảo vệ vốn bên dưới)') + '.</p>');
    });
  }
  function veBangKhoi(ds) {
    var bk = $('bk-' + ds); if (!bk) return;
    bk.innerHTML = KHOI[ds].map(function (n, gi) {
      return '<h4>' + n[0] + '</h4><div class="hang-nut">' + n[1].map(function (k, i) { return '<button type="button" data-khoi="' + ds + '.' + gi + '.' + i + '" title="Ví dụ: ' + esc(PP.cau_dk(k[1])) + '">' + esc(k[0]) + '</button>'; }).join('') + '</div>';
    }).join('') + '<p class="ghi" style="margin:10px 0 0">Bấm để thêm một dòng điều kiện, rồi đổi số phiên (N), đường MA/EMA hay ngưỡng ngay trong dòng đó.</p>';
  }
  goc.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-them],[data-khoi],[data-xoa]'); if (!t) return;
    if (t.hasAttribute('data-them')) {
      var ds = t.dataset.them;
      if (ds === 'tt') { if (S.luat.loc_tt.length < PP.GIOI_HAN.loc_tt) S.luat.loc_tt.push(JSON.parse(JSON.stringify(KHOI.tt[0][1][0][1]))); veDk(); veCau(); return; }
      var bk = $('bk-' + ds); bk.hidden = !bk.hidden; if (!bk.hidden) veBangKhoi(ds); return;
    }
    if (t.hasAttribute('data-khoi')) {
      var p = t.dataset.khoi.split('.'), d = JSON.parse(JSON.stringify(KHOI[p[0]][+p[1]][1][+p[2]][1]));
      dsCua(p[0]).push(d); $('bk-' + p[0]).hidden = true; veDk(); veCau(); return;
    }
    var r = t.closest('.dk'); dsCua(r.dataset.ds).splice(+r.dataset.i, 1); veDk(); veCau();
  });
  goc.addEventListener('change', function (e) {
    var el = e.target, r = el.closest && el.closest('.dk');
    if (r && el.dataset.f) {
      var d = dsCua(r.dataset.ds)[+r.dataset.i], f = el.dataset.f;
      if (f === 'a' || f === 'b' || f === 'b2') { d[f] = toanHang(el.value); }
      else if (f === 'p') { d.p = el.value; if (PP.PHEP_MOT[d.p]) { delete d.b; delete d.b2; d.n_phien = d.n_phien || 3; } else { d.b = d.b || toanHang('so'); if (!/^(cat_len|cat_xuong|vuot)$/.test(d.p)) delete d.n_phien; } if (d.p === 'trong_khoang') d.b2 = d.b2 || toanHang('so'); else delete d.b2; if (!/^(tren|duoi|lon|nho)$/.test(d.p)) delete d.he_so; }
      else if (f === 'he_so') { var hs = +el.value; if (hs && hs !== 1) d.he_so = hs; else delete d.he_so; }
      else if (f === 'n_phien') { var np = Math.round(+el.value) || 1; if (np > 1 || PP.PHEP_MOT[d.p]) d.n_phien = np; else delete d.n_phien; }
      else { var pp = f.split('.'), v = +el.value; d[pp[0]][pp[1]] = pp[1] === 'x' ? v : Math.round(v); }
      veDk(); veCau(); return;
    }
    if (el.closest && el.closest('#man-tao')) veCau();
  });
  goc.addEventListener('input', function (e) { if (e.target.id === 'pv-ma') veCau(); });

  // ---------- Bảo vệ vốn ----------
  var QL = [['cat_lo', 'Cắt lỗ', '%', 7, 'Bán khi giá đóng cửa lỗ quá mức này so với giá mua'], ['chot_loi', 'Chốt lời', '%', 20, 'Bán khi giá đóng cửa lãi tới mức này'],
    ['truot', 'Cắt lỗ trượt', '%', 10, 'Bán khi giá đóng cửa rơi từ mức cao nhất kể từ lúc mua'], ['giu_toi_da', 'Giữ tối đa', 'phiên', 20, 'Bán khi đã giữ đủ số phiên']];
  function veQL() {
    var ql = S.luat.quan_ly;
    $('quan-ly').innerHTML = QL.map(function (q) {
      var co = ql[q[0]] != null, v = co ? (q[0] === 'giu_toi_da' ? ql[q[0]] : Math.round(ql[q[0]] * 1000) / 10) : q[3];
      return '<label class="ql"><input type="checkbox" data-k="' + q[0] + '"' + (co ? ' checked' : '') + '><b>' + q[1] + '</b><input type="number" step="any" min="0" value="' + v + '" aria-label="' + q[1] + '"> ' + q[2] + '<small>' + q[4] + '</small></label>';
    }).join('');
  }

  function napForm() {
    var l = S.luat, pv = l.pham_vi;
    Q('input[name=pv]').forEach(function (r) { r.checked = r.value === (pv.loai === 'ma' ? 'danh_sach' : pv.loai || 'tat_ca'); });
    $('pv-gtgd').value = String(pv.gtgd_min_ty || 10); if (!$('pv-gtgd').value) $('pv-gtgd').value = '10';
    $('pv-ma').value = (pv.ma || []).join(', ');
    veNganh(); veDk(); veQL();
    $('von-k').value = String(l.von.so_vi_the || 5); if (!$('von-k').value) $('von-k').value = '5';
    $('von-uu').value = l.von.uu_tien || 'gtgd';
  }
  function diBuoc(n) {
    S.buoc = Math.max(1, Math.min(5, n));
    Q('#buoc-thanh button').forEach(function (b) { b.classList.toggle('on', +b.dataset.b === S.buoc); });
    Q('.buoc').forEach(function (b) { b.classList.toggle('on', +b.dataset.buoc === S.buoc); });
    $('b-lui').style.visibility = S.buoc > 1 ? '' : 'hidden'; $('b-toi').style.visibility = S.buoc < 5 ? '' : 'hidden';
  }
  $('buoc-thanh').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) diBuoc(+b.dataset.b); });
  $('b-lui').addEventListener('click', function () { diBuoc(S.buoc - 1); });
  $('b-toi').addEventListener('click', function () { diBuoc(S.buoc + 1); });

  // ---------- Chạy thử ----------
  $('nut-chay').addEventListener('click', function () { chay(); });
  function chay() {
    var l = luatHienTai(), loi = PP.kiem_luat(l); if (loi.length) { veCau(); return; }
    var j = JSON.stringify(l);
    if (S.luat_truoc && S.luat_truoc !== j) { S.meta.so_lan_doi_luat++; if (S.da_xem) S.meta.sua_sau_kiem_tra = true; }
    S.luat_truoc = j; S.lan++;
    var n = $('nut-chay'); n.disabled = true; n.innerHTML = '<span class="xoay"></span>Đang chạy…';
    chayWorker(JSON.parse(j), l.von.so_vi_the).then(function (kq) {
      kq.tin_cay = PP.tin_cay(kq.thiet_ke, S.mo_kt ? kq.kiem_tra : null, S.meta);
      S.kq = kq; location.hash = '#kq'; veKq();
    }).catch(function (e) { $('canh').innerHTML = '<div class="canh"><b>Lỗi:</b> ' + esc(e.message) + '</div>'; }).then(capNhatNutChay);
  }

  // ---------- Màn kết quả ----------
  function svgVon(tk, kt, mo) {
    var a = tk.duong || [], b = mo && kt && kt.duong ? kt.duong : [], k1 = tk.von_cuoi || 1, k2 = tk.vni_cuoi || 1;
    var d = a.map(function (x) { return [x[0], x[1], x[2]]; }).concat(b.map(function (x) { return [x[0], x[1] * k1, x[2] * k2]; }));
    if (d.length < 2) return '<p class="ghi">Không có lệnh nào nên không vẽ được đường vốn.</p>';
    var W0 = Math.max(340, Math.min(760, ($('man-kq').clientWidth || 760) - 34)), H0 = Math.round(W0 * 0.36) + 20, L = 46, R = 10, T0 = 10, B = 24, lo = Infinity, hi = -Infinity;
    d.forEach(function (x) { [x[1], x[2]].forEach(function (v) { if (v > 0) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }); });
    lo = Math.log(lo * 0.95); hi = Math.log(hi * 1.05);
    var X = function (i) { return L + (W0 - L - R) * i / (d.length - 1); }, Y = function (v) { return T0 + (H0 - T0 - B) * (1 - (Math.log(Math.max(v, 1e-6)) - lo) / (hi - lo)); };
    var duong = function (c) { return d.map(function (x, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(x[c]).toFixed(1); }).join(''); };
    var s = '<svg class="bd" viewBox="0 0 ' + W0 + ' ' + H0 + '" role="img" aria-label="Tài khoản so với VN-Index">';
    if (b.length) s += '<rect x="' + X(a.length).toFixed(1) + '" y="' + T0 + '" width="' + (X(d.length - 1) - X(a.length)).toFixed(1) + '" height="' + (H0 - T0 - B) + '" fill="#888" fill-opacity=".12"/>';
    [0.5, 1, 2, 4, 8, 16].forEach(function (m) { var y = Y(m); if (y > T0 && y < H0 - B) s += '<line x1="' + L + '" x2="' + (W0 - R) + '" y1="' + y.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="#888" stroke-opacity=".25"/><text x="' + (L - 6) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="#888">' + so(m * S.von_dau) + '</text>'; });
    var yNam = ''; d.forEach(function (x, i) { var y = nam(x[0]); if (y !== yNam) { yNam = y; if (+y % 2 === 0) s += '<text x="' + X(i).toFixed(1) + '" y="' + (H0 - 6) + '" font-size="11" fill="#888">' + y + '</text>'; } });
    s += '<path d="' + duong(2) + '" fill="none" stroke="#888" stroke-width="1.6"/><path d="' + duong(1) + '" fill="none" stroke="#D71920" stroke-width="2.2"/></svg>';
    return s + '<div class="chu-giai"><span style="--m:#D71920">Tài khoản theo phương pháp</span><span style="--m:#888">Để tiền theo VN-Index</span>' + (b.length ? '<span style="--m:rgba(136,136,136,.35)">Vùng nền xám: giai đoạn kiểm tra</span>' : '') + '<span class="ghi">Đơn vị: triệu đồng, thang log</span></div>';
  }
  function cotNam(tk, kt, mo) {
    var a = Object.keys(tk.theo_nam || {}).map(function (y) { return [y, tk.theo_nam[y], 0]; });
    if (mo && kt && kt.theo_nam) a = a.concat(Object.keys(kt.theo_nam).map(function (y) { return [y, kt.theo_nam[y], 1]; }));
    if (!a.length) return '';
    var duong = Math.max.apply(null, a.map(function (x) { return Math.max(x[1], 0); }).concat([0.02])), am = Math.max.apply(null, a.map(function (x) { return Math.max(-x[1], 0); }).concat([0.02]));
    var tren = duong / (duong + am) * 100;
    return '<div class="nam-khung"><div class="nam">' + a.map(function (x) {
      var mau = x[1] >= 0 ? (x[2] ? '#7CC49A' : '#0B7A35') : (x[2] ? '#EE9A9E' : '#D71920');
      var h = Math.max(1.5, Math.abs(x[1]) / (x[1] >= 0 ? duong : am) * 82), nhan = '<em>' + pt(x[1], 0) + '</em>';
      return '<div title="' + x[0] + ': ' + pt(x[1]) + '"><b class="n-tren" style="height:' + tren.toFixed(1) + '%">' + (x[1] >= 0 ? nhan + '<span style="height:' + h.toFixed(0) + '%;background:' + mau + '"></span>' : '') + '</b>' +
        '<b class="n-duoi" style="height:' + (100 - tren).toFixed(1) + '%">' + (x[1] < 0 ? '<span style="height:' + h.toFixed(0) + '%;background:' + mau + '"></span>' + nhan : '') + '</b><small>' + x[0].slice(2) + '</small></div>';
    }).join('') + '</div></div>';
  }
  function veKq() {
    var kq = S.kq, el = $('man-kq'); if (!kq) { location.hash = '#tao'; return; }
    var tk = kq.thiet_ke, kt = kq.kiem_tra, mo = S.mo_kt, tc = kq.tin_cay, V = S.von_dau;
    var tien = function (x) { return x == null ? '—' : so(x * V) + ' triệu'; };
    var tom = tk.so_lenh ? 'Nếu bắt đầu với <b>' + so(V) + ' triệu</b> ngày ' + ngay(tk.tu) + ' và làm đúng luật, tới ' + ngay(tk.den) + ' bạn có <b class="lon">' + tien(tk.von_cuoi) + '</b>. Cùng kỳ, để tiền theo VN-Index được ' + tien(tk.vni_cuoi) + '. ' +
      (tk.sut_giam < -0.005 ? 'Có lúc tài khoản <b>giảm ' + so(-tk.sut_giam * 100) + '%</b> từ đỉnh' + (tk.thang_hoi != null ? ' và mất ' + so(tk.thang_hoi) + ' tháng mới hồi lại.' : ' và tới cuối giai đoạn vẫn chưa hồi lại.') : '')
      : 'Luật này không tạo lệnh nào trong giai đoạn thiết kế. Hãy nới điều kiện mua.';
    var kpi = [
      ['Lãi mỗi năm (kép)', ptm(tk.lai_nam), 'VN-Index ' + pt(tk.vni_lai_nam)],
      ['Giảm sâu nhất từ đỉnh', ptm(tk.sut_giam, 0), 'VN-Index ' + pt(tk.vni_sut_giam, 0)],
      ['Số lệnh', so(tk.so_lenh), '~' + so(tk.so_lenh / Math.max(1, tk.so_nam || 10)) + ' lệnh/năm'],
      ['Lệnh có lãi', tk.ti_le_thang == null ? '—' : so(tk.ti_le_thang * 100) + '%', 'lãi TB ' + pt(tk.lai_tb_thang) + ', lỗ TB ' + pt(tk.lo_tb)],
      ['Lãi TB mỗi lệnh', ptm(tk.lai_tb, 2), 'giữ TB ' + so(tk.giu_tb) + ' phiên'],
      ['Thua liên tiếp dài nhất', so(tk.chuoi_thua) + ' lệnh', 'hãy chắc bạn chịu được']
    ];
    var mucIdx = ['Thấp', 'Hơi thấp', 'Trung bình', 'Khá', 'Tốt'].indexOf(tc.nhan);
    var dh = '<svg viewBox="0 0 92 54" width="92" height="54" aria-hidden="true">' + [0, 1, 2, 3, 4].map(function (i) { return '<rect x="' + (i * 18 + 1) + '" y="' + (44 - i * 9) + '" width="15" height="' + (10 + i * 9) + '" rx="2" fill="' + (i <= mucIdx ? ['#D71920', '#E5585E', '#E0B000', '#00A651', '#0B7A35'][mucIdx] : '#8884') + '"/>'; }).join('') + '</svg><b>' + esc(tc.nhan) + '</b>';
    var khoaKt = !mo ? '<div class="khoa-ngoai"><b>Giai đoạn kiểm tra ' + nam(kt ? kt.tu : 2022) + '–nay đang đóng.</b><p class="ghi" style="margin:6px 0 10px">Đây là dữ liệu chưa dùng khi chỉnh luật. Mở ra rồi mà còn sửa luật thì kết quả kiểm tra không còn khách quan (độ tin cậy ghi nhận việc này).</p><button type="button" class="nut do" id="mo-kt">Mở kết quả kiểm tra</button></div>'
      : (kt ? '<div class="hai-giai"><div><span class="ghi">Thiết kế ' + nam(tk.tu) + '–' + nam(tk.den) + '</span><br><b>' + ptm(tk.lai_tb, 2) + '</b>/lệnh · ' + so(tk.so_lenh) + ' lệnh<br><span class="ghi">Lãi mỗi năm ' + pt(tk.lai_nam) + ', VN-Index ' + pt(tk.vni_lai_nam) + '</span></div>' +
        '<div><span class="ghi">Kiểm tra ' + nam(kt.tu) + '–' + ngay(kt.den) + '</span><br><b>' + ptm(kt.lai_tb, 2) + '</b>/lệnh · ' + so(kt.so_lenh) + ' lệnh<br><span class="ghi">Lãi mỗi năm ' + pt(kt.lai_nam) + ', VN-Index ' + pt(kt.vni_lai_nam) + '</span></div></div><p style="margin:10px 0 0">' + dienGiai(tk, kt) + '</p>' : '');
    var L = (kq.lenh_tk || []).concat(mo ? (kq.lenh_kt || []) : []);
    var bang = L.slice(-30).reverse().map(function (t) { return '<tr><td><b>' + esc(t.ma) + '</b></td><td class="so">' + ngay(t.ngay_mua) + '</td><td class="so">' + ngay(t.ngay_ban) + '</td><td class="r so">' + ptm(t.lai) + '</td><td>' + esc(t.ly_do || '') + '</td></tr>'; }).join('');
    el.innerHTML = '<div class="hang-nut" style="justify-content:space-between;margin:0 0 12px"><h2 style="margin:0">Kết quả chạy thử' + (S.ten ? ': ' + esc(S.ten) : '') + '</h2><span class="ghi">Lần chạy thứ ' + S.lan + ' · ' + so(kq.ms) + ' ms · dữ liệu tới ' + ngay(kq.du_lieu) + '</span></div>' +
      '<div class="tom">' + tom + '</div>' +
      '<div class="kpi">' + kpi.map(function (k) { return '<div><small>' + k[0] + '</small><b class="so">' + k[1] + '</b><i>' + k[2] + '</i></div>'; }).join('') + '</div>' +
      '<section class="the"><h3>Tài khoản so với VN-Index</h3>' + svgVon(tk, kt, mo) + '</section>' +
      '<section class="the"><h3>Có đáng tin không?</h3><div class="tin-cay"><div class="dong-ho">' + dh + '</div><ul class="ds-kiem">' + tc.ds.map(function (x) { return '<li class="' + x.muc + '">' + esc(x.chu) + '</li>'; }).join('') + '</ul></div>' + khoaKt + '</section>' +
      '<section class="the"><h3>Theo từng năm</h3>' + cotNam(tk, kt, mo) + (mo ? '<p class="ghi">Cột nhạt: giai đoạn kiểm tra.</p>' : '') + '</section>' +
      '<section class="the"><div class="hang-nut" style="justify-content:space-between"><h3 style="margin:0">Lệnh trong chạy thử</h3><button type="button" class="nut nhe" id="tai-csv">Tải CSV (' + so(L.length) + ' lệnh gần nhất)</button></div>' +
      (bang ? '<div class="cuon"><table class="ds"><thead><tr><th>Mã</th><th>Ngày mua</th><th>Ngày bán</th><th class="r">Lãi/lỗ</th><th>Lý do bán</th></tr></thead><tbody>' + bang + '</tbody></table></div><p class="ghi">30 lệnh gần nhất, đã tính phí và thuế.</p>' : '<p class="ghi">Không có lệnh.</p>') + '</section>' +
      '<section class="the"><h3>Lưu phương pháp</h3><div class="hang-nut"><input type="text" class="o-nhap" id="ten-pp" maxlength="60" placeholder="Tên phương pháp" value="' + esc(S.ten) + '" style="flex:1 1 220px;width:auto"><button type="button" class="nut do" id="nut-luu">' + (S.id ? 'Lưu thay đổi' : 'Lưu phương pháp') + '</button><a class="nut nhe" href="' + (S.id ? '#sua=' + S.id : '#tao') + '" id="nut-sua">Sửa luật</a></div><p class="ghi" id="luu-bao">Nhận tín hiệu hằng ngày qua Telegram sẽ có ở giai đoạn 2.</p></section>';
  }
  function dienGiai(tk, kt) {
    if (kt.so_lenh < 20) return 'Giai đoạn kiểm tra có quá ít lệnh để kết luận.';
    if (kt.lai_tb <= 0) return 'Giai đoạn kiểm tra lỗ: luật có thể chỉ khớp với quá khứ. Nên đơn giản hóa luật thay vì chỉnh tiếp cho đẹp số.';
    if (kt.lai_tb < tk.lai_tb / 3) return 'Vẫn lãi nhưng kém xa giai đoạn thiết kế: có dấu hiệu khớp quá khứ.';
    return (kt.lai_tb < tk.lai_tb ? 'Kém hơn giai đoạn thiết kế nhưng vẫn lãi' : 'Giữ được mức lãi của giai đoạn thiết kế') + (kt.lai_nam > kt.vni_lai_nam ? ' và hơn VN-Index. ' : ', nhưng chưa hơn VN-Index. ') + 'Đây là mức nên kỳ vọng khi dùng thật.';
  }
  goc.addEventListener('click', function (e) {
    var id = e.target.id;
    if (id === 'mo-kt') { S.mo_kt = true; S.da_xem = true; S.kq.tin_cay = PP.tin_cay(S.kq.thiet_ke, S.kq.kiem_tra, S.meta); veKq(); }
    else if (id === 'tai-csv') taiCsv();
    else if (id === 'nut-luu') luu();
  });
  function taiCsv() {
    var L = (S.kq.lenh_tk || []).concat(S.mo_kt ? (S.kq.lenh_kt || []) : []);
    var dong = ['Mã;Ngày mua;Giá mua;Ngày bán;Giá bán;Số phiên;Lãi/lỗ (%);Lý do bán'].concat(L.map(function (t) {
      return [t.ma, ngay(t.ngay_mua), so(t.gia_mua, 2), ngay(t.ngay_ban), so(t.gia_ban, 2), t.so_phien, so(t.lai * 100, 2), '"' + String(t.ly_do || '').replace(/"/g, '""') + '"'].join(';');
    }));
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + dong.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    a.download = 'lenh-chay-thu.csv'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function kqGon(kq) {
    var r = { dong_co: kq.dong_co, du_lieu: kq.du_lieu, thiet_ke: kq.thiet_ke, tin_cay: { diem: kq.tin_cay.diem, nhan: kq.tin_cay.nhan } };
    if (S.da_xem && kq.kiem_tra) r.kiem_tra = kq.kiem_tra;
    return r;
  }
  function luu() {
    var ten = $('ten-pp').value.trim(), b = $('luu-bao');
    if (!ten) { b.textContent = 'Hãy đặt tên phương pháp.'; $('ten-pp').focus(); return; }
    $('nut-luu').disabled = true; b.textContent = 'Đang lưu…';
    rpc('pp_luu', { p_id: S.id, p_ten: ten, p_luat: JSON.parse(S.luat_truoc), p_trang_thai: null, p_kq: kqGon(S.kq), p_da_xem_kt: S.da_xem }).then(function (id) {
      S.id = id; S.ten = ten; b.textContent = 'Đã lưu "' + ten + '".'; return taiDs();
    }).catch(function (e) {
      var m = e.message || '';
      b.textContent = /TOI_DA_LUU/.test(m) ? 'Đã đủ số phương pháp được lưu. Xóa bớt để lưu mới.' : /duplicate|unique/i.test(m) ? 'Đã có phương pháp cùng tên. Hãy đặt tên khác.' : /KHONG_CO_QUYEN/.test(m) ? 'Tài khoản không có quyền lưu.' : 'Chưa lưu được: ' + m;
    }).then(function () { var n = $('nut-luu'); if (n) { n.disabled = false; n.textContent = S.id ? 'Lưu thay đổi' : 'Lưu phương pháp'; } });
  }

  // ---------- Danh sách ----------
  function taiDs() {
    return Promise.all([
      api('/rest/v1/pp_cua_toi?select=id,ten,luat,phien_ban,trang_thai,kq,so_lan_chay,so_lan_doi_luat,da_xem_kiem_tra,sua_sau_kiem_tra,sua_luc&order=sua_luc.desc'),
      rpc('pp_gioi_han')
    ]).then(function (r) { S.ds = r[0] || []; S.gh = r[1] || {}; veDs(); });
  }
  function veDs() {
    var tt = { nhap: ['Nháp', ''], bat: ['Đang nhận tín hiệu', 'xanh'], tat: ['Tắt', 'cam'] };
    $('ds-the').innerHTML = S.ds.length ? S.ds.map(function (p) {
      var k = p.kq || {}, tk = k.thiet_ke || {}, kt = k.kiem_tra, c = PP.doc_cau(p.luat), s = tt[p.trang_thai] || tt.nhap;
      return '<article class="the pp-the"><div><h3>' + esc(p.ten) + ' <span class="chip ' + s[1] + '">' + s[0] + '</span></h3><p>' + esc(c.vao.length > 180 ? c.vao.slice(0, 177) + '…' : c.vao) + '</p>' +
        '<div class="pp-so"><span>Thiết kế: <b>' + pt(tk.lai_tb, 2) + '</b>/lệnh · ' + so(tk.so_lenh) + ' lệnh</span><span>Kiểm tra: ' + (kt ? '<b>' + pt(kt.lai_tb, 2) + '</b>/lệnh · ' + so(kt.so_lenh) + ' lệnh' : 'chưa mở') + '</span><span>Độ tin cậy: <b>' + esc((k.tin_cay || {}).nhan || '—') + '</b></span></div></div>' +
        '<div class="hang-nut"><a class="nut" href="#xem=' + p.id + '">Kết quả</a><a class="nut nhe" href="#sua=' + p.id + '">Sửa</a><button type="button" class="nut nhe" data-xoa-pp="' + p.id + '">Xóa</button></div></article>';
    }).join('') : '<div class="the"><p style="margin:0">Chưa có phương pháp nào. Bấm <b>Tạo phương pháp mới</b> để bắt đầu từ một mẫu.</p></div>';
    var gh = S.gh || {}, n = S.ds.length, nb = S.ds.filter(function (p) { return p.trang_thai === 'bat'; }).length;
    $('gioi').innerHTML = 'Đã lưu <b>' + n + '/' + so(gh.luu) + '</b><div class="vach"><span style="width:' + Math.min(100, n / Math.max(1, gh.luu) * 100) + '%"></span></div>Đang nhận tín hiệu <b>' + nb + '/' + so(gh.bat) + '</b>';
    var t = $('nut-tao'), het = gh.luu != null && n >= gh.luu;
    t.classList.toggle('do', !het); t.setAttribute('aria-disabled', het ? 'true' : 'false'); t.textContent = het ? 'Đã đủ ' + gh.luu + ', xóa bớt để tạo mới' : '+ Tạo phương pháp mới';
  }
  goc.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-xoa-pp]'); if (!b) return;
    var p = S.ds.filter(function (x) { return x.id === b.dataset.xoaPp; })[0]; if (!p) return;
    if (!window.confirm('Xóa hẳn phương pháp "' + p.ten + '"? Không lấy lại được.')) return;
    api('/rest/v1/pp_cua_toi?id=eq.' + encodeURIComponent(p.id), { method: 'DELETE', headers: { Prefer: 'return=minimal' } }).then(taiDs).catch(function (x) { window.alert('Chưa xóa được: ' + x.message); });
  });

  // ---------- Điều hướng ----------
  function batDau(p) {
    S.id = p ? p.id : null; S.ten = p ? p.ten : ''; S.mau_id = p ? null : (S.mau[0] ? S.mau[0].id : 'moi');
    S.luat = chuan(p ? p.luat : (S.mau[0] ? S.mau[0].luat : null)); if (!p && S.mau[0]) S.ten = S.mau[0].ten;
    S.meta = { so_lan_doi_luat: p ? p.so_lan_doi_luat : 0, sua_sau_kiem_tra: p ? p.sua_sau_kiem_tra : false };
    S.da_xem = p ? p.da_xem_kiem_tra : false; S.mo_kt = S.da_xem; S.lan = 0; S.luat_truoc = p ? JSON.stringify(S.luat) : null; S.kq = null;
    napForm(); veMau(); veCau();
  }
  function dieuHuong() {
    if (!S.tok) return;
    var h = location.hash || '#ds', m;
    var man = /^#(tao|sua=)/.test(h) ? 'tao' : h === '#kq' ? 'kq' : /^#xem=/.test(h) ? 'kq' : 'ds';
    if (h === '#tao' && (S.id || !S.luat)) batDau(null);
    if ((m = /^#(sua|xem)=(.+)$/.exec(h))) {
      var p = S.ds.filter(function (x) { return x.id === m[2]; })[0];
      if (!p) { location.hash = '#ds'; return; }
      if (S.id !== p.id) batDau(p);
      if (m[1] === 'xem') { if (!S.san_sang) { man = 'tao'; diBuoc(5); } else { chay(); return; } }
      else diBuoc(3);
    }
    if (man === 'kq' && !S.kq) { location.hash = S.id ? '#sua=' + S.id : '#tao'; return; }
    if (man === 'tao' && h === '#tao') diBuoc(S.buoc || 1);
    Q('.man').forEach(function (x) { x.classList.toggle('on', x.id === 'man-' + man); });
    if (man === 'kq') veKq();
    window.scrollTo(0, Math.min(window.scrollY, goc.offsetTop));
  }
  window.addEventListener('hashchange', dieuHuong);
  $('nut-tao').addEventListener('click', function (e) { if (this.getAttribute('aria-disabled') === 'true') e.preventDefault(); });
  Q('#von-dau').forEach(function (x) { x.addEventListener('change', function () { S.von_dau = +x.value; }); });
  S.von_dau = 100;

  // ---------- Khởi động: chỉ quản trị viên ----------
  function choPhien(n) {
    if (typeof window.ITCC_PHIEN === 'function') return window.ITCC_PHIEN();
    if (n > 50) return Promise.resolve(null);
    return new Promise(function (ok) { setTimeout(ok, 100); }).then(function () { return choPhien(n + 1); });
  }
  choPhien(0).then(function (p) {
    if (!p) { bao('Trang này chỉ dành cho quản trị viên. <a href="dang-nhap.html">Đăng nhập</a> bằng tài khoản quản trị viên để dùng.'); return; }
    S.tok = p.access_token;
    return rpc('la_admin').then(function (ad) {
      if (ad !== true) { S.tok = null; bao('Trang này chỉ dành cho quản trị viên.'); return; }
      bao('<span class="xoay"></span>Đang tải dữ liệu giá…');
      moWorker();
      return Promise.all([api('/rest/v1/pp_mau?select=id,ten,nhom,y,luat,kq&hien=is.true&order=thu_tu'), taiDs()]).then(function (r) {
        S.mau = r[0] || []; dieuHuong();
      });
    });
  }).catch(function (e) { bao('Chưa tải được trang: ' + esc(e.message) + '. Hãy tải lại.', true); });
})();
