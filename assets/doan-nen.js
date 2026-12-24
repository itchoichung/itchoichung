/* Trò chơi Đoán nến (dac-ta/doan-nen.md). Bản gốc: build/doan_nen.js ở kho công cụ, build.py chép sang assets/doan-nen.js.
   Phần 1 là hàm thuần (tools/kiem-tra/doan_nen.js chạy bằng Node); phần 2 là giao diện. */
(function (goc) {
  'use strict';
  var HIEN = 60, AN = 10, TRUOC = 19, SO_CAU = 10, NGUONG = 0.02;

  // ---- 1) Chọn câu, chấm điểm. bars: [[ngày, mở, cao, thấp, đóng, khối lượng], …]
  function ngaySo(s) { return Date.parse(s + 'T00:00:00Z') / 864e5; }
  // phienXau[i] = true: đoạn chứa phiên i không đọc được (đứng giá 5 phiên, không khối lượng, nghỉ > 12 ngày, nhảy giá > 16%)
  function phienXau(bars) {
    var lap = 0;
    return bars.map(function (b, i) {
      if (!(b[1] > 0 && b[2] > 0 && b[3] > 0 && b[4] > 0 && b[5] > 0)) return true;
      if (!i) return false;
      var t = bars[i - 1];
      lap = b[4] === t[4] ? lap + 1 : 0;
      return lap >= 4 || Math.abs(b[4] / t[4] - 1) > 0.16 || ngaySo(b[0]) - ngaySo(t[0]) > 12;
    });
  }
  function thayDoi(bars, dau) { return bars[dau + HIEN + AN - 1][4] / bars[dau + HIEN - 1][4] - 1; }
  // Mọi vị trí phiên đầu dùng được, theo hướng đáp án (1 tăng, -1 giảm)
  function viTri(bars, huong) {
    var xau = phienXau(bars), cuoiXau = -1, ds = [];
    for (var i = 0; i < bars.length; i++) {
      if (xau[i]) cuoiXau = i;
      var dau = i - HIEN - AN + 1;
      if (dau < TRUOC || cuoiXau >= dau - TRUOC) continue;
      if (thayDoi(bars, dau) * huong >= NGUONG) ds.push(dau);
    }
    return ds;
  }
  function taoCau(ma, bars, huong, rnd) {
    var ds = viTri(bars, huong);
    if (!ds.length) return null;
    var dau = ds[Math.floor(rnd() * ds.length)], k = 100 / bars[dau][4], tong = 0, nen = [];
    for (var j = dau - TRUOC; j < dau; j++) tong += bars[j][4];
    for (var i = dau; i < dau + HIEN + AN; i++) {
      tong += bars[i][4]; if (i > dau) tong -= bars[i - TRUOC - 1][4];
      var b = bars[i];
      nen.push({ mo: b[1] * k, cao: b[2] * k, thap: b[3] * k, dong: b[4] * k, kl: b[5], giam: b[4] < bars[i - 1][4], ma20: tong / (TRUOC + 1) * k });
    }
    return { ma: ma, nen: nen, huong: huong, doi: thayDoi(bars, dau), tu: bars[dau + HIEN][0], den: bars[dau + HIEN + AN - 1][0] };
  }
  function chuoiDai(ds) { var m = 0, n = 0; ds.forEach(function (x) { n = x ? n + 1 : 0; if (n > m) m = n; }); return m; }
  // Xác suất tung đồng xu n lần đúng từ k lần trở lên
  function xsDongXu(k, n) {
    var t = 0, c = 1;
    for (var i = 0; i <= n; i++) { if (i >= k) t += c; c = c * (n - i) / (i + 1); }
    return t / Math.pow(2, n);
  }
  function congVan(cu, ds) {
    cu = cu && typeof cu === 'object' ? cu : {};
    var so = function (x) { return x > 0 && isFinite(x) ? +x : 0; }, dung = ds.filter(Boolean).length;
    return { van: so(cu.van) + 1, cao: Math.max(so(cu.cao), dung), chuoi: Math.max(so(cu.chuoi), chuoiDai(ds)), dung: so(cu.dung) + dung, cau: so(cu.cau) + ds.length };
  }
  var LOI = { HIEN: HIEN, AN: AN, TRUOC: TRUOC, SO_CAU: SO_CAU, NGUONG: NGUONG, phienXau: phienXau, viTri: viTri, taoCau: taoCau, chuoiDai: chuoiDai, xsDongXu: xsDongXu, congVan: congVan };
  if (typeof module !== 'undefined' && module.exports) { module.exports = LOI; return; }

  // ---- 2) Giao diện
  var $ = function (id) { return document.getElementById(id); }, KHOA = 'itcc_doan_nen';
  if (!$('dn-choi')) return;
  var dsMa = null, van = null, cau = null, trangThai = 'tai', chart, sNen, sKl, sMa, vachGia, hen = 0;
  var pt = function (x) { return (x > 0 ? '+' : x < 0 ? '−' : '') + (Math.abs(x) * 100).toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%'; };
  var ngay = function (s) { return s.split('-').reverse().join('/'); };
  var chuHuong = function (h) { return h > 0 ? 'Tăng' : 'Giảm'; };
  function docKL() { try { return JSON.parse(localStorage.getItem(KHOA)); } catch (e) { return null; } }
  function hienKL() {
    var k = docKL(); if (!k || !(k.van > 0) || !(k.cau > 0)) return;
    $('dn-ky-luc').textContent = 'Trên máy này: ' + k.van + ' ván · cao nhất ' + k.cao + '/' + SO_CAU + ' · chuỗi đúng dài nhất ' + k.chuoi + ' câu · tỷ lệ đúng ' + Math.round(k.dung / k.cau * 100) + '%';
  }
  function tai(url, kieu) { return fetch(url).then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r[kieu](); }); }
  function layMa() { return dsMa ? Promise.resolve(dsMa) : tai('assets/data/symbols.txt', 'text').then(function (t) { return (dsMa = t.split(/\s+/).filter(Boolean)); }); }
  // Rút hướng trước, rồi tìm mã chưa dùng trong ván có đoạn khớp; mã không hợp hoặc lỗi tải thì thử mã khác
  function layCau(v) {
    var huong = Math.random() < 0.5 ? 1 : -1, lan = 0;
    function thu() {
      if (++lan > 12) throw new Error('Không lấy được câu hỏi');
      var con = dsMa.filter(function (m) { return !v.daDung[m]; }), ma = con[Math.floor(Math.random() * con.length)];
      if (!ma) throw new Error('Hết mã');
      v.daDung[ma] = 1;
      return tai('assets/data/' + ma.toLowerCase() + '.json', 'json').then(function (d) { return taoCau(ma, d.bars || [], huong, Math.random); }, function () { return null; })
        .then(function (c) { return c || thu(); });
    }
    return layMa().then(thu);
  }
  function mau(ten) { return getComputedStyle(document.documentElement).getPropertyValue('--' + ten).trim(); }
  function veDen(n) { // vẽ n phiên đầu của câu
    var x = mau('xanh'), d = mau('do');
    var ds = cau.nen.slice(0, n), t = function (i) { return (i + 1) * 86400; };
    sNen.applyOptions({ upColor: x, downColor: d, wickUpColor: x, wickDownColor: d }); sMa.applyOptions({ color: mau('chu-mo-4') }); if (vachGia) vachGia.applyOptions({ color: mau('chu-phu') });
    sNen.setData(ds.map(function (b, i) { return { time: t(i), open: b.mo, high: b.cao, low: b.thap, close: b.dong }; }));
    sKl.setData(ds.map(function (b, i) { return { time: t(i), value: b.kl, color: (b.giam ? d : x) + '66' }; }));
    sMa.setData(ds.map(function (b, i) { return { time: t(i), value: b.ma20 }; }));
    chart.timeScale().setVisibleLogicalRange({ from: -0.5, to: HIEN + AN - 0.5 });
  }
  var daVe = 0;   // số phiên đang hiện, để vẽ lại khi đổi sáng/tối
  function taoBieuDo() {
    var L = window.LightweightCharts;
    chart = L.createChart($('dn-bd'), {
      autoSize: true, handleScroll: false, handleScale: false,
      layout: { attributionLogo: false, fontFamily: getComputedStyle(document.body).fontFamily, fontSize: 12 },
      rightPriceScale: { scaleMargins: { top: 0.06, bottom: 0.24 } },
      timeScale: { visible: false }, crosshair: { mode: 0, vertLine: { labelVisible: false } },
      localization: { locale: 'vi-VN', priceFormatter: function (p) { return p.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); } }
    });
    sKl = chart.addSeries(L.HistogramSeries, { priceScaleId: 'kl', priceFormat: { type: 'volume' }, lastValueVisible: false, priceLineVisible: false });
    chart.priceScale('kl').applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
    sMa = chart.addSeries(L.LineSeries, { lineWidth: 2, lastValueVisible: false, priceLineVisible: false, crosshairMarkerVisible: false });
    sNen = chart.addSeries(L.CandlestickSeries, { borderVisible: false, lastValueVisible: false, priceLineVisible: false });
    if (window.itccBD) itccBD(chart, function () { if (cau && daVe) veDen(daVe); });
    // đổi cỡ khung (xoay điện thoại): giữ đủ 70 phiên trong khung
    if (window.ResizeObserver) new ResizeObserver(function () { requestAnimationFrame(function () { chart.timeScale().setVisibleLogicalRange({ from: -0.5, to: HIEN + AN - 0.5 }); }); }).observe($('dn-bd'));
  }
  function ve(n) { daVe = n; veDen(n); }
  function hienDau() {
    var i = van.kq.length, dung = van.kq.filter(function (x) { return x.dung; }).length;
    $('dn-so').textContent = 'Câu ' + Math.min(trangThai === 'xong' ? i : i + 1, SO_CAU) + '/' + SO_CAU;
    $('dn-diem').textContent = 'Đúng ' + dung;
    var h = ''; for (var k = 0; k < SO_CAU; k++) h += '<li class="' + (k < i ? (van.kq[k].dung ? 'dung' : 'sai') : k === i && trangThai !== 'xong' ? 'nay' : '') + '"></li>';
    $('dn-cham').innerHTML = h;
  }
  function khoaNut(k) { $('dn-giam').disabled = $('dn-tang').disabled = k; }
  function vanMoi() {
    van = { daDung: {}, kq: [], sau: null };
    $('dn-cuoi').hidden = true; $('dn-choi').hidden = false;
    cauMoi();
  }
  function cauMoi(tieuDiem) {
    var v = van, hua = v.sau || layCau(v); v.sau = null;
    trangThai = 'tai'; khoaNut(true); $('dn-kq').hidden = true; $('dn-hoi-khoi').hidden = false; hienDau();
    var cho = $('dn-cho'), treo = setTimeout(function () { cho.textContent = 'Đang lấy biểu đồ…'; cho.hidden = false; }, 150);
    hua.then(function (c) {
      clearTimeout(treo); if (v !== van) return;
      if (!chart) taoBieuDo();
      cau = c;
      if (vachGia) sNen.removePriceLine(vachGia);
      vachGia = sNen.createPriceLine({ price: c.nen[HIEN - 1].dong, lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: '' });
      ve(HIEN); cho.hidden = true; trangThai = 'cho'; khoaNut(false);
      if (tieuDiem) $('dn-hoi').focus({ preventScroll: true });
      if (v.kq.length + 1 < SO_CAU) { v.sau = layCau(v); v.sau.catch(function () { v.sau = null; }); }   // tải trước câu sau
    }).catch(function (e) {
      clearTimeout(treo); if (v !== van) return;
      console.warn('Đoán nến:', e); trangThai = 'loi'; cho.hidden = false;
      cho.innerHTML = '<div><p>Chưa lấy được biểu đồ. Kiểm tra mạng rồi thử lại.</p><p style="margin-top:10px"><button type="button" class="dn-phu">Thử lại</button></p></div>';
      cho.querySelector('button').onclick = function () { v.daDung = {}; v.kq.forEach(function (x) { v.daDung[x.ma] = 1; }); cauMoi(true); };
    });
  }
  function traLoi(h) {
    if (trangThai !== 'cho') return;
    trangThai = 've'; khoaNut(true);
    var n = HIEN, nhanh = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    (function buoc() {
      n = nhanh ? HIEN + AN : n + 1; ve(n);
      if (n < HIEN + AN) hen = setTimeout(buoc, 110); else hen = setTimeout(function () { dapAn(h); }, nhanh ? 0 : 200);
    })();
  }
  function dapAn(h) {
    var c = cau, dung = h === c.huong;
    van.kq.push({ ma: c.ma, tu: c.tu, den: c.den, doi: c.doi, chon: h, dung: dung });
    trangThai = 'xong'; hienDau();
    $('dn-dap').innerHTML = '<p><b class="' + (dung ? 't-dung">Đúng' : 't-sai">Chưa đúng') + '</b> · <b>' + c.ma + '</b> ' + (c.huong > 0 ? 'tăng' : 'giảm') + ' <span class="' + (c.huong > 0 ? 't-tang' : 't-giam') + '">' + pt(c.doi).slice(1) + '</span> sau 10 phiên</p>' +
      '<p>Bạn đoán ' + chuHuong(h).toLowerCase() + '. 10 phiên vừa hiện: ' + ngay(c.tu) + ' đến ' + ngay(c.den) + '.</p>';
    $('dn-tiep').textContent = van.kq.length < SO_CAU ? 'Câu tiếp' : 'Xem kết quả';
    $('dn-hoi-khoi').hidden = true; $('dn-kq').hidden = false; $('dn-tiep').focus({ preventScroll: true });
    if (van.kq.length === SO_CAU) { // ghi kỷ lục ngay khi trả lời xong câu cuối
      van.cu = docKL();
      try { localStorage.setItem(KHOA, JSON.stringify(congVan(van.cu, van.kq.map(function (x) { return x.dung; })))); } catch (e) { /* trình duyệt chặn lưu: vẫn chơi được */ }
      hienKL();
    }
  }
  function ketThuc() {
    trangThai = 'het';
    var ds = van.kq.map(function (x) { return x.dung; }), d = ds.filter(Boolean).length, chuoi = chuoiDai(ds);
    var xs = (xsDongXu(d, SO_CAU) * 100).toLocaleString('vi-VN', { maximumFractionDigits: d > 7 ? 1 : 0 });
    var kyLuc = van.cu && van.cu.van > 0 && d > van.cu.cao ? ' Kỷ lục mới trên máy này.' : '';
    $('dn-cuoi').innerHTML = '<h2 tabindex="-1">Bạn đúng ' + d + '/' + SO_CAU + ' câu</h2>' +
      '<p>Chuỗi đúng dài nhất: ' + chuoi + ' câu.' + kyLuc + '</p>' +
      '<p>Tung đồng xu trung bình đúng 5/10. ' + (d ? 'Chỉ nhờ may, cứ 100 ván đồng xu thì khoảng ' + xs + ' ván đạt từ ' + d + ' câu đúng trở lên.' : 'Sai cả 10 câu cũng hiếm như đúng cả 10: khoảng 0,1 trong 100 ván đồng xu.') + '</p>' +
      '<div class="dn-hang"><button type="button" class="dn-tiep" id="dn-lai">Chơi lại</button><button type="button" class="dn-phu" id="dn-chep">Chép kết quả</button></div>' +
      '<table class="dn-bang"><thead><tr><th>Mã</th><th>10 phiên bị giấu</th><th class="so">Thay đổi</th><th class="so">Bạn đoán</th></tr></thead><tbody>' +
      van.kq.map(function (x) {
        return '<tr><td><a href="' + ((window.ITCC_PAGES || {})[x.ma] || x.ma.toLowerCase() + '.html') + '">' + x.ma + '</a></td><td>' + ngay(x.tu) + ' đến ' + ngay(x.den) + '</td><td class="so ' + (x.doi > 0 ? 't-tang' : 't-giam') + '">' + pt(x.doi) + '</td><td class="so">' + chuHuong(x.chon) + ', <span class="' + (x.dung ? 't-dung">đúng' : 't-sai">sai') + '</span></td></tr>';
      }).join('') + '</tbody></table>';
    $('dn-choi').hidden = true; $('dn-cuoi').hidden = false;
    $('dn-lai').onclick = function () { vanMoi(); $('dn-choi').scrollIntoView({ block: 'nearest' }); };
    $('dn-chep').onclick = function () {
      var b = this, chu = 'Đoán nến: đúng ' + d + '/' + SO_CAU + ', chuỗi dài nhất ' + chuoi + ' ' + ds.map(function (x) { return x ? '●' : '○'; }).join('') + ' ' + location.href.split(/[?#]/)[0];
      var xong = function (t) { b.textContent = t; setTimeout(function () { b.textContent = 'Chép kết quả'; }, 2000); };
      if (!navigator.clipboard) return xong('Trình duyệt không cho chép');
      navigator.clipboard.writeText(chu).then(function () { xong('Đã chép'); }, function () { xong('Trình duyệt không cho chép'); });
    };
    var h2 = $('dn-cuoi').querySelector('h2'); h2.focus({ preventScroll: true }); h2.scrollIntoView({ block: 'nearest' });
  }
  $('dn-giam').onclick = function () { traLoi(-1); };
  $('dn-tang').onclick = function () { traLoi(1); };
  $('dn-tiep').onclick = function () { if (trangThai !== 'xong') return; if (van.kq.length < SO_CAU) cauMoi(true); else ketThuc(); };
  document.addEventListener('keydown', function (e) {
    if (trangThai !== 'cho' || e.repeat || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey) return;
    var t = e.target; if (t !== document.body && t.closest && !t.closest('main.dn')) return;   // đang ở ô tìm mã, menu, thanh bên
    var k = e.key.toLowerCase(), h = k === 'arrowright' || k === 't' ? 1 : k === 'arrowleft' || k === 'g' ? -1 : 0;
    if (h) { e.preventDefault(); traLoi(h); }
  });
  hienKL(); vanMoi();
})(this);
