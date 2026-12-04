/* itchoichung — bảng lọc mã ở co-phieu.html.
   Dữ liệu: assets/data/loc-ma.json (số công khai ở đầu mỗi trang mã, tại ngày gốc)
   + assets/data/trang-chu.json (giá và vốn hóa mới nhất toàn HOSE). Mã ngoài HOSE lấy giá từ assets/data/<ma>.json.
   P/E, P/B quy đổi theo giá mới / giá ngày gốc, giống giamoi.js. */
(function () {
  var goc = document.getElementById('loc-ma-bang'); if (!goc) return;

  var css = '.lm-dk{display:flex;flex-wrap:wrap;gap:10px;align-items:center}' +
    '.lm-dk input,.lm-dk select{min-height:44px;padding:0 12px;border:1px solid var(--xam,#D4D4D4);border-radius:10px;font:inherit;font-size:var(--co-15,15px);background:var(--trang,#FFFFFF)}' +
    '.lm-dk input{flex:1 1 180px}.lm-dk select{flex:1 1 200px}' +
    '.lm-chip{min-height:36px;padding:0 14px;border-radius:999px;border:1px solid var(--vien,#E5E5E5);background:var(--trang,#FFFFFF);font:inherit;font-size:var(--co-14,14px);font-weight:600;cursor:pointer;color:var(--chu-3,#333333)}' +
    '.lm-chip[aria-pressed="true"]{background:var(--chu,#111111);border-color:var(--chu,#111111);color:var(--trang,#FFFFFF)}' +
    '.lm-bao{overflow-x:auto;border:1px solid var(--vien,#E5E5E5);border-radius:12px}' +
    '.lm-bang{width:100%;border-collapse:collapse;font-size:var(--co-14,14px);min-width:560px}' +
    '.lm-bang th{position:sticky;top:0;background:var(--nen-2,#F7F7F7);text-align:right;padding:0;font-weight:600;color:var(--chu-phu,#555555);white-space:nowrap;border-bottom:1px solid var(--vien,#E5E5E5)}' +
    '.lm-bang th button{all:unset;display:block;box-sizing:border-box;width:100%;padding:10px 12px;cursor:pointer}' +
    '.lm-bang th button:focus-visible{outline:3px solid var(--do,#D71920);outline-offset:-3px}' +
    '.lm-bang th:first-child,.lm-bang td:first-child{text-align:left;position:sticky;left:0;z-index:1;box-shadow:1px 0 0 var(--vien,#E5E5E5)}' +
    '.lm-bang th:first-child{z-index:2}' +
    '.lm-bang td{padding:10px 12px;border-bottom:1px solid var(--vien-nhat,#EEEEEE);text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap;background:var(--trang,#FFFFFF)}' +
    '.lm-bang tr:last-child td{border-bottom:0}.lm-bang tbody tr:hover td{background:var(--nen-2,#F7F7F7)}' +
    '.lm-bang td:first-child a{font-weight:800;font-size:var(--co-15,15px)}.lm-bang td:first-child small{display:block;font-size:var(--co-12,12px);color:var(--chu-phu,#555555);font-weight:400;max-width:180px;overflow:hidden;text-overflow:ellipsis}' +
    '@media (max-width:600px){.lm-bang td:first-child small{max-width:104px}.lm-bang td,.lm-bang th button{padding-left:10px;padding-right:10px}}' +
    '.lm-sao{color:var(--vang,#B7791F);font-size:var(--co-14,14px)}.lm-tang{color:var(--xanh-dam,#08602A)}.lm-giam{color:var(--do-dam,#A50F15)}' +
    '.lm-chu{margin:0;font-size:var(--co-13,13px);color:var(--chu-phu,#555555);line-height:1.6}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function fmt(v, d) {
    if (v == null || !isFinite(v)) return '—';
    var s = Math.abs(v).toFixed(d).split('.');
    s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (v < 0 ? '−' : '') + s.join(',');
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function bo_dau(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase(); }
  function lay(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
  function dmy(iso) { return iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4); }

  var LOC = [
    { k: 'pb1', t: 'P/B dưới 1', f: function (r) { return r.pb != null && r.pb > 0 && r.pb < 1; } },
    { k: 'pe10', t: 'P/E dưới 10', f: function (r) { return r.pe != null && r.pe > 0 && r.pe < 10; } },
    { k: 'lon', t: 'Vốn hóa trên 50.000 tỷ', f: function (r) { return r.vh != null && r.vh > 50000; } },
    { k: 'tang', t: 'Tăng hôm nay', f: function (r) { return r.pct != null && r.pct > 0; } }
  ];
  function TD() { return window.ITCC_THEO_DOI; }
  var LOC_TD = { k: 'td', t: '★ Đang theo dõi', f: function (r) { return !!(TD() && TD().co(r.ma)); } };
  function nut_td() { // chỉ hiện khi đã đăng nhập (auth.js tạo ITCC_THEO_DOI)
    var nhom = goc.querySelector('[role="group"]'); if (!nhom || !TD() || !TD().dang_nhap) return;
    var b = nhom.querySelector('[data-loc="td"]');
    if (!b) {
      b = document.createElement('button'); b.type = 'button'; b.className = 'lm-chip'; b.setAttribute('data-loc', 'td'); b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () { tt.loc.td = !tt.loc.td; b.setAttribute('aria-pressed', tt.loc.td ? 'true' : 'false'); ve_bang(); });
      nhom.insertBefore(b, nhom.firstChild);
    }
    b.textContent = LOC_TD.t + ' (' + TD().so() + ')';
  }
  document.addEventListener('itcc-theo-doi', function () { nut_td(); ve_bang(); });
  var COT = [
    { k: 'ma', t: 'Mã' }, { k: 'gia', t: 'Giá (đ)' }, { k: 'pct', t: 'Hôm nay' },
    { k: 'vh', t: 'Vốn hóa (tỷ)' }, { k: 'pe', t: 'P/E' }, { k: 'pb', t: 'P/B' }
  ];
  var tt = { q: '', nganh: '', loc: {}, sx: 'vh', tang: false }, DS = [], NGAY = '';

  Promise.all([lay('assets/data/loc-ma.json'), lay('assets/data/trang-chu.json')]).then(function (r) {
    var lm = r[0], tc = r[1];
    if (!lm || !lm.ma) { goc.innerHTML = '<p class="lm-chu">Chưa tải được bảng lọc. Thử tải lại trang.</p>'; return; }
    var gia = {};
    if (tc && tc.ma) tc.ma.forEach(function (x) { gia[x[0]] = { gia: x[2], pct: x[3], vh: x[5] }; });
    NGAY = tc && tc.asof || '';
    var cho = [];
    DS = lm.ma.map(function (a) {
      var o = {}; lm.cot.forEach(function (k, i) { o[k] = a[i]; });
      o.gia0 = o.gia; o.vh0 = o.vh; o.pe0 = o.pe; o.pb0 = o.pb; o.pct = null;
      if (gia[o.ma]) ap(o, gia[o.ma].gia, gia[o.ma].pct, gia[o.ma].vh);
      else cho.push(lay('assets/data/' + o.ma.toLowerCase() + '.json').then(function (d) {
        var b = d && d.bars; if (!b || b.length < 2) return;
        var c = b[b.length - 1], p = b[b.length - 2];
        ap(o, c[4], (c[4] / p[4] - 1) * 100, null);
      }));
      return o;
    });
    ve_khung();
    Promise.all(cho).then(ve_bang);
  });
  function ap(o, g, pct, vh) {
    if (!g || !o.gia0) return;
    var r = g / o.gia0;
    o.gia = g; o.pct = pct;
    o.vh = vh != null ? vh : (o.vh0 != null ? o.vh0 * r : null);
    o.pe = o.pe0 != null ? o.pe0 * r : null;
    o.pb = o.pb0 != null ? o.pb0 * r : null;
  }

  function ve_khung() {
    var ng = {}; DS.forEach(function (r) { ng[r.nganh] = (ng[r.nganh] || 0) + 1; });
    var ds_ng = Object.keys(ng).sort(function (a, b) { return a.localeCompare(b, 'vi'); });
    goc.innerHTML =
      '<div class="lm-dk"><input type="search" placeholder="Tìm mã hoặc tên công ty" aria-label="Tìm mã hoặc tên công ty">' +
      '<select aria-label="Lọc theo ngành"><option value="">Tất cả ngành (' + DS.length + ' mã)</option>' +
      ds_ng.map(function (n) { return '<option value="' + esc(n) + '">' + esc(n) + ' (' + ng[n] + ')</option>'; }).join('') + '</select></div>' +
      '<div class="lm-dk" role="group" aria-label="Lọc nhanh">' + LOC.map(function (l) { return '<button type="button" class="lm-chip" aria-pressed="false" data-loc="' + l.k + '">' + l.t + '</button>'; }).join('') + '</div>' +
      '<div class="lm-bao"><table class="lm-bang"><thead><tr>' +
      COT.map(function (c) { return '<th scope="col" aria-sort="none"><button type="button" data-sx="' + c.k + '">' + c.t + '</button></th>'; }).join('') +
      '</tr></thead><tbody></tbody></table></div><p class="lm-chu" aria-live="polite"></p>';
    goc.querySelector('input').addEventListener('input', function (e) { tt.q = bo_dau(e.target.value.trim()); ve_bang(); });
    goc.querySelector('select').addEventListener('change', function (e) { tt.nganh = e.target.value; ve_bang(); });
    goc.querySelectorAll('[data-loc]').forEach(function (b) {
      b.addEventListener('click', function () { var k = b.getAttribute('data-loc'); tt.loc[k] = !tt.loc[k]; b.setAttribute('aria-pressed', tt.loc[k] ? 'true' : 'false'); ve_bang(); });
    });
    goc.querySelectorAll('[data-sx]').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-sx');
        if (tt.sx === k) tt.tang = !tt.tang; else { tt.sx = k; tt.tang = (k === 'ma' || k === 'pe' || k === 'pb'); }
        ve_bang();
      });
    });
    nut_td();
    ve_bang();
  }

  function ve_bang() {
    var tb = goc.querySelector('tbody'); if (!tb) return;
    var ds = DS.filter(function (r) {
      if (tt.nganh && r.nganh !== tt.nganh) return false;
      if (tt.q && bo_dau(r.ma + ' ' + r.ten + ' ' + r.nganh).indexOf(tt.q) < 0) return false;
      if (tt.loc.td && !LOC_TD.f(r)) return false;
      return LOC.every(function (l) { return !tt.loc[l.k] || l.f(r); });
    });
    var k = tt.sx, d = tt.tang ? 1 : -1;
    ds.sort(function (a, b) {
      var x = a[k], y = b[k];
      if (k === 'ma') return d * x.localeCompare(y);
      var xa = (x == null || ((k === 'pe' || k === 'pb') && x <= 0)), ya = (y == null || ((k === 'pe' || k === 'pb') && y <= 0));
      if (xa || ya) return xa === ya ? 0 : (xa ? 1 : -1); // không có số hoặc P/E âm: luôn xuống cuối
      return d * (x - y);
    });
    goc.querySelectorAll('th').forEach(function (th) {
      var b = th.querySelector('button'), on = b.getAttribute('data-sx') === k;
      th.setAttribute('aria-sort', on ? (tt.tang ? 'ascending' : 'descending') : 'none');
      b.textContent = COT.filter(function (c) { return c.k === b.getAttribute('data-sx'); })[0].t + (on ? (tt.tang ? ' ▲' : ' ▼') : '');
    });
    tb.innerHTML = ds.length ? ds.map(function (r) {
      var lop = r.pct == null ? '' : (r.pct > 0 ? 'lm-tang' : r.pct < 0 ? 'lm-giam' : '');
      var sao = TD() && TD().co(r.ma) ? ' <span class="lm-sao" title="Đang theo dõi" aria-label="đang theo dõi">★</span>' : '';
      return '<tr><td><a href="' + esc(r.trang) + '">' + esc(r.ma) + '</a>' + sao + '<small title="' + esc(r.ten) + '">' + esc(r.nganh) + '</small></td>' +
        '<td>' + fmt(r.gia, 0) + '</td>' +
        '<td class="' + lop + '">' + (r.pct == null ? '—' : (r.pct > 0 ? '+' : '') + fmt(r.pct, 1) + '%') + '</td>' +
        '<td>' + fmt(r.vh, 0) + '</td><td>' + (r.pe != null && r.pe <= 0 ? 'Lỗ' : fmt(r.pe, 1)) + '</td><td>' + fmt(r.pb, 2) + '</td></tr>';
    }).join('') : '<tr><td colspan="6" style="text-align:center;padding:24px">Không có mã nào khớp bộ lọc.</td></tr>';
    goc.querySelector('.lm-chu').textContent = 'Đang hiện ' + ds.length + '/' + DS.length + ' mã. ' +
      (NGAY ? 'Giá ngày ' + NGAY + '. ' : '') +
      'P/E, P/B quy đổi theo giá mới nhất từ số liệu trên từng trang mã. Bấm tiêu đề cột để sắp xếp. Không phải khuyến nghị đầu tư.';
  }
})();
