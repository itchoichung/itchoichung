/* Trang So sánh cổ phiếu (so-sanh.html): chọn 2–4 mã, bảng định giá + hiệu suất, biểu đồ % chồng từ cùng một mốc.
   Dữ liệu công khai: assets/data/loc-ma.json (tên, ngành, P/E, P/B, vốn hóa tại ngày gốc) + assets/data/<mã>.json (giá ngày).
   Không đọc nội dung khóa (khối 2–7). Địa chỉ giữ lựa chọn: so-sanh.html?ma=FPT,CMG */
(function () {
  var box = document.getElementById('so-sanh'); if (!box) return;
  var MAU = ['#D71920', '#111111', '#0B5FA5', '#7A3EB1'], TOI_DA = 4;
  var KY = [['3T', 63], ['6T', 126], ['1N', 252], ['2N', 504]], ky = 252;
  var LM = null, chon = [], gia = {}, theoMa = {};
  function bo_dau(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase(); }
  function so(x, d) { return x == null || !isFinite(x) ? '—' : x.toLocaleString('vi-VN', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function pt(x) { return x == null || !isFinite(x) ? '—' : (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x).toFixed(1).replace('.', ',') + '%'; }
  function ngay(s) { var p = String(s).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : s; }
  function esc(s) { return String(s).replace(/[<>&"]/g, function (c) { return { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]; }); }

  box.innerHTML = '<div class="ss-chon"><div class="ss-chip-ds" id="ss-chips"></div><label class="ss-them"><span class="ss-an">Thêm mã để so sánh</span>' +
    '<input id="ss-o" type="text" autocomplete="off" placeholder="Thêm mã hoặc tên công ty…" role="combobox" aria-expanded="false" aria-controls="ss-goi-y" aria-autocomplete="list">' +
    '<ul id="ss-goi-y" class="ss-goi-y" role="listbox" hidden></ul></label></div>' +
    '<p class="ss-nhac" id="ss-nhac" role="status"></p>' +
    '<div class="card ss-bang-hop"><div class="ss-cuon"><table class="ss-bang" id="ss-bang"></table></div></div>' +
    '<div class="card ss-bd-hop"><div class="ss-bd-dau"><div><p class="ss-bd-t">Diễn biến giá từ cùng một mốc</p><p class="sub" id="ss-bd-phu"></p></div>' +
    '<div class="ss-ky" role="group" aria-label="Khoảng thời gian">' + KY.map(function (k) { return '<button type="button" data-ky="' + k[1] + '"' + (k[1] === ky ? ' aria-pressed="true"' : ' aria-pressed="false"') + '>' + k[0] + '</button>'; }).join('') + '</div></div>' +
    '<div class="ss-chu-giai" id="ss-chu-giai"></div><div class="ss-bd" id="ss-bd"></div></div>';
  var $ = function (id) { return document.getElementById(id); };

  function luuUrl() { try { history.replaceState(null, '', location.pathname + (chon.length ? '?ma=' + chon.join(',') : '')); } catch (e) {} }
  function taiGia(m) {
    if (gia[m]) return Promise.resolve(gia[m]);
    return fetch('assets/data/' + m.toLowerCase() + '.json').then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { gia[m] = j && j.bars && j.bars.length ? j.bars : []; return gia[m]; }).catch(function () { gia[m] = []; return []; });
  }
  function them(m) {
    m = String(m || '').toUpperCase().trim();
    if (!theoMa[m]) { $('ss-nhac').textContent = m + ' chưa có hồ sơ trên web nên chưa so sánh được.'; return; }
    if (chon.indexOf(m) >= 0) return;
    if (chon.length >= TOI_DA) { $('ss-nhac').textContent = 'So sánh tối đa ' + TOI_DA + ' mã. Bỏ bớt một mã trước khi thêm.'; return; }
    $('ss-nhac').textContent = ''; chon.push(m); luuUrl(); ve();
  }
  function bo(m) { chon = chon.filter(function (x) { return x !== m; }); luuUrl(); ve(); }

  function chiSo(m) {
    var o = theoMa[m], b = gia[m] || [], n = b.length, c = n ? b[n - 1][4] : null;
    var lui = function (k) { return n > k ? (c / b[n - 1 - k][4] - 1) * 100 : null; };
    var tl = o.gia && c ? c / o.gia : 1;   // quy đổi P/E, P/B, vốn hóa từ ngày gốc theo giá mới nhất (như giamoi.js)
    var pe = o.pe ? o.pe * tl : null, pb = o.pb ? o.pb * tl : null;
    return { gia: c || o.gia, ngay: n ? b[n - 1][0] : o.ngay_goc, hom_nay: n > 1 ? (c / b[n - 2][4] - 1) * 100 : null,
      vh: o.vh ? o.vh * tl : null, pe: pe, pb: pb, roe: pe > 0 && pb ? pb / pe * 100 : null, t1: lui(21), t3: lui(63), n1: lui(252) };
  }
  function ve() {
    $('ss-chips').innerHTML = chon.map(function (m, i) {
      return '<span class="ss-chip" style="--mau:' + MAU[i] + '"><i aria-hidden="true"></i><a href="' + theoMa[m].trang + '">' + m + '</a>' +
        '<button type="button" data-bo="' + m + '" aria-label="Bỏ ' + m + ' khỏi so sánh">×</button></span>';
    }).join('') || '<span class="sub">Chưa chọn mã nào.</span>';
    var o = $('ss-o'); o.disabled = chon.length >= TOI_DA; o.placeholder = chon.length >= TOI_DA ? 'Đã đủ ' + TOI_DA + ' mã' : 'Thêm mã hoặc tên công ty…';
    if (chon.length < 2) $('ss-nhac').textContent = $('ss-nhac').textContent || 'Chọn ít nhất 2 mã để so sánh.';
    Promise.all(chon.map(taiGia)).then(function () { bang(); bieuDo(); });
  }
  var gmt;   // undefined: chưa biết; null: không phải thành viên; {MÃ: [giá, số CTCK]}
  function layGmt() {
    if (layGmt.da || !window.ITCC_GMT) return; layGmt.da = 1;
    ITCC_GMT.then(function (g) { gmt = g || null; if (chon.length) bang(); });
  }
  function bang() {
    layGmt();
    if (!chon.length) { $('ss-bang').innerHTML = ''; return; }
    var cs = chon.map(chiSo), ng = cs.map(function (x) { return x.ngay; }).sort().pop();
    var dong = [
      ['Công ty', function (m) { return '<span class="ss-ten">' + esc(theoMa[m].ten) + '</span>'; }],
      ['Ngành', function (m) { return esc(theoMa[m].nganh || '—'); }],
      ['Giá (đ)', function (m, x) { return '<b>' + so(x.gia) + '</b>'; }],
      ['Phiên gần nhất', function (m, x) { return '<span class="' + lop(x.hom_nay) + '">' + pt(x.hom_nay) + '</span>'; }],
      ['Vốn hóa (tỷ đồng)', function (m, x) { return so(x.vh); }],
      ['P/E (lần)', function (m, x) { return x.pe > 0 ? so(x.pe, 1) : '—'; }],
      ['P/B (lần)', function (m, x) { return so(x.pb, 2); }],
      ['ROE ước tính', function (m, x) { return x.roe == null ? '—' : so(x.roe, 1) + '%'; }],
      ['1 tháng', function (m, x) { return '<span class="' + lop(x.t1) + '">' + pt(x.t1) + '</span>'; }],
      ['3 tháng', function (m, x) { return '<span class="' + lop(x.t3) + '">' + pt(x.t3) + '</span>'; }],
      ['1 năm', function (m, x) { return '<span class="' + lop(x.n1) + '">' + pt(x.n1) + '</span>'; }],
      ['Giá mục tiêu CTCK (trung vị)', function (m) {
        // Thành viên: trung vị giá mục tiêu + số CTCK (cùng số với cột Giá mục tiêu trang ngành). Khách, tài khoản chưa duyệt: ô khóa.
        if (gmt) { var x = gmt[m]; return x ? '<b>' + so(x[0]) + '</b> <span class="sub">(' + x[1] + ' CTCK)</span>' : '—'; }
        if (gmt === undefined && localStorage.getItem('itcc_phien')) return '<span class="sub">…</span>';
        return '<a class="ss-khoa" href="dang-nhap.html?ve=so-sanh.html">Thành viên xem</a>';
      }]
    ];
    $('ss-bang').innerHTML = '<caption class="ss-an">Bảng so sánh ' + chon.join(', ') + '</caption><thead><tr><th scope="col">Chỉ tiêu</th>' +
      chon.map(function (m, i) { return '<th scope="col"><a href="' + theoMa[m].trang + '" style="--mau:' + MAU[i] + '"><i aria-hidden="true"></i>' + m + '</a></th>'; }).join('') + '</tr></thead><tbody>' +
      dong.map(function (d) { return '<tr><th scope="row">' + d[0] + '</th>' + chon.map(function (m, i) { return '<td>' + d[1](m, cs[i]) + '</td>'; }).join('') + '</tr>'; }).join('') +
      '</tbody>';
    $('ss-bang').setAttribute('data-ngay', ng);
    document.querySelectorAll('[data-ss-ngay]').forEach(function (e) { e.textContent = ng ? ', phiên gần nhất ' + ngay(ng) : ''; });
  }
  function lop(x) { return x == null ? '' : x > 0 ? 'ss-tang' : x < 0 ? 'ss-giam' : ''; }

  function bieuDo() {
    var el = $('ss-bd'), cg = $('ss-chu-giai');
    var ds = chon.map(function (m) { return gia[m] || []; });
    if (!chon.length || ds.some(function (b) { return !b.length; })) { el.innerHTML = chon.length ? '<p class="sub">Chưa có dữ liệu giá cho một số mã.</p>' : ''; cg.innerHTML = ''; return; }
    // Lưới ngày chung: ngày có ở mọi mã, lấy `ky` phiên gần nhất
    var dem = {}; ds.forEach(function (b) { b.forEach(function (x) { dem[x[0]] = (dem[x[0]] || 0) + 1; }); });
    var luoi = Object.keys(dem).filter(function (d) { return dem[d] === ds.length; }).sort().slice(-ky - 1);
    if (luoi.length < 2) { el.innerHTML = '<p class="sub">Các mã chưa có chung đủ phiên giao dịch.</p>'; return; }
    var dong = ds.map(function (b) { var mp = {}; b.forEach(function (x) { mp[x[0]] = x[4]; }); var g0 = mp[luoi[0]]; return luoi.map(function (d) { return (mp[d] / g0 - 1) * 100; }); });
    var mn = 0, mx = 0; dong.forEach(function (s) { s.forEach(function (v) { if (v < mn) mn = v; if (v > mx) mx = v; }); });
    var buoc = [5, 10, 20, 25, 50, 100, 200].find(function (b) { return (mx - mn) / b <= 6; }) || 500;
    mn = Math.floor(mn / buoc) * buoc; mx = Math.ceil(mx / buoc) * buoc; if (mx === mn) mx = mn + buoc;
    var W = Math.max(280, Math.round(el.clientWidth || 760)), H = W < 500 ? 220 : 300, L = 4, R = 46, T = 10, B = 24, n = luoi.length;   // vẽ đúng kích thước thật để chữ không phóng to/thu nhỏ
    var X = function (i) { return L + (W - L - R) * i / (n - 1); }, Y = function (v) { return T + (H - T - B) * (mx - v) / (mx - mn); };
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Biểu đồ % thay đổi giá của ' + chon.join(', ') + ' từ ' + ngay(luoi[0]) + '">';
    for (var v = mn; v <= mx + 1e-9; v += buoc) s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="' + (v === 0 ? '#8A8A8A' : '#EEEEEE') + '"' + (v === 0 ? ' stroke-dasharray="4 3"' : '') + '/>' +
      '<text x="' + (W - R + 6) + '" y="' + (Y(v) + 4) + '" font-size="11" fill="#666666">' + (v > 0 ? '+' : '') + v + '%</text>';
    var thang = '', cach = Math.max(1, Math.ceil(n / 21 / Math.max(2, Math.floor((W - L - R) / 56)))); luoi.forEach(function (d, i) { var t = d.slice(0, 7); if (t !== thang && i > 0 && (+d.slice(5, 7) % cach === 0)) { s += '<text x="' + X(i) + '" y="' + (H - 8) + '" font-size="11" fill="#666666" text-anchor="' + (X(i) < 24 ? 'start' : 'middle') + '">' + d.slice(5, 7) + '/' + d.slice(2, 4) + '</text>'; } thang = t; });
    dong.forEach(function (sr, k) { s += '<polyline fill="none" stroke="' + MAU[k] + '" stroke-width="2" stroke-linejoin="round" points="' + sr.map(function (v, i) { return X(i).toFixed(1) + ',' + Y(v).toFixed(1); }).join(' ') + '"/>'; });
    s += '<line id="ss-vach" y1="' + T + '" y2="' + (H - B) + '" stroke="#333333" stroke-width="1" visibility="hidden"/></svg><div class="ss-tip" id="ss-tip" hidden></div>';
    el.innerHTML = s;
    $('ss-bd-phu').textContent = 'Từ ' + ngay(luoi[0]) + ' đến ' + ngay(luoi[n - 1]) + ' · giá đã điều chỉnh, mốc đầu = 0%';
    function chuGiai(i) { cg.innerHTML = chon.map(function (m, k) { return '<span style="--mau:' + MAU[k] + '"><i aria-hidden="true"></i>' + m + ' <b class="' + lop(dong[k][i]) + '">' + pt(dong[k][i]) + '</b></span>'; }).join('') + (i < n - 1 ? '<span class="sub">' + ngay(luoi[i]) + '</span>' : ''); }
    chuGiai(n - 1);
    var svg = el.querySelector('svg'), vach = $('ss-vach');
    function di(e) {
      var r = svg.getBoundingClientRect(), x = (e.touches ? e.touches[0].clientX : e.clientX) - r.left, i = Math.round((x * W / r.width - L) / (W - L - R) * (n - 1));
      i = Math.max(0, Math.min(n - 1, i)); vach.setAttribute('x1', X(i)); vach.setAttribute('x2', X(i)); vach.setAttribute('visibility', 'visible'); chuGiai(i);
    }
    svg.addEventListener('pointermove', di); svg.addEventListener('pointerleave', function () { vach.setAttribute('visibility', 'hidden'); chuGiai(n - 1); });
  }

  // Gợi ý thêm mã
  var o = $('ss-o'), gy = $('ss-goi-y'), kq = [], cs = -1;
  function goiY() {
    var q = bo_dau(o.value).trim(); if (!q || !LM) { gy.hidden = true; o.setAttribute('aria-expanded', 'false'); return; }
    kq = Object.keys(theoMa).filter(function (m) { var x = theoMa[m]; return chon.indexOf(m) < 0 && (m.toLowerCase().indexOf(q) === 0 || bo_dau(x.ten).indexOf(q) >= 0 || bo_dau(x.nganh).indexOf(q) >= 0); })
      .sort(function (a, b) { return (b.toLowerCase().indexOf(q) === 0) - (a.toLowerCase().indexOf(q) === 0) || a.localeCompare(b); }).slice(0, 8);
    cs = kq.length ? 0 : -1;
    gy.innerHTML = kq.length ? kq.map(function (m, i) { return '<li role="option" id="ss-gy-' + i + '" aria-selected="' + (i === cs) + '" data-ma="' + m + '"><b>' + m + '</b> <span>' + esc(theoMa[m].ten) + '</span></li>'; }).join('') : '<li class="sub">Không thấy mã nào khớp.</li>';
    gy.hidden = false; o.setAttribute('aria-expanded', 'true');
  }
  function danhDau() { gy.querySelectorAll('[role=option]').forEach(function (li, i) { li.setAttribute('aria-selected', i === cs); }); if (cs >= 0) o.setAttribute('aria-activedescendant', 'ss-gy-' + cs); }
  o.addEventListener('input', goiY);
  o.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (kq.length) { cs = (cs + (e.key === 'ArrowDown' ? 1 : -1) + kq.length) % kq.length; danhDau(); } }
    else if (e.key === 'Enter') { e.preventDefault(); var m = kq[cs] || o.value; o.value = ''; gy.hidden = true; them(m); }
    else if (e.key === 'Escape') { gy.hidden = true; }
  });
  gy.addEventListener('mousedown', function (e) { e.preventDefault(); var li = e.target.closest('[data-ma]'); if (li) { o.value = ''; gy.hidden = true; them(li.getAttribute('data-ma')); } });
  o.addEventListener('blur', function () { setTimeout(function () { gy.hidden = true; }, 150); });
  box.addEventListener('click', function (e) {
    var b = e.target.closest('[data-bo]'); if (b) bo(b.getAttribute('data-bo'));
    var k = e.target.closest('[data-ky]'); if (k) { ky = +k.getAttribute('data-ky'); box.querySelectorAll('[data-ky]').forEach(function (x) { x.setAttribute('aria-pressed', x === k); }); bieuDo(); }
  });

  var rong = 0; window.addEventListener('resize', function () { var w = $('ss-bd').clientWidth; if (Math.abs(w - rong) > 20) { rong = w; bieuDo(); } });
  fetch('assets/data/loc-ma.json').then(function (r) { return r.json(); }).then(function (j) {
    LM = j; var c = j.cot;
    j.ma.forEach(function (x) { var o = {}; c.forEach(function (k, i) { o[k] = x[i]; }); if (o.trang) theoMa[o.ma] = o; });
    var q = (new URLSearchParams(location.search).get('ma') || '').toUpperCase().split(/[,\s]+/).filter(function (m) { return theoMa[m]; });
    q = q.filter(function (m, i) { return q.indexOf(m) === i; }).slice(0, TOI_DA);
    if (q.length === 1) {   // một mã: tự thêm 2 mã cùng ngành vốn hóa lớn nhất
      var ng = theoMa[q[0]].nganh;
      Object.keys(theoMa).filter(function (m) { return m !== q[0] && theoMa[m].nganh === ng; })
        .sort(function (a, b) { return (theoMa[b].vh || 0) - (theoMa[a].vh || 0); }).slice(0, 2).forEach(function (m) { q.push(m); });
    }
    chon = q.length ? q : ['VCB', 'BID', 'CTG'].filter(function (m) { return theoMa[m]; });
    luuUrl(); ve();
  }).catch(function () { box.innerHTML = '<p>Không tải được danh sách mã. Thử tải lại trang.</p>'; });
})();
