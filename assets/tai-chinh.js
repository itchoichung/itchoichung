/* Bộ biểu đồ BCTC quý của tab Phân tích trang mã (dac-ta/phan-tich-tai-chinh.md). SVG tự vẽ, không thư viện.
   ITCC_TC.ve(khung, số, nhóm): khung = phần tử trống, số = build/data/tai_chinh/<ma>.json, nhóm = 'buc-tranh' | 'tang-truong'.
   Hai đại lượng khác đơn vị không vẽ chung một khung hai trục: tỷ lệ nằm ở dải riêng ngay dưới, chung trục quý. */
(function () {
  'use strict';
  // Màu theo khoản mục, lấy từ biến của build/token_css.py. Chuỗi: [khóa, tên, màu, {d: đường, an: ẩn sẵn, m: nét mảnh}]
  var CHU = 'chu', DO = 'do', HONG = 'do-nhat', DUONG = 'duong', VANG = 'vang', XAM = 'chu-mo-3', NHAT = 'xam-dam';
  var LNST = ['lnst', 'LNST công ty mẹ', DUONG, { d: 1 }];
  var THUONG = {
    'buc-tranh': [
      { id: 'tai-san', ten: 'Tài sản', hoi: 'Tiền của công ty đang nằm ở đâu?', kieu: 'chong', tong: ['ts', 'Tổng tài sản'],
        c: [['tien', 'Tiền, tiền gửi', CHU], ['phai_thu', 'Phải thu', HONG], ['ton_kho', 'Tồn kho', DO], ['dau_tu', 'Đầu tư tài chính', DUONG], ['do_dang', 'Xây dựng dở dang', VANG], ['tscd', 'Tài sản cố định', XAM], ['ts_khac', 'Khác', NHAT]],
        dai: { ten: 'Tiền / tổng tài sản', c: [['r_tien', 'Tiền / tổng tài sản', CHU, { d: 1 }]] } },
      { id: 'nguon-von', ten: 'Nguồn vốn', hoi: 'Tài sản được mua bằng nợ hay vốn của chủ?', kieu: 'chong', tong: ['ts', 'Tổng nguồn vốn'],
        c: [['vay', 'Nợ vay', DO], ['no_khac', 'Nợ chiếm dụng', HONG], ['von_dl', 'Vốn điều lệ', CHU], ['giu_lai', 'Lợi nhuận giữ lại, thặng dư, quỹ', XAM], ['kks', 'Cổ đông không kiểm soát', NHAT]],
        dai: { ten: 'Nợ vay / tổng nguồn vốn', c: [['r_vay', 'Nợ vay / tổng nguồn vốn', DO, { d: 1 }]] } },
      { id: 'ket-qua', ten: 'Kết quả kinh doanh', hoi: 'Doanh thu và lợi nhuận mỗi quý tăng hay giảm?', kieu: 'chong', moc: ['dt', 'Doanh thu'],
        c: [['dt', 'Doanh thu thuần', CHU]], dai: { ten: 'LNST công ty mẹ', dv: 'ty', cao: 96, c: [['lnst', 'LNST công ty mẹ', DO]] } },
      { id: 'loi-nhuan', ten: 'Cơ cấu lợi nhuận', hoi: 'Lãi đến từ kinh doanh chính hay từ khoản khác?', kieu: 'chong', tong: ['lntt', 'Lợi nhuận trước thuế'],
        c: [['ln_kd', 'Kinh doanh chính', CHU], ['ln_tc', 'Tài chính ròng', DO], ['ln_ld', 'Liên doanh, liên kết', HONG], ['ln_khac', 'Khác', NHAT], LNST] },
      { id: 'chi-phi', ten: 'Cơ cấu chi phí', hoi: 'Chi phí nào đang ăn vào lợi nhuận?', kieu: 'chong', tong: [null, 'Tổng chi phí'],
        c: [['gia_von', 'Giá vốn', CHU], ['cp_bh', 'Bán hàng', DO], ['cp_ql', 'Quản lý', HONG], ['lai_vay', 'Lãi vay', DUONG], ['cp_tc', 'Tài chính khác', NHAT]],
        dai: { ten: 'Bán hàng, quản lý / doanh thu', c: [['r_cpbq', 'Bán hàng, quản lý / doanh thu', DO, { d: 1 }]] } },
      { id: 'dong-tien', ten: 'Lưu chuyển tiền tệ', hoi: 'Kinh doanh có tạo ra tiền thật không?', kieu: 'chong', moc: ['lc_kd', 'Tiền từ kinh doanh'],
        c: [['lc_kd', 'Kinh doanh', CHU], ['lc_dt', 'Đầu tư', NHAT], ['lc_tc', 'Tài chính', DO], ['tien_ck', 'Tiền cuối kỳ', DUONG, { d: 1 }]] }],
    'tang-truong': [
      { id: 'bien', ten: 'Biên lợi nhuận', hoi: 'Mỗi đồng doanh thu giữ lại được bao nhiêu?', dv: '%', moc: ['bg4', 'Biên gộp 12 tháng'],
        c: [['bg4', 'Biên gộp 12 tháng', CHU, { d: 1 }], ['br4', 'Biên ròng 12 tháng', DO, { d: 1 }], ['bg', 'Biên gộp từng quý', CHU, { d: 1, m: 1 }], ['br', 'Biên ròng từng quý', DO, { d: 1, m: 1 }]] },
      { id: 'lai-tang', ten: 'Các tầng lợi nhuận', hoi: 'Lãi tăng từ bán hàng hay nhờ giảm chi phí, lãi vay?', kieu: 'nhom', moc: ['gop', 'Lãi gộp'],
        c: [['gop', 'Lãi gộp', CHU], ['ebitda', 'EBITDA', DO], ['ebit', 'EBIT', HONG, { an: 1 }], ['lntt', 'Lợi nhuận trước thuế', NHAT, { an: 1 }]] },
      { id: 'sinh-loi', ten: 'Hiệu suất sinh lời', hoi: 'Vốn bỏ vào sinh lời bao nhiêu một năm?', dv: '%', moc: ['roe', 'ROE 12 tháng'],
        c: [['roe', 'ROE 12 tháng', DO, { d: 1 }], ['roa', 'ROA 12 tháng', CHU, { d: 1 }]] },
      { id: 'ton-kho', ten: 'Tồn kho và tiền khách trả trước', hoi: 'Hàng chất đống hay đã có người đặt tiền?', kieu: 'nhom', moc: ['ton_kho', 'Tồn kho'],
        c: [['ton_kho', 'Tồn kho', CHU], ['tra_truoc', 'Người mua trả tiền trước', DO]],
        dai: { ten: 'Tồn kho / tổng tài sản', c: [['r_ton', 'Tồn kho / tổng tài sản', CHU, { d: 1 }]] } }]
  };
  var NGAN_HANG = {
    'buc-tranh': [
      { id: 'tai-san', ten: 'Tài sản', hoi: 'Tiền đang cho vay hay nằm ở đâu?', kieu: 'chong', tong: ['ts', 'Tổng tài sản'],
        c: [['cho_vay', 'Cho vay khách hàng', CHU], ['ck', 'Chứng khoán', DO], ['tctd', 'Gửi, cho vay ngân hàng khác', HONG], ['tien_nhnn', 'Tiền mặt, gửi NHNN', DUONG], ['ts_khac', 'Khác', NHAT]] },
      { id: 'nguon-von', ten: 'Nguồn vốn', hoi: 'Vốn huy động từ đâu, rẻ hay đắt?', kieu: 'chong', tong: ['ts', 'Tổng nguồn vốn'],
        c: [['tg_kh', 'Tiền gửi khách hàng', CHU], ['gtcg', 'Giấy tờ có giá', HONG], ['vay_tctd', 'Gửi, vay ngân hàng khác', DO], ['no_khac', 'Nợ khác, NHNN', NHAT], ['von', 'Vốn chủ', DUONG]],
        dai: { ten: 'Vốn chủ / tổng tài sản', c: [['r_von', 'Vốn chủ / tổng tài sản', DUONG, { d: 1 }]] } },
      { id: 'ket-qua', ten: 'Kết quả kinh doanh', hoi: 'Thu nhập và lợi nhuận mỗi quý tăng hay giảm?', kieu: 'chong', moc: ['toi', 'Tổng thu nhập'],
        c: [['toi', 'Tổng thu nhập hoạt động', CHU]], dai: { ten: 'LNST công ty mẹ', dv: 'ty', cao: 96, c: [['lnst', 'LNST công ty mẹ', DO]] } },
      { id: 'loi-nhuan', ten: 'Cơ cấu thu nhập', hoi: 'Sống nhờ lãi cho vay hay có nguồn thu khác?', kieu: 'chong', tong: ['toi', 'Tổng thu nhập'],
        c: [['lai_thuan', 'Lãi thuần', CHU], ['dich_vu', 'Dịch vụ', DO], ['ngoai_hoi', 'Ngoại hối, vàng', HONG], ['ln_ck', 'Chứng khoán', DUONG], ['tn_khac', 'Khác', NHAT]] },
      { id: 'chi-phi', ten: 'Thu nhập đi đâu', hoi: 'Chi phí và dự phòng lấy đi bao nhiêu?', kieu: 'chong', tong: ['toi', 'Tổng thu nhập'],
        c: [['cp_hd', 'Chi phí hoạt động', CHU], ['du_phong', 'Dự phòng rủi ro', DO], ['lntt', 'Lợi nhuận trước thuế', NHAT]],
        dai: { ten: 'Chi phí / thu nhập (CIR)', c: [['cir', 'Chi phí / thu nhập (CIR)', CHU, { d: 1 }]] } }],
    'tang-truong': [
      { id: 'nim', ten: 'Biên lãi (NIM)', hoi: 'Chênh lệch lãi vay và lãi gửi rộng hay hẹp?', dv: '%', moc: ['nim', 'NIM 12 tháng'],
        c: [['nim', 'NIM', DO, { d: 1 }], ['loi_suat', 'Lợi suất tài sản sinh lãi', CHU, { d: 1 }], ['cp_von', 'Chi phí vốn', XAM, { d: 1 }]] },
      { id: 'no-xau', ten: 'Nợ xấu', hoi: 'Khoản vay xấu tăng không, đã dự phòng đủ chưa?', kieu: 'chong', dv: '%', tong: ['npl', 'Tỷ lệ nợ xấu'],
        c: [['n3', 'Nhóm 3', HONG], ['n4', 'Nhóm 4', DO], ['n5', 'Nhóm 5', CHU], ['n2', 'Nợ cần chú ý (nhóm 2)', DUONG, { d: 1 }]],
        dai: { ten: 'Dự phòng / nợ xấu', c: [['bao_phu', 'Dự phòng / nợ xấu', CHU, { d: 1 }]] } },
      { id: 'tin-dung', ten: 'Dư nợ cho vay', hoi: 'Cho vay có đang tăng nhanh?', kieu: 'chong', moc: ['du_no', 'Dư nợ'],
        c: [['du_no', 'Dư nợ khách hàng', CHU]], dai: { ten: 'Tăng so cùng kỳ', c: [['tang_no', 'Tăng so cùng kỳ', DO, { d: 1 }]] } },
      { id: 'casa', ten: 'Tiền gửi và CASA', hoi: 'Có giữ được nguồn tiền rẻ không?', kieu: 'chong', moc: ['tg_kh', 'Tiền gửi'],
        c: [['tg_kh', 'Tiền gửi khách hàng', CHU]], dai: { ten: 'Tỷ lệ CASA', c: [['casa', 'Tỷ lệ CASA', DO, { d: 1 }]] } },
      { id: 'sinh-loi', ten: 'Hiệu suất sinh lời', hoi: 'Vốn chủ sinh lời bao nhiêu một năm?', dv: '%', moc: ['roe', 'ROE 12 tháng'],
        c: [['roe', 'ROE 12 tháng', DO, { d: 1 }]], dai: { ten: 'ROA 12 tháng', c: [['roa', 'ROA 12 tháng', CHU, { d: 1 }]] } }]
  };

  function f(v, d) { return (v < 0 ? '−' : '') + Math.abs(v).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function so(v, dv) { return v === null || v === undefined ? '–' : dv === '%' ? f(v, 1) + '%' : f(v, Math.abs(v) < 100 ? 1 : 0); }
  function mau(m) { return 'var(--' + m + ')'; }
  function the(ten, lop, chu) { var x = document.createElement(ten); if (lop) x.className = lop; if (chu) x.textContent = chu; return x; }
  function o3(c) { return c[3] || {}; }

  // Thang chia tròn số: trả [thấp, cao, bước]
  function thang(lo, hi, n) {
    if (lo === hi) hi = lo + 1;
    var b = (hi - lo) / n, p = Math.pow(10, Math.floor(Math.log10(b))), k = [1, 2, 2.5, 5, 10].filter(function (x) { return x * p >= b - 1e-9; })[0] * p;
    return [Math.floor(lo / k + 1e-9) * k, Math.ceil(hi / k - 1e-9) * k, k];
  }

  // Một khung vẽ (khung chính hoặc dải dưới) trong SVG chung trục quý
  function khungVe(g, b, S, x0, bw, W, y, h, nTick) {
    var cot = b.c.filter(function (c) { return !o3(c).d; }), dg = b.c.filter(function (c) { return o3(c).d; }), n = S.quy.length, i, lo = Infinity, hi = -Infinity, R = '';
    function v(c, i) { var a = S.s[c[0]]; return a ? a[i] : null; }
    function xet(t) { if (t !== null) { lo = Math.min(lo, t); hi = Math.max(hi, t); } }
    for (i = 0; i < n; i++) {
      var du = 0, am = 0;
      cot.forEach(function (c) { var t = v(c, i); if (t === null) return; if (b.kieu === 'nhom') xet(t); else if (t > 0) du += t; else am += t; });
      if (cot.length && b.kieu !== 'nhom') { xet(du); xet(am); }
      dg.forEach(function (c) { xet(v(c, i)); });
    }
    if (hi === -Infinity) { lo = 0; hi = 1; }
    if (cot.length) { lo = Math.min(0, lo); hi = Math.max(0, hi); }
    var T = thang(lo, hi, nTick), Y = function (t) { return y + h - (t - T[0]) / (T[1] - T[0]) * h; }, t;
    var dau = T[0];
    if (cot.length && lo < 0 && lo > -T[2] * .35) { T[0] = lo * 1.15; dau = 0; }   // phần âm rất nhỏ: không dành cả một nấc trục
    var chia = b.dv !== '%' && T[1] >= 1e5 ? 1000 : 1, le = Math.max(0, -Math.floor(Math.log10(T[2] / chia) + 1e-9));
    if (T[2] / chia / Math.pow(10, -le) % 1 > 1e-6) le++;
    for (t = dau; t <= T[1] + T[2] / 2; t += T[2]) {
      R += '<line x1="' + x0 + '" x2="' + W + '" y1="' + Y(t) + '" y2="' + Y(t) + '" class="' + (Math.abs(t) < T[2] / 1e3 && cot.length ? 'tc-truc' : 'tc-luoi') + '"/>' +
        '<text x="' + (x0 - 6) + '" y="' + (Y(t) + 4) + '" text-anchor="end">' + f(Math.abs(t) < 1e-9 ? 0 : t / chia, le) + (b.dv === '%' ? '%' : '') + '</text>';
    }
    var w = Math.min(24, bw * .68);
    for (i = 0; i < n; i++) {
      var cx = x0 + bw * (i + .5), tren = Y(0), duoi = Y(0);
      cot.forEach(function (c, j) {
        var t = v(c, i); if (!t) return;
        var ww = b.kieu === 'nhom' ? Math.max(2, (w - (cot.length - 1)) / cot.length) : w, xx = b.kieu === 'nhom' ? cx - w / 2 + j * (ww + 1) : cx - w / 2;
        var cao = Math.abs(Y(t) - Y(0)), yy;
        if (b.kieu === 'nhom') yy = t > 0 ? Y(t) : Y(0); else if (t > 0) { tren -= cao; yy = tren; } else { yy = duoi; duoi += cao; }
        var ho = b.kieu !== 'nhom' && cot.length > 1 && cao > 3 ? 1 : 0;       // khe nền giữa hai khúc chồng
        R += '<rect x="' + xx.toFixed(1) + '" y="' + (yy + ho / 2).toFixed(1) + '" width="' + ww.toFixed(1) + '" height="' + Math.max(.5, cao - ho).toFixed(1) + '" style="fill:' + mau(c[2]) + '"/>';
      });
    }
    dg.forEach(function (c) {
      var p = '', nho = o3(c).m, cuoi = null;
      for (i = 0; i < n; i++) { var t = v(c, i); if (t === null) { cuoi = null; continue; } p += (cuoi === null ? 'M' : 'L') + (x0 + bw * (i + .5)).toFixed(1) + ' ' + Y(t).toFixed(1); cuoi = t; }
      if (cot.length) R += '<path d="' + p + '" class="tc-vien"/>';
      R += '<path d="' + p + '" class="tc-dg' + (nho ? ' tc-manh' : '') + '" style="stroke:' + mau(c[2]) + '"/>';
      if (cuoi !== null && !nho) R += '<circle cx="' + (x0 + bw * (n - .5)).toFixed(1) + '" cy="' + Y(cuoi).toFixed(1) + '" r="4" class="tc-cham" style="fill:' + mau(c[2]) + '"/>';
    });
    g.push(R);
    return chia === 1000 ? 'nghìn tỷ đồng' : b.dv === '%' ? '%' : 'tỷ đồng';
  }

  function dong(b) { return b.c.concat(b.dai ? b.dai.c : []); }
  function dvCua(b, c) { return b.dai && b.dai.c.indexOf(c) >= 0 ? (b.dai.dv === 'ty' ? '' : '%') : b.dv || ''; }
  function tongCua(b, S, i) {
    if (!b.tong) return null;
    if (b.tong[0]) return S.s[b.tong[0]][i];
    var v = b.c.map(function (c) { return S.s[c[0]][i]; });
    return v.indexOf(null) >= 0 ? null : v.reduce(function (a, c) { return a + c; }, 0);
  }

  // Vẽ biểu đồ b vào ô o (có .tc-ve, .tc-cg). an = {khóa: true} các chuỗi đang ẩn
  function veO(o, b, S, an, cao) {
    var v = o.querySelector('.tc-ve'), W = Math.floor(v.clientWidth); if (W < 40) return;
    var n = S.quy.length, x0 = 54, bw = (W - 6 - x0) / n, hDai = b.dai ? b.dai.cao || 62 : 0, H1 = (cao || 300) - 24 - (hDai ? hDai + 34 : 0) - 22, g = [];
    var con = function (k) { return { kieu: k.kieu, dv: k.dv === 'ty' ? '' : k === b.dai ? '%' : k.dv, c: k.c.filter(function (c) { return !an[c[0]]; }) }; };
    var dv = khungVe(g, con(b), S, x0, bw, W - 6, 22, H1, cao > 400 ? 6 : 5), day = 22 + H1;
    g.push('<text x="0" y="11">' + dv + '</text>');
    if (b.dai) {
      var y2 = day + 34, dv2 = khungVe(g, con(b.dai), S, x0, bw, W - 6, y2, hDai, 2);
      g.push('<text x="0" y="' + (y2 - 12) + '" class="tc-ten2">' + b.dai.ten + ' (' + dv2 + ')</text>'); day = y2 + hDai;
    }
    var buoc = Math.ceil(52 / bw);
    for (var i = n - 1; i >= 0; i -= buoc) g.push('<text x="' + Math.min(W - 20, x0 + bw * (i + .5)).toFixed(1) + '" y="' + (day + 18) + '" text-anchor="middle">' + S.quy[i] + '</text>');
    v.innerHTML = '<svg width="' + W + '" height="' + (day + 24) + '" viewBox="0 0 ' + W + ' ' + (day + 24) + '" tabindex="0" role="img" aria-label="' + b.ten + ', ' + S.quy[0] + ' đến ' + S.quy[n - 1] + '. Phím trái, phải để xem từng quý.">' +
      '<rect class="tc-dai" x="0" y="16" width="' + bw.toFixed(1) + '" height="' + (day - 16) + '" visibility="hidden"/>' + g.join('') + '</svg><div class="tc-hop" hidden></div>';
    var svg = v.firstChild, dai = svg.firstChild, hop = v.lastChild, cur = -1;
    function hien(i) {
      cur = Math.max(0, Math.min(n - 1, i));
      dai.setAttribute('x', (x0 + bw * cur).toFixed(1)); dai.setAttribute('visibility', 'visible');
      var t = tongCua(b, S, cur);
      hop.innerHTML = '<b>' + S.quy[cur].replace('/', '/20') + '</b>' + (b.dv === '%' ? '' : '<small>tỷ đồng</small>') +
        dong(b).filter(function (c) { return !an[c[0]]; }).map(function (c) {
          return '<div><i class="' + (o3(c).d ? 'tc-net' : '') + '" style="background:' + mau(c[2]) + '"></i><span>' + c[1] + '</span><b>' + so(S.s[c[0]][cur], dvCua(b, c)) + '</b></div>'; }).join('') +
        (t !== null ? '<div class="tc-tong"><span>' + b.tong[1] + '</span><b>' + so(t, b.dv) + '</b></div>' : '');
      hop.hidden = false;
      var px = x0 + bw * (cur + .5), rong = hop.offsetWidth, trai = px > W / 2 ? px - rong - bw / 2 - 6 : px + bw / 2 + 6;
      hop.style.left = Math.max(0, Math.min(W - rong, trai)) + 'px';
    }
    function tat() { hop.hidden = true; dai.setAttribute('visibility', 'hidden'); cur = -1; }
    function tro(e) { var r = svg.getBoundingClientRect(), i = Math.floor((e.clientX - r.left - x0) / bw); if (i < 0 || i >= n) { if (e.pointerType === 'mouse') tat(); } else if (i !== cur) hien(i); }
    svg.addEventListener('pointermove', tro); svg.addEventListener('pointerdown', tro);
    v.onpointerleave = function (e) { if (e.pointerType === 'mouse') tat(); };
    svg.addEventListener('blur', tat);
    svg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { hien(cur < 0 ? n - 1 : cur + (e.key === 'ArrowRight' ? 1 : -1)); e.preventDefault(); e.stopPropagation(); }   // không để tab_ma.js đổi mục phụ
      else if (e.key === 'Escape' && cur >= 0) { tat(); e.preventDefault(); e.stopPropagation(); }
    });
  }

  // Dòng số mới nhất, so cùng kỳ
  function moiNhat(b, S) {
    var m = b.moc || (b.tong && b.tong[0] ? b.tong : null), n = S.quy.length, a, c, t = '';
    if (!m) { a = tongCua(b, S, n - 1); c = tongCua(b, S, n - 5); m = b.tong; } else { a = S.s[m[0]][n - 1]; c = S.s[m[0]][n - 5]; }
    if (a === null) return '';
    if (c !== null && b.dv === '%') t = ', ' + (a >= c ? '+' : '−') + f(Math.abs(a - c), 1) + ' điểm % so cùng kỳ';
    else if (c > 0 && a > 0) t = ', ' + (a >= c ? '+' : '−') + f(Math.abs(a / c - 1) * 100, 1) + '% so cùng kỳ';
    return m[1] + ' ' + S.quy[n - 1] + ': <b>' + so(a, b.dv) + (b.dv === '%' ? '' : ' tỷ') + '</b>' + t;
  }

  function chuGiai(o, b, an, veLai) {
    var g = o.querySelector('.tc-cg'); g.textContent = '';
    dong(b).forEach(function (c) {
      var n = the('button'); n.type = 'button'; n.setAttribute('aria-pressed', an[c[0]] ? 'false' : 'true');
      n.innerHTML = '<i class="' + (o3(c).d ? 'tc-net' : '') + (o3(c).m ? ' tc-manh' : '') + '" style="background:' + mau(c[2]) + '"></i>' + c[1];
      n.onclick = function () {
        var hien = b.c.filter(function (x) { return !an[x[0]]; });
        if (!an[c[0]] && hien.length === 1 && hien[0] === c) return;           // luôn còn ít nhất một chuỗi ở khung chính
        an[c[0]] = !an[c[0]]; n.setAttribute('aria-pressed', an[c[0]] ? 'false' : 'true'); veLai();
      };
      g.appendChild(n);
    });
  }

  function bang(b, S) {
    var t = '<table class="tc-bang"><caption>' + b.ten + ' (' + (b.dv === '%' ? '%' : 'tỷ đồng') + ')</caption><thead><tr><th scope="col">Khoản mục</th>' + S.quy.slice().reverse().map(function (q) { return '<th scope="col">' + q + '</th>'; }).join('') + '</tr></thead><tbody>';
    dong(b).forEach(function (c) { t += '<tr><th scope="row">' + c[1] + '</th>' + S.s[c[0]].slice().reverse().map(function (x) { return '<td>' + so(x, dvCua(b, c)) + '</td>'; }).join('') + '</tr>'; });
    if (b.tong) t += '<tr class="tc-tong"><th scope="row">' + b.tong[1] + '</th>' + S.quy.map(function (_, i) { return '<td>' + so(tongCua(b, S, S.quy.length - 1 - i), b.dv) + '</td>'; }).join('') + '</tr>';
    return t + '</tbody></table>';
  }

  // Tải ảnh PNG: SVG với màu đã tính sẵn, thêm tiêu đề, chú giải, tên web
  function taiAnh(o, b, S, an) {
    var svg = o.querySelector('.tc-ve svg'), k = svg.cloneNode(true), W = svg.clientWidth, H = svg.clientHeight, g = svg.querySelectorAll('*'), h = k.querySelectorAll('*'), i;
    for (i = 0; i < g.length; i++) { var s = getComputedStyle(g[i]); h[i].setAttribute('style', 'fill:' + s.fill + ';stroke:' + s.stroke + ';stroke-width:' + s.strokeWidth + ';opacity:' + s.opacity + ';font:' + s.fontWeight + ' ' + s.fontSize + ' system-ui,sans-serif'); }
    k.firstChild.remove(); k.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    var cv = the('canvas'), c = cv.getContext('2d'), R = getComputedStyle(document.documentElement), m = function (x) { return R.getPropertyValue('--' + x).trim(); }, le = 20, ph = R.getPropertyValue('--phong');
    c.font = '500 12px ' + ph;
    var x = le, y = 0, cg = dong(b).filter(function (d) { return !an[d[0]]; }).map(function (d) { var w = c.measureText(d[1]).width + 32; if (x + w > W + le && x > le) { x = le; y += 20; } var q = [d, x, y]; x += w; return q; });
    var img = new Image();
    img.onload = function () {
      cv.width = (W + 2 * le) * 2; cv.height = (H + y + 118) * 2; c.scale(2, 2);
      c.fillStyle = m('trang'); c.fillRect(0, 0, cv.width, cv.height);
      c.fillStyle = m('chu'); c.font = '700 18px ' + ph; c.fillText(S.ma + ' · ' + b.ten, le, 34);
      c.drawImage(img, le, 52, W, H);
      c.font = '500 12px ' + ph;
      cg.forEach(function (q) { c.fillStyle = m(q[0][2]); c.fillRect(q[1], H + 70 + q[2] - (o3(q[0]).d ? 5 : 9), 10, o3(q[0]).d ? 3 : 10); c.fillStyle = m('chu-3'); c.fillText(q[0][1], q[1] + 15, H + 70 + q[2]); });
      c.fillStyle = m('do'); c.font = '700 13px ' + ph; c.fillText('itchoichung', le, H + y + 102);
      c.fillStyle = m('chu-phu'); c.font = '400 12px ' + ph; c.fillText('Số theo BCTC hợp nhất quý, đến ' + S.quy[S.quy.length - 1], le + 92, H + y + 102);
      cv.toBlob(function (bl) { var a = the('a'); a.href = URL.createObjectURL(bl); a.download = S.ma + '-' + b.id + '.png'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); });
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(k));
  }

  var TO = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 8V3h5M17 8V3h-5M3 12v5h5M17 12v5h-5"/></svg>', TAI = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v10M6 9l4 4 4-4M3 17h14"/></svg>', DONG = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg>';
  function nut(hinh, nhan, lam) { var n = the('button', 'tc-nut'); n.type = 'button'; n.innerHTML = hinh; n.title = nhan; n.setAttribute('aria-label', nhan); n.onclick = lam; return n; }

  function dungO(b, S, an, to) {
    var o = the('section', to ? 'tc-o' : 'card tc-o'), d = the('div', 'tc-dau'), t = the('div'), nn = the('div', 'tc-nuts');
    t.innerHTML = '<h3>' + b.ten + '</h3><p>' + b.hoi + '</p>'; d.appendChild(t); d.appendChild(nn); o.appendChild(d);
    var m = the('p', 'tc-moi'); m.innerHTML = moiNhat(b, S); o.appendChild(m);
    o.appendChild(the('div', 'tc-ve')); o.appendChild(the('div', 'tc-cg'));
    if (S.ghi_chu && S.ghi_chu[b.id]) o.appendChild(the('p', 'tc-ghi', S.ghi_chu[b.id]));
    var ve = function () { veO(o, b, S, an, to ? Math.max(300, Math.min(520, innerHeight * .55)) : 300); };
    chuGiai(o, b, an, ve);
    nn.appendChild(nut(TAI, 'Tải ảnh ' + b.ten, function () { taiAnh(o, b, S, an); }));
    return { o: o, ve: ve, nn: nn, lamLai: function () { chuGiai(o, b, an, ve); ve(); } };
  }

  function phongTo(b, S, an, xong) {
    var h = the('dialog', 'tc-lon'), k = dungO(b, S, an, true), bg = the('div', 'tc-cuon');
    h.setAttribute('aria-label', b.ten); bg.tabIndex = 0; bg.innerHTML = bang(b, S);
    k.nn.appendChild(nut(DONG, 'Đóng', function () { h.close(); }));
    k.o.appendChild(bg); h.appendChild(k.o); document.body.appendChild(h);
    window.addEventListener('resize', k.ve);
    h.addEventListener('click', function (e) { if (e.target === h) h.close(); });
    h.addEventListener('close', function () { window.removeEventListener('resize', k.ve); h.remove(); xong(); });
    h.showModal(); k.ve();
  }

  // ---------- Nối vào trang mã: tab_ma.js gọi mo(ô [data-tc]) khi mục mở lần đầu ----------
  var SB = 'https://jbsvjwcjbeoeqzdzrlbt.supabase.co', SBK = 'sb_publishable_lWtx4QgQ4d80zVLt2K7XsA_-nDLBUzc';   // khóa công khai, dữ liệu bảo vệ bằng RLS
  var MA = document.body.getAttribute('data-ma'), tai = null;
  function lay() {
    if (!tai) {
      tai = window.ITCC_PHIEN().then(function (p) {
        return fetch(SB + '/rest/v1/tai_chinh_ma?select=du_lieu&ma=eq.' + encodeURIComponent(MA), { headers: { apikey: SBK, Authorization: 'Bearer ' + p.access_token }, cache: 'no-store' });
      }).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (a) { return a[0] ? a[0].du_lieu : null; });
      tai.catch(function () { tai = null; });
    }
    return tai;
  }
  function bao(o, chu) { o.innerHTML = '<section class="card"><p class="tm-cau tc-bao">' + chu + '</p></section>'; }
  function khoa(o, nhom, dn) {
    var ds = nhom === 'du-an' ? [['Dự án bất động sản', 'Công ty đang có những dự án nào, giữ bao nhiêu phần?']] : window.ITCC_TC.cauHoi(o.getAttribute('data-loai'), nhom);
    o.innerHTML = '<section class="card"><p class="tm-nhan">Dành cho thành viên</p><ul class="tm-ds">' + ds.map(function (x) { return '<li><span><b>' + x[0] + '</b><br>' + x[1] + '</span></li>'; }).join('') + '</ul><p class="tc-nut-khoa">' +
      (dn ? 'Mở khi tài khoản được duyệt.</p><a class="khoa-btn" href="https://zalo.me/0775591708">Nhắn Zalo</a>' : '</p><a class="khoa-btn" href="dang-nhap.html?ve=' + encodeURIComponent(location.pathname.split('/').pop()) + '">Đăng nhập để xem</a>') + '</section>';
  }
  function mo(o) {
    var nhom = o.getAttribute('data-tc');
    bao(o, 'Đang tải số liệu…');
    window.ITCC_QUYEN.then(function (q) {
      if (!q.tv) { khoa(o, nhom, q.dn); return; }
      return lay().then(function (S) {
        if (!S || nhom === 'du-an' && !S.du_an) { bao(o, 'Chưa có số liệu cho mã này.'); return; }
        if (nhom === 'du-an') { o.innerHTML = S.du_an; return; }
        o.textContent = ''; var k = the('div'); o.appendChild(k); window.ITCC_TC.ve(k, S, nhom);
        o.appendChild(the('p', 'tc-ghi', 'Số theo báo cáo tài chính hợp nhất từng quý. "12 tháng" là cộng bốn quý gần nhất. Quý thiếu số để trống. Thông tin tham khảo, không phải khuyến nghị đầu tư.'));
      });
    }).catch(function () {
      bao(o, 'Không tải được số liệu. ');
      var n = the('button', 'khoa-btn', 'Thử lại'); n.type = 'button'; n.onclick = function () { mo(o); }; o.querySelector('.card').appendChild(n);
    });
  }

  window.ITCC_TC = {
    ve: function (khung, S, nhom) {
      khung.textContent = ''; khung.className = 'tc-luoi2';
      (S.loai === 'ngan_hang' ? NGAN_HANG : THUONG)[nhom].forEach(function (b) {
        var an = {}; dong(b).forEach(function (c) { if (o3(c).an) an[c[0]] = true; });
        var k = dungO(b, S, an);
        k.nn.appendChild(nut(TO, 'Phóng to ' + b.ten + ' và xem bảng số', function () { phongTo(b, S, an, k.lamLai); }));
        khung.appendChild(k.o);
        // Khung đang ẩn (tab khác) có bề rộng 0: ResizeObserver vẽ khi khung hiện ra hoặc đổi cỡ
        var w = 0; new ResizeObserver(function (e) { var m = Math.floor(e[0].contentRect.width); if (m !== w) { w = m; k.ve(); } }).observe(k.o.querySelector('.tc-ve'));
      });
    },
    mo: mo,
    cauHoi: function (loai, nhom) { return (loai === 'ngan_hang' ? NGAN_HANG : THUONG)[nhom].map(function (b) { return [b.ten, b.hoi]; }); }
  };
})();
