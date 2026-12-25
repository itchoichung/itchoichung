/* Đọc vùng giá (trang mã, trang Tín hiệu): chọn một khoảng thời gian trên biểu đồ, bảng dưới biểu đồ cho biết giá đổi bao nhiêu, so với VN-Index và ngành,
   khối lượng, số phiên tăng giảm, sự kiện và tin của mã trong khoảng đó. Chỉ gom số liệu sẵn có trên web, không gọi dịch vụ nào khác.
   build/bieu_do_ve.js (kho công cụ) nạp file này khi người xem bấm nút "Đọc vùng" và gọi ITCC_DOC_VUNG.bat(ITCC_BD.doc, nút, khung bảng).
   Trang Tín hiệu (assets/kich-ban.js) gọi cùng hàm với một bộ B của riêng nó (B.ma, B.nganh đổi theo mã đang xem), tự gọi ITCC_DOC_VUNG.ve() khi biểu đồ
   vẽ lại và ITCC_DOC_VUNG.tat() khi đổi mã.
   Đổi file này thì đổi doc-vung.js?v= trong build/bieu_do_ve.js (rồi dựng lại) và trong assets/kich-ban.js. */
(function () {
  'use strict';
  if (window.ITCC_DOC_VUNG) return;
  var B, nut, bang, lop, dai, nhac, chon = null, mot = null, keo = null, dangChon = false, duLieu = null, daGan = false;

  var CSS = '.dv-lop{position:absolute;left:0;top:0;z-index:6;cursor:col-resize;touch-action:none}' +
    '.dv-lop[hidden],.dv-dai[hidden],.dv-nhac[hidden],.dv-bang[hidden]{display:none!important}' +
    '.dv-dai{position:absolute;top:0;z-index:2;pointer-events:none;box-sizing:border-box;background:color-mix(in srgb,var(--duong,#0B5FA5) 13%,transparent);' +
    'border-left:1px solid var(--duong,#0B5FA5);border-right:1px solid var(--duong,#0B5FA5)}' +
    '.dv-nhac{position:absolute;z-index:7;left:50%;bottom:38px;transform:translateX(-50%);max-width:calc(100% - 16px);box-sizing:border-box;padding:6px 12px;' +
    'font-size:var(--co-13,13px);text-align:center;border:1px solid var(--vien,#E5E5E5);border-radius:10px;background:var(--trang,#FFFFFF);color:var(--chu,#111111);' +
    'box-shadow:0 6px 20px rgba(0,0,0,.18);pointer-events:none}' +
    '.dv-bang{display:flex;flex-direction:column;gap:10px;padding:12px;border:1px solid var(--vien,#E5E5E5);border-radius:12px;background:var(--trang,#FFFFFF);color:var(--chu,#111111)}' +
    '.dv-dau{display:flex;align-items:center;gap:8px;flex-wrap:wrap}' +
    '.dv-dau h3{margin:0;flex:1 1 200px;font-size:var(--co-15,15px);font-weight:600;line-height:1.4}' +
    '.dv-dau h3 span{font-weight:400;color:var(--chu-phu,#555555)}' +
    '.dv-dau button{font:600 12px var(--phong);min-height:32px;padding:0 10px;border:1px solid var(--vien,#E5E5E5);border-radius:6px;background:none;color:var(--chu,#111111);cursor:pointer}' +
    '.dv-dau button:hover{background:var(--vien,#E5E5E5)}' +
    '.dv-luoi{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin:0;padding:0;list-style:none}' +
    '.dv-luoi li{display:flex;flex-direction:column;gap:2px;padding:8px 10px;border-radius:8px;background:var(--nen-2,#F7F7F7);min-width:0}' +
    '.dv-luoi small{font-size:var(--co-12,12px);color:var(--chu-mo,#666666)}' +
    '.dv-luoi b{font-size:var(--co-15,15px);font-weight:600;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}' +
    '.dv-luoi span{font-size:var(--co-12,12px);color:var(--chu-phu,#555555);line-height:1.4;font-variant-numeric:tabular-nums}' +
    '.dv-tang{color:var(--xanh-dam,#08602A)}.dv-giam{color:var(--do-dam,#A50F15)}' +
    '.dv-tieu{margin:4px 0 0;font-size:var(--co-13,13px);font-weight:600}' +
    '.dv-sk{margin:0;padding:0;list-style:none;display:flex;flex-direction:column}' +
    '.dv-sk li{display:grid;grid-template-columns:78px minmax(0,1fr);gap:2px 10px;padding:6px 0;border-top:1px solid var(--vien-nhat,#EEEEEE);font-size:var(--co-13,13px);line-height:1.45}' +
    '.dv-sk time{color:var(--chu-mo,#666666);font-variant-numeric:tabular-nums}' +
    '.dv-sk i{font-style:normal;font-weight:600;color:var(--chu-phu,#555555)}' +
    '.dv-sk a{color:inherit;text-decoration:underline;text-underline-offset:2px}' +
    '.dv-sk div{overflow-wrap:anywhere}' +
    '.dv-ghi{margin:0;font-size:var(--co-12,12px);color:var(--chu-mo,#666666);line-height:1.5}' +
    '@media (max-width:600px){.dv-luoi{grid-template-columns:1fr 1fr}.dv-dau button{min-height:36px}.dv-nhac{bottom:8px}}';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function so(x, n) { return x.toLocaleString('vi-VN', { minimumFractionDigits: n, maximumFractionDigits: n }); }
  function ngayVN(d) { return d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4); }
  function pt(x) { return (x > 0 ? '+' : x < 0 ? '−' : '') + so(Math.abs(x), 1) + '%'; }
  function lopMau(x) { return x > 0 ? 'dv-tang' : x < 0 ? 'dv-giam' : ''; }
  function gia(v) { return so(v / 1000, 2); }
  function khoiLuong(v) { return v >= 1e6 ? so(v / 1e6, 1) + ' triệu cp' : so(v / 1e3, 0) + ' nghìn cp'; }

  // ---------- chọn vùng trên biểu đồ ----------
  function chiSoX(clientX) {
    var n = B.bars().length, l = B.lX(clientX - B.vung.getBoundingClientRect().left);
    return l === null ? null : Math.max(0, Math.min(n - 1, Math.round(l)));
  }
  function chiSoNgay(t) { var b = B.bars(), i = 0; while (i < b.length - 1 && b[i].time < t) i++; return i; }
  function veDai() {
    if (!B) return;
    var W = Math.max(0, B.rong()), H = Math.max(0, B.day());
    if (lop && !lop.hidden) { lop.style.width = W + 'px'; lop.style.height = H + 'px'; }
    var a = null, b = null;
    if (keo) { a = Math.min(keo.i0, keo.i1); b = Math.max(keo.i0, keo.i1); }
    else if (mot !== null) a = b = chiSoNgay(mot);
    else if (chon) { a = chiSoNgay(chon.tu); b = chiSoNgay(chon.den); }
    if (a === null) { dai.hidden = true; return; }
    var x0 = B.xL(0), x1 = B.xL(1), nua = x0 === null || x1 === null ? 3 : Math.max(1, (x1 - x0) / 2), xa = B.xL(a), xb = B.xL(b);
    if (xa === null || xb === null) { dai.hidden = true; return; }
    var trai = Math.max(0, xa - nua), phai = Math.min(W, xb + nua);
    if (phai <= 0 || trai >= W) { dai.hidden = true; return; }
    dai.hidden = false; dai.style.left = trai + 'px'; dai.style.width = Math.max(2, phai - trai) + 'px'; dai.style.height = H + 'px';
  }
  function datNhac(chu) { nhac.textContent = chu || ''; nhac.hidden = !chu; }
  function vaoChon() {
    chon = null; mot = null; keo = null; dangChon = true; lop.hidden = false; bang.hidden = true;
    datNhac(matchMedia('(max-width:600px)').matches ? 'Kéo ngang, hoặc chạm hai mốc, để chọn khoảng thời gian' : 'Kéo ngang để chọn khoảng thời gian (Esc: thôi)');
    nut.setAttribute('aria-pressed', 'true'); veDai();
  }
  function tat() {
    chon = null; mot = null; keo = null; dangChon = false; lop.hidden = true; bang.hidden = true; datNhac(''); nut.setAttribute('aria-pressed', 'false'); veDai();
  }
  function xong(a, b) {
    var bars = B.bars();
    chon = { tu: bars[Math.min(a, b)].time, den: bars[Math.max(a, b)].time }; mot = null; keo = null; dangChon = false; lop.hidden = true; datNhac(''); veDai();
    bang.hidden = false; bang.innerHTML = '<p class="dv-ghi">Đang tính…</p>';
    taiDuLieu().then(veBang);
  }
  function gan() {
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    lop = document.createElement('div'); lop.className = 'dv-lop'; lop.hidden = true;
    dai = document.createElement('div'); dai.className = 'dv-dai'; dai.hidden = true;
    nhac = document.createElement('div'); nhac.className = 'dv-nhac'; nhac.hidden = true; nhac.setAttribute('role', 'status');
    B.vung.appendChild(dai); B.vung.appendChild(lop); B.vung.appendChild(nhac);
    bang.className = 'dv-bang';
    ['contextmenu', 'touchstart', 'mousedown', 'click', 'dblclick', 'wheel'].forEach(function (t) {
      lop.addEventListener(t, function (ev) { ev.stopPropagation(); if (t === 'contextmenu') ev.preventDefault(); }, { passive: t !== 'contextmenu' });
    });
    lop.addEventListener('pointerdown', function (ev) {
      ev.stopPropagation(); if (ev.button) return;
      var i = chiSoX(ev.clientX); if (i === null) return;
      keo = { i0: mot !== null ? chiSoNgay(mot) : i, i1: i, x: ev.clientX, dong: false, cham: i };
      try { lop.setPointerCapture(ev.pointerId); } catch (e) {}
      veDai();
    });
    lop.addEventListener('pointermove', function (ev) {
      if (!keo) return;
      var i = chiSoX(ev.clientX); if (i === null) return;
      if (Math.abs(ev.clientX - keo.x) > 6) { if (!keo.dong && mot !== null) { mot = null; keo.i0 = keo.cham; } keo.dong = true; }
      keo.i1 = i; veDai();
    });
    lop.addEventListener('pointerup', function (ev) {
      if (!keo) return;
      var k = keo; keo = null;
      if (k.dong) return xong(k.i0, k.i1);
      if (mot === null) { mot = B.bars()[k.cham].time; datNhac('Đã chọn mốc đầu ' + ngayVN(mot) + '. Bấm mốc thứ hai'); veDai(); }
      else xong(chiSoNgay(mot), k.cham);
    });
    lop.addEventListener('pointercancel', function () { keo = null; veDai(); });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && (dangChon || chon)) tat(); });
    var tg = document.getElementById('bd-khung-tg'); if (tg) tg.addEventListener('click', function (ev) { if (ev.target.closest('button') && (dangChon || chon)) tat(); });
    bang.addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-dv]'); if (!b) return;
      if (b.dataset.dv === 'dong') return tat();
      vaoChon();   // biểu đồ nằm phía trên bảng: đưa vào giữa màn hình để chọn tiếp
      try { B.vung.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); } catch (e) {}
    });
    if (window.ITCC_BD) window.ITCC_BD.ve2 = veDai;
  }

  // ---------- số liệu ----------
  function taiDuLieu() {
    return duLieu || (duLieu = Promise.all(['assets/data/nganh.json', 'assets/data/tin-ma.json'].map(function (u) {
      return fetch(u, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    })).then(function (kq) { return { chiSo: (kq[0] && kq[0].series) || {}, tin: (kq[1] && kq[1].ma) || {} }; }));
  }
  function doiChiSo(chuoi, dGoc, dCuoi) { // % đổi của một chỉ số giữa hai ngày; null nếu chuỗi không phủ hết khoảng
    if (!chuoi || !chuoi.length || chuoi[0][0] > dGoc || chuoi[chuoi.length - 1][0] < dGoc) return null;
    var a = null, b = null;
    for (var i = 0; i < chuoi.length; i++) { if (chuoi[i][0] <= dGoc) a = chuoi[i][1]; if (chuoi[i][0] <= dCuoi) b = chuoi[i][1]; else break; }
    return a > 0 && b > 0 ? (b / a - 1) * 100 : null;
  }
  function tinh() {
    var bars = B.bars(), ng = B.ngay(), a = chiSoNgay(chon.tu), b = chiSoNgay(chon.den);
    var dTu = bars[a].time, j1 = 0, j2 = ng.length - 1, j;
    while (j1 < ng.length - 1 && ng[j1].time < dTu) j1++;
    if (b + 1 < bars.length) { var sau = bars[b + 1].time; while (j2 > j1 && ng[j2].time >= sau) j2--; }
    var goc = j1 > 0 ? ng[j1 - 1].close : ng[j1].open, cuoi = ng[j2].close, cao = ng[j1], thap = ng[j1], kl = 0, tang = 0, giam = 0, dung = 0;
    for (j = j1; j <= j2; j++) {
      var x = ng[j], tr = j > 0 ? ng[j - 1].close : x.open;
      if (x.high > cao.high) cao = x; if (x.low < thap.low) thap = x; kl += x.vol || 0;
      if (x.close > tr) tang++; else if (x.close < tr) giam++; else dung++;
    }
    var truoc = ng.slice(Math.max(0, j1 - 20), j1), klTruoc = truoc.length >= 5 ? truoc.reduce(function (s, y) { return s + (y.vol || 0); }, 0) / truoc.length : null;
    return { tu: ng[j1].time, den: ng[j2].time, n: j2 - j1 + 1, goc: goc, cuoi: cuoi, doi: goc > 0 ? (cuoi / goc - 1) * 100 : 0, cao: cao, thap: thap,
      kl: kl / (j2 - j1 + 1), klTruoc: klTruoc, tang: tang, giam: giam, dung: dung, dGoc: j1 > 0 ? ng[j1 - 1].time : ng[j1].time, coTruoc: j1 > 0 };
  }
  function oSoSanh(ten, doiCS, doiMa) {
    if (doiCS === null) return '<li><small>So với ' + esc(ten) + '</small><b>—</b><span>chưa có dữ liệu ' + esc(ten) + ' cho khoảng này</span></li>';
    var lech = doiMa - doiCS;
    return '<li><small>So với ' + esc(ten) + '</small><b class="' + lopMau(Math.abs(lech) < 0.05 ? 0 : lech) + '">' + (Math.abs(lech) < 0.05 ? 'Tương đương' : (lech > 0 ? 'Mạnh hơn ' : 'Yếu hơn ') + so(Math.abs(lech), 1) + ' điểm %') + '</b>' +
      '<span>' + esc(ten) + ' ' + pt(doiCS) + ', ' + esc(B.ma) + ' ' + pt(doiMa) + '</span></li>';
  }
  function suKien(k, tin) {
    var ds = [], G = null, el = document.getElementById('sk-du-lieu');
    try { G = el ? JSON.parse(el.textContent) : null; } catch (e) {}
    ((G && G.muc) || []).forEach(function (x) { if (x.n >= k.tu && x.n <= k.den) ds.push({ n: x.n, g: x.g || (x.l === 'lich' ? 'Lịch' : 'Doanh nghiệp'), t: x.t }); });
    tin.forEach(function (x) { var d = (x.luc || '').slice(0, 10); if (d && d >= k.tu && d <= k.den && /^https?:\/\//.test(x.u || '')) ds.push({ n: d, g: 'Tin', t: x.t, u: x.u, bao: x.bao }); });
    ds.sort(function (p, q) { return p.n < q.n ? -1 : p.n > q.n ? 1 : 0; });
    return ds;
  }
  function veBang(dl) {
    if (!chon) return;
    var k = tinh(), o = [], cs = B.ma === 'VNINDEX', dv = cs ? 'điểm' : 'nghìn đồng';   // VN-Index (vnindex.html): đơn vị điểm, không so với chính nó
    o.push('<li><small>' + (cs ? 'Thay đổi điểm' : 'Thay đổi giá') + '</small><b class="' + lopMau(k.doi) + '">' + pt(k.doi) + '</b><span>' + gia(k.goc) + ' → ' + gia(k.cuoi) + ' ' + dv +
      (k.coTruoc ? '' : ' (tính từ giá mở cửa phiên đầu)') + '</span></li>');
    o.push('<li><small>Cao nhất · Thấp nhất</small><b>' + gia(k.cao.high) + ' · ' + gia(k.thap.low) + '</b><span>' + dv + '; cao nhất ngày ' + ngayVN(k.cao.time) + ', thấp nhất ngày ' + ngayVN(k.thap.time) + '</span></li>');
    if (!cs) o.push(oSoSanh('VN-Index', doiChiSo(dl.chiSo.VNINDEX, k.dGoc, k.den), k.doi));
    if (B.nganh && dl.chiSo[B.nganh]) o.push(oSoSanh('ngành ' + (B.nganhTen || ''), doiChiSo(dl.chiSo[B.nganh], k.dGoc, k.den), k.doi));
    o.push('<li><small>' + (cs ? 'Khối lượng khớp toàn sàn mỗi phiên' : 'Khối lượng trung bình mỗi phiên') + '</small><b>' + khoiLuong(k.kl) + '</b><span>' +
      (k.klTruoc > 0 ? 'bằng ' + so(k.kl / k.klTruoc, 1) + ' lần trung bình 20 phiên trước đó' : 'chưa đủ phiên trước đó để so sánh') + '</span></li>');
    o.push('<li><small>Phiên tăng · giảm</small><b><span class="dv-tang" style="font-size:inherit">' + k.tang + ' tăng</span> · <span class="dv-giam" style="font-size:inherit">' + k.giam + ' giảm</span></b><span>' +
      (k.dung ? k.dung + ' phiên đứng giá; ' : '') + 'so giá đóng cửa với phiên trước</span></li>');
    var sk = suKien(k, dl.tin[B.ma] || []), toiDa = 30;
    bang.innerHTML = '<div class="dv-dau"><h3>' + esc(B.ma) + ' <span>· từ ' + ngayVN(k.tu) + ' đến ' + ngayVN(k.den) + ' · ' + k.n + ' phiên</span></h3>' +
      '<button type="button" data-dv="lai">Chọn lại</button><button type="button" data-dv="dong" aria-label="Đóng bảng đọc vùng giá">✕</button></div>' +
      '<ul class="dv-luoi">' + o.join('') + '</ul>' +
      '<p class="dv-tieu">Sự kiện và tin trong khoảng này' + (sk.length ? ' (' + sk.length + ')' : '') + '</p>' +
      (sk.length ? '<ul class="dv-sk">' + sk.slice(0, toiDa).map(function (x) {
        return '<li><time datetime="' + x.n + '">' + ngayVN(x.n) + '</time><div><i>' + esc(x.g) + '</i> · ' +
          (x.u ? '<a href="' + esc(x.u) + '" target="_blank" rel="noopener nofollow">' + esc(x.t) + '</a>' + (x.bao ? ' <span class="dv-ghi">(' + esc(x.bao) + ')</span>' : '') : esc(x.t)) + '</div></li>';
      }).join('') + '</ul>' + (sk.length > toiDa ? '<p class="dv-ghi">và ' + (sk.length - toiDa) + ' mục khác</p>' : '')
        : '<p class="dv-ghi">Chưa ghi nhận sự kiện hay tin nào của mã trong khoảng này.</p>') +
      '<p class="dv-ghi">Sự kiện lưu khoảng 180 ngày gần nhất, tin là các tin mới nhất của mã. Thống kê từ giá đã điều chỉnh, chỉ để tham khảo, không phải khuyến nghị đầu tư.</p>';
    try { bang.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); } catch (e) {}
  }

  window.ITCC_DOC_VUNG = {
    bat: function (b, n, khung) {
      B = b; nut = n; bang = khung;
      if (!daGan) { gan(); daGan = true; }
      if (dangChon || chon) tat(); else vaoChon();
    },
    ve: function () { if (daGan) veDai(); },
    tat: function () { if (daGan && (dangChon || chon)) tat(); }
  };
})();
