/* itchoichung — tự cập nhật số liệu theo giá đóng cửa mới nhất (file assets/data/<ma>.json cập nhật hằng ngày).
   Số trong HTML là số tại "ngày gốc" (ngày giá ghi ở đầu trang hoặc dòng "P/E, P/B ngày ..").
   Mỗi số phụ thuộc giá (giá, vốn hóa, P/E, P/B, % so với giá mục tiêu) được nhân theo tỷ lệ
   giá mới / giá ngày gốc của chính mã đó. Không có dữ liệu giá thì giữ nguyên số cũ.
   Trang ngành (16/12/2026): mỗi <table class="tbl" data-base="yyyy-mm-dd"> có ngày gốc riêng (dòng <tr data-base> nếu khác),
   ô có data-v là số chưa làm tròn; nhãn [data-cap-nhat] ở đầu trang được nâng lên ngày giá mới nhất đã quy đổi. */
(function () {
  var me = document.currentScript;
  var SYM = (me && me.getAttribute('data-sym') || '').toUpperCase();
  var BASE_OVERRIDE = me && me.getAttribute('data-base'); // yyyy-mm-dd
  var cache = {};

  function num(t) { // "1.234,5" -> 1234.5 ; "−5%" -> -5
    t = (t || '').replace(/[^\d,.\-−]/g, '').replace(/−/g, '-').replace(/\./g, '').replace(',', '.');
    var v = parseFloat(t); return isNaN(v) ? null : v;
  }
  function decs(t) { var m = (t || '').match(/,(\d+)/); return m ? m[1].length : 0; }
  function fmt(v, d) {
    var s = Math.abs(v).toFixed(d).split('.');
    s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (v < 0 ? '−' : '') + s.join(',');
  }
  function pct(x) { return (x >= 0 ? '+' : '−') + Math.abs(Math.round(x * 100)) + '%'; }
  function dm(iso) { return iso.slice(8, 10) + '/' + iso.slice(5, 7); }
  function dmy(iso) { return dm(iso) + '/' + iso.slice(0, 4); }
  function load(sym) {
    sym = sym.toLowerCase();
    if (!cache[sym]) cache[sym] = fetch('assets/data/' + sym + '.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    return cache[sym];
  }
  function closeOn(d, iso) { // giá đóng cửa phiên gần nhất <= iso
    var b = d.bars, c = null;
    for (var i = 0; i < b.length; i++) { if (b[i][0] <= iso) c = b[i][4]; else break; }
    return c;
  }
  function info(sym, base) {
    return load(sym).then(function (d) {
      if (!d || !d.bars || !d.bars.length) return null;
      var last = d.bars[d.bars.length - 1], c0 = closeOn(d, base);
      if (!c0 || last[0] <= base) return null;
      return { r: last[4] / c0, price: last[4], date: last[0] };
    });
  }
  function baseDate() {
    if (BASE_OVERRIDE) return BASE_OVERRIDE;
    var txt = document.body.innerText, m, y;
    var hdr = Array.prototype.find.call(document.querySelectorAll('header .sub'), function (e) { return /^Giá (đóng cửa \d\d\/\d\d|\(\d\d\/\d\d\))$/.test(e.textContent.trim()); });
    var full = txt.match(/(?:P\/E, P\/B(?:, vốn hóa)? ngày|Định giá ngày) (\d\d)\/(\d\d)\/(\d{4})/);
    if (hdr) {
      m = hdr.textContent.match(/(\d\d)\/(\d\d)/);
      // trang mã: năm lấy từ câu ngày định giá (cả "P/E, P/B theo giá đóng cửa" của khuôn mới); trang khác giữ quy tắc cũ
      var full2 = full || txt.match(/P\/E, P\/B theo giá đóng cửa (\d\d)\/(\d\d)\/(\d{4})/);
      y = full2 ? full2[3] : String(new Date().getFullYear());
      var iso = y + '-' + m[2] + '-' + m[1];
      if (new Date(iso) > new Date()) iso = (+y - 1) + iso.slice(4);
      return iso;
    }
    return full ? full[3] + '-' + full[2] + '-' + full[1] : null;
  }
  var tt = null;
  function coBan(rows) {   // {mã: {eps, bvps}} đã tính các đợt chia sau ngày gốc của thong-tin-ma.json
    tt = tt || fetch('assets/data/thong-tin-ma.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    return tt.then(function (d) {
      if (!d || !d.gia || !window.ITCC_CHIA) return {};
      var o = {};
      return Promise.all(rows.map(function (r) { return load(r.sym).then(function (g) { var b = g && g.bars; return d.ma[r.sym] && b && b.length ? ITCC_CHIA.quy(d.ma[r.sym], r.sym, d.gia, b[b.length - 1][0]).then(function (i) { o[r.sym] = i; }) : 0; }); })).then(function () { return o; });
    });
  }
  function soNganh(rows) {   // trang ngành: {mã: {pe, pb}} của nganh-dinh-gia.json, đúng tệp tab Định giá đang đọc, kéo tới phiên mới nhất bằng giá
    return fetch('assets/data/nganh-dinh-gia.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      var t = d && d.trang[location.pathname.split('/').pop().replace(/(\.html)?$/, '.html')], o = {}; if (!t) return o;
      return Promise.all(rows.map(function (r) { var v = t.ma[r.sym]; return v && (r.nogia ? Promise.resolve(null) : load(r.sym)).then(function (g) {
        var b = g && g.bars, c = b && b.length ? closeOn(g, t.ngay) : 0; if (!b) o[r.sym] = { pe: v[0], pb: v[1] }; else if (c) o[r.sym] = { pe: v[0] && v[0] * b[b.length - 1][4] / c, pb: v[1] && v[1] * b[b.length - 1][4] / c };
      }); })).then(function () { return o; });
    }).catch(function () { return {}; });
  }
  function median(a) { a = a.slice().sort(function (x, y) { return x - y; }); var n = a.length; return n ? (n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2) : null; }

  var BASE = baseDate();
  if (!BASE && !document.querySelector('table.tbl[data-base]')) return;
  var jobs = [], newestAll = null;

  // ---- 1. Thẻ đầu trang + khối Định giá của các CTCK (trang mã) ----
  // Theo giá đóng cửa mới nhất trong file ngày; trong phiên thì theo giá Supabase (trong-phien.js).
  // Mọi số tính lại từ số gốc trong HTML, không nhân dồn.
  if (SYM && BASE) jobs.push(load(SYM).then(function (d) {
    if (!d || !d.bars || !d.bars.length) return;
    var c0 = closeOn(d, BASE); if (!c0) return;
    var bars = d.bars, last = bars[bars.length - 1], prev = bars.length > 1 ? bars[bars.length - 2][4] : null;
    var hd = [], gia = null;
    document.querySelectorAll('header .sub').forEach(function (lab) {
      var t = lab.textContent.trim(), val = lab.nextElementSibling; if (!val) return;
      if (/^Giá (đóng cửa \d\d\/\d\d|\(\d\d\/\d\d\))$/.test(t)) gia = { lab: lab, val: val };
      else if (t === 'Vốn hóa' || t === 'P/E' || t === 'P/E (12 tháng)' || t === 'P/B') { var v = num(val.textContent); if (v) hd.push({ t: t, val: val, v: v, d: decs(val.textContent) }); }
    });
    var vb = document.querySelector('[data-block="dinh-gia-ctck"]'), vgia = null, med = null, vmed = null, vkhoang = null, vmua = null, vup = null, vtb = [], hs = 1, homNay = '', lan = null;
    if (vb) {
      vb.querySelectorAll('.sub').forEach(function (lab) {
        var t = lab.textContent.trim(), val = lab.nextElementSibling; if (!val) return;
        if (/^Giá ngày \d\d\/\d\d$/.test(t)) vgia = { lab: lab, val: val };
        else if (t === 'Giá mục tiêu trung vị') { med = num(val.textContent); vmed = val; }
        else if (/^Thấp nhất/.test(t)) vkhoang = val;
        else if (/^Khuyến nghị Mua/.test(t)) vmua = val;
        else if (t === 'So với giá hiện tại') vup = val;
      });
      vb.querySelectorAll('table').forEach(function (tb) {
        var ths = tb.querySelectorAll('thead th'), it = -1, ip = -1, ing = -1, ik = -1;
        ths.forEach(function (th, i) { var t = th.textContent; if (/^Giá mục tiêu/.test(t)) it = i; if (/^So với giá/.test(t)) ip = i; if (t === 'Ngày') ing = i; if (t === 'Khuyến nghị') ik = i; });
        if (it < 0 || ip < 0) return;
        var rows = [];
        tb.querySelectorAll('tbody tr').forEach(function (tr) { var tg = num((tr.children[it].textContent.match(/^[\d.]+/) || [''])[0]); if (tg) rows.push({ tr: tr, td: tr.children[ip], o: tr.children[it], g0: tg, tg: tg, n: ngayBC(ing < 0 ? '' : tr.children[ing].textContent), kn: ik < 0 ? '' : tr.children[ik].textContent.trim() }); });
        vtb.push({ th: ths[ip], rows: rows });
      });
    }
    // Báo cáo quá 90 ngày: giữ dòng nhưng làm mờ, không tính vào trung vị, khoảng, số khuyến nghị. Chia cổ phiếu sau ngày dựng trang: giá mục tiêu chia theo hs
    function ngayBC(s) { var m = /^(\d\d)\/(\d\d)$/.exec(s.trim()); if (!m) return ''; var n = BASE.slice(0, 4) + '-' + m[2] + '-' + m[1]; return n > BASE ? (+BASE.slice(0, 4) - 1) + n.slice(4) : n; }
    function tinhLai() {
      if (!vb || !vmed) return;
      var moc = new Date(Date.parse(homNay) - 90 * 864e5).toISOString().slice(0, 10), con = [], cu = 0;
      vtb.forEach(function (t) { t.rows.forEach(function (x) {
        x.tg = hs === 1 ? x.g0 : Math.round(x.g0 / hs / 10) * 10;
        if (hs !== 1 && x.o.firstChild.nodeType === 3) x.o.firstChild.nodeValue = fmt(x.tg, 0) + ' *';
        x.cu = !!x.n && x.n < moc; x.tr.classList.toggle('dg-cu', x.cu); if (x.cu) cu++; else con.push(x);
      }); });
      var gs = con.map(function (x) { return x.tg; }); med = median(gs);
      vmed.textContent = med ? fmt(med, 0) + ' đ' : 'Chưa có báo cáo mới';
      if (vkhoang) vkhoang.textContent = med ? fmt(Math.min.apply(null, gs), 0) + ' – ' + fmt(Math.max.apply(null, gs), 0) : '–';
      if (vmua) vmua.textContent = con.filter(function (x) { return /^(mua|mua mạnh|lựa chọn hàng đầu|khả quan|tích cực|tăng tỷ trọng|outperform)$/i.test(x.kn); }).length + '/' + con.length + ' CTCK';
      if (cu && !vb.querySelector('.dg-ghi')) { var p = document.createElement('p'); p.className = 'src dg-ghi'; p.style.margin = '0'; vb.appendChild(p); }
      var gc = vb.querySelector('.dg-ghi'); if (gc) gc.textContent = cu ? 'Dòng mờ: báo cáo đã quá 90 ngày, không tính vào trung vị (' + cu + ' báo cáo).' : '';
      window.ITCC_DGCK = { tv: med, lo: med ? Math.min.apply(null, gs) : null, hi: med ? Math.max.apply(null, gs) : null, n: con.length };
      document.dispatchEvent(new CustomEvent('itcc-dgck'));
    }
    function apply(price, nhan, chg) {
      var r = price / c0; lan = [price, nhan, chg];
      if (gia) {
        gia.lab.textContent = (/ /.test(nhan) ? 'Giá lúc ' : 'Giá đóng cửa ') + nhan;
        gia.val.textContent = fmt(price, 0) + ' đ';
        if (chg !== null && isFinite(chg)) {
          var sp = document.createElement('span');
          sp.textContent = ' ' + (chg > 0 ? '+' : chg < 0 ? '−' : '') + fmt(Math.abs(chg), 2) + '%';
          sp.style.cssText = 'font-size: var(--co-15,15px); font-weight: 600; color: ' + (chg > 0 ? '#0B7A35' : chg < 0 ? '#A50F15' : '#B8860B');
          gia.val.appendChild(sp);
        }
      }
      hd.forEach(function (h) { h.val.textContent = h.t === 'Vốn hóa' ? fmt(h.v * r, 0) + ' tỷ' : fmt(h.v * r, h.d); });
      if (vgia) { vgia.lab.textContent = (/ /.test(nhan) ? 'Giá lúc ' : 'Giá ngày ') + nhan; vgia.val.textContent = fmt(price, 0) + ' đ'; }
      if (vup && !med) vup.textContent = '–';
      if (vup && med) { var u = med / price - 1; vup.textContent = pct(u); vup.style.color = u > 0 ? '#0B7A35' : '#A50F15'; }
      vtb.forEach(function (t) {
        t.th.textContent = 'So với giá ' + nhan;
        t.rows.forEach(function (x) { x.td.textContent = pct(x.tg / price - 1); x.td.className = x.tg > price ? 'g' : 'b'; });
      });
    }
    if (last[0] > BASE) { homNay = last[0]; tinhLai(); if (window.ITCC_CHIA) ITCC_CHIA(SYM, BASE, last[0]).then(function (h) { if (h !== 1) { hs = h; tinhLai(); if (lan) apply.apply(null, lan); } }); }
    if (last[0] > BASE) apply(last[4], dm(last[0]), prev ? (last[4] / prev - 1) * 100 : null);
    if (window.ITCC_TP) ITCC_TP.theoDoi(SYM, function (t) {
      var g = +t.gia; if (!g || !t.phien || t.phien < last[0] || t.phien < BASE) return;
      var luc = new Date(Date.parse(t.cap_nhat) + 7 * 36e5).toISOString().slice(11, 16);
      var ref = +t.tham_chieu, chg = t.pct !== null && t.pct !== undefined && t.pct !== '' ? +t.pct : (ref ? (g / ref - 1) * 100 : null);
      apply(g, luc + ' ' + dm(t.phien), chg);
    });
  }));

  // ---- 2. Bảng so sánh có cột P/E, P/B, Vốn hóa (trang mã và trang ngành) ----
  document.querySelectorAll('table.tbl').forEach(function (tb) {
    var TB = tb.getAttribute('data-base') || BASE; if (!TB) return;
    var cols = [];
    tb.querySelectorAll('thead th').forEach(function (th, i) { var t = th.textContent.trim(); if (t === 'P/E' || t === 'P/B' || /^Vốn hóa/.test(t)) cols.push({ i: i, low: t !== 'Vốn hóa' && !/^Vốn hóa/.test(t) }); });
    if (!cols.length) return;
    var rows = [], medRow = null;
    tb.querySelectorAll('tbody tr').forEach(function (tr) {
      var c0 = tr.children[0]; if (!c0) return;
      var t = c0.textContent.trim();
      if (/^(Trung vị|Trung bình)/.test(t)) { medRow = tr; return; }
      var m = t.match(/^([A-Z][A-Z0-9]{2})\b/); if (m) rows.push({ tr: tr, sym: m[1], self: tr.hasAttribute('style'), base: tr.getAttribute('data-base') || TB, nogia: tr.hasAttribute('data-khong-gia') });
    });
    if (!rows.length) return;
    // Trung vị gốc tính trên những dòng nào: tất cả, hay bỏ dòng của mã đang xem
    var setAll = rows, setPeers = rows.filter(function (r) { return !r.self; });
    function colVals(set, i) { return set.map(function (r) { return num(r.tr.children[i].textContent); }).filter(function (v) { return v !== null; }); }
    var useSet = null;
    if (medRow) {
      var c = cols.filter(function (x) { return num(medRow.children[x.i].textContent) !== null; })[0] || cols[0], target = num(medRow.children[c.i].textContent), d = decs(medRow.children[c.i].textContent);
      [setPeers, setAll].some(function (s) { var m = median(colVals(s, c.i)); if (m !== null && target !== null && Math.abs(m - target) <= Math.max(0.02 * Math.abs(target), Math.pow(10, -d))) { useSet = s; return true; } });
    }
    // ô "best" gốc: chỉ những dòng có giá trị gốc >= ô best mới được xét (giữ nguyên quy tắc loại trừ của trang)
    var elig = {};
    cols.forEach(function (c) {
      var bv = null; rows.forEach(function (r) { var td = r.tr.children[c.i]; if (td.classList.contains('best')) bv = num(td.textContent); });
      elig[c.i] = rows.filter(function (r) { var v = num(r.tr.children[c.i].textContent); return bv !== null && v !== null && v > 0 && v >= bv; });
    });
    var trangMa = SYM && !tb.hasAttribute('data-base');   // trang mã: P/E, P/B = giá / EPS, giá / BVPS như ngăn Thông tin. Nhân theo tỷ lệ giá điều chỉnh thì hụt đúng phần cổ tức tiền
    jobs.push(Promise.all([Promise.all(rows.map(function (r) { return r.nogia ? Promise.resolve(null) : info(r.sym, r.base); })), trangMa ? coBan(rows) : soNganh(rows)]).then(function (kq) {
      var xs = kq[0], cb = kq[1];
      var upd = 0, newest = null, skipped = [];
      rows.forEach(function (r, k) {
        var x = xs[k];
        if (!x && r.nogia && cb[r.sym]) x = { r: 1, price: 0, date: TB }; // mã chưa có file giá trên web: P/E, P/B lấy số máy nhà tính mỗi tối
        if (!x && r.nogia) return;
        if (!x) { skipped.push(r.sym + (r.base !== TB ? ' giữ số ngày ' + dmy(r.base) : '')); return; }
        upd++; if (!newest || x.date > newest) newest = x.date;
        cols.forEach(function (c) {
          var td = r.tr.children[c.i], v = num(td.textContent), dv = td.getAttribute('data-v');
          if (dv !== null && dv !== '' && !isNaN(+dv)) v = +dv;
          var i = cb[r.sym], t = tb.querySelectorAll('thead th')[c.i].textContent.trim(), ms = i && (t === 'P/E' ? i.eps : t === 'P/B' ? i.bvps : 0), sn = i && (t === 'P/E' ? i.pe : t === 'P/B' ? i.pb : 0);
          if (v !== null) td.textContent = fmt(ms > 0 ? x.price / ms : sn > 0 ? sn : v * x.r, decs(td.textContent));
        });
      });
      if (!upd) return;
      if (!newestAll || newest > newestAll) newestAll = newest;
      var giu = skipped.filter(function (s) { return / /.test(s); }), thieu = skipped.filter(function (s) { return !/ /.test(s); });
      cols.forEach(function (c) {
        var med = null;
        if (medRow && useSet) {
          var cell = medRow.children[c.i], d = decs(cell.textContent); med = median(colVals(useSet, c.i));
          if (med !== null) cell.textContent = fmt(med, d);
        }
        // tô màu: dòng của mã đang xem (g/b so với trung vị) hoặc ô "best" (thấp nhất với P/E, P/B)
        var hadBest = rows.some(function (r) { return r.tr.children[c.i].classList.contains('best'); });
        if (hadBest && c.low) {
          var best = null; elig[c.i].forEach(function (r) { var v = num(r.tr.children[c.i].textContent); if (v !== null && v > 0 && (best === null || v < best.v)) best = { v: v, r: r }; });
          rows.forEach(function (r) { r.tr.children[c.i].classList.toggle('best', !!best && r === best.r); });
        }
        rows.forEach(function (r) {
          var td = r.tr.children[c.i];
          if (med !== null && (td.classList.contains('g') || td.classList.contains('b'))) {
            var v = num(td.textContent); var good = c.low ? v < med : v > med;
            td.classList.toggle('g', good); td.classList.toggle('b', !good);
          }
        });
      });
      // ghi chú ngày định giá
      var box = tb.closest('section') || document.body;
      box.querySelectorAll('.src, p').forEach(function (p) {
        p.childNodes.forEach(function (n) {
          if (n.nodeType !== 3) return;
          var s = n.nodeValue.replace(/(P\/E, P\/B(?:, vốn hóa)? ngày|Định giá ngày|P\/E, P\/B theo giá đóng cửa) \d\d\/\d\d\/\d{4}/g, function (a, k) {
            var ghi = (thieu.length ? thieu.join(', ') + ' giữ số ngày ' + dmy(TB) : '') + (giu.length ? (thieu.length ? '; ' : '') + giu.join('; ') : '');
            if (/theo giá/.test(k)) return k + ' ' + dmy(newest) + (ghi ? ' (' + ghi + ')' : '');
            return k + ' ' + dmy(newest) + ' (theo giá đóng cửa' + (ghi ? '; ' + ghi : '') + ')';
          });
          if (s !== n.nodeValue) n.nodeValue = s;
        });
      });
    }));
  });

  // ---- 3. Nhãn "Cập nhật dd/mm/yyyy" đầu trang ngành (build gắn data-cap-nhat): nâng lên ngày giá mới nhất đã quy đổi ----
  var cn = document.querySelector('[data-cap-nhat]');
  if (cn) Promise.all(jobs).then(function () {
    var cur = cn.getAttribute('data-cap-nhat');
    if (newestAll && newestAll > cur) { cn.setAttribute('data-cap-nhat', newestAll); cn.textContent = 'Cập nhật ' + dmy(newestAll); }
  });
})();
