/* itchoichung — So sánh trên biểu đồ nến: chồng tối đa 3 đường (VN-Index, chỉ số ngành của mã, mã có hồ sơ), trục giá đổi sang %
   tính từ giá đóng cửa nến đầu vùng đang xem. Đặc tả kho công cụ: dac-ta/so-sanh-bieu-do.md (mục 8: trang Tín hiệu).
   Cùng cách tính và cùng khóa lưu itcc_bd_so_sanh với biểu đồ trang mã (mã ở đó nằm trong build/bieu_do_ve.js); file này là bản dùng chung
   cho biểu đồ khác, hiện là trang Tín hiệu (assets/kich-ban.js nạp khi cần). Đổi file thì đổi so-sanh-bd.js?v= trong kich-ban.js.
   Dùng: var ss = ITCC_SS_BD({ chart, nen, bars: fn → nến đang xem (time 'yyyy-mm-dd', close), ma: fn → mã đang xem,
     nut: nút mở bảng, bang: khung bảng chọn, ct: khung dòng chú giải, bao: fn(chữ) báo ngắn, truc: fn(hàm đổi giá → chữ | null) đổi chữ trên trục giá,
     veLai: fn() gọi sau mỗi lần dựng lại đường });
   ss.cap() sau khi nến đổi (đổi mã, giá mới); ss.chu(time | null) khi rê chuột; ss.mo(), ss.dong() mở, đóng bảng. */
(function () {
  'use strict';
  if (window.ITCC_SS_BD) return;
  var MAU = ['#2962FF', '#9C27B0', '#00ACC1'], MAX = 3, KHOA = 'itcc_bd_so_sanh';
  var nf = new Intl.NumberFormat('vi-VN');
  var CSS = '.ssb-bang{display:flex;flex-direction:column;gap:8px;padding:12px;border:1px solid var(--vien,#E5E5E5);border-radius:12px;background:var(--trang,#FFFFFF);color:var(--chu,#111111);max-width:420px}' +
    '.ssb-bang[hidden],.ssb-ct[hidden]{display:none}' +
    '.ssb-tieu{margin:0;font-size:var(--co-13,13px);font-weight:700}' +
    '.ssb-ds{display:flex;flex-direction:column;gap:6px}' +
    '.ssb-ds button{display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-height:40px;padding:6px 10px;border:1px solid var(--vien,#E5E5E5);border-radius:8px;background:none;color:inherit;font:inherit;font-size:var(--co-13,13px);text-align:left;cursor:pointer}' +
    '.ssb-ds button:hover{background:var(--nen,#F4F4F4)}.ssb-ds button:disabled{opacity:.5;cursor:default}' +
    '.ssb-ds button[aria-pressed="true"]{border-color:var(--chu,#111111)}' +
    '.ssb-ds i{font-style:normal;font-weight:400;color:var(--chu-phu,#555555)}.ssb-ds small{font-size:var(--co-12,12px);color:var(--chu-phu,#555555)}' +
    '.ssb-f{display:flex;gap:6px}.ssb-f input{flex:1 1 0;min-width:0;min-height:40px;padding:0 10px;border:1px solid var(--xam,#D4D4D4);border-radius:8px;font:inherit;font-size:var(--co-13,13px);background:var(--trang,#FFFFFF);color:var(--chu,#111111);text-transform:uppercase}' +
    '.ssb-f input::placeholder{text-transform:none}' +
    '.ssb-f button,.ssb-xong{min-height:40px;padding:0 14px;border:1px solid var(--chu,#111111);border-radius:8px;background:var(--chu,#111111);color:var(--trang,#FFFFFF);font:inherit;font-size:var(--co-13,13px);font-weight:600;cursor:pointer}' +
    '.ssb-f button:disabled,.ssb-f input:disabled{opacity:.5;cursor:default}' +
    '.ssb-xong{align-self:flex-end;background:none;color:inherit;border-color:var(--vien,#E5E5E5)}' +
    '.ssb-gc{margin:0;font-size:var(--co-12,12px);color:var(--chu-phu,#555555);line-height:1.45}' +
    '.ssb-ct{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;padding:4px 2px;font-size:var(--co-12,12px);font-variant-numeric:tabular-nums;color:var(--chu,#111111)}' +
    '.ssb-c{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}' +
    '.ssb-c i{display:inline-block;width:12px;height:3px;border-radius:2px;background:var(--chu,#111111)}' +
    '.ssb-c [data-ss-so]{display:inline-block;min-width:7ch}' +
    '.ssb-c button{width:24px;height:24px;padding:0;border:0;border-radius:6px;background:none;color:var(--chu-phu,#555555);font:inherit;font-size:var(--co-15,15px);line-height:1;cursor:pointer}' +
    '.ssb-c button:hover{background:var(--nen,#F4F4F4);color:var(--chu,#111111)}' +
    '.ssb-moc{color:var(--chu-phu,#555555)}' +
    '@media (max-width:600px){.ssb-c button{width:32px;height:32px}}';
  var daCSS = false;
  function pct(v) { var a = Math.abs(v); return (v >= 0.05 ? '+' : v <= -0.05 ? '−' : '') + (a >= 100 ? nf.format(Math.round(a)) : a.toFixed(1).replace('.', ',')) + '%'; }
  function json(u) { return fetch(u).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // Ngành của từng mã: [mã chỉ số ngành, tên ngành], đọc một lần từ bảng nhóm ngành của web
  var NG = null, ngTai = null;
  function taiNganh() {
    return ngTai || (ngTai = json('assets/data/diem-nhan.json').then(function (d) {
      NG = {}; (d.nganh || []).forEach(function (a) { if (a[5]) (a[4] || []).forEach(function (m) { if (!NG[m]) NG[m] = [a[5], a[0]]; }); });
    }).catch(function () { NG = {}; }));
  }
  var DL = {};   // số liệu dùng chung giữa các biểu đồ trên trang: khóa → { m: {ngày: giá đóng cửa}, san, loi, tai }

  var ITCC_SS_BD = window.ITCC_SS_BD = function (o) {
    if (!daCSS) { var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); daCSS = true; }
    var chart = o.chart, nen = o.nen, LC = window.LightweightCharts;
    var S = { ds: [], sr: {}, gia: {}, goc: 0, i0: -1, vach: null, hen: 0 }, cu = '';
    o.bang.classList.add('ssb-bang'); o.ct.classList.add('ssb-ct');
    function bars() { return o.bars() || []; }
    function MA() { return o.ma(); }
    function ng() { return NG && NG[MA()] || null; }
    function doc() {
      var d = null, r = []; try { d = JSON.parse(localStorage.getItem(KHOA) || 'null'); } catch (e) {}
      ((d && Array.isArray(d.ds)) ? d.ds : []).forEach(function (k) { if (typeof k === 'string' && /^[A-Z0-9]{3,8}$/.test(k) && r.indexOf(k) < 0 && r.length < MAX) r.push(k); });
      S.ds = r;
    }
    function luu() { try { localStorage.setItem(KHOA, JSON.stringify({ v: 1, ds: S.ds })); } catch (e) {} }
    function ten(k) { var n = ng(); return k === 'NGANH' ? 'Ngành ' + (n ? n[1] : '') : k === 'VNINDEX' ? 'VN-Index' : k; }
    function dung() { return S.ds.filter(function (k) { return k !== MA() && (k !== 'NGANH' || ng()); }); }   // đối tượng vẽ được với mã đang xem
    function khoa(k) { return k === 'NGANH' ? 'NG:' + ng()[0] : k; }                                              // khóa số liệu: ngành theo mã chỉ số ngành
    function tai(k) {
      var kh = khoa(k), d = DL[kh] || (DL[kh] = { m: {}, san: 0 }), nap = function (j, c) { (j || []).forEach(function (r) { if (r[c] > 0) d.m[r[0]] = r[c]; }); };
      if (!d.tai) d.tai = (k === 'NGANH' ? json('assets/data/nganh.json').then(function (j) { nap((j.series || {})[kh.slice(3)], 1); })
        : json('assets/data/' + k.toLowerCase() + '.json').then(function (j) { nap(j.bars, 4); }))
        .then(function () { d.san = 1; for (var x in d.m) return; throw 0; })
        .catch(function () { d.san = 0; d.loi = 1; o.bao('Chưa tải được số liệu của ' + ten(k) + ' để so sánh'); });
      return d.tai;
    }
    function i0() { var r = chart.timeScale().getVisibleLogicalRange(), n = bars().length; return r ? Math.min(n - 1, Math.max(0, Math.ceil(r.from))) : 0; }
    function ve() {   // dựng lại các đường: quy về thang giá của mã đang xem, cùng xuất phát từ giá đóng cửa nến đầu vùng đang xem
      var b = bars(); if (!b.length) return;
      var ds = dung().filter(function (k) { var d = DL[khoa(k)]; return d && d.san; }), d0 = i0(), g0 = b[d0].close;
      Object.keys(S.sr).forEach(function (k) { if (ds.indexOf(k) < 0) { chart.removeSeries(S.sr[k]); delete S.sr[k]; delete S.gia[k]; } });
      ds.forEach(function (k) {
        var m = DL[khoa(k)].m, g = S.gia[k] = b.map(function (x) { return m[x.time] || null; }), j0 = -1, i, d = [];
        for (i = d0; i < g.length; i++) if (g[i] !== null) { j0 = i; break; }
        g.j0 = j0;
        if (j0 >= 0) for (i = 0; i < g.length; i++) if (g[i] !== null) d.push({ time: b[i].time, value: g[i] * g0 / g[j0] });
        var sr = S.sr[k] || (S.sr[k] = chart.addSeries(LC.LineSeries, { lineWidth: 2, priceLineVisible: false, lastValueVisible: true, crosshairMarkerVisible: false }));
        sr.applyOptions({ color: MAU[S.ds.indexOf(k) % MAU.length] }); sr.setData(d);
      });
      var bat = ds.length > 0, doi = (bat ? g0 : 0) !== S.goc;
      S.goc = bat ? g0 : 0; S.i0 = d0;
      if (bat) { if (S.vach) S.vach.applyOptions({ price: g0 }); else S.vach = nen.createPriceLine({ price: g0, color: '#8A8A8A', lineWidth: 1, lineStyle: 2, axisLabelVisible: false, title: '' }); }
      else if (S.vach) { nen.removePriceLine(S.vach); S.vach = null; }
      if (doi && o.truc) o.truc(bat ? function (p) { return pct((p / S.goc - 1) * 100); } : null);   // chữ trên trục đổi giữa giá và %
      var dem = o.nut.querySelector('span'); if (dem) dem.textContent = ds.length || '';
      o.nut.classList.toggle('bat', bat);
      chu(null);
      if (o.veLai) o.veLai();
    }
    function cap() {   // vẽ ngay phần đã có số, phần thiếu thì tải rồi vẽ lại
      if (!NG) { if (S.ds.length) taiNganh().then(cap); return; }   // cần bảng ngành để biết mã đang xem thuộc ngành nào
      ve();
      var m = MA(), can = dung().filter(function (k) { var d = DL[khoa(k)]; return !d || (!d.san && !d.loi); });
      if (can.length) Promise.all(can.map(tai)).then(function () { if (m === MA()) ve(); });
    }
    function gan(g, i) { while (i > g.j0 && g[i] == null) i--; return g[i]; }   // nến chưa có số của đối tượng (nến tạm tính hôm nay, phiên thiếu): lấy phiên gần nhất trước đó
    function chu(t) {   // dòng chú giải: % thay đổi của mã đang xem và từng đường tính từ mốc, nút × bỏ từng đường
      var e = o.ct, b = bars(), ds = Object.keys(S.sr).sort(function (a, c) { return S.ds.indexOf(a) - S.ds.indexOf(c); });
      if (!S.goc || !ds.length || !b.length) { if (cu) { cu = ''; e.innerHTML = ''; e.hidden = true; } return; }
      var kh = MA() + '|' + ds.join(',') + '|' + b[S.i0].time;   // khung chỉ dựng lại khi đổi mã, đổi đối tượng hoặc đổi mốc: rê chuột chỉ thay con số
      if (kh !== cu) {
        cu = kh;
        var muc = function (mau, tn, k) {
          return '<span class="ssb-c"><i' + (mau ? ' style="background:' + mau + '"' : '') + '></i><b>' + esc(tn) + '</b><span data-ss-so="' + (k || '-') + '"></span>' +
            (k ? '<button type="button" data-ss-bo="' + k + '" title="Bỏ ' + esc(tn) + ' khỏi so sánh" aria-label="Bỏ ' + esc(tn) + ' khỏi so sánh">×</button>' : '') + '</span>';
        };
        e.innerHTML = muc('', MA(), '') + ds.map(function (k) { return muc(MAU[S.ds.indexOf(k) % MAU.length], ten(k), k); }).join('') +
          '<span class="ssb-moc">% thay đổi từ đóng cửa ' + b[S.i0].time.split('-').reverse().join('/') + '</span>';
        e.hidden = false;
      }
      var i = b.length - 1; if (t) for (var j = b.length - 1; j >= 0; j--) if (b[j].time === t) { i = j; break; }
      [].forEach.call(e.querySelectorAll('[data-ss-so]'), function (n) {
        var k = n.getAttribute('data-ss-so'), g = S.gia[k], v = k === '-' ? (i >= S.i0 ? (b[i].close / S.goc - 1) * 100 : null) : (g && g.j0 >= 0 && i >= g.j0 ? (gan(g, i) / g[g.j0] - 1) * 100 : null);
        var c = v === null ? '–' : pct(v); if (n.textContent === c) return;
        n.textContent = c; n.style.color = v === null ? '' : v >= 0 ? 'var(--xanh,#0B7A35)' : 'var(--do,#D71920)';
      });
    }
    function doi() { luu(); if (!o.bang.hidden) veBang(); cap(); }
    function them(k) {
      if (S.ds.indexOf(k) >= 0) return true;
      if (S.ds.length >= MAX) { o.bao('So sánh tối đa ' + MAX + ' đối tượng, bỏ bớt một đường để thêm'); return false; }
      var d = k === 'NGANH' ? null : DL[k]; if (d && d.loi) delete DL[k];   // lần trước tải lỗi: thử lại
      S.ds.push(k); doi(); return true;
    }
    function bo(k) { var i = S.ds.indexOf(k); if (i < 0) return; S.ds.splice(i, 1); doi(); }
    function veBang() {
      var b = o.bang, day = S.ds.length >= MAX, P = window.ITCC_PAGES || {}, m = MA(), n = ng();
      var muc = function (k, tn, phu) { var co = S.ds.indexOf(k) >= 0; return '<button type="button" data-ss="' + k + '" aria-pressed="' + co + '"' + (!co && day ? ' disabled' : '') + '><b>' + esc(tn) + (co ? ' <i>đang chọn</i>' : '') + '</b>' + (phu ? '<small>' + esc(phu) + '</small>' : '') + '</button>'; };
      b.innerHTML = '<p class="ssb-tieu">So sánh với · ' + S.ds.length + '/' + MAX + '</p><div class="ssb-ds">' +
        muc('VNINDEX', 'VN-Index', m === 'VNINDEX' ? 'Đang xem chính chỉ số này, sang mã khác sẽ hiện' : 'Chỉ số chung của thị trường') +
        (n ? muc('NGANH', 'Ngành ' + n[1], 'Chỉ số ngành của ' + m + ', 300 phiên gần nhất') : S.ds.indexOf('NGANH') >= 0 ? muc('NGANH', 'Chỉ số ngành', m + ' không có chỉ số ngành, sang mã khác sẽ hiện') : '') +
        S.ds.filter(function (k) { return k !== 'VNINDEX' && k !== 'NGANH'; }).map(function (k) { return muc(k, k, k === m ? 'Đang xem chính mã này, sang mã khác sẽ hiện' : ''); }).join('') + '</div>' +
        '<form class="ssb-f"><input name="ma" list="ssb-goi-y" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Thêm mã, ví dụ ' + (m === 'FPT' ? 'HPG' : 'FPT') + '" aria-label="Mã cần so sánh"' + (day ? ' disabled' : '') + '><button type="submit"' + (day ? ' disabled' : '') + '>Thêm</button></form>' +
        '<datalist id="ssb-goi-y">' + Object.keys(P).filter(function (k) { return k !== m && k !== 'VNINDEX'; }).sort().map(function (k) { return '<option value="' + k + '">'; }).join('') + '</datalist>' +
        '<p class="ssb-gc">Khi so sánh, số trên trục giá là % thay đổi tính từ nến đầu vùng đang xem; nhãn các mức của kịch bản vẫn ghi giá.</p>' +
        '<button type="button" class="ssb-xong">Xong</button>';
    }
    function mo() { taiNganh().then(function () { veBang(); o.bang.hidden = false; o.nut.setAttribute('aria-expanded', 'true'); var x = o.bang.querySelector('button:not(:disabled)'); if (x) x.focus(); }); }
    function dong() { if (o.bang.hidden) return; o.bang.hidden = true; o.nut.setAttribute('aria-expanded', 'false'); }

    o.nut.setAttribute('aria-expanded', 'false');
    o.nut.addEventListener('click', function () { if (o.bang.hidden) mo(); else dong(); });
    o.bang.addEventListener('click', function (ev) {
      if (ev.target.closest('.ssb-xong')) { dong(); o.nut.focus(); return; }
      var n = ev.target.closest('button[data-ss]'); if (!n) return;
      var k = n.getAttribute('data-ss'); if (S.ds.indexOf(k) >= 0) bo(k); else them(k);
      var m = o.bang.querySelector('[data-ss="' + k + '"]'); if (m) m.focus();
    });
    o.bang.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') { ev.stopPropagation(); dong(); o.nut.focus(); } });
    o.bang.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var inp = o.bang.querySelector('input'), k = (inp.value || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (!k) return;
      if (k === 'VNI') k = 'VNINDEX';
      if (k === MA()) { o.bao(k + ' là mã đang xem'); return; }
      if (k !== 'VNINDEX' && !(window.ITCC_PAGES || {})[k]) { o.bao('Mã ' + k + ' chưa có hồ sơ trên web nên chưa so sánh được'); return; }
      if (them(k)) { var o2 = o.bang.querySelector('input'); if (o2 && !o2.disabled) o2.focus(); }
    });
    o.ct.addEventListener('click', function (ev) { var n = ev.target.closest('[data-ss-bo]'); if (n) bo(n.getAttribute('data-ss-bo')); });
    chart.timeScale().subscribeVisibleLogicalRangeChange(function () {   // kéo, thu phóng: mốc 0% theo nến đầu vùng mới
      if (!S.goc || i0() === S.i0) return;
      cancelAnimationFrame(S.hen); S.hen = requestAnimationFrame(ve);
    });
    doc();
    return { cap: cap, chu: chu, mo: mo, dong: dong, dang: function () { return !!S.goc; } };
  };
  window.ITCC_SS_BD.nganh = function () { return taiNganh().then(function () { return NG; }); };   // { mã: [mã chỉ số ngành, tên ngành] }, Đọc vùng giá trang Tín hiệu dùng chung
})();
