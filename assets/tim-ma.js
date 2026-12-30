/* Ô tìm mã: gợi ý theo mã, tên công ty, ngành; có giá và % phiên gần nhất; phím ↑ ↓ Enter Esc.
   site.js tải file này khi người dùng chạm vào ô tìm (trang không phải tải thêm gì lúc mở).
   Dữ liệu: assets/data/loc-ma.json (mã có hồ sơ: tên, ngành, trang) + assets/data/trang-chu.json (mọi mã HOSE: giá, %)
   + assets/data/ma-them.json (mã thanh khoản cao chưa có hồ sơ, kể cả HNX, UPCoM; giá lấy từ assets/data/<mã>.json khi mã hiện ra). */
(function () {
  if (window.ITCC_TIM_MA) return; window.ITCC_TIM_MA = true;
  var DS = null, DANG_TAI = null;
  function bo_dau(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase(); }
  function so(x) { return Math.round(x).toLocaleString('vi-VN'); }
  function pt(x) { return (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x).toFixed(2).replace('.', ',') + '%'; }
  function tai() {
    if (DANG_TAI) return DANG_TAI;
    var j = function (u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); };
    DANG_TAI = Promise.all([j('assets/data/loc-ma.json'), j('assets/data/trang-chu.json'), j('assets/data/ma-them.json')]).then(function (r) {
      var lm = r[0], tc = r[1], theo = {}, ds = [];
      if (tc && tc.ma) {
        var ng = tc.nganh || {};
        tc.ma.forEach(function (x) { theo[x[0]] = { ma: x[0], nganh: (ng[x[1]] && (ng[x[1]].ten || ng[x[1]])) || '', gia: x[2], pct: x[3] }; });
      }
      if (lm && lm.ma) {
        var c = lm.cot || []; var i = function (k) { return c.indexOf(k); };
        lm.ma.forEach(function (x) {
          var m = x[i('ma')], o = theo[m] || { ma: m };
          o.ten = x[i('ten')]; o.nganh = x[i('nganh')] || o.nganh; o.trang = x[i('trang')]; o.san = x[i('san')];
          theo[m] = o;
        });
      }
      ((r[2] && r[2].ma) || []).forEach(function (x) {
        var o = theo[x[0]] || (theo[x[0]] = { ma: x[0] });
        o.ten = o.ten || x[1]; o.san = o.san || x[2]; o.them = true;
      });
      var P = window.ITCC_PAGES || {};
      Object.keys(P).forEach(function (m) { if (!theo[m]) theo[m] = { ma: m }; theo[m].trang = theo[m].trang || P[m]; });
      Object.keys(theo).forEach(function (m) { var o = theo[m]; if (typeof o.nganh !== 'string') o.nganh = ''; o.k_ma = m.toLowerCase(); o.k_ten = bo_dau(o.ten); o.k_ng = bo_dau(o.nganh); ds.push(o); });
      DS = ds; return ds;
    });
    return DANG_TAI;
  }
  function tim(q) {
    q = bo_dau(q).trim(); if (!q || !DS) return [];
    var kq = [];
    DS.forEach(function (o) {
      var d = 0;
      if (o.k_ma === q) d = 100;
      else if (o.k_ma.indexOf(q) === 0) d = 80;
      else if (q.length >= 2 && o.k_ten && (' ' + o.k_ten).indexOf(' ' + q) >= 0) d = 60;
      else if (q.length >= 3 && o.k_ten.indexOf(q) >= 0) d = 45;
      else if (q.length >= 3 && o.k_ng.indexOf(q) >= 0) d = 30;
      if (!d) return;
      if (o.trang) d += 10;   // mã có hồ sơ lên trước
      kq.push([d, o]);
    });
    kq.sort(function (a, b) { return b[0] - a[0] || a[1].ma.localeCompare(b[1].ma); });
    return kq.slice(0, 8).map(function (x) { return x[1]; });
  }
  // Mã ngoài trang-chu.json: lấy giá, % từ file giá riêng, chỉ khi mã được gợi ý. Chưa có file thì để trống.
  function giaRieng(o) {
    if (o.gia != null || !o.them || o.hoi_gia) return null;
    o.hoi_gia = true;
    return fetch('assets/data/' + o.ma.toLowerCase() + '.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      var b = (d && d.bars) || [], n = b.length;
      if (n < 2) return false;
      o.gia = b[n - 1][4]; o.pct = (b[n - 1][4] / b[n - 2][4] - 1) * 100;
      return true;
    }).catch(function () { return false; });
  }
  function gan(inp, so_thu) {
    if (inp.dataset.timMa) return; inp.dataset.timMa = '1';
    var hop = inp.closest('label') || inp.parentNode; if (getComputedStyle(hop).position === 'static') hop.style.position = 'relative';
    var id = 'tim-ma-ds-' + so_thu, ds = document.createElement('ul');
    ds.id = id; ds.className = 'tm-ds'; ds.setAttribute('role', 'listbox'); ds.setAttribute('aria-label', 'Gợi ý mã cổ phiếu'); ds.hidden = true;
    hop.appendChild(ds);
    inp.setAttribute('role', 'combobox'); inp.setAttribute('aria-autocomplete', 'list'); inp.setAttribute('aria-expanded', 'false'); inp.setAttribute('aria-controls', id);
    inp.setAttribute('autocomplete', 'off');
    var kq = [], chon = -1;
    function dong() { ds.hidden = true; inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant'); chon = -1; }
    function link(o) { return o.trang || 'co-phieu.html#ma'; }
    function ve() {
      var q = inp.value.trim();
      if (!q) { dong(); return; }
      if (!DS) { ds.innerHTML = '<li class="tm-trong">Đang tải danh sách mã…</li>'; ds.hidden = false; return; }
      kq = tim(q); chon = kq.length ? 0 : -1;
      kq.forEach(function (o) { var p = giaRieng(o); if (p) p.then(function (co) { if (co && !ds.hidden) ve(); }); });
      ds.innerHTML = kq.length ? kq.map(function (o, i) {
        var gia = o.gia != null ? '<span class="tm-gia"><b>' + so(o.gia) + '</b><i class="' + (o.pct > 0 ? 'tm-tang' : o.pct < 0 ? 'tm-giam' : 'tm-dung') + '">' + pt(o.pct || 0) + '</i></span>' : '';
        var phu = [o.ten, o.nganh].filter(Boolean).join(' · ') || (o.trang ? '' : 'Chưa có hồ sơ');
        return '<li role="option" id="' + id + '-' + i + '" aria-selected="' + (i === chon) + '" data-i="' + i + '"><a href="' + link(o) + '" tabindex="-1"><span class="tm-ma">' + o.ma +
          (o.trang ? '' : ' <small>chưa có hồ sơ</small>') + '</span><span class="tm-phu">' + phu + '</span>' + gia + '</a></li>';
      }).join('') + '<li class="tm-chu">Giá và % của phiên gần nhất · Enter để mở</li>'
        : '<li class="tm-trong">Không thấy mã nào khớp “' + q.replace(/[<>&"]/g, '') + '”. <a href="co-phieu.html#ma">Xem bảng tất cả mã</a></li>';
      ds.hidden = false; inp.setAttribute('aria-expanded', 'true'); danh_dau();
    }
    function danh_dau() {
      ds.querySelectorAll('[role=option]').forEach(function (li, i) { li.setAttribute('aria-selected', i === chon ? 'true' : 'false'); });
      if (chon >= 0) { inp.setAttribute('aria-activedescendant', id + '-' + chon); var el = document.getElementById(id + '-' + chon); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' }); }
    }
    inp.addEventListener('input', function () { tai().then(ve); ve(); });
    inp.addEventListener('focus', function () { tai(); if (inp.value.trim()) tai().then(ve); });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (ds.hidden) { ve(); return; }
        e.preventDefault(); if (!kq.length) return;
        chon = (chon + (e.key === 'ArrowDown' ? 1 : -1) + kq.length) % kq.length; danh_dau();
      } else if (e.key === 'Enter') {
        if (!DS) return;   // chưa tải xong: để site.js xử lý như cũ
        e.preventDefault();
        var q = inp.value.trim().toUpperCase(); if (!q) return;
        var o = kq[chon] || (window.ITCC_PAGES && window.ITCC_PAGES[q] ? { trang: window.ITCC_PAGES[q] } : null);
        var u = o ? link(o) : 'co-phieu.html#ma'; location.href = window.ITCC_GIU_TAB ? window.ITCC_GIU_TAB(u) : u;   // trang mã: giữ tab đang xem
      } else if (e.key === 'Escape') { dong(); }
    }, true);
    ds.addEventListener('mousedown', function (e) { e.preventDefault(); });   // giữ focus ô nhập khi bấm gợi ý
    document.addEventListener('click', function (e) { if (!hop.contains(e.target)) dong(); });
  }
  var css = '.tm-ds{position:absolute;z-index:60;top:calc(100% + 6px);left:0;right:0;min-width:300px;max-height:420px;overflow-y:auto;margin:0;padding:6px;list-style:none;' +
    'background:#FFFFFF;border:1px solid #E5E5E5;border-radius:12px;box-shadow:0 12px 32px rgba(0,0,0,.14);font-size:14px;text-align:left}' +
    '.tm-ds[hidden]{display:none}.tm-ds a{display:grid;grid-template-columns:1fr auto;grid-template-rows:auto auto;column-gap:12px;padding:8px 10px;border-radius:8px;color:#111111;text-decoration:none}' +
    '.tm-ds [aria-selected=true] a,.tm-ds a:hover{background:#FDF3F3}.tm-ma{font-weight:800}.tm-ma small{font-weight:500;color:#6B6B6B;font-size:12px}' +
    '.tm-phu{grid-column:1;grid-row:2;font-size:12px;color:#555555;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.tm-gia{grid-column:2;grid-row:1/3;display:flex;flex-direction:column;align-items:flex-end;justify-content:center;font-variant-numeric:tabular-nums}' +
    '.tm-gia i{font-style:normal;font-size:12px;font-weight:700}.tm-tang{color:#08602A}.tm-giam{color:#A50F15}.tm-dung{color:#9A6700}' +
    '.tm-chu,.tm-trong{padding:8px 10px;font-size:12px;color:#6B6B6B}.tm-trong{font-size:14px}.tm-trong a{color:#D71920}' +
    '@media (max-width:420px){.tm-ds{min-width:0}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  document.querySelectorAll('input[placeholder^="Tìm mã"]').forEach(gan);
  // Được tải lúc người dùng vừa chạm ô tìm: tải dữ liệu ngay, vẽ gợi ý nếu đã gõ
  tai().then(function () { var a = document.activeElement; if (a && a.dataset && a.dataset.timMa && a.value.trim()) a.dispatchEvent(new Event('input')); });
})();
