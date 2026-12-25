/* itchoichung — Cảnh báo giá đặt trên biểu đồ (dac-ta/canh-bao-gia.md ở kho công cụ, Hưng giao tự quyết 25/12/2026). CHỈ ADMIN.
   Chuột phải (điện thoại: nhấn giữ) lên biểu đồ giá → đặt một mức; máy nhà kiểm mỗi 5 phút trong phiên và nhắn Telegram một lần.
   Một kiểu cảnh báo chung: mức dưới giá hiện tại thì báo khi giá cắt xuống, mức trên thì báo khi giá vượt lên.
   Bảng Supabase canh_bao_gia (RLS: chỉ admin, chỉ dòng của mình). Mức lưu bằng nghìn đồng; biểu đồ hai trang vẽ bằng đồng.
   Dùng chung cho trang mã (assets/bieu-do-ve.js nạp file này khi biết là admin) và trang Tín hiệu (assets/ve-lop.js gọi):
     var cb = ITCC_CANH_BAO.gan({ chart, nen, vung, ma, bars, ban })   — vung: phần tử chứa biểu đồ (position:relative),
        bars(): mảng nến hiện tại (giá đồng), ban(): true khi trang đang vẽ hình dở (khi đó không mở menu).
     cb.doiMa(ma) khi đổi mã.   ITCC_CANH_BAO.bang(el, moMa): bảng mọi cảnh báo (tab "Cảnh báo giá" trang Tín hiệu).
   Chỉ số (CHI_SO, hiện chỉ VNINDEX; dac-ta/vnindex-trong-bieu-do.md đợt 2): mức lưu bằng ĐIỂM trong cùng cột muc (không đổi bảng); biểu đồ vẽ điểm nhân 1.000
   nên mọi phép đổi muc × 1000 giữ nguyên. Khác với mã: bước 0,01 điểm, chữ ghi "điểm" / "chỉ số", không có cảnh báo theo phương pháp.
   Mỗi lần danh sách đổi phát sự kiện 'itcc-canh-bao' trên document (thanh bên Watchlist vẽ lại chuông). */
(function () {
  'use strict';
  if (window.ITCC_CANH_BAO) return;
  var URL_SB = 'https://jbsvjwcjbeoeqzdzrlbt.supabase.co';
  var KEY = 'sb_publishable_lWtx4QgQ4d80zVLt2K7XsA_-nDLBUzc'; // khóa công khai (giống auth.js); dữ liệu được bảo vệ bằng RLS
  var TOI_DA = 5;
  var CHUONG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/></svg>';
  var CSS = '.cbg-nhan{position:absolute;z-index:6;left:6px;display:flex;align-items:center;gap:4px;max-width:calc(100% - 84px);box-sizing:border-box;height:22px;padding:0 7px 0 5px;font:inherit;font-size:12px;font-weight:600;line-height:1;white-space:nowrap;' +
    'border:1px solid var(--cbg-mau,#B45309);border-radius:6px;background:var(--trang,#FFFFFF);color:var(--chu,#111111);cursor:ns-resize;touch-action:none;font-variant-numeric:tabular-nums;-webkit-user-select:none;user-select:none}' +
    '.cbg-nhan svg{flex:none;color:var(--cbg-mau,#B45309)}.cbg-nhan span{overflow:hidden;text-overflow:ellipsis}.cbg-nhan small{font-size:12px;font-weight:400;color:var(--chu-mo,#666666);overflow:hidden;text-overflow:ellipsis}' +
    '.cbg-nhan.xong{border-color:var(--xam,#D4D4D4);color:var(--chu-mo,#666666);cursor:pointer}.cbg-nhan.xong svg{color:var(--chu-mo,#666666)}.cbg-nhan.pp{cursor:pointer}' +
    '.cbg-nhan:focus-visible,.cbg-menu button:focus-visible,.cbg-menu input:focus-visible{outline:2px solid var(--chu,#111111);outline-offset:1px}' +
    '.cbg-menu{position:fixed;z-index:1200;width:264px;max-width:calc(100vw - 16px);box-sizing:border-box;padding:6px;font-size:13px;line-height:1.4;border:1px solid var(--vien,#E5E5E5);border-radius:10px;background:var(--trang,#FFFFFF);color:var(--chu,#111111);box-shadow:0 8px 28px rgba(0,0,0,.22)}' +
    '.cbg-menu[hidden]{display:none}.cbg-menu h3{margin:2px 6px 6px;font-size:12px;font-weight:600;color:var(--chu-mo,#666666)}' +
    '.cbg-menu .mn{display:block;width:100%;box-sizing:border-box;padding:8px 8px;border:0;border-radius:6px;background:none;font:inherit;font-size:13px;font-weight:600;text-align:left;color:var(--chu,#111111);cursor:pointer}' +
    '.cbg-menu .mn small{display:block;font-size:12px;font-weight:400;color:var(--chu-mo,#666666)}.cbg-menu .mn:hover{background:var(--nen-2,#F7F7F7)}.cbg-menu .mn.do{color:var(--do,#D71920)}' +
    '.cbg-menu p{margin:4px 8px 6px;font-size:12px;color:var(--chu-mo,#666666)}.cbg-menu p.loi{color:var(--do,#D71920)}' +
    '.cbg-menu form{display:flex;flex-direction:column;gap:6px;padding:4px 6px 6px}.cbg-menu label{display:flex;flex-direction:column;gap:2px;font-size:12px;color:var(--chu-mo,#666666)}' +
    '.cbg-menu input{font:inherit;font-size:13px;height:32px;box-sizing:border-box;padding:4px 8px;border:1px solid var(--vien-dam,#E0E0E0);border-radius:6px;background:var(--trang,#FFFFFF);color:var(--chu,#111111)}' +
    '.cbg-menu .hang{display:flex;gap:6px;flex-wrap:wrap}.cbg-menu .nut{flex:1 1 auto;height:32px;padding:0 10px;border:1px solid var(--vien-dam,#E0E0E0);border-radius:6px;background:none;font:inherit;font-size:13px;font-weight:600;color:var(--chu,#111111);cursor:pointer;white-space:nowrap}' +
    '.cbg-menu .nut.chinh{background:var(--chu,#111111);border-color:var(--chu,#111111);color:var(--trang,#FFFFFF)}.cbg-menu .nut.do{color:var(--do,#D71920)}' +
    '.cbg-bao{position:absolute;z-index:9;left:50%;top:8px;transform:translateX(-50%);width:max-content;max-width:calc(100% - 16px);box-sizing:border-box;padding:6px 10px;font-size:12px;border:1px solid var(--vien,#E5E5E5);border-radius:8px;background:var(--trang,#FFFFFF);color:var(--chu,#111111);box-shadow:0 4px 14px rgba(0,0,0,.16)}' +
    '.cbg-bao.loi{color:var(--do,#D71920)}' +
    '.cbg-bang{width:100%;border-collapse:collapse;font-size:13px;font-variant-numeric:tabular-nums}.cbg-bang th,.cbg-bang td{padding:8px 10px;text-align:left;border-bottom:1px solid var(--vien,#E5E5E5);white-space:nowrap}' +
    '.cbg-bang th{font-size:12px;font-weight:600;color:var(--chu-mo,#666666)}.cbg-bang td.so,.cbg-bang th.so{text-align:right}.cbg-bang td.gc{white-space:normal;min-width:90px}' +
    '.cbg-bang tr.xong td{color:var(--chu-mo,#666666)}.cbg-bang .ma{font:inherit;font-weight:700;padding:0;border:0;background:none;color:var(--chu,#111111);cursor:pointer;text-decoration:underline;text-underline-offset:2px}' +
    '.cbg-bang .nut{height:28px;padding:0 10px;margin-left:4px;border:1px solid var(--vien-dam,#E0E0E0);border-radius:6px;background:none;font:inherit;font-size:12px;font-weight:600;color:var(--chu,#111111);cursor:pointer}.cbg-bang .nut.do{color:var(--do,#D71920)}' +
    '.cbg-cuon{overflow-x:auto}.cbg-ghi{margin:0 0 12px;font-size:13px;line-height:1.6;color:var(--chu-mo,#666666)}';
  function css() { if (document.getElementById('cbg-css')) return; var st = document.createElement('style'); st.id = 'cbg-css'; st.textContent = CSS; document.head.appendChild(st); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var nf2 = new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), nf1 = new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  function so2(x) { return nf2.format(x); }
  function pct(x) { return (x > 0 ? '+' : x < 0 ? '−' : '') + nf1.format(Math.abs(x)) + '%'; }
  function hai(n) { return ('0' + n).slice(-2); }
  function ngay(iso, gio) { var d = new Date(iso); if (isNaN(d)) return ''; var v = new Date(d.getTime() + 7 * 36e5); return hai(v.getUTCDate()) + '/' + hai(v.getUTCMonth() + 1) + '/' + v.getUTCFullYear() + (gio ? ' ' + hai(v.getUTCHours()) + ':' + hai(v.getUTCMinutes()) : ''); }
  function buoc(d) { return d < 10000 ? 10 : d < 50000 ? 50 : 100; }                       // bước giá theo đồng (HOSE)
  function tron(d) { var b = buoc(d); return Math.round(d / b) * b; }
  var CHI_SO = { VNINDEX: 1 };
  function laCS(ma) { return CHI_SO[ma] === 1; }
  function docSo(s) { s = String(s || '').trim().replace(/\s/g, ''); if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, ''); var x = parseFloat(s.replace(',', '.')); return isFinite(x) ? x : NaN; }
  function chieuChu(c) { return c === 'len' ? 'vượt lên' : 'cắt xuống'; }
  function toi() { return !!(window.itccToi && itccToi()); }
  function mauCho() { return toi() ? '#F5A524' : '#B45309'; }
  function mauXong() { return toi() ? '#77777E' : '#9A9A9A'; }

  function api(path, opt, token) {
    opt = opt || {};
    opt.headers = Object.assign({ apikey: KEY, Authorization: 'Bearer ' + (token || KEY), 'Content-Type': 'application/json' }, opt.headers || {});
    return fetch(URL_SB + path, opt).then(function (r) { return r.text().then(function (t) { if (!r.ok) throw new Error(t || r.status); return t ? JSON.parse(t) : null; }); });
  }
  function phien() { return typeof window.ITCC_PHIEN === 'function' ? window.ITCC_PHIEN().catch(function () { return null; }) : Promise.resolve(null); }
  var QUYEN = null;   // một lần mỗi trang: có phải admin không
  function laAdmin() {
    if (!QUYEN) QUYEN = phien().then(function (p) {
      if (!p) return false;
      return window.ITCC_VAI ? window.ITCC_VAI.then(function (v) { return v === 'admin'; })
        : api('/rest/v1/rpc/la_admin', { method: 'POST', body: '{}' }, p.access_token).then(function (a) { return a === true; }, function () { return false; });
    }).catch(function () { return false; });
    return QUYEN;
  }
  function goi(path, opt) { return phien().then(function (p) { if (!p) throw new Error('HET_PHIEN'); return api(path, opt, p.access_token); }); }
  function phat() { try { document.dispatchEvent(new CustomEvent('itcc-canh-bao')); } catch (e) {} }
  function loiChu(e) {
    var s = String(e && e.message || e);
    return /TOI_DA_5/.test(s) ? 'Mã này đã đủ ' + TOI_DA + ' cảnh báo đang chờ. Xóa bớt rồi đặt lại.' : /TOI_DA_100/.test(s) ? 'Đã đủ 100 cảnh báo đang chờ. Xóa bớt rồi đặt lại.'
      : /canh_bao_gia_mot_pp|23505/.test(s) ? 'Phương pháp này đã có cảnh báo cho mã này.' : /HET_PHIEN/.test(s) ? 'Phiên đăng nhập đã hết. Đăng nhập lại rồi thử.' : 'Chưa lưu được (mất kết nối?). Thử lại.';
  }
  var COT = 'id,ma,muc,chieu,ghi_chu,nguon,pp,tao_luc,bao_luc,gia_bao,trang_thai';
  function them(d) { return goi('/rest/v1/canh_bao_gia?select=' + COT, { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(d) }).then(function (r) { phat(); return r && r[0]; }); }
  function sua(id, d) { return goi('/rest/v1/canh_bao_gia?id=eq.' + id + '&select=' + COT, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(d) }).then(function (r) { phat(); return r && r[0]; }); }
  function xoa(id) { return goi('/rest/v1/canh_bao_gia?id=eq.' + id, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }).then(phat); }

  // ---------- menu nổi dùng chung (một cái cho cả trang) ----------
  var menu = null;
  function dongMenu() { if (menu) { menu.hidden = true; menu.innerHTML = ''; } }
  function moMenu(x, y, html) {
    css();
    if (!menu) {
      menu = document.createElement('div'); menu.className = 'cbg-menu'; menu.setAttribute('role', 'dialog'); menu.setAttribute('aria-label', 'Cảnh báo giá'); document.body.appendChild(menu);
      ['pointerdown', 'mousedown', 'touchstart', 'contextmenu'].forEach(function (t) { menu.addEventListener(t, function (ev) { ev.stopPropagation(); }); });
      document.addEventListener('pointerdown', function (ev) { if (menu && !menu.hidden && !menu.contains(ev.target)) dongMenu(); }, true);
      document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && menu && !menu.hidden) { ev.stopPropagation(); dongMenu(); } }, true);
      window.addEventListener('scroll', function () { if (menu && !menu.hidden && !menu.querySelector('input') && Math.abs(window.pageYOffset - menu._cuon) > 60) dongMenu(); }, { passive: true });
      window.addEventListener('resize', dongMenu);
    }
    menu.innerHTML = html; menu.hidden = false; datMenu(x, y);
    return menu;
  }
  function datMenu(x, y) {   // không tràn màn hình
    var r = menu.getBoundingClientRect(), W = document.documentElement.clientWidth, H = window.innerHeight;
    menu.style.left = Math.max(8, Math.min(x, W - r.width - 8)) + 'px';
    menu.style.top = Math.max(8, Math.min(y, H - r.height - 8)) + 'px';
    menu._x = x; menu._y = y; menu._cuon = window.pageYOffset;
  }

  // ---------- lớp cảnh báo trên một biểu đồ ----------
  function gan(o) {
    var chart = o.chart, nen = o.nen, vung = o.vung, bars = o.bars, ban = o.ban || function () { return false; };
    var S = { ma: o.ma, bat: false, ds: [], vt: [], coGia: false, lan: 0, dong: [], keo: null, khoa: '' };
    css();
    function cs() { return laCS(S.ma); }
    function buocM(d) { return cs() ? 10 : buoc(d); }                         // chỉ số: 0,01 điểm
    function tronM(d) { var b = buocM(d); return Math.round(d / b) * b; }
    function chuGia() { return cs() ? 'chỉ số' : 'giá'; }
    function nhanMuc() { return cs() ? 'Mức (điểm)' : 'Mức giá (nghìn đồng)'; }
    function viDu() { return cs() ? 'Mức chưa đúng. Ví dụ: 1.550,00' : 'Mức giá chưa đúng. Ví dụ: 18,30'; }
    function giaHT() { var b = bars(); return b && b.length ? +b[b.length - 1].close : null; }
    function mucDong(c) { if (c.nguon === 'pp' && c.trang_thai === 'cho') { var v = S.vt.filter(function (x) { return x.pp === c.pp; })[0]; if (v) return v.cat; } return c.muc * 1000; }
    function soCho() { return S.ds.filter(function (c) { return c.trang_thai === 'cho'; }).length; }
    function bao(s, loi) {
      var e = vung.querySelector('.cbg-bao'); if (!e) { e = document.createElement('div'); e.className = 'cbg-bao'; e.setAttribute('role', 'status'); vung.appendChild(e); }
      e.textContent = s; e.className = 'cbg-bao' + (loi ? ' loi' : ''); e.hidden = false; clearTimeout(bao.h); bao.h = setTimeout(function () { e.hidden = true; }, loi ? 6000 : 3500);
    }
    function caoNen() { try { var p = chart.panes && chart.panes(); if (p && p.length > 1) return p[0].getHeight(); } catch (e) {} return vung.clientHeight - (chart.timeScale().height ? chart.timeScale().height() : 26); }

    function chuNhan(c, d) {
      var g = giaHT(), cho = c.trang_thai === 'cho';
      var h = CHUONG + '<span>' + (c.nguon === 'pp' ? esc(c.pp) + ' ' : '') + so2(d / 1000) + '</span>';
      if (cho && g) h += '<small>· còn ' + pct((d / g - 1) * 100) + '</small>';
      else if (c.trang_thai === 'da_bao') h += '<small>· đã báo ' + ngay(c.bao_luc, true).replace(/\/\d{4}/, '') + '</small>';
      else if (c.trang_thai === 'dong') h += '<small>· đã đóng vị thế</small>';
      if (c.ghi_chu) h += '<small>· ' + esc(c.ghi_chu) + '</small>';
      return h;
    }
    function moTa(c, d) {
      return 'Cảnh báo ' + (c.nguon === 'pp' ? 'theo cắt lỗ ' + c.pp + ' ' : '') + so2(d / 1000) + ', báo khi ' + chuGia() + ' ' + chieuChu(c.chieu) + (c.trang_thai === 'cho' ? '' : c.trang_thai === 'da_bao' ? ', đã báo' : ', đã đóng vị thế') +
        (c.nguon === 'tay' && c.trang_thai === 'cho' ? '. Kéo để đổi mức, bấm để sửa.' : '. Bấm để sửa.');
    }
    function xoaDong() { S.dong.forEach(function (x) { try { nen.removePriceLine(x.line); } catch (e) {} if (x.el.parentNode) x.el.parentNode.removeChild(x.el); }); S.dong = []; }
    function dung() {   // vẽ lại toàn bộ đường và nhãn theo S.ds
      xoaDong(); if (!S.bat) return;
      S.ds.forEach(function (c) {
        var d = mucDong(c), cho = c.trang_thai === 'cho';
        var line = nen.createPriceLine({ price: d, color: cho ? mauCho() : mauXong(), lineWidth: 1, lineStyle: cho ? 2 : 1, axisLabelVisible: cho, title: '' });
        var el = document.createElement('button'); el.type = 'button'; el.className = 'cbg-nhan' + (cho ? '' : ' xong') + (c.nguon === 'pp' ? ' pp' : '');
        el.style.setProperty('--cbg-mau', mauCho()); el.innerHTML = chuNhan(c, d); el.title = moTa(c, d); el.setAttribute('aria-label', moTa(c, d));
        vung.appendChild(el);
        var x = { c: c, d: d, line: line, el: el }; S.dong.push(x); noi(x);
      });
      S.khoa = ''; dat();
    }
    function dat() {   // đặt nhãn theo tọa độ hiện tại của mức giá
      var H = caoNen();
      S.dong.forEach(function (x) { var y = nen.priceToCoordinate(x.d); if (y === null || y < 4 || y > H - 4) { x.el.style.display = 'none'; return; } x.el.style.display = ''; x.el.style.top = Math.round(y - 11) + 'px'; });
    }
    function theoDoi() {   // thang giá, khung nhìn, giá hiện tại hay chế độ sáng tối đổi thì đặt lại (kéo trục giá không có sự kiện riêng)
      if (S.bat && S.dong.length && !S.keo) {
        var g = giaHT(), k = [nen.priceToCoordinate(S.dong[0].d), nen.priceToCoordinate(S.dong[0].d * 1.1), vung.clientWidth, vung.clientHeight, caoNen(), g, toi()].join('|');
        if (k !== S.khoa) { var cu = S.khoa.split('|'); S.khoa = k; if (cu.length > 1 && (cu[5] !== String(g) || cu[6] !== String(toi()))) { dung(); S.khoa = k; } else dat(); }
      }
      requestAnimationFrame(theoDoi);
    }

    // kéo nhãn để đổi mức; bấm (không kéo) để mở bảng sửa
    function noi(x) {
      var el = x.el;
      ['mousedown', 'touchstart', 'click', 'dblclick', 'contextmenu'].forEach(function (t) { el.addEventListener(t, function (ev) { ev.stopPropagation(); if (t === 'contextmenu') ev.preventDefault(); }); });
      el.addEventListener('pointerdown', function (ev) {
        ev.stopPropagation(); if (ev.button > 0) return;
        var r = vung.getBoundingClientRect();
        S.keo = { x: x, y0: ev.clientY, da: false, duoc: x.c.nguon === 'tay' && x.c.trang_thai === 'cho', top: r.top, d: x.d };
        try { el.setPointerCapture(ev.pointerId); } catch (e) {}
      });
      el.addEventListener('pointermove', function (ev) {
        var k = S.keo; if (!k || k.x !== x || !k.duoc) return;
        if (!k.da && Math.abs(ev.clientY - k.y0) < 4) return;
        k.da = true; dongMenu();
        var p = nen.coordinateToPrice(Math.max(4, Math.min(caoNen() - 4, ev.clientY - k.top))); if (p === null || !(p > 0)) return;
        k.d = Math.max(buocM(p), tronM(p)); x.d = k.d; x.line.applyOptions({ price: k.d });
        var g = giaHT(), c2 = Object.assign({}, x.c, { muc: k.d / 1000, chieu: g && k.d < g ? 'xuong' : 'len' }); el.innerHTML = chuNhan(c2, k.d); dat();
      });
      var tha = function (ev) {
        var k = S.keo; if (!k || k.x !== x) return; S.keo = null;
        try { el.releasePointerCapture(ev.pointerId); } catch (e) {}
        if (!k.da) { if (ev.type === 'pointerup') moSua(x, ev.clientX, ev.clientY); return; }
        var g = giaHT(), muc = k.d / 1000, cu = x.c.muc;
        if (muc === cu) { dung(); return; }
        sua(x.c.id, { muc: muc, chieu: g && k.d < g ? 'xuong' : 'len' }).then(function (r) { if (r) Object.assign(x.c, r); dung(); bao('Đã đổi mức thành ' + so2(muc) + ', báo khi ' + chuGia() + ' ' + chieuChu(x.c.chieu) + '.'); })
          .catch(function (e) { x.c.muc = cu; dung(); bao(loiChu(e), true); });
      };
      el.addEventListener('pointerup', tha); el.addEventListener('pointercancel', tha);
      el.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); var r = el.getBoundingClientRect(); moSua(x, r.left, r.bottom + 4); } });
    }

    function moSua(x, px, py) {
      var c = x.c, tay = c.nguon === 'tay', cho = c.trang_thai === 'cho';
      var h = '<h3>' + esc(S.ma) + ' · cảnh báo ' + (tay ? so2(c.muc) : 'theo cắt lỗ ' + esc(c.pp) + ' ' + so2(x.d / 1000)) + '</h3>';
      if (!cho) h += '<p>' + (c.trang_thai === 'da_bao' ? 'Đã báo lúc ' + ngay(c.bao_luc, true) + (c.gia_bao ? ', ' + chuGia() + ' ' + so2(c.gia_bao) : '') + '.' : 'Vị thế của phương pháp đã đóng, cảnh báo không còn chạy.') + '</p>';
      if (tay) h += '<form><label>' + nhanMuc() + '<input name="muc" inputmode="decimal" autocomplete="off" value="' + so2(c.muc) + '"></label><label>Ghi chú (không bắt buộc)<input name="gc" maxlength="60" autocomplete="off" placeholder="' + (cs() ? 'VD: hỗ trợ, đỉnh cũ' : 'VD: cắt lỗ, chốt 1/3') + '" value="' + esc(c.ghi_chu || '') + '"></label>' +
        '<p class="loi" hidden></p><div class="hang"><button type="submit" class="nut chinh">' + (cho ? 'Lưu' : 'Lưu và đặt lại') + '</button><button type="button" class="nut do" data-xoa>Xóa</button></div></form>';
      else h += '<p>Mức tự đổi theo cắt lỗ của phương pháp ' + esc(c.pp) + ', không sửa tay được.</p><div class="hang" style="padding:0 6px 6px">' + (c.trang_thai === 'da_bao' ? '<button type="button" class="nut chinh" data-lai>Đặt lại</button>' : '') + '<button type="button" class="nut do" data-xoa>Xóa</button></div>';
      var m = moMenu(px, py, h), f = m.querySelector('form'), loi = m.querySelector('p.loi');
      if (f) {
        f.addEventListener('submit', function (ev) {
          ev.preventDefault();
          var muc = docSo(f.muc.value), g = giaHT();
          if (!(muc > 0) || muc >= 100000) { loi.textContent = viDu(); loi.hidden = false; return; }
          muc = tronM(muc * 1000) / 1000;
          var d = { muc: muc, chieu: g && muc * 1000 < g ? 'xuong' : 'len', ghi_chu: f.gc.value.trim() || null };
          if (!cho) { d.trang_thai = 'cho'; d.bao_luc = null; d.gia_bao = null; }
          sua(c.id, d).then(function (r) { if (r) Object.assign(c, r); dongMenu(); dung(); bao('Đã lưu cảnh báo ' + so2(c.muc) + ', báo khi ' + chuGia() + ' ' + chieuChu(c.chieu) + '.'); }).catch(function (e) { loi.textContent = loiChu(e); loi.hidden = false; });
        });
        if (window.innerWidth > 600) setTimeout(function () { try { f.muc.focus(); f.muc.select(); } catch (e) {} }, 0);
      }
      var bx = m.querySelector('[data-xoa]'); if (bx) bx.addEventListener('click', function () {
        xoa(c.id).then(function () { S.ds = S.ds.filter(function (y) { return y !== c; }); dongMenu(); dung(); bao('Đã xóa cảnh báo ' + so2(x.d / 1000) + '.'); }).catch(function (e) { bao(loiChu(e), true); });
      });
      var bl = m.querySelector('[data-lai]'); if (bl) bl.addEventListener('click', function () {
        sua(c.id, { trang_thai: 'cho', bao_luc: null, gia_bao: null }).then(function (r) { if (r) Object.assign(c, r); dongMenu(); dung(); bao('Đã đặt lại cảnh báo.'); }).catch(function (e) { bao(loiChu(e), true); });
      });
    }

    function dat1(d, gc) {   // đặt cảnh báo tay tại mức d (đồng)
      var g = giaHT();
      return them({ ma: S.ma, muc: d / 1000, chieu: g && d < g ? 'xuong' : 'len', ghi_chu: gc || null, nguon: 'tay' }).then(function (r) {
        if (r) { S.ds.push(r); dung(); bao('Đã đặt cảnh báo ' + so2(r.muc) + ': báo Telegram khi ' + chuGia() + ' ' + chieuChu(r.chieu) + '.'); }
      });
    }
    function moDat(px, py, y) {
      if (!S.bat || ban()) return false;
      var p = y == null ? null : nen.coordinateToPrice(y);
      if (y != null && (p === null || !(p > 0) || y > caoNen())) return false;   // ngoài vùng nến (khối chỉ báo phía dưới)
      var d = p === null ? null : Math.max(buocM(p), tronM(p)), g = giaHT(), du = soCho() >= TOI_DA;
      var h = '<h3>' + esc(S.ma) + (cs() ? ' · cảnh báo theo điểm</h3>' : ' · cảnh báo giá</h3>');
      if (!S.coGia) h += '<p>' + (cs() ? 'Chỉ số chưa có số cập nhật trong phiên' : 'Mã này chưa có giá cập nhật trong phiên') + ' nên chưa đặt được cảnh báo.</p>';
      else if (du) h += '<p>Mã này đã đủ ' + TOI_DA + ' cảnh báo đang chờ. Xóa bớt rồi đặt thêm.</p>';
      else {
        if (d) h += '<button type="button" class="mn" data-dat>Đặt cảnh báo tại ' + so2(d / 1000) + '<small>Báo Telegram khi ' + chuGia() + ' ' + chieuChu(g && d < g ? 'xuong' : 'len') + ' mức này</small></button>';
        S.vt.forEach(function (v, i) {
          if (S.ds.some(function (c) { return c.nguon === 'pp' && c.pp === v.pp; })) return;
          h += '<button type="button" class="mn" data-pp="' + i + '">Cảnh báo theo phương pháp (' + esc(v.pp) + ': ' + so2(v.cat / 1000) + ')<small>Tự chạy theo mức cắt lỗ của phương pháp</small></button>';
        });
        h += '<button type="button" class="mn" data-nhap>Nhập mức…</button>';
      }
      var m = moMenu(px, py, h);
      var b = m.querySelector('[data-dat]'); if (b) b.addEventListener('click', function () { dongMenu(); dat1(d).catch(function (e) { bao(loiChu(e), true); }); });
      m.querySelectorAll('[data-pp]').forEach(function (bp) { bp.addEventListener('click', function () {
        var v = S.vt[+bp.getAttribute('data-pp')]; dongMenu();
        them({ ma: S.ma, muc: v.cat / 1000, chieu: 'xuong', nguon: 'pp', pp: v.pp }).then(function (r) { if (r) { S.ds.push(r); dung(); bao('Đã đặt cảnh báo theo cắt lỗ ' + v.pp + ' (' + so2(v.cat / 1000) + ').'); } }).catch(function (e) { bao(loiChu(e), true); });
      }); });
      var bn = m.querySelector('[data-nhap]'); if (bn) bn.addEventListener('click', function () {
        m.innerHTML = '<h3>' + esc(S.ma) + ' · nhập mức cảnh báo</h3><form><label>' + nhanMuc() + '<input name="muc" inputmode="decimal" autocomplete="off" value="' + (d ? so2(d / 1000) : '') + '"></label>' +
          '<label>Ghi chú (không bắt buộc)<input name="gc" maxlength="60" autocomplete="off" placeholder="' + (cs() ? 'VD: hỗ trợ, đỉnh cũ' : 'VD: cắt lỗ, chốt 1/3') + '"></label><p class="loi" hidden></p><div class="hang"><button type="submit" class="nut chinh">Đặt cảnh báo</button></div></form>';
        datMenu(menu._x, menu._y);
        var f = m.querySelector('form'), loi = m.querySelector('p.loi');
        f.addEventListener('submit', function (ev) {
          ev.preventDefault(); var muc = docSo(f.muc.value);
          if (!(muc > 0) || muc >= 100000) { loi.textContent = viDu(); loi.hidden = false; return; }
          dat1(tronM(muc * 1000), f.gc.value.trim()).then(dongMenu).catch(function (e) { loi.textContent = loiChu(e); loi.hidden = false; });
        });
        setTimeout(function () { try { f.muc.focus(); f.muc.select(); } catch (e) {} }, 0);
      });
      return true;
    }
    // chuột phải; điện thoại: nhấn giữ 0,6 giây không di chuyển
    var chamLuc = 0;
    vung.addEventListener('contextmenu', function (ev) {
      if (!S.bat) return;
      var r = vung.getBoundingClientRect();
      if (Date.now() - chamLuc < 1200) { ev.preventDefault(); return; }   // vừa mở bằng nhấn giữ
      if (moDat(ev.clientX, ev.clientY, ev.clientY - r.top)) ev.preventDefault();
    });
    var giu = null;
    vung.addEventListener('touchstart', function (ev) {
      clearTimeout(giu); if (!S.bat || ev.touches.length !== 1 || (ev.target.closest && ev.target.closest('.cbg-nhan'))) return;
      var t = ev.touches[0], x0 = t.clientX, y0 = t.clientY; vung._cbg = { x: x0, y: y0 };
      giu = setTimeout(function () { var r = vung.getBoundingClientRect(); if (moDat(x0, y0 + 12, y0 - r.top)) chamLuc = Date.now(); }, 600);
    }, { passive: true });
    vung.addEventListener('touchmove', function (ev) { var t = ev.touches[0], a = vung._cbg; if (!a || !t || Math.abs(t.clientX - a.x) > 8 || Math.abs(t.clientY - a.y) > 8) clearTimeout(giu); }, { passive: true });
    ['touchend', 'touchcancel'].forEach(function (t) { vung.addEventListener(t, function () { clearTimeout(giu); }, { passive: true }); });

    function tai() {
      var ma = S.ma, lan = ++S.lan; S.ds = []; S.vt = []; S.coGia = false; dongMenu(); xoaDong();
      return laAdmin().then(function (ad) {
        if (lan !== S.lan) return; S.bat = false; if (!ad) return;
        var m = encodeURIComponent(ma);
        return Promise.all([
          goi('/rest/v1/canh_bao_gia?select=' + COT + '&ma=eq.' + m + '&order=id'),
          goi('/rest/v1/gia_hien_tai?select=ma,gia&ma=eq.' + m).catch(function () { return []; }),
          goi('/rest/v1/kich_ban?select=phuong_phap,trang_thai,cat_loi1,vt:them->vt&ma=eq.' + m + '&them->vt=not.is.null').catch(function () { return []; })
        ]).then(function (r) {
          if (lan !== S.lan) return;
          S.ds = r[0] || []; S.coGia = !!(r[1] && r[1].length && r[1][0].gia);
          S.vt = cs() ? [] : (r[2] || []).filter(function (x) { return x.cat_loi1 > 0 && x.vt && x.trang_thai !== 'BAN'; }).map(function (x) { return { pp: x.phuong_phap, cat: +x.cat_loi1 }; });
          S.bat = true; dung();
        });
      }).catch(function () { if (lan === S.lan) S.bat = false; });   // bảng chưa có hoặc mất mạng: tắt tính năng, không báo lỗi
    }
    document.addEventListener('itcc-canh-bao-bang', function () { tai(); });   // bảng ở tab Cảnh báo giá vừa xóa / đặt lại
    tai(); requestAnimationFrame(theoDoi);
    return { doiMa: function (ma) { if (!ma || ma === S.ma) return; S.ma = ma; tai(); }, napLai: tai, dangBan: function () { return !!S.keo || !!(menu && !menu.hidden); } };
  }

  // ---------- bảng mọi cảnh báo (trang Tín hiệu, tab Cảnh báo giá) ----------
  function bang(el, moMa) {
    css();
    var ds = [], gia = {};
    function ve() {
      var g = function (c) { return gia[c.ma] || null; };
      var cach = function (c) { var x = g(c); return x ? (c.muc * 1000 / x - 1) * 100 : null; };
      var a = ds.slice().sort(function (p, q) {
        var cp = p.trang_thai === 'cho' ? 0 : 1, cq = q.trang_thai === 'cho' ? 0 : 1; if (cp !== cq) return cp - cq;
        if (cp) return String(q.bao_luc || q.tao_luc).localeCompare(String(p.bao_luc || p.tao_luc));
        var x = cach(p), y = cach(q); return (x === null ? 1e9 : Math.abs(x)) - (y === null ? 1e9 : Math.abs(y));
      });
      var cho = a.filter(function (c) { return c.trang_thai === 'cho'; }).length;
      var h = '<p class="cbg-ghi">' + (a.length ? cho + ' cảnh báo đang chờ' + (a.length > cho ? ', ' + (a.length - cho) + ' đã xong' : '') + '. ' : '') +
        'Đặt cảnh báo bằng chuột phải (điện thoại: nhấn giữ) lên biểu đồ giá của mã, ở tab Biểu đồ hoặc trang mã. Máy nhà kiểm mỗi 5 phút trong phiên, giá đi qua mức thì nhắn Telegram một lần. VNINDEX đặt theo điểm.</p>';
      if (!a.length) { el.innerHTML = h + '<p class="sub">Chưa có cảnh báo nào.</p>'; return; }
      h += '<div class="cbg-cuon"><table class="cbg-bang"><thead><tr><th>Mã</th><th class="so">Mức</th><th>Chiều</th><th class="so">Giá hiện tại</th><th class="so">Còn cách</th><th>Ghi chú</th><th>Đặt ngày</th><th>Trạng thái</th><th aria-label="Thao tác"></th></tr></thead><tbody>';
      a.forEach(function (c) {
        var x = g(c), k = cach(c), cho1 = c.trang_thai === 'cho';
        h += '<tr class="' + (cho1 ? '' : 'xong') + '"><td><button type="button" class="ma" data-ma="' + esc(c.ma) + '" title="Mở biểu đồ ' + esc(c.ma) + '">' + esc(c.ma) + '</button></td><td class="so">' + so2(c.muc) + (laCS(c.ma) ? ' điểm' : '') + '</td><td>' + chieuChu(c.chieu) + '</td>' +
          '<td class="so">' + (x ? so2(x / 1000) : '—') + '</td><td class="so">' + (cho1 && k !== null ? pct(k) : '—') + '</td><td class="gc">' + esc((c.nguon === 'pp' ? 'Theo cắt lỗ ' + c.pp + (c.ghi_chu ? ' · ' : '') : '') + (c.ghi_chu || '')) + '</td>' +
          '<td>' + ngay(c.tao_luc) + '</td><td>' + (cho1 ? 'Đang chờ' : c.trang_thai === 'da_bao' ? 'Đã báo ' + ngay(c.bao_luc, true).replace(/\/\d{4}/, '') : 'Đã đóng vị thế') + '</td>' +
          '<td>' + (c.trang_thai === 'da_bao' ? '<button type="button" class="nut" data-lai="' + c.id + '">Đặt lại</button>' : '') + '<button type="button" class="nut do" data-xoa="' + c.id + '" aria-label="Xóa cảnh báo ' + esc(c.ma) + ' ' + so2(c.muc) + '">Xóa</button></td></tr>';
      });
      el.innerHTML = h + '</tbody></table></div>';
    }
    function tai() {
      return laAdmin().then(function (ad) {
        if (!ad) { el.innerHTML = ''; return; }
        return goi('/rest/v1/canh_bao_gia?select=' + COT + '&order=id').then(function (r) {
          ds = r || []; var mas = ds.map(function (c) { return c.ma; }).filter(function (m, i, a) { return a.indexOf(m) === i; });
          if (!mas.length) return ve();
          return goi('/rest/v1/gia_hien_tai?select=ma,gia&ma=in.(' + mas.join(',') + ')').catch(function () { return []; }).then(function (g) { gia = {}; (g || []).forEach(function (x) { if (x.gia) gia[x.ma] = +x.gia * (laCS(x.ma) ? 1000 : 1); }); ve(); });
        });
      }).catch(function () { el.innerHTML = '<p class="sub">Chưa tải được danh sách cảnh báo. Mở lại tab để thử lại.</p>'; });
    }
    var tuBang = false;
    el.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.ma) { if (moMa) moMa(b.dataset.ma); return; }
      var id = b.dataset.xoa || b.dataset.lai; if (!id) return;
      b.disabled = true; tuBang = true;
      (b.dataset.xoa ? xoa(id) : sua(id, { trang_thai: 'cho', bao_luc: null, gia_bao: null })).then(function () { try { document.dispatchEvent(new CustomEvent('itcc-canh-bao-bang')); } catch (e) {} return tai(); })
        .catch(function (e) { b.disabled = false; alertNho(el, loiChu(e)); }).then(function () { tuBang = false; });
    });
    document.addEventListener('itcc-canh-bao', function () { if (!tuBang) tai(); });
    tai();
    return { tai: tai };
  }
  function alertNho(el, s) { var p = document.createElement('p'); p.className = 'cbg-ghi'; p.setAttribute('role', 'alert'); p.style.color = 'var(--do,#D71920)'; p.textContent = s; el.insertBefore(p, el.firstChild); setTimeout(function () { if (p.parentNode) p.parentNode.removeChild(p); }, 6000); }

  window.ITCC_CANH_BAO = { gan: gan, bang: bang, laAdmin: laAdmin };
})();
